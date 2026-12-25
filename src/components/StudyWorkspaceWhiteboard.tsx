import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowUpRight,
  Circle,
  Download,
  Eraser,
  Grid3X3,
  Grip,
  Hand,
  Highlighter,
  Minus,
  PenTool,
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
} from "lucide-react";
import { playWorkspaceTick } from "@/lib/action-sound";
import {
  createWorkspaceId,
  readWhiteboardState,
  resolveInkHex,
  saveWhiteboardState,
  WINTER_INK_COLORS,
  type CanvasBackgroundPreset,
  type DrawingTool,
  type InkColorId,
  type StrokePoint,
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
  const [redoStack, setRedoStack] = useState<WhiteboardStroke[]>([]);
  const [activeTool, setActiveTool] = useState<DrawingTool>("pen");
  const [colorId, setColorId] = useState<InkColorId>("midnight");
  const [strokeSize, setStrokeSize] = useState<number>(4);
  const [confirmClear, setConfirmClear] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => isDarkThemeActive());
  const [textPrefs, setTextPrefs] = useState<WorkspaceTextPrefs>(() => readWorkspaceTextPrefs());
  const [textDraft, setTextDraft] = useState<CanvasTextDraft | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inkCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageSizeRef = useRef<{ width: number; height: number }>({ width: 800, height: 460 });
  const activeStrokeRef = useRef<WhiteboardStroke | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const activePointerTypeRef = useRef<string | null>(null);
  const lastPenUpAtRef = useRef<number>(0);
  const activeToolRef = useRef<DrawingTool>(activeTool);
  activeToolRef.current = activeTool;
  const textComposingRef = useRef(false);
  const textAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const textDraftRef = useRef<CanvasTextDraft | null>(null);
  textDraftRef.current = textDraft;

  // Prevent iPadOS Safari from stealing finger / Apple Pencil drags for modal scrolling,
  // rubber-banding, text-selection loupes, or callouts on the drawing canvas itself.
  useEffect(() => {
    const canvas = inkCanvasRef.current;
    if (!canvas) return;

    const onTouchStart = (ev: TouchEvent) => {
      if (activeToolRef.current !== "text") {
        ev.preventDefault();
      }
    };
    const onTouchMove = (ev: TouchEvent) => {
      ev.preventDefault();
    };

    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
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
      const { width, height } = stageSizeRef.current;
      const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2.5) : 1;

      const bgCanvas = bgCanvasRef.current;
      if (bgCanvas) {
        const bgCtx = bgCanvas.getContext("2d");
        if (bgCtx) {
          bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawCanvasBackground(bgCtx, width, height, boardState.background, isDark);
        }
      }

      const inkCanvas = inkCanvasRef.current;
      if (inkCanvas) {
        const inkCtx = inkCanvas.getContext("2d");
        if (inkCtx) {
          inkCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          inkCtx.clearRect(0, 0, width, height);
          for (const stroke of boardState.strokes) {
            renderStroke(inkCtx, stroke, isDark);
          }
          if (includePreviewStroke) {
            renderStroke(inkCtx, includePreviewStroke, isDark);
          }
        }
      }
    },
    [boardState.background, boardState.strokes, isDark],
  );

  // Measure high-DPI canvas on mount & resize
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const syncDimensions = () => {
      const rect = stage.getBoundingClientRect();
      const w = Math.max(280, Math.round(rect.width));
      const h = Math.max(280, Math.round(rect.height));
      const dpr = typeof window !== "undefined" ? Math.min(window.devicePixelRatio || 1, 2.5) : 1;
      stageSizeRef.current = { width: w, height: h };

      for (const canvas of [bgCanvasRef.current, inkCanvasRef.current]) {
        if (!canvas) continue;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      redrawCanvases(activeStrokeRef.current);
    };

    syncDimensions();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", syncDimensions);
      return () => window.removeEventListener("resize", syncDimensions);
    }

    const observer = new ResizeObserver(syncDimensions);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [redrawCanvases]);

  useEffect(() => {
    redrawCanvases(activeStrokeRef.current);
  }, [redrawCanvases]);

  const handleUndo = useCallback(() => {
    setBoardState((prev) => {
      const last = prev.strokes[prev.strokes.length - 1];
      if (!last) return prev;
      setRedoStack((r) => [...r, last]);
      return { ...prev, strokes: prev.strokes.slice(0, -1) };
    });
    playWorkspaceTick("tool");
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prevRedo) => {
      const nextStroke = prevRedo[prevRedo.length - 1];
      if (!nextStroke) return prevRedo;
      setBoardState((prevBoard) => ({
        ...prevBoard,
        strokes: [...prevBoard.strokes, nextStroke],
      }));
      return prevRedo.slice(0, -1);
    });
    playWorkspaceTick("tool");
  }, []);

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
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleUndo, handleRedo]);

  const getRelativePoint = (clientX: number, clientY: number): StrokePoint => {
    const canvas = inkCanvasRef.current;
    if (!canvas) return { x: 0, y: 0, t: Date.now() };
    const rect = canvas.getBoundingClientRect();
    const safeX = Number.isFinite(clientX) ? clientX - rect.left : 0;
    const safeY = Number.isFinite(clientY) ? clientY - rect.top : 0;
    return {
      x: safeX,
      y: safeY,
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
    const anchorX =
      dir === "rtl" ? currentDraft.boxLeft + currentDraft.boxWidth - 12 : currentDraft.boxLeft + 12;
    const textStroke: WhiteboardStroke = {
      id: createWorkspaceId("txt"),
      tool: "text",
      colorId,
      size: clampCanvasFontSize(textPrefs.canvasFontSize),
      points: [{ x: anchorX, y: currentDraft.anchorY, t: Date.now() }],
      text: clean,
      fontId: textPrefs.fontId,
    };
    setBoardState((prev) => ({
      ...prev,
      strokes: [...prev.strokes, textStroke],
    }));
    setRedoStack([]);
    playWorkspaceTick("tool");
  }, [colorId, textPrefs.canvasFontSize, textPrefs.fontId]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pointerType = e.pointerType || "mouse";
    if (pointerType === "mouse" && typeof e.button === "number" && e.button !== 0) return;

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
      const { width, height } = stageSizeRef.current;
      const boxWidth = Math.min(280, Math.max(205, width - 24));
      const boxLeft = Math.max(12, Math.min(width - boxWidth - 12, pt.x - boxWidth / 2));
      const boxTop = Math.max(12, Math.min(Math.max(12, height - 190), pt.y - 16));
      setTextDraft({
        boxLeft,
        boxTop,
        boxWidth,
        anchorY: boxTop + 10,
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
        const canvas = inkCanvasRef.current;
        if (canvas && typeof canvas.releasePointerCapture === "function") {
          try {
            if (
              typeof canvas.hasPointerCapture !== "function" ||
              canvas.hasPointerCapture(activePointerIdRef.current)
            ) {
              canvas.releasePointerCapture(activePointerIdRef.current);
            }
          } catch {
            /* Ignore synthetic test pointer capture failures */
          }
        }
        activePointerIdRef.current = null;
        activePointerTypeRef.current = null;
        activeStrokeRef.current = null;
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

    const pointerId = e.pointerId ?? 0;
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
    for (const sample of samples) {
      const rawPt = getRelativePoint(sample.clientX, sample.clientY);
      if (current.tool === "pen" || current.tool === "highlighter" || current.tool === "eraser") {
        const last = current.points[current.points.length - 1];
        if (last && Math.hypot(rawPt.x - last.x, rawPt.y - last.y) < 1.5) continue;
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
      redrawCanvases(current);
    }
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pointerId = e.pointerId ?? 0;
    if (activePointerIdRef.current !== pointerId) return;
    const wasPen = activePointerTypeRef.current === "pen" || e.pointerType === "pen";
    const completed = activeStrokeRef.current;
    activePointerIdRef.current = null;
    activePointerTypeRef.current = null;
    activeStrokeRef.current = null;

    const canvas = inkCanvasRef.current;
    if (canvas && typeof canvas.releasePointerCapture === "function" && e.pointerId !== undefined) {
      try {
        if (typeof canvas.hasPointerCapture !== "function" || canvas.hasPointerCapture(pointerId)) {
          canvas.releasePointerCapture(pointerId);
        }
      } catch {
        /* Ignore synthetic test / already-released capture errors */
      }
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

    setBoardState((prev) => ({
      ...prev,
      strokes: [...prev.strokes, finalized],
    }));
    setRedoStack([]);
  };

  const handleClearClick = () => {
    if (!confirmClear) {
      setConfirmClear(true);
      playWorkspaceTick("tool");
      return;
    }
    setBoardState((prev) => ({ ...prev, strokes: [] }));
    setRedoStack([]);
    setConfirmClear(false);
    playWorkspaceTick("tool");
  };

  const handleExportPng = () => {
    const { width, height } = stageSizeRef.current;
    const exportCanvas = document.createElement("canvas");
    const scale = 2;
    exportCanvas.width = Math.round(width * scale);
    exportCanvas.height = Math.round(height * scale);
    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawCanvasBackground(ctx, width, height, boardState.background, isDark);

    if (inkCanvasRef.current && inkCanvasRef.current.width > 0) {
      ctx.drawImage(inkCanvasRef.current, 0, 0, width, height);
    } else {
      for (const stroke of boardState.strokes) {
        renderStroke(ctx, stroke, isDark);
      }
    }

    try {
      const dataUrl = exportCanvas.toDataURL("image/png");
      const link = document.createElement("a");
      link.download = `mafateeh-whiteboard-${new Date().toISOString().slice(0, 10)}.png`;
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
                  setBoardState((prev) => ({ ...prev, background: id }));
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
        className="studio-squircle relative min-h-[21rem] flex-1 overflow-hidden border border-border/80 shadow-inner sm:min-h-[26rem]"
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
          onLostPointerCapture={finishStroke}
          onClick={() => {
            if (activeTool === "text" && textDraftRef.current) {
              textAreaRef.current?.focus({ preventScroll: true });
            }
          }}
          className={`whiteboard-canvas-surface relative z-10 block h-full w-full touch-none select-none ${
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
            className="studio-glass absolute z-30 flex flex-col gap-2 rounded-2xl border border-primary/50 p-2.5 shadow-glow backdrop-blur-xl"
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
            className="studio-glass pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-3xl border border-border/85 px-3 py-2 shadow-glow sm:gap-3 sm:px-4"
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
                disabled={redoStack.length === 0}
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
