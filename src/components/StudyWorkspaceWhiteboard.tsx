import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Circle,
  Copy,
  Download,
  Eraser,
  Grid3X3,
  Grip,
  Hand,
  Highlighter,
  Minus,
  PenTool,
  Plus,
  Redo2,
  RotateCcw,
  Rows3,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { playWorkspaceTick } from "@/lib/action-sound";
import {
  createWhiteboardPage,
  createWorkspaceId,
  MAX_WHITEBOARD_PAGES,
  readWhiteboardState,
  resolveInkHex,
  saveWhiteboardState,
  syncActiveWhiteboardPage,
  WINTER_INK_COLORS,
  type CanvasBackgroundPreset,
  type DrawingTool,
  type InkColorId,
  type StrokePoint,
  type WhiteboardPage,
  type WhiteboardState,
  type WhiteboardStroke,
} from "@/lib/study-workspace-storage";
import {
  applySmartAutoCorrect,
  clampCanvasFontSize,
  detectTextDirection,
  getWorkspaceFont,
  readWorkspaceTextPrefs,
  saveWorkspaceTextPrefs,
  WORKSPACE_FONTS,
  type WorkspaceFontId,
  type WorkspaceTextPrefs,
} from "@/lib/study-workspace-text";

const BACKGROUND_OPTIONS: readonly {
  id: CanvasBackgroundPreset;
  label: string;
  Icon: typeof Grid3X3;
}[] = [
  { id: "blank", label: "صافية", Icon: Square },
  { id: "grid", label: "هندسية", Icon: Grid3X3 },
  { id: "dots", label: "منقطة", Icon: Grip },
  { id: "lined", label: "مسطرة", Icon: Rows3 },
];

const TOOL_OPTIONS: readonly {
  id: DrawingTool;
  label: string;
  Icon: typeof PenTool;
}[] = [
  { id: "pen", label: "قلم حبر", Icon: PenTool },
  { id: "highlighter", label: "تظليل", Icon: Highlighter },
  { id: "eraser", label: "ممحاة", Icon: Eraser },
  { id: "line", label: "خط مستقيم", Icon: Minus },
  { id: "arrow", label: "سهم", Icon: ArrowUpRight },
  { id: "rect", label: "مستطيل", Icon: Square },
  { id: "circle", label: "دائرة", Icon: Circle },
  { id: "text", label: "نص", Icon: Type },
];

const PEN_TOUCH_COOLDOWN_MS = 250;
// Raised above normal iPadOS fingertip CSS diameters (~38–52px) so finger drawing is never misclassified as a palm.
const PALM_MAX_CONTACT_SPAN = 64;
const PALM_MAX_CONTACT_AREA = 3200;
const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3.0;
const ZOOM_STEP = 0.25;
const MAX_CANVAS_PIXELS = 12_000_000;

interface ViewportTransform {
  zoom: number;
  panX: number;
  panY: number;
}

function clampZoom(raw: number): number {
  if (!Number.isFinite(raw)) return 1;
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(raw * 100) / 100));
}

function getEffectiveDpr(width: number, height: number): number {
  if (typeof window === "undefined") return 1;
  const rawDpr = window.devicePixelRatio || 1;
  const targetDpr = Math.min(rawDpr, width * height <= 600_000 ? 3 : 2.5);
  const maxSafeDpr = Math.sqrt(MAX_CANVAS_PIXELS / Math.max(1, width * height));
  return Math.max(1, Math.min(targetDpr, maxSafeDpr));
}

function safeReleasePointerCapture(canvas: HTMLCanvasElement | null, pointerId: number) {
  if (!canvas || typeof canvas.releasePointerCapture !== "function") return;
  try {
    if (typeof canvas.hasPointerCapture !== "function" || canvas.hasPointerCapture(pointerId)) {
      canvas.releasePointerCapture(pointerId);
    }
  } catch {
    /* Ignore synthetic test / already-released capture errors */
  }
}

function clonePageStrokes(strokes: readonly WhiteboardStroke[]): WhiteboardStroke[] {
  return strokes.map((s) => ({
    ...s,
    id: createWorkspaceId(s.tool === "text" ? "txt" : "str"),
    points: s.points.map((pt) => ({ ...pt })),
  }));
}

function isHugePalmContact(e: {
  pointerType?: string;
  width?: number;
  height?: number;
  pressure?: number;
}): boolean {
  if (e.pointerType !== "touch") return false;
  const w = typeof e.width === "number" && Number.isFinite(e.width) ? e.width : 1;
  const h = typeof e.height === "number" && Number.isFinite(e.height) ? e.height : 1;
  const p = typeof e.pressure === "number" && Number.isFinite(e.pressure) ? e.pressure : 0;

  if (w > PALM_MAX_CONTACT_SPAN || h > PALM_MAX_CONTACT_SPAN) return true;
  if (w * h > PALM_MAX_CONTACT_AREA) return true;
  if (p >= 0.95 && (w > 48 || h > 48)) return true;
  return false;
}

function isDarkThemeActive(): boolean {
  if (typeof document === "undefined") return false;
  return document.documentElement.classList.contains("dark");
}

function snapEndpoint(start: StrokePoint, end: StrokePoint, tool: DrawingTool): StrokePoint {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (tool === "line" || tool === "arrow") {
    const dist = Math.hypot(dx, dy);
    if (dist < 4) return end;
    const angle = Math.atan2(dy, dx);
    const snapStep = Math.PI / 4; // 0, 45, 90 deg magnetic alignment
    const nearest = Math.round(angle / snapStep) * snapStep;
    if (Math.abs(angle - nearest) < 0.08) {
      return {
        x: start.x + Math.cos(nearest) * dist,
        y: start.y + Math.sin(nearest) * dist,
      };
    }
  }
  if (tool === "circle") {
    const absDx = Math.abs(dx);
    const absDy = Math.abs(dy);
    if (Math.abs(absDx - absDy) < 10) {
      const size = Math.max(absDx, absDy);
      return {
        x: start.x + (dx >= 0 ? size : -size),
        y: start.y + (dy >= 0 ? size : -size),
      };
    }
  }
  return end;
}

/**
 * Lightweight local stroke smoothing & straight-line snap (no external OCR lag).
 */
function refineFreehandStroke(points: StrokePoint[], tool: DrawingTool): StrokePoint[] {
  if ((tool !== "pen" && tool !== "highlighter") || points.length < 4) {
    return points;
  }

  const start = points[0];
  const end = points[points.length - 1];
  if (!start || !end) return points;

  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const chordLen = Math.hypot(dx, dy);

  if (chordLen >= 28) {
    let maxDeviation = 0;
    for (let i = 1; i < points.length - 1; i++) {
      const pt = points[i];
      if (!pt) continue;
      const dist = Math.abs(dy * pt.x - dx * pt.y + end.x * start.y - end.y * start.x) / chordLen;
      if (dist > maxDeviation) maxDeviation = dist;
    }

    if (maxDeviation <= Math.max(7, chordLen * 0.045)) {
      const snappedEnd = snapEndpoint(start, end, "line");
      return [
        { ...start },
        {
          x: snappedEnd.x,
          y: snappedEnd.y,
          ...(end.t !== undefined ? { t: end.t } : {}),
        },
      ];
    }
  }

  let current = points;
  for (let pass = 0; pass < 2; pass++) {
    const next: StrokePoint[] = [start];
    for (let i = 1; i < current.length - 1; i++) {
      const prev = current[i - 1];
      const curr = current[i];
      const nxt = current[i + 1];
      if (!prev || !curr || !nxt) continue;
      next.push({
        x: prev.x * 0.25 + curr.x * 0.5 + nxt.x * 0.25,
        y: prev.y * 0.25 + curr.y * 0.5 + nxt.y * 0.25,
        ...(curr.t !== undefined ? { t: curr.t } : {}),
      });
    }
    next.push(end);
    current = next;
  }
  return current;
}

function drawCanvasBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  preset: CanvasBackgroundPreset,
  isDark: boolean,
) {
  ctx.save();
  ctx.fillStyle = isDark ? "#0D182C" : "#F6FAFE";
  ctx.fillRect(0, 0, width, height);

  if (preset === "blank") {
    ctx.restore();
    return;
  }

  if (preset === "grid") {
    const step = 28;
    const majorEvery = 4;
    ctx.lineWidth = 1;

    for (let x = step, col = 1; x < width; x += step, col++) {
      ctx.strokeStyle =
        col % majorEvery === 0
          ? isDark
            ? "rgba(127, 232, 255, 0.14)"
            : "rgba(30, 86, 182, 0.13)"
          : isDark
            ? "rgba(148, 163, 184, 0.07)"
            : "rgba(30, 86, 182, 0.06)";
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, height);
      ctx.stroke();
    }

    for (let y = step, row = 1; y < height; y += step, row++) {
      ctx.strokeStyle =
        row % majorEvery === 0
          ? isDark
            ? "rgba(127, 232, 255, 0.14)"
            : "rgba(30, 86, 182, 0.13)"
          : isDark
            ? "rgba(148, 163, 184, 0.07)"
            : "rgba(30, 86, 182, 0.06)";
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
      ctx.stroke();
    }
  } else if (preset === "dots") {
    const step = 24;
    ctx.fillStyle = isDark ? "rgba(127, 232, 255, 0.24)" : "rgba(30, 86, 182, 0.2)";
    for (let x = step; x < width; x += step) {
      for (let y = step; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(x, y, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (preset === "lined") {
    const step = 34;
    ctx.lineWidth = 1;
    ctx.strokeStyle = isDark ? "rgba(127, 232, 255, 0.13)" : "rgba(30, 86, 182, 0.12)";
    for (let y = step + 10; y < height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(width, y + 0.5);
      ctx.stroke();
    }
    // Subtle vertical RTL margin guide
    const marginX = width - 48;
    if (marginX > 80) {
      ctx.strokeStyle = isDark ? "rgba(251, 113, 133, 0.22)" : "rgba(225, 29, 72, 0.18)";
      ctx.beginPath();
      ctx.moveTo(marginX + 0.5, 0);
      ctx.lineTo(marginX + 0.5, height);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function renderStroke(ctx: CanvasRenderingContext2D, stroke: WhiteboardStroke, isDark: boolean) {
  const { tool, points, size, colorId } = stroke;
  if (!points.length) return;

  ctx.save();
  const hex = resolveInkHex(colorId, isDark);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (tool === "eraser") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "#000000";
    ctx.fillStyle = "#000000";
    ctx.lineWidth = size * 2.2;
  } else if (tool === "highlighter") {
    ctx.globalCompositeOperation = isDark ? "screen" : "multiply";
    ctx.globalAlpha = isDark ? 0.34 : 0.26;
    ctx.strokeStyle = hex;
    ctx.fillStyle = hex;
    ctx.lineWidth = size * 2.9;
  } else {
    ctx.globalCompositeOperation = "source-over";
    ctx.strokeStyle = hex;
    ctx.fillStyle = hex;
    ctx.lineWidth = size;
  }

  if (tool === "text") {
    const origin = points[0];
    const content = stroke.text?.trimEnd();
    if (!origin || !content) {
      ctx.restore();
      return;
    }
    const fontOption = getWorkspaceFont(stroke.fontId);
    const fontSize = size >= 12 ? clampCanvasFontSize(size) : Math.max(15, Math.round(size * 2.5));
    const lineHeight = Math.round(fontSize * 1.42);
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = hex;
    ctx.font = `700 ${fontSize}px ${fontOption.cssFamily}`;
    ctx.textBaseline = "top";
    const lines = content.split("\n");
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i] ?? "";
      if (!line) continue;
      const lineDir = detectTextDirection(line);
      ctx.direction = lineDir;
      ctx.textAlign = lineDir === "rtl" ? "right" : "left";
      ctx.fillText(line, origin.x, origin.y + i * lineHeight);
    }
    ctx.restore();
    return;
  }

  if (tool === "pen" || tool === "highlighter" || tool === "eraser") {
    const first = points[0];
    if (!first) {
      ctx.restore();
      return;
    }
    if (points.length === 1) {
      ctx.beginPath();
      ctx.arc(first.x, first.y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (tool === "pen" && points.length >= 3) {
      // Smooth quadratic Bezier segments with gentle velocity-based width feel
      for (let i = 1; i < points.length - 1; i++) {
        const prev = points[i - 1];
        const curr = points[i];
        const next = points[i + 1];
        if (!prev || !curr || !next) continue;
        const prevMidX = i === 1 ? prev.x : (prev.x + curr.x) / 2;
        const prevMidY = i === 1 ? prev.y : (prev.y + curr.y) / 2;
        const nextMidX = i === points.length - 2 ? next.x : (curr.x + next.x) / 2;
        const nextMidY = i === points.length - 2 ? next.y : (curr.y + next.y) / 2;

        const dt = Math.max(4, (curr.t ?? 0) - (prev.t ?? 0));
        const velocity = curr.t && prev.t ? Math.hypot(curr.x - prev.x, curr.y - prev.y) / dt : 0.5;
        const pressureFactor = Math.max(0.8, Math.min(1.18, 1.12 - velocity * 0.14));

        ctx.lineWidth = size * pressureFactor;
        ctx.beginPath();
        ctx.moveTo(prevMidX, prevMidY);
        ctx.quadraticCurveTo(curr.x, curr.y, nextMidX, nextMidY);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < points.length - 1; i++) {
        const curr = points[i];
        const next = points[i + 1];
        if (!curr || !next) continue;
        const midX = (curr.x + next.x) / 2;
        const midY = (curr.y + next.y) / 2;
        ctx.quadraticCurveTo(curr.x, curr.y, midX, midY);
      }
      const last = points[points.length - 1];
      if (last) {
        ctx.lineTo(last.x, last.y);
      }
      ctx.stroke();
    }

    ctx.restore();
    return;
  }

  // Geometric tools
  const start = points[0];
  const end = points[points.length - 1];
  if (!start || !end) {
    ctx.restore();
    return;
  }

  if (tool === "line") {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  } else if (tool === "arrow") {
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();

    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len > 8) {
      const headLen = Math.min(22, Math.max(10, size * 2.5));
      const angle = Math.atan2(dy, dx);
      ctx.beginPath();
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(
        end.x - headLen * Math.cos(angle - Math.PI / 6),
        end.y - headLen * Math.sin(angle - Math.PI / 6),
      );
      ctx.moveTo(end.x, end.y);
      ctx.lineTo(
        end.x - headLen * Math.cos(angle + Math.PI / 6),
        end.y - headLen * Math.sin(angle + Math.PI / 6),
      );
      ctx.stroke();
    }
  } else if (tool === "rect") {
    const x = Math.min(start.x, end.x);
    const y = Math.min(start.y, end.y);
    const w = Math.abs(end.x - start.x);
    const h = Math.abs(end.y - start.y);
    if (w > 1 && h > 1) {
      ctx.beginPath();
      const radius = Math.min(8, w / 4, h / 4);
      ctx.roundRect(x, y, w, h, radius);
      ctx.stroke();
    }
  } else if (tool === "circle") {
    const cx = (start.x + end.x) / 2;
    const cy = (start.y + end.y) / 2;
    const rx = Math.abs(end.x - start.x) / 2;
    const ry = Math.abs(end.y - start.y) / 2;
    if (rx > 1 && ry > 1) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  ctx.restore();
}

interface CanvasTextDraft {
  sheetX: number;
  sheetY: number;
  boxLeft: number;
  boxTop: number;
  boxWidth: number;
  anchorY: number;
  value: string;
  undoValue: string | null;
  undoReason: string;
}

export function StudyWorkspaceWhiteboard() {
  const [boardState, setBoardState] = useState<WhiteboardState>(() => readWhiteboardState());
  const [redoByPage, setRedoByPage] = useState<Record<string, WhiteboardStroke[]>>({});
  const [activeTool, setActiveTool] = useState<DrawingTool>("pen");
  const [colorId, setColorId] = useState<InkColorId>("midnight");
  const [strokeSize, setStrokeSize] = useState<number>(4);
  const [confirmClear, setConfirmClear] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => isDarkThemeActive());
  const [textPrefs, setTextPrefs] = useState<WorkspaceTextPrefs>(() => readWorkspaceTextPrefs());
  const [textDraft, setTextDraft] = useState<CanvasTextDraft | null>(null);
  const [zoomPercent, setZoomPercent] = useState<number>(100);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const viewportSizeRef = useRef<{ width: number; height: number }>({ width: 800, height: 460 });
  const sheetSizeRef = useRef<{ width: number; height: number; initialized: boolean }>({
    width: 800,
    height: 460,
    initialized: false,
  });
  const viewRef = useRef<ViewportTransform>({ zoom: 1, panX: 0, panY: 0 });
  const redrawRafRef = useRef<number>(0);

  const activeStrokeRef = useRef<WhiteboardStroke | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const activePointerTypeRef = useRef<string | null>(null);
  const lastPenUpAtRef = useRef<number>(0);
  const activeTouchesRef = useRef<Map<number, { clientX: number; clientY: number }>>(new Map());
  const pinchRef = useRef<{
    dist0: number;
    midX0: number;
    midY0: number;
    view0: ViewportTransform;
  } | null>(null);
  const middlePanRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    view0: ViewportTransform;
  } | null>(null);

  const activeToolRef = useRef<DrawingTool>(activeTool);
  activeToolRef.current = activeTool;
  const textComposingRef = useRef(false);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const textDraftRef = useRef<CanvasTextDraft | null>(null);
  textDraftRef.current = textDraft;
  const boardStateRef = useRef<WhiteboardState>(boardState);
  boardStateRef.current = boardState;

  const activePageIndex = useMemo(() => {
    const idx = boardState.pages.findIndex((p) => p.id === boardState.activePageId);
    return idx >= 0 ? idx : 0;
  }, [boardState.pages, boardState.activePageId]);

  const activeRedoStack = redoByPage[boardState.activePageId] ?? [];

  const updateActivePage = useCallback((updater: (page: WhiteboardPage) => WhiteboardPage) => {
    setBoardState((prev) => {
      const synced = syncActiveWhiteboardPage(prev);
      const nextPages = synced.pages.map((p) => (p.id === synced.activePageId ? updater(p) : p));
      return syncActiveWhiteboardPage({ ...synced, pages: nextPages });
    });
  }, []);

  const clampViewport = useCallback((next: ViewportTransform): ViewportTransform => {
    const zoom = clampZoom(next.zoom);
    const { width: viewW, height: viewH } = viewportSizeRef.current;
    const { width: sheetW, height: sheetH } = sheetSizeRef.current;
    const margin = 96;
    const scaledW = sheetW * zoom;
    const scaledH = sheetH * zoom;

    const minPanX = scaledW <= viewW ? (viewW - scaledW) / 2 - 64 : viewW - scaledW - margin;
    const maxPanX = scaledW <= viewW ? (viewW - scaledW) / 2 + 64 : margin;
    const minPanY = scaledH <= viewH ? (viewH - scaledH) / 2 - 64 : viewH - scaledH - margin;
    const maxPanY = scaledH <= viewH ? (viewH - scaledH) / 2 + 64 : margin;

    return {
      zoom,
      panX: Math.max(minPanX, Math.min(maxPanX, next.panX)),
      panY: Math.max(minPanY, Math.min(maxPanY, next.panY)),
    };
  }, []);

  // Prevent iPhone/iPad Safari & Android browsers from stealing finger / Apple Pencil drags
  // or two-finger pinches to zoom/scroll the entire webpage instead of the whiteboard sheet.
  useEffect(() => {
    const canvas = inkCanvasRef.current;
    const stage = stageRef.current;
    if (!canvas) return;

    const onTouchStart = (ev: TouchEvent) => {
      if (activeToolRef.current !== "text" || ev.touches.length >= 2) {
        ev.preventDefault();
      }
    };
    const onTouchMove = (ev: TouchEvent) => {
      const target = ev.target as Element | null;
      if (target && target.closest('[data-testid="canvas-text-box"]')) return;
      ev.preventDefault();
    };
    const onTouchEndOrCancel = (ev: TouchEvent) => {
      // Clear any orphaned touch contacts if the browser dropped a pointerup (e.g., OS gesture)
      if (ev.touches.length === 0) {
        activeTouchesRef.current.clear();
        if (pinchRef.current) {
          pinchRef.current = null;
          setZoomPercent(Math.round(viewRef.current.zoom * 100));
        }
      }
    };
    const onSafariGesture = (ev: Event) => {
      ev.preventDefault();
    };

    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas.addEventListener("touchend", onTouchEndOrCancel, { passive: true });
    canvas.addEventListener("touchcancel", onTouchEndOrCancel, { passive: true });
    if (stage) {
      stage.addEventListener("gesturestart", onSafariGesture, { passive: false });
      stage.addEventListener("gesturechange", onSafariGesture, { passive: false });
      stage.addEventListener("gestureend", onSafariGesture, { passive: false });
    }
    return () => {
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEndOrCancel);
      canvas.removeEventListener("touchcancel", onTouchEndOrCancel);
      if (stage) {
        stage.removeEventListener("gesturestart", onSafariGesture);
        stage.removeEventListener("gesturechange", onSafariGesture);
        stage.removeEventListener("gestureend", onSafariGesture);
      }
    };
  }, []);

  // Sync theme dark/light automatically if user toggles header ThemeToggle while modal open
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(isDarkThemeActive());
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  // Persist whiteboard & typography preferences strictly to localStorage
  useEffect(() => {
    saveWhiteboardState(boardState);
  }, [boardState]);

  useEffect(() => {
    saveWorkspaceTextPrefs(textPrefs);
  }, [textPrefs]);

  // Clear confirmation timeout
  useEffect(() => {
    if (!confirmClear) return;
    const timer = window.setTimeout(() => setConfirmClear(false), 3000);
    return () => window.clearTimeout(timer);
  }, [confirmClear]);

  useEffect(() => {
    if (!exportSuccess) return;
    const timer = window.setTimeout(() => setExportSuccess(false), 2200);
    return () => window.clearTimeout(timer);
  }, [exportSuccess]);

  const redrawCanvases = useCallback(
    (includePreviewStroke?: WhiteboardStroke | null) => {
      const { width: viewW, height: viewH } = viewportSizeRef.current;
      const { width: sheetW, height: sheetH } = sheetSizeRef.current;
      const { zoom, panX, panY } = viewRef.current;
      const fallbackDpr = getEffectiveDpr(viewW, viewH);
      const currentBoard = boardStateRef.current;

      const bgCanvas = bgCanvasRef.current;
      if (bgCanvas) {
        const bgCtx = bgCanvas.getContext("2d");
        if (bgCtx) {
          const dprX = viewW > 0 && bgCanvas.width > 0 ? bgCanvas.width / viewW : fallbackDpr;
          const dprY = viewH > 0 && bgCanvas.height > 0 ? bgCanvas.height / viewH : fallbackDpr;
          bgCtx.save();
          bgCtx.setTransform(dprX, 0, 0, dprY, 0, 0);
          bgCtx.fillStyle = isDark ? "#070E1A" : "#E3ECF6";
          bgCtx.fillRect(0, 0, viewW, viewH);

          bgCtx.setTransform(dprX * zoom, 0, 0, dprY * zoom, dprX * panX, dprY * panY);
          // Subtle sheet border when zoomed out or panned
          if (Math.abs(zoom - 1) > 0.01 || Math.abs(panX) > 1 || Math.abs(panY) > 1) {
            bgCtx.fillStyle = isDark ? "rgba(0, 0, 0, 0.35)" : "rgba(15, 23, 42, 0.1)";
            bgCtx.fillRect(4, 6, sheetW, sheetH);
          }
          bgCtx.beginPath();
          bgCtx.rect?.(0, 0, sheetW, sheetH);
          bgCtx.clip?.();
          drawCanvasBackground(bgCtx, sheetW, sheetH, currentBoard.background, isDark);
          bgCtx.restore();

          if (Math.abs(zoom - 1) > 0.01 || Math.abs(panX) > 1 || Math.abs(panY) > 1) {
            bgCtx.save();
            bgCtx.setTransform(dprX * zoom, 0, 0, dprY * zoom, dprX * panX, dprY * panY);
            bgCtx.strokeStyle = isDark ? "rgba(127, 232, 255, 0.28)" : "rgba(30, 86, 182, 0.25)";
            bgCtx.lineWidth = 1.25 / zoom;
            bgCtx.strokeRect?.(0, 0, sheetW, sheetH);
            bgCtx.restore();
          }
        }
      }

      const inkCanvas = inkCanvasRef.current;
      if (inkCanvas) {
        const inkCtx = inkCanvas.getContext("2d");
        if (inkCtx) {
          const dprX = viewW > 0 && inkCanvas.width > 0 ? inkCanvas.width / viewW : fallbackDpr;
          const dprY = viewH > 0 && inkCanvas.height > 0 ? inkCanvas.height / viewH : fallbackDpr;
          inkCtx.save();
          inkCtx.setTransform(dprX, 0, 0, dprY, 0, 0);
          inkCtx.clearRect(0, 0, viewW, viewH);
          inkCtx.setTransform(dprX * zoom, 0, 0, dprY * zoom, dprX * panX, dprY * panY);
          inkCtx.beginPath();
          inkCtx.rect?.(0, 0, sheetW, sheetH);
          inkCtx.clip?.();
          for (const stroke of currentBoard.strokes) {
            renderStroke(inkCtx, stroke, isDark);
          }
          if (includePreviewStroke) {
            renderStroke(inkCtx, includePreviewStroke, isDark);
          }
          inkCtx.restore();
        }
      }
    },
    [isDark],
  );

  const scheduleRedraw = useCallback(() => {
    if (redrawRafRef.current) return;
    redrawRafRef.current = window.requestAnimationFrame(() => {
      redrawRafRef.current = 0;
      redrawCanvases(activeStrokeRef.current);
    });
  }, [redrawCanvases]);

  useEffect(() => {
    return () => {
      if (redrawRafRef.current) {
        window.cancelAnimationFrame(redrawRafRef.current);
        redrawRafRef.current = 0;
      }
    };
  }, []);

  const syncTextDraftScreenPos = useCallback((nextView: ViewportTransform) => {
    setTextDraft((prev) => {
      if (!prev) return null;
      const boxLeft = prev.sheetX * nextView.zoom + nextView.panX;
      const boxTop = prev.sheetY * nextView.zoom + nextView.panY;
      return { ...prev, boxLeft, boxTop };
    });
  }, []);

  const applyViewport = useCallback(
    (next: ViewportTransform, syncState = true) => {
      const clamped = clampViewport(next);
      viewRef.current = clamped;
      scheduleRedraw();
      if (textDraftRef.current) {
        syncTextDraftScreenPos(clamped);
      }
      if (syncState) {
        const pct = Math.round(clamped.zoom * 100);
        setZoomPercent((prev) => (prev === pct ? prev : pct));
      }
    },
    [clampViewport, scheduleRedraw, syncTextDraftScreenPos],
  );

  const zoomAroundScreenPoint = useCallback(
    (nextZoomRaw: number, pivotX: number, pivotY: number, syncState = true) => {
      const prev = viewRef.current;
      const nextZoom = clampZoom(nextZoomRaw);
      const sheetX = (pivotX - prev.panX) / prev.zoom;
      const sheetY = (pivotY - prev.panY) / prev.zoom;
      const nextPanX = pivotX - sheetX * nextZoom;
      const nextPanY = pivotY - sheetY * nextZoom;
      applyViewport({ zoom: nextZoom, panX: nextPanX, panY: nextPanY }, syncState);
    },
    [applyViewport],
  );

  const handleZoomIn = useCallback(() => {
    const { width, height } = viewportSizeRef.current;
    zoomAroundScreenPoint(viewRef.current.zoom + ZOOM_STEP, width / 2, height / 2);
    playWorkspaceTick("tool");
  }, [zoomAroundScreenPoint]);

  const handleZoomOut = useCallback(() => {
    const { width, height } = viewportSizeRef.current;
    zoomAroundScreenPoint(viewRef.current.zoom - ZOOM_STEP, width / 2, height / 2);
    playWorkspaceTick("tool");
  }, [zoomAroundScreenPoint]);

  const handleResetZoom = useCallback(() => {
    const { width: viewW, height: viewH } = viewportSizeRef.current;
    const { width: sheetW, height: sheetH } = sheetSizeRef.current;
    applyViewport({
      zoom: 1,
      panX: Math.round((viewW - sheetW) / 2),
      panY: Math.round((viewH - sheetH) / 2),
    });
    playWorkspaceTick("tool");
  }, [applyViewport]);

  const handleFitToScreen = useCallback(() => {
    const { width: viewW, height: viewH } = viewportSizeRef.current;
    const { width: sheetW, height: sheetH } = sheetSizeRef.current;
    const fitZoom = clampZoom(Math.min(viewW / sheetW, viewH / sheetH));
    applyViewport({
      zoom: fitZoom,
      panX: Math.round((viewW - sheetW * fitZoom) / 2),
      panY: Math.round((viewH - sheetH * fitZoom) / 2),
    });
    playWorkspaceTick("tool");
  }, [applyViewport]);

  const clientToViewportPoint = useCallback((clientX: number, clientY: number) => {
    const canvas = inkCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const { width: viewW, height: viewH } = viewportSizeRef.current;
    const rawBorderLeft = canvas.clientLeft || 0;
    const rawBorderTop = canvas.clientTop || 0;

    let originX = rect.left + rawBorderLeft;
    let originY = rect.top + rawBorderTop;
    let contentW = Math.max(0, rect.width - rawBorderLeft * 2);
    let contentH = Math.max(0, rect.height - rawBorderTop * 2);

    if (canvas.offsetWidth > 0 && canvas.clientWidth > 0 && rect.width > 0) {
      const transformScaleX = rect.width / canvas.offsetWidth;
      originX = rect.left + rawBorderLeft * transformScaleX;
      contentW = Math.max(0, canvas.clientWidth * transformScaleX);
    }
    if (canvas.offsetHeight > 0 && canvas.clientHeight > 0 && rect.height > 0) {
      const transformScaleY = rect.height / canvas.offsetHeight;
      originY = rect.top + rawBorderTop * transformScaleY;
      contentH = Math.max(0, canvas.clientHeight * transformScaleY);
    }

    const scaleX = viewW > 0 && contentW > 0 ? viewW / contentW : 1;
    const scaleY = viewH > 0 && contentH > 0 ? viewH / contentH : 1;
    return {
      x: Number.isFinite(clientX) ? (clientX - originX) * scaleX : 0,
      y: Number.isFinite(clientY) ? (clientY - originY) * scaleY : 0,
    };
  }, []);

  // Measure high-DPI canvas directly from ink canvas padding box on mount, resize & visualViewport shifts
  useEffect(() => {
    const stage = stageRef.current;
    const inkCanvas = inkCanvasRef.current;
    if (!stage || !inkCanvas) return;

    const syncDimensions = () => {
      const rect = inkCanvas.getBoundingClientRect();
      const rawW =
        inkCanvas.clientWidth > 0
          ? inkCanvas.clientWidth
          : Math.max(0, rect.width - (inkCanvas.clientLeft || 0) * 2);
      const rawH =
        inkCanvas.clientHeight > 0
          ? inkCanvas.clientHeight
          : Math.max(0, rect.height - (inkCanvas.clientTop || 0) * 2);
      const w = Math.max(280, Math.round(rawW));
      const h = Math.max(280, Math.round(rawH));
      const dpr = getEffectiveDpr(w, h);
      viewportSizeRef.current = { width: w, height: h };
      if (rawW > 0 && rawH > 0 && !sheetSizeRef.current.initialized) {
        sheetSizeRef.current = { width: w, height: h, initialized: true };
      }

      for (const canvas of [bgCanvasRef.current, inkCanvasRef.current]) {
        if (!canvas) continue;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      viewRef.current = clampViewport(viewRef.current);
      redrawCanvases(activeStrokeRef.current);
    };

    syncDimensions();
    const mountRaf = window.requestAnimationFrame(syncDimensions);
    const vv = window.visualViewport;
    vv?.addEventListener("resize", syncDimensions);
    window.addEventListener("resize", syncDimensions);
    window.addEventListener("orientationchange", syncDimensions);

    if (typeof ResizeObserver === "undefined") {
      return () => {
        window.cancelAnimationFrame(mountRaf);
        vv?.removeEventListener("resize", syncDimensions);
        window.removeEventListener("orientationchange", syncDimensions);
        window.removeEventListener("resize", syncDimensions);
      };
    }

    const observer = new ResizeObserver(syncDimensions);
    observer.observe(stage);
    observer.observe(inkCanvas);
    return () => {
      window.cancelAnimationFrame(mountRaf);
      vv?.removeEventListener("resize", syncDimensions);
      window.removeEventListener("orientationchange", syncDimensions);
      window.removeEventListener("resize", syncDimensions);
      observer.disconnect();
    };
  }, [clampViewport, redrawCanvases]);

  // Trackpad / mouse wheel zoom (Ctrl/Meta + wheel) and pan when zoomed in
  useEffect(() => {
    const canvas = inkCanvasRef.current;
    if (!canvas) return;

    const onWheel = (ev: WheelEvent) => {
      if (ev.ctrlKey || ev.metaKey) {
        ev.preventDefault();
        const factor = ev.deltaY < 0 ? 1.12 : 1 / 1.12;
        const pivot = clientToViewportPoint(ev.clientX, ev.clientY);
        zoomAroundScreenPoint(viewRef.current.zoom * factor, pivot.x, pivot.y);
        return;
      }
      if (viewRef.current.zoom > 1.01) {
        ev.preventDefault();
        applyViewport(
          {
            zoom: viewRef.current.zoom,
            panX: viewRef.current.panX - ev.deltaX,
            panY: viewRef.current.panY - ev.deltaY,
          },
          false,
        );
      }
    };

    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => canvas.removeEventListener("wheel", onWheel);
  }, [applyViewport, clientToViewportPoint, zoomAroundScreenPoint]);

  useEffect(() => {
    redrawCanvases(activeStrokeRef.current);
  }, [boardState.background, boardState.strokes, boardState.activePageId, redrawCanvases]);

  const handleUndo = useCallback(() => {
    setBoardState((prev) => {
      const synced = syncActiveWhiteboardPage(prev);
      const last = synced.strokes[synced.strokes.length - 1];
      if (!last) return prev;
      setRedoByPage((r) => ({
        ...r,
        [synced.activePageId]: [...(r[synced.activePageId] ?? []), last],
      }));
      const nextPages = synced.pages.map((p) =>
        p.id === synced.activePageId
          ? { ...p, strokes: p.strokes.slice(0, -1), updatedAt: Date.now() }
          : p,
      );
      return syncActiveWhiteboardPage({ ...synced, pages: nextPages });
    });
    playWorkspaceTick("tool");
  }, []);

  const handleRedo = useCallback(() => {
    const pageId = boardStateRef.current.activePageId;
    setRedoByPage((prevMap) => {
      const stack = prevMap[pageId] ?? [];
      const nextStroke = stack[stack.length - 1];
      if (!nextStroke) return prevMap;
      setBoardState((prevBoard) => {
        const synced = syncActiveWhiteboardPage(prevBoard);
        const nextPages = synced.pages.map((p) =>
          p.id === pageId
            ? { ...p, strokes: [...p.strokes, nextStroke], updatedAt: Date.now() }
            : p,
        );
        return syncActiveWhiteboardPage({ ...synced, pages: nextPages });
      });
      return { ...prevMap, [pageId]: stack.slice(0, -1) };
    });
    playWorkspaceTick("tool");
  }, []);

  const cancelActiveGestures = useCallback(() => {
    activePointerIdRef.current = null;
    activePointerTypeRef.current = null;
    activeStrokeRef.current = null;
    activeTouchesRef.current.clear();
    pinchRef.current = null;
    middlePanRef.current = null;
  }, []);

  const resetViewImmediate = useCallback(() => {
    const { width: viewW, height: viewH } = viewportSizeRef.current;
    const { width: sheetW, height: sheetH } = sheetSizeRef.current;
    const nextView: ViewportTransform = {
      zoom: 1,
      panX: Math.round((viewW - sheetW) / 2),
      panY: Math.round((viewH - sheetH) / 2),
    };
    viewRef.current = nextView;
    setZoomPercent(100);
  }, []);

  const handleSelectPage = useCallback(
    (pageId: string) => {
      if (pageId === boardStateRef.current.activePageId) return;
      cancelActiveGestures();
      setTextDraft(null);
      setConfirmClear(false);
      resetViewImmediate();
      setBoardState((prev) => syncActiveWhiteboardPage({ ...prev, activePageId: pageId }));
      playWorkspaceTick("tool");
    },
    [cancelActiveGestures, resetViewImmediate],
  );

  const handleAddPage = useCallback(() => {
    cancelActiveGestures();
    setTextDraft(null);
    setConfirmClear(false);
    resetViewImmediate();
    setBoardState((prev) => {
      const synced = syncActiveWhiteboardPage(prev);
      if (synced.pages.length >= MAX_WHITEBOARD_PAGES) return synced;
      const nextPage = createWhiteboardPage(synced.background, []);
      return syncActiveWhiteboardPage({
        ...synced,
        pages: [...synced.pages, nextPage],
        activePageId: nextPage.id,
      });
    });
    playWorkspaceTick("tool");
  }, [cancelActiveGestures, resetViewImmediate]);

  const handleDuplicatePage = useCallback(() => {
    cancelActiveGestures();
    setTextDraft(null);
    setConfirmClear(false);
    resetViewImmediate();
    setBoardState((prev) => {
      const synced = syncActiveWhiteboardPage(prev);
      if (synced.pages.length >= MAX_WHITEBOARD_PAGES) return synced;
      const idx = synced.pages.findIndex((p) => p.id === synced.activePageId);
      const source = idx >= 0 ? synced.pages[idx] : synced.pages[0];
      if (!source) return synced;
      const copy = createWhiteboardPage(source.background, clonePageStrokes(source.strokes));
      const nextPages = [...synced.pages];
      nextPages.splice(Math.max(0, idx) + 1, 0, copy);
      return syncActiveWhiteboardPage({
        ...synced,
        pages: nextPages,
        activePageId: copy.id,
      });
    });
    playWorkspaceTick("tool");
  }, [cancelActiveGestures, resetViewImmediate]);

  const handleDeleteActivePage = useCallback(() => {
    cancelActiveGestures();
    setTextDraft(null);
    setConfirmClear(false);
    resetViewImmediate();
    setBoardState((prev) => {
      const synced = syncActiveWhiteboardPage(prev);
      if (synced.pages.length <= 1) return synced;
      const idx = synced.pages.findIndex((p) => p.id === synced.activePageId);
      const removedId = synced.activePageId;
      const nextPages = synced.pages.filter((p) => p.id !== removedId);
      const fallbackPage =
        nextPages[Math.min(Math.max(0, idx), nextPages.length - 1)] ?? nextPages[0]!;
      setRedoByPage((r) => {
        if (!(removedId in r)) return r;
        const nextMap = { ...r };
        delete nextMap[removedId];
        return nextMap;
      });
      return syncActiveWhiteboardPage({
        ...synced,
        pages: nextPages,
        activePageId: fallbackPage.id,
      });
    });
    playWorkspaceTick("tool");
  }, [cancelActiveGestures, resetViewImmediate]);

  // Keyboard Undo/Redo shortcuts while Whiteboard active
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "y") {
        e.preventDefault();
        handleRedo();
      } else if ((e.metaKey || e.ctrlKey) && (e.key === "=" || e.key === "+")) {
        e.preventDefault();
        handleZoomIn();
      } else if ((e.metaKey || e.ctrlKey) && e.key === "-") {
        e.preventDefault();
        handleZoomOut();
      } else if ((e.metaKey || e.ctrlKey) && e.key === "0") {
        e.preventDefault();
        handleResetZoom();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo, handleZoomIn, handleZoomOut, handleResetZoom]);

  const getRelativePoint = (clientX: number, clientY: number): StrokePoint => {
    const screenPt = clientToViewportPoint(clientX, clientY);
    const { zoom, panX, panY } = viewRef.current;
    return {
      x: (screenPt.x - panX) / zoom,
      y: (screenPt.y - panY) / zoom,
      t: Date.now(),
    };
  };

  const handleCommitCanvasText = useCallback(() => {
    const currentDraft = textDraftRef.current;
    if (!currentDraft) return;
    textDraftRef.current = null;
    setTextDraft(null);

    const clean = currentDraft.value.trimEnd();
    if (!clean.trim()) {
      return;
    }

    const dir = detectTextDirection(clean);
    const { zoom } = viewRef.current;
    const sheetWidth = currentDraft.boxWidth / zoom;
    const anchorX =
      dir === "rtl"
        ? currentDraft.sheetX + sheetWidth - 12 / zoom
        : currentDraft.sheetX + 12 / zoom;
    const textStroke: WhiteboardStroke = {
      id: createWorkspaceId("txt"),
      tool: "text",
      colorId,
      size: clampCanvasFontSize(textPrefs.canvasFontSize),
      points: [{ x: anchorX, y: currentDraft.anchorY, t: Date.now() }],
      text: clean,
      fontId: textPrefs.fontId,
    };
    updateActivePage((page) => ({
      ...page,
      strokes: [...page.strokes, textStroke],
      updatedAt: Date.now(),
    }));
    const pageId = boardStateRef.current.activePageId;
    setRedoByPage((r) => (r[pageId]?.length ? { ...r, [pageId]: [] } : r));
    playWorkspaceTick("tool");
  }, [colorId, textPrefs.canvasFontSize, textPrefs.fontId, updateActivePage]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pointerType = e.pointerType || "mouse";
    const pointerId = e.pointerId ?? 0;

    // Middle-button drag pans smoothly on desktop mouse/trackpad
    if (pointerType === "mouse" && e.button === 1) {
      e.preventDefault();
      middlePanRef.current = {
        pointerId,
        startX: e.clientX,
        startY: e.clientY,
        view0: { ...viewRef.current },
      };
      const canvas = inkCanvasRef.current;
      if (canvas && typeof canvas.setPointerCapture === "function" && e.pointerId !== undefined) {
        try {
          canvas.setPointerCapture(pointerId);
        } catch {
          /* Ignore synthetic test edge cases */
        }
      }
      return;
    }

    if (pointerType === "mouse" && typeof e.button === "number" && e.button !== 0) return;

    // Track touch contacts for two-finger pinch-to-zoom/pan (never intercept active Apple Pencil stroke or huge resting palms)
    if (pointerType === "touch" && activePointerTypeRef.current !== "pen") {
      if (isHugePalmContact(e)) {
        if (activeTool === "text") return;
      } else {
        activeTouchesRef.current.set(pointerId, { clientX: e.clientX, clientY: e.clientY });
      }
      if (activeTouchesRef.current.size >= 2) {
        e.preventDefault();
        // Cancel any stray single-finger stroke BEFORE releasing capture so lostpointercapture
        // cannot mistake this pinch transition for a dropped finger or delete activeTouchesRef.
        if (activePointerIdRef.current !== null && activePointerTypeRef.current === "touch") {
          const canceledPointerId = activePointerIdRef.current;
          activePointerIdRef.current = null;
          activePointerTypeRef.current = null;
          activeStrokeRef.current = null;
          safeReleasePointerCapture(inkCanvasRef.current, canceledPointerId);
          redrawCanvases();
        }

        const touches = Array.from(activeTouchesRef.current.values());
        const t1 = touches[0];
        const t2 = touches[1];
        if (t1 && t2) {
          pinchRef.current = {
            dist0: Math.max(12, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY)),
            midX0: (t1.clientX + t2.clientX) / 2,
            midY0: (t1.clientY + t2.clientY) / 2,
            view0: { ...viewRef.current },
          };
        }
        return;
      }
    }

    // Text Tool placement: allow mouse, pen, and finger taps (reject only huge resting palms)
    if (activeTool === "text") {
      if (isHugePalmContact(e)) return;
      activePointerIdRef.current = null;
      activePointerTypeRef.current = null;
      activeStrokeRef.current = null;

      if (textDraftRef.current) {
        const hadText = Boolean(textDraftRef.current.value.trim());
        handleCommitCanvasText();
        if (hadText) return;
      }

      const pt = getRelativePoint(e.clientX, e.clientY);
      const { width: viewW, height: viewH } = viewportSizeRef.current;
      const { zoom, panX, panY } = viewRef.current;
      const screenX = pt.x * zoom + panX;
      const screenY = pt.y * zoom + panY;
      const boxWidth = Math.min(280, Math.max(205, viewW - 24));
      const boxLeft = Math.max(12, Math.min(viewW - boxWidth - 12, screenX - boxWidth / 2));
      const boxTop = Math.max(12, Math.min(Math.max(12, viewH - 190), screenY - 16));
      const sheetX = (boxLeft - panX) / zoom;
      const sheetY = (boxTop - panY) / zoom;
      setTextDraft({
        sheetX,
        sheetY,
        boxLeft,
        boxTop,
        boxWidth,
        anchorY: sheetY + 10 / zoom,
        value: "",
        undoValue: null,
        undoReason: "",
      });
      playWorkspaceTick("tool");
      return;
    }

    // Layer 2: Stylus-Only mode ignores touch completely (allows pen & mouse)
    if (boardState.stylusOnly && pointerType !== "pen" && pointerType !== "mouse") {
      return;
    }

    // Layer 1: Smart Pen Priority — never block finger drawing when no stylus is active.
    // Ignore touch only while an Apple Pencil/pen stroke is active or during the brief post-pen cool-down.
    if (pointerType === "touch") {
      if (activePointerTypeRef.current === "pen") return;
      if (Date.now() - lastPenUpAtRef.current < PEN_TOUCH_COOLDOWN_MS) return;
      if (e.isPrimary === false && activePointerIdRef.current !== null) return;
    }

    // If a palm touch started just before stylus contact, preempt and discard the stray touch
    if (pointerType === "pen" && activePointerIdRef.current !== null) {
      if (activePointerTypeRef.current === "touch") {
        const canceledPointerId = activePointerIdRef.current;
        activePointerIdRef.current = null;
        activePointerTypeRef.current = null;
        activeStrokeRef.current = null;
        pinchRef.current = null;
        safeReleasePointerCapture(inkCanvasRef.current, canceledPointerId);
      } else {
        return;
      }
    } else if (activePointerIdRef.current !== null) {
      return;
    }

    // Prevent WebKit text-selection/drag side effects during active drawing strokes
    e.preventDefault();

    // If a Canvas text draft is open while switching to a drawing tool, commit it cleanly
    if (textDraftRef.current) {
      handleCommitCanvasText();
    }

    const pt = getRelativePoint(e.clientX, e.clientY);

    const canvas = inkCanvasRef.current;
    if (canvas && typeof canvas.setPointerCapture === "function" && e.pointerId !== undefined) {
      try {
        canvas.setPointerCapture(pointerId);
      } catch {
        /* Ignore synthetic test / WebKit pointer capture edge cases */
      }
    }

    activePointerIdRef.current = pointerId;
    activePointerTypeRef.current = pointerType;
    const stroke: WhiteboardStroke = {
      id: createWorkspaceId("str"),
      tool: activeTool,
      colorId,
      size: strokeSize,
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    redrawCanvases(stroke);
  };

  const handleCanvasTextChange = (nextRaw: string) => {
    setTextDraft((prev) => {
      if (!prev) return null;
      if (textComposingRef.current) {
        return { ...prev, value: nextRaw, undoValue: null, undoReason: "" };
      }
      const res = applySmartAutoCorrect(
        prev.value,
        nextRaw,
        textPrefs.shortcuts,
        textPrefs.smartAutoCorrect,
      );
      if (res.corrected) {
        return {
          ...prev,
          value: res.value,
          undoValue: res.undoValue,
          undoReason: res.reason,
        };
      }
      return {
        ...prev,
        value: res.value,
        undoValue: null,
        undoReason: "",
      };
    });
  };

  const handleUndoCanvasAutoCorrect = () => {
    setTextDraft((prev) => {
      if (!prev || prev.undoValue === null) return prev;
      return {
        ...prev,
        value: prev.undoValue,
        undoValue: null,
        undoReason: "",
      };
    });
    playWorkspaceTick("tool");
  };

  // Keep focus inside floating Canvas Text Box after browser mouse/pointer sequence settles
  const draftBoxLeft = textDraft?.boxLeft ?? null;
  const draftBoxTop = textDraft?.boxTop ?? null;
  useEffect(() => {
    if (draftBoxLeft === null || draftBoxTop === null) return;
    const rafId = window.requestAnimationFrame(() => {
      textAreaRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [draftBoxLeft, draftBoxTop]);

  // Commit floating Canvas Text Box cleanly when clicking outside it & outside styling controls
  useEffect(() => {
    if (!textDraft) return;
    const onOutsidePointerDown = (ev: PointerEvent) => {
      const rawTarget = ev.target;
      const target =
        rawTarget instanceof Element
          ? rawTarget
          : rawTarget instanceof Node
            ? rawTarget.parentElement
            : null;
      if (!target) return;
      if (
        target === inkCanvasRef.current ||
        target.closest('[data-testid="canvas-text-box"]') ||
        target.closest('[data-testid="whiteboard-dock"]') ||
        target.closest('[data-testid="whiteboard-text-toolbar"]')
      ) {
        return;
      }
      handleCommitCanvasText();
    };
    document.addEventListener("pointerdown", onOutsidePointerDown);
    return () => document.removeEventListener("pointerdown", onOutsidePointerDown);
  }, [textDraft, handleCommitCanvasText]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pointerId = e.pointerId ?? 0;

    // Middle-button pan on desktop
    if (middlePanRef.current && middlePanRef.current.pointerId === pointerId) {
      e.preventDefault();
      const dx = e.clientX - middlePanRef.current.startX;
      const dy = e.clientY - middlePanRef.current.startY;
      applyViewport(
        {
          zoom: middlePanRef.current.view0.zoom,
          panX: middlePanRef.current.view0.panX + dx,
          panY: middlePanRef.current.view0.panY + dy,
        },
        false,
      );
      return;
    }

    // Two-finger pinch-to-zoom & pan on iPad/touch
    if (e.pointerType === "touch" && activeTouchesRef.current.has(pointerId)) {
      activeTouchesRef.current.set(pointerId, { clientX: e.clientX, clientY: e.clientY });
      if (pinchRef.current && activeTouchesRef.current.size >= 2) {
        e.preventDefault();
        const touches = Array.from(activeTouchesRef.current.values());
        const t1 = touches[0];
        const t2 = touches[1];
        const canvas = inkCanvasRef.current;
        if (t1 && t2 && canvas) {
          const dist = Math.max(12, Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY));
          const midPt = clientToViewportPoint(
            (t1.clientX + t2.clientX) / 2,
            (t1.clientY + t2.clientY) / 2,
          );
          const { dist0, midX0, midY0, view0 } = pinchRef.current;
          const midPt0 = clientToViewportPoint(midX0, midY0);
          const nextZoom = clampZoom(view0.zoom * (dist / dist0));
          const sheetMidX = (midPt0.x - view0.panX) / view0.zoom;
          const sheetMidY = (midPt0.y - view0.panY) / view0.zoom;
          const nextPanX = midPt.x - sheetMidX * nextZoom;
          const nextPanY = midPt.y - sheetMidY * nextZoom;
          applyViewport({ zoom: nextZoom, panX: nextPanX, panY: nextPanY }, true);
        }
        return;
      }
    }

    if (activePointerIdRef.current !== pointerId) return;
    const current = activeStrokeRef.current;
    if (!current) return;

    // If Stylus-Only mode was turned ON mid-stroke, stop tracking touch contacts cleanly
    if (activePointerTypeRef.current === "touch" && boardState.stylusOnly) {
      return;
    }

    e.preventDefault();

    const nativeEvent = e.nativeEvent as PointerEvent | undefined;
    const coalesced =
      nativeEvent && typeof nativeEvent.getCoalescedEvents === "function"
        ? nativeEvent.getCoalescedEvents()
        : null;
    const samples: ReadonlyArray<{ clientX: number; clientY: number }> =
      coalesced && coalesced.length > 0 ? coalesced : [e];

    let changed = false;
    const minDist = 1.5 / viewRef.current.zoom;
    for (const sample of samples) {
      const rawPt = getRelativePoint(sample.clientX, sample.clientY);
      if (current.tool === "pen" || current.tool === "highlighter" || current.tool === "eraser") {
        const last = current.points[current.points.length - 1];
        if (last && Math.hypot(rawPt.x - last.x, rawPt.y - last.y) < minDist) continue;
        current.points.push(rawPt);
        changed = true;
      } else {
        const origin = current.points[0];
        if (!origin) return;
        const snapped = snapEndpoint(origin, rawPt, current.tool);
        current.points = [origin, snapped];
        changed = true;
      }
    }

    if (changed) {
      scheduleRedraw();
    }
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pointerId = e.pointerId ?? 0;

    if (middlePanRef.current && middlePanRef.current.pointerId === pointerId) {
      middlePanRef.current = null;
      if (e.pointerId !== undefined) {
        safeReleasePointerCapture(inkCanvasRef.current, pointerId);
      }
      return;
    }

    if (e.pointerType === "touch") {
      activeTouchesRef.current.delete(pointerId);
      if (pinchRef.current && activeTouchesRef.current.size < 2) {
        pinchRef.current = null;
        setZoomPercent(Math.round(viewRef.current.zoom * 100));
      }
    }

    if (activePointerIdRef.current !== pointerId) return;
    const wasPen = activePointerTypeRef.current === "pen" || e.pointerType === "pen";
    const completed = activeStrokeRef.current;
    activePointerIdRef.current = null;
    activePointerTypeRef.current = null;
    activeStrokeRef.current = null;

    if (e.pointerId !== undefined) {
      safeReleasePointerCapture(inkCanvasRef.current, pointerId);
    }

    if (wasPen) {
      lastPenUpAtRef.current = Date.now();
    }

    if (!completed || completed.points.length === 0) {
      redrawCanvases();
      return;
    }

    const finalized: WhiteboardStroke = boardState.smartSmoothing
      ? { ...completed, points: refineFreehandStroke(completed.points, completed.tool) }
      : completed;

    updateActivePage((page) => ({
      ...page,
      strokes: [...page.strokes, finalized],
      updatedAt: Date.now(),
    }));
    const pageId = boardStateRef.current.activePageId;
    setRedoByPage((r) => (r[pageId]?.length ? { ...r, [pageId]: [] } : r));
  };

  // Deliberately separated from finishStroke: when switching from 1-finger touch to 2-finger pinch
  // we call releasePointerCapture(), which synchronously fires lostpointercapture on real phones/iPads.
  // Never remove contacts from activeTouchesRef or cancel pinchRef here.
  const handleLostPointerCapture = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pointerId = e.pointerId ?? 0;
    if (middlePanRef.current && middlePanRef.current.pointerId === pointerId) {
      middlePanRef.current = null;
      return;
    }
    if (activePointerIdRef.current !== pointerId || pinchRef.current) return;
    const wasPen = activePointerTypeRef.current === "pen" || e.pointerType === "pen";
    const completed = activeStrokeRef.current;
    activePointerIdRef.current = null;
    activePointerTypeRef.current = null;
    activeStrokeRef.current = null;
    if (wasPen) {
      lastPenUpAtRef.current = Date.now();
    }
    if (!completed || completed.points.length === 0) {
      redrawCanvases();
      return;
    }
    const finalized: WhiteboardStroke = boardState.smartSmoothing
      ? { ...completed, points: refineFreehandStroke(completed.points, completed.tool) }
      : completed;
    updateActivePage((page) => ({
      ...page,
      strokes: [...page.strokes, finalized],
      updatedAt: Date.now(),
    }));
    const pageId = boardStateRef.current.activePageId;
    setRedoByPage((r) => (r[pageId]?.length ? { ...r, [pageId]: [] } : r));
  };

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      playWorkspaceTick("tool");
      return;
    }
    updateActivePage((page) => ({ ...page, strokes: [], updatedAt: Date.now() }));
    const pageId = boardStateRef.current.activePageId;
    setRedoByPage((r) => (r[pageId]?.length ? { ...r, [pageId]: [] } : r));
    setConfirmClear(false);
    playWorkspaceTick("tool");
  };

  const handleExportPng = () => {
    const { width, height } = sheetSizeRef.current;
    const exportCanvas = document.createElement("canvas");
    const scale = 2;
    exportCanvas.width = Math.round(width * scale);
    exportCanvas.height = Math.round(height * scale);
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawCanvasBackground(ctx, width, height, boardState.background, isDark);

    // Always render full unzoomed active sheet strokes for crisp export independent of viewport zoom
    for (const stroke of boardState.strokes) {
      renderStroke(ctx, stroke, isDark);
    }

    try {
      const dataUrl = exportCanvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `mafateeh-whiteboard-p${activePageIndex + 1}-${new Date().toISOString().slice(0, 10)}.png`;
      link.href = dataUrl;
      link.click();
      playWorkspaceTick("export");
      setExportSuccess(true);
    } catch {
      /* Ignore canvas export restrictions in headless test environments */
    }
  };

  const activeHex = useMemo(() => resolveInkHex(colorId, isDark), [colorId, isDark]);
  const activeCanvasFont = useMemo(() => getWorkspaceFont(textPrefs.fontId), [textPrefs.fontId]);
  const previewDotSize = Number(
    (activeTool === "text"
      ? Math.min(24, Math.max(6, textPrefs.canvasFontSize * 0.55))
      : Math.min(24, Math.max(4, strokeSize * (activeTool === "highlighter" ? 1.5 : 1.15)))
    ).toFixed(1),
  );

  return (
    <div className="flex h-full min-h-0 flex-col gap-3" dir="rtl">
      {/* Upper Ribbon: Drawing Tools + Smart Smoothing + Canvas Background Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-1">
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="toolbar"
            aria-label="أدوات الرسم"
            className="flex flex-wrap items-center gap-1 rounded-2xl border border-border/75 bg-card/90 p-1 shadow-sm"
          >
            {TOOL_OPTIONS.map(({ id, label, Icon }) => {
              const active = activeTool === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  aria-label={label}
                  title={label}
                  onClick={() => {
                    activePointerIdRef.current = null;
                    activePointerTypeRef.current = null;
                    activeStrokeRef.current = null;
                    setActiveTool(id);
                    if (id !== "text") setTextDraft(null);
                    playWorkspaceTick("tool");
                  }}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden md:inline">{label}</span>
                </button>
              );
            })}
          </div>

          {/* Optional Freehand Stroke Smoothing / Straighten Toggle (zero OCR lag) */}
          <button
            type="button"
            data-testid="smart-smoothing-toggle"
            aria-label="تنعيم الخط الذكي"
            aria-pressed={boardState.smartSmoothing}
            title="تنعيم الخط واستقامة الأشكال محلياً بدون OCR ثقيل"
            onClick={() => {
              setBoardState((prev) => ({ ...prev, smartSmoothing: !prev.smartSmoothing }));
              playWorkspaceTick("tool");
            }}
            className={`inline-flex h-9 items-center gap-1.5 rounded-2xl border px-3 text-xs font-bold shadow-sm transition ${
              boardState.smartSmoothing
                ? "border-primary/50 bg-primary/15 text-primary"
                : "border-border/75 bg-card/90 text-muted-foreground hover:text-foreground"
            }`}
          >
            <Wand2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">تنعيم الخط</span>
          </button>
        </div>

        <div
          role="group"
          aria-label="خلفية السبورة"
          className="flex flex-wrap items-center gap-1 rounded-2xl border border-border/75 bg-card/90 p-1 shadow-sm"
        >
          {BACKGROUND_OPTIONS.map(({ id, label, Icon }) => {
            const active = boardState.background === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  updateActivePage((page) => ({ ...page, background: id, updatedAt: Date.now() }));
                  playWorkspaceTick("tool");
                }}
                className={`inline-flex h-8 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold transition-colors ${
                  active
                    ? "bg-secondary text-primary shadow-sm"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Multi-Page Sheets Bar + Zoom & Fit Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <div
          role="tablist"
          aria-label="أوراق السبورة"
          data-testid="whiteboard-pages-bar"
          className="flex max-w-full flex-wrap items-center gap-1 rounded-2xl border border-border/75 bg-card/90 p-1 shadow-sm"
        >
          {boardState.pages.map((page, idx) => {
            const selected = page.id === boardState.activePageId;
            return (
              <button
                key={page.id}
                type="button"
                role="tab"
                aria-selected={selected}
                data-testid={`whiteboard-page-tab-${idx + 1}`}
                onClick={() => handleSelectPage(page.id)}
                className={`inline-flex h-7 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-xs font-bold transition-colors ${
                  selected
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground"
                }`}
              >
                <span>ورقة {idx + 1}</span>
                {page.strokes.length > 0 && (
                  <span
                    aria-hidden="true"
                    className={`h-1.5 w-1.5 rounded-full ${
                      selected ? "bg-primary-foreground/85" : "bg-primary/65"
                    }`}
                  />
                )}
              </button>
            );
          })}

          <button
            type="button"
            data-testid="whiteboard-add-page"
            disabled={boardState.pages.length >= MAX_WHITEBOARD_PAGES}
            onClick={handleAddPage}
            aria-label="ورقة جديدة"
            title="إضافة ورقة جديدة"
            className="inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-xl border border-dashed border-primary/45 px-2.5 text-xs font-bold text-primary transition hover:border-primary hover:bg-primary/10 disabled:opacity-35"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>ورقة جديدة</span>
          </button>

          <button
            type="button"
            data-testid="whiteboard-duplicate-page"
            disabled={boardState.pages.length >= MAX_WHITEBOARD_PAGES}
            onClick={handleDuplicatePage}
            aria-label="نسخ الورقة الحالية"
            title="تكرار الورقة الحالية"
            className="inline-flex h-7 w-7 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted/70 hover:text-foreground disabled:opacity-35"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          {boardState.pages.length > 1 && (
            <button
              type="button"
              data-testid="whiteboard-delete-page"
              onClick={handleDeleteActivePage}
              aria-label="حذف الورقة الحالية"
              title="حذف الورقة الحالية"
              className="inline-flex h-7 w-7 items-center justify-center rounded-xl text-muted-foreground transition hover:bg-destructive/15 hover:text-destructive"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label="أدوات التكبير والتصغير"
          data-testid="whiteboard-zoom-controls"
          className="flex shrink-0 items-center gap-1 rounded-2xl border border-border/75 bg-card/90 p-1 shadow-sm"
        >
          <button
            type="button"
            data-testid="whiteboard-zoom-out"
            aria-label="تصغير السبورة"
            title="تصغير (-)"
            disabled={zoomPercent <= MIN_ZOOM * 100}
            onClick={handleZoomOut}
            className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted/70 hover:text-foreground disabled:opacity-35 sm:h-8 sm:w-8"
          >
            <ZoomOut className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="whiteboard-zoom-reset"
            aria-label="إعادة التكبير إلى 100%"
            title="إعادة التكبير إلى 100%"
            onClick={handleResetZoom}
            className="inline-flex h-9 min-w-[3.3rem] touch-manipulation items-center justify-center rounded-xl px-2 text-xs font-extrabold text-foreground tabular-nums transition hover:bg-muted/70 hover:text-primary sm:h-8"
          >
            {zoomPercent}%
          </button>

          <button
            type="button"
            data-testid="whiteboard-zoom-in"
            aria-label="تكبير السبورة"
            title="تكبير (+)"
            disabled={zoomPercent >= MAX_ZOOM * 100}
            onClick={handleZoomIn}
            className="inline-flex h-9 w-9 touch-manipulation items-center justify-center rounded-xl text-muted-foreground transition hover:bg-muted/70 hover:text-foreground disabled:opacity-35 sm:h-8 sm:w-8"
          >
            <ZoomIn className="h-4 w-4 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            data-testid="whiteboard-zoom-fit"
            aria-label="إعادة العرض"
            title="إعادة العرض وملاءمة الورقة للشاشة"
            onClick={handleFitToScreen}
            className="inline-flex h-9 touch-manipulation items-center gap-1 whitespace-nowrap rounded-xl px-2 text-[11px] font-bold text-muted-foreground transition hover:bg-muted/70 hover:text-primary sm:h-8"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>إعادة العرض</span>
          </button>
        </div>
      </div>

      {/* Whiteboard Text Tool Toolbar (visible when Text tool active or editing inline box) */}
      {(activeTool === "text" || textDraft !== null) && (
        <div
          data-testid="whiteboard-text-toolbar"
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/35 bg-card/90 px-3 py-2 text-xs shadow-sm"
        >
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <Type className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <select
                aria-label="خط نص السبورة"
                title="اختيار الخط العربي والإنجليزي للسبورة"
                value={textPrefs.fontId}
                onChange={(e) => {
                  setTextPrefs((prev) => ({
                    ...prev,
                    fontId: e.target.value as WorkspaceFontId,
                  }));
                  playWorkspaceTick("tool");
                }}
                className="rounded-xl border border-border/80 bg-background/90 px-2.5 py-1 text-xs font-bold text-foreground focus:border-primary focus:outline-none"
              >
                {WORKSPACE_FONTS.map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.label} · {font.pairing}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              aria-label="التصحيح الذكي للسبورة"
              aria-pressed={textPrefs.smartAutoCorrect}
              title="تفعيل التصحيح الذكي وتوسيع الاختصارات في أداة النص"
              onClick={() => {
                setTextPrefs((prev) => ({
                  ...prev,
                  smartAutoCorrect: !prev.smartAutoCorrect,
                }));
                playWorkspaceTick("tool");
              }}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-bold transition ${
                textPrefs.smartAutoCorrect
                  ? "border-primary/50 bg-primary/15 text-primary shadow-sm"
                  : "border-border/75 bg-background/70 text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>تصحيح ذكي</span>
            </button>
          </div>

          <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
            اضغط على السبورة للكتابة ({textPrefs.canvasFontSize}px) · Enter للإدراج
          </span>
        </div>
      )}

      {boardState.smartSmoothing && activeTool !== "text" && (
        <p className="px-1 text-[11px] font-medium text-primary/85">
          وضع تنعيم الخط مفعّل: يحسّن استقامة الخطوط وانسيابية المنحنيات محلياً دون تأخير OCR.
        </p>
      )}

      {/* Canvas Viewport with Floating Text Box + Frosted Dock */}
      <div
        ref={stageRef}
        data-testid="whiteboard-viewport"
        className="studio-squircle relative min-h-[21rem] flex-1 touch-none overflow-hidden overscroll-none border border-border/80 shadow-inner sm:min-h-[26rem]"
      >
        <canvas
          ref={bgCanvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full"
        />
        <canvas
          ref={inkCanvasRef}
          data-testid="whiteboard-canvas"
          aria-label="مساحة الرسم التفاعلية"
          onMouseDown={(e) => {
            if (activeTool === "text") e.preventDefault();
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => {
            finishStroke(e);
            if (activeTool === "text" && textDraftRef.current) {
              textAreaRef.current?.focus({ preventScroll: true });
            }
          }}
          onPointerCancel={finishStroke}
          onLostPointerCapture={handleLostPointerCapture}
          onClick={() => {
            if (activeTool === "text" && textDraftRef.current) {
              textAreaRef.current?.focus({ preventScroll: true });
            }
          }}
          className={`whiteboard-canvas-surface absolute inset-0 z-10 block h-full w-full touch-none select-none ${
            activeTool === "text" ? "cursor-text" : "cursor-crosshair"
          }`}
        />

        {textDraft && (
          <div
            data-testid="canvas-text-box"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => {
              e.stopPropagation();
              const target = e.target as Element | null;
              if (target && target !== textAreaRef.current && !target.closest("button")) {
                e.preventDefault();
              }
            }}
            onPointerUp={(e) => {
              const target = e.target as Element | null;
              if (!target?.closest("button")) {
                textAreaRef.current?.focus({ preventScroll: true });
              }
            }}
            onClick={(e) => {
              const target = e.target as Element | null;
              if (!target?.closest("button")) {
                textAreaRef.current?.focus({ preventScroll: true });
              }
            }}
            className="studio-glass absolute z-30 flex touch-auto flex-col gap-2 rounded-2xl border border-primary/50 p-2.5 shadow-glow backdrop-blur-xl"
            style={{
              left: `${textDraft.boxLeft}px`,
              top: `${textDraft.boxTop}px`,
              width: `${textDraft.boxWidth}px`,
            }}
          >
            <div className="flex items-center justify-between gap-1.5 text-[11px] font-bold text-muted-foreground">
              <span className="truncate">{activeCanvasFont.label}</span>
              <button
                type="button"
                aria-label="إلغاء إدراج النص"
                onClick={() => setTextDraft(null)}
                className="grid h-6 w-6 shrink-0 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <textarea
              ref={textAreaRef}
              autoFocus
              rows={2}
              dir="auto"
              spellCheck={textPrefs.smartAutoCorrect}
              autoCorrect={textPrefs.smartAutoCorrect ? "on" : "off"}
              autoCapitalize={textPrefs.smartAutoCorrect ? "sentences" : "off"}
              aria-label="نص على السبورة"
              placeholder="اكتب بالعربية أو الإنجليزية..."
              value={textDraft.value}
              maxLength={600}
              style={{
                fontFamily: activeCanvasFont.cssFamily,
                fontSize: `${textPrefs.canvasFontSize}px`,
                color: activeHex,
              }}
              onCompositionStart={() => {
                textComposingRef.current = true;
              }}
              onCompositionEnd={() => {
                textComposingRef.current = false;
              }}
              onChange={(e) => handleCanvasTextChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !textComposingRef.current) {
                  e.preventDefault();
                  handleCommitCanvasText();
                } else if (e.key === "Escape") {
                  e.preventDefault();
                  setTextDraft(null);
                }
              }}
              className="w-full resize-none rounded-xl border border-border/70 bg-background/75 px-2.5 py-1.5 font-bold leading-snug placeholder:text-sm placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none"
            />

            {textDraft.undoValue !== null && (
              <div className="flex items-center justify-between gap-1.5 rounded-lg bg-primary/10 px-2 py-1 text-[11px]">
                <span className="truncate font-medium text-foreground">{textDraft.undoReason}</span>
                <button
                  type="button"
                  onClick={handleUndoCanvasAutoCorrect}
                  className="inline-flex shrink-0 items-center gap-1 rounded bg-card px-1.5 py-0.5 font-bold text-primary shadow-sm"
                >
                  <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                  <span>تراجع عن التصحيح</span>
                </button>
              </div>
            )}

            <div className="flex items-center justify-between gap-1.5">
              <span className="text-[10px] text-muted-foreground">Shift+Enter لسطر جديد</span>
              <button
                type="button"
                onClick={handleCommitCanvasText}
                className="btn-brand !rounded-lg !px-2.5 !py-1 text-[11px]"
              >
                إدراج على السبورة
              </button>
            </div>
          </div>
        )}

        {/* Floating Frosted Glass Dock */}
        <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex justify-center">
          <div
            data-testid="whiteboard-dock"
            className="studio-glass pointer-events-auto flex max-w-full touch-manipulation flex-wrap items-center justify-center gap-2 rounded-3xl border border-border/85 px-3 py-2 shadow-glow sm:gap-3 sm:px-4"
          >
            {/* Undo / Redo + Quick Text Tool */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="تراجع"
                title="تراجع"
                disabled={boardState.strokes.length === 0}
                onClick={handleUndo}
                className="soft-diamond-utility h-9 w-9 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35"
              >
                <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
                  <span className="soft-diamond-icon -rotate-45">
                    <Undo2 className="h-3.5 w-3.5" />
                  </span>
                </span>
              </button>
              <button
                type="button"
                aria-label="إعادة"
                title="إعادة"
                disabled={activeRedoStack.length === 0}
                onClick={handleRedo}
                className="soft-diamond-utility h-9 w-9 text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-35"
              >
                <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
                  <span className="soft-diamond-icon -rotate-45">
                    <Redo2 className="h-3.5 w-3.5" />
                  </span>
                </span>
              </button>
              <button
                type="button"
                data-testid="dock-text-tool"
                aria-label="أداة النص على السبورة"
                aria-pressed={activeTool === "text"}
                title="نص"
                onClick={() => {
                  activePointerIdRef.current = null;
                  activePointerTypeRef.current = null;
                  activeStrokeRef.current = null;
                  const next = activeTool === "text" ? "pen" : "text";
                  setActiveTool(next);
                  if (next !== "text") setTextDraft(null);
                  playWorkspaceTick("tool");
                }}
                className="soft-diamond-utility h-9 w-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={`soft-diamond rotate-45 h-[72%] w-[72%] ${
                    activeTool === "text"
                      ? "soft-diamond-brand"
                      : "soft-diamond-glass text-foreground"
                  }`}
                >
                  <span className="soft-diamond-icon -rotate-45">
                    <Type className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </span>
              </button>
            </div>

            <span aria-hidden="true" className="h-5 w-px bg-border/80" />

            {/* Size Slider (Stroke size or Canvas Font size) with Live Preview */}
            <div className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="soft-diamond-slot relative inline-grid h-8 w-8 shrink-0 place-items-center"
              >
                <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
                  <span className="soft-diamond-icon -rotate-45">
                    <span
                      data-testid="brush-preview-dot"
                      className="block rounded-full transition-all duration-150"
                      style={{
                        width: `${previewDotSize}px`,
                        height: `${previewDotSize}px`,
                        backgroundColor: activeTool === "eraser" ? "transparent" : activeHex,
                        border:
                          activeTool === "eraser"
                            ? "1.5px dashed currentColor"
                            : "1px solid transparent",
                        opacity: activeTool === "highlighter" ? 0.55 : 1,
                      }}
                    />
                  </span>
                </span>
              </span>
              <input
                type="range"
                min={activeTool === "text" ? 14 : 2}
                max={activeTool === "text" ? 44 : 16}
                step={1}
                value={activeTool === "text" ? textPrefs.canvasFontSize : strokeSize}
                aria-label="حجم القلم"
                title={activeTool === "text" ? "حجم الخط" : "حجم القلم"}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (activeTool === "text") {
                    setTextPrefs((prev) => ({
                      ...prev,
                      canvasFontSize: clampCanvasFontSize(val),
                    }));
                  } else {
                    setStrokeSize(val);
                  }
                }}
                className="h-1.5 w-20 cursor-pointer accent-primary sm:w-24"
              />
            </div>

            <span aria-hidden="true" className="h-5 w-px bg-border/80" />

            {/* 5 Curated Winter Ink Colors (applies to Ink & Canvas Text) */}
            <div role="group" aria-label="ألوان الحبر" className="flex items-center gap-1.5">
              {WINTER_INK_COLORS.map((c) => {
                const selected = colorId === c.id && activeTool !== "eraser";
                const swatchColor = isDark ? c.darkHex : c.lightHex;
                return (
                  <button
                    key={c.id}
                    type="button"
                    aria-label={c.label}
                    aria-pressed={selected}
                    title={c.label}
                    onClick={() => {
                      setColorId(c.id);
                      if (activeTool === "eraser") setActiveTool("pen");
                      playWorkspaceTick("tool");
                    }}
                    className={`h-6 w-6 rounded-full transition-transform hover:scale-110 ${
                      selected
                        ? "ring-2 ring-primary ring-offset-2 ring-offset-card scale-105"
                        : "ring-1 ring-black/15 dark:ring-white/20"
                    }`}
                    style={{ backgroundColor: swatchColor }}
                  />
                );
              })}
            </div>

            <span aria-hidden="true" className="h-5 w-px bg-border/80" />

            {/* Stylus-Only / Palm Rejection + Clear + Export PNG */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="palm-rejection-toggle"
                aria-label="رفض راحة اليد / القلم فقط"
                title="رفض راحة اليد / القلم فقط"
                aria-pressed={boardState.stylusOnly}
                onClick={() => {
                  activePointerIdRef.current = null;
                  activePointerTypeRef.current = null;
                  activeStrokeRef.current = null;
                  lastPenUpAtRef.current = 0;
                  setBoardState((prev) => ({ ...prev, stylusOnly: !prev.stylusOnly }));
                  playWorkspaceTick("tool");
                }}
                className="soft-diamond-utility h-9 w-9 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span
                  className={`soft-diamond rotate-45 h-[72%] w-[72%] ${
                    boardState.stylusOnly
                      ? "soft-diamond-primary-soft border-primary/60 shadow-glow"
                      : "soft-diamond-muted text-muted-foreground"
                  }`}
                >
                  <span className="soft-diamond-icon -rotate-45">
                    <Hand className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </span>
                {boardState.stylusOnly ? (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-0.5 -right-0.5 h-2 w-2 rounded-full bg-primary ring-2 ring-card"
                  />
                ) : null}
              </button>

              <button
                type="button"
                disabled={boardState.strokes.length === 0 && !confirmClear}
                onClick={handleClearClick}
                className={`inline-flex h-8 items-center gap-1 rounded-xl px-2.5 text-xs font-bold transition disabled:opacity-35 ${
                  confirmClear
                    ? "bg-destructive text-destructive-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-muted hover:text-destructive"
                }`}
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{confirmClear ? "تأكيد المسح؟" : "مسح"}</span>
              </button>

              <button
                type="button"
                onClick={handleExportPng}
                className="btn-brand !rounded-xl !px-3 !py-1.5 text-xs whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{exportSuccess ? "تم الحفظ PNG" : "تصدير PNG"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
