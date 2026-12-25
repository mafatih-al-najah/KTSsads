import { isValidWorkspaceFontId, type WorkspaceFontId } from "@/lib/study-workspace-text";

export type CanvasBackgroundPreset = "blank" | "grid" | "dots" | "lined";

export type DrawingTool =
  "pen" | "highlighter" | "eraser" | "line" | "arrow" | "rect" | "circle" | "text";

export type InkColorId = "midnight" | "slate" | "cyan" | "crimson" | "emerald";

export interface InkColorOption {
  id: InkColorId;
  label: string;
  lightHex: string;
  darkHex: string;
}

export const WINTER_INK_COLORS: readonly InkColorOption[] = [
  { id: "midnight", label: "كحلي ليلي", lightHex: "#0B1B36", darkHex: "#EEF5FF" },
  { id: "slate", label: "أزرق أردوازي", lightHex: "#1E56B6", darkHex: "#60A5FA" },
  { id: "cyan", label: "سماوي جليدي", lightHex: "#0284C7", darkHex: "#38BDF8" },
  { id: "crimson", label: "قرمزي دافئ", lightHex: "#DC2626", darkHex: "#FB7185" },
  { id: "emerald", label: "زمردي هادئ", lightHex: "#059669", darkHex: "#34D399" },
];

export interface StrokePoint {
  x: number;
  y: number;
  t?: number;
}

export interface WhiteboardStroke {
  id: string;
  tool: DrawingTool;
  colorId: InkColorId;
  size: number;
  points: StrokePoint[];
  text?: string;
  fontId?: WorkspaceFontId;
}

export interface WhiteboardPage {
  id: string;
  background: CanvasBackgroundPreset;
  strokes: WhiteboardStroke[];
  updatedAt: number;
}

export interface WhiteboardState {
  background: CanvasBackgroundPreset;
  strokes: WhiteboardStroke[];
  stylusOnly: boolean;
  smartSmoothing: boolean;
  pages: WhiteboardPage[];
  activePageId: string;
}

export type SubjectTagId =
  "general" | "physics" | "chemistry" | "biology" | "math" | "arabic" | "english" | "other";

export interface SubjectTagOption {
  id: SubjectTagId;
  label: string;
  dotColor: string;
}

export const NOTE_SUBJECT_TAGS: readonly SubjectTagOption[] = [
  { id: "general", label: "عام", dotColor: "#64748B" },
  { id: "physics", label: "الفيزياء", dotColor: "#0284C7" },
  { id: "chemistry", label: "الكيمياء", dotColor: "#059669" },
  { id: "biology", label: "الأحياء", dotColor: "#16A34A" },
  { id: "math", label: "الرياضيات", dotColor: "#1E56B6" },
  { id: "arabic", label: "العربي", dotColor: "#D97706" },
  { id: "english", label: "الإنكليزي", dotColor: "#7C3AED" },
  { id: "other", label: "ملخص", dotColor: "#E11D48" },
];

export interface StudyNote {
  id: string;
  title: string;
  body: string;
  subject: SubjectTagId;
  pinned: boolean;
  updatedAt: number;
}

const WHITEBOARD_STORAGE_KEY = "kts_whiteboard_v1";
const NOTES_STORAGE_KEY = "kts_notes_v1";
export const MAX_WHITEBOARD_PAGES = 12;
const MAX_STORED_STROKES = 400;
const MAX_TOTAL_STORED_STROKES = 1200;
const MAX_STORED_NOTES = 80;

const VALID_BACKGROUNDS = new Set<CanvasBackgroundPreset>(["blank", "grid", "dots", "lined"]);
const VALID_TOOLS = new Set<DrawingTool>([
  "pen",
  "highlighter",
  "eraser",
  "line",
  "arrow",
  "rect",
  "circle",
  "text",
]);
const VALID_COLORS = new Set<InkColorId>(["midnight", "slate", "cyan", "crimson", "emerald"]);
const VALID_SUBJECTS = new Set<SubjectTagId>(NOTE_SUBJECT_TAGS.map((t) => t.id));

export function createWorkspaceId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function resolveInkHex(colorId: InkColorId, isDark: boolean): string {
  const found = WINTER_INK_COLORS.find((c) => c.id === colorId) ?? WINTER_INK_COLORS[0];
  if (!found) return isDark ? "#EEF5FF" : "#0B1B36";
  return isDark ? found.darkHex : found.lightHex;
}

export function createWhiteboardPage(
  background: CanvasBackgroundPreset = "grid",
  strokes: WhiteboardStroke[] = [],
): WhiteboardPage {
  return {
    id: createWorkspaceId("page"),
    background: VALID_BACKGROUNDS.has(background) ? background : "grid",
    strokes: strokes.slice(-MAX_STORED_STROKES),
    updatedAt: Date.now(),
  };
}

function sanitizeStrokes(rawStrokes: unknown): WhiteboardStroke[] {
  if (!Array.isArray(rawStrokes)) return [];
  const strokes: WhiteboardStroke[] = [];

  for (const item of rawStrokes) {
    if (!item || typeof item !== "object") continue;
    const s = item as Partial<WhiteboardStroke>;
    if (!VALID_TOOLS.has(s.tool as DrawingTool)) continue;
    if (!VALID_COLORS.has(s.colorId as InkColorId)) continue;
    if (typeof s.size !== "number" || !Number.isFinite(s.size)) continue;
    if (!Array.isArray(s.points) || s.points.length === 0) continue;

    const points: StrokePoint[] = [];
    for (const pt of s.points) {
      if (
        pt &&
        typeof pt === "object" &&
        typeof pt.x === "number" &&
        typeof pt.y === "number" &&
        Number.isFinite(pt.x) &&
        Number.isFinite(pt.y)
      ) {
        points.push(
          typeof pt.t === "number" && Number.isFinite(pt.t)
            ? { x: pt.x, y: pt.y, t: pt.t }
            : { x: pt.x, y: pt.y },
        );
      }
    }
    if (!points.length) continue;

    if (s.tool === "text") {
      const cleanText = typeof s.text === "string" ? s.text.slice(0, 600) : "";
      if (!cleanText.trim()) continue;
      strokes.push({
        id: typeof s.id === "string" && s.id ? s.id : createWorkspaceId("txt"),
        tool: "text",
        colorId: s.colorId as InkColorId,
        size: Math.min(48, Math.max(12, s.size)),
        points,
        text: cleanText,
        fontId: isValidWorkspaceFontId(s.fontId) ? s.fontId : "cairo-inter",
      });
      continue;
    }

    strokes.push({
      id: typeof s.id === "string" && s.id ? s.id : createWorkspaceId("s"),
      tool: s.tool as DrawingTool,
      colorId: s.colorId as InkColorId,
      size: Math.min(24, Math.max(1, s.size)),
      points,
    });
  }

  return strokes.slice(-MAX_STORED_STROKES);
}

export function syncActiveWhiteboardPage(state: WhiteboardState): WhiteboardState {
  const safePages =
    state.pages.length > 0
      ? state.pages.slice(0, MAX_WHITEBOARD_PAGES)
      : [createWhiteboardPage(state.background, state.strokes)];
  const activePage = safePages.find((p) => p.id === state.activePageId) ?? safePages[0]!;
  return {
    ...state,
    pages: safePages,
    activePageId: activePage.id,
    background: activePage.background,
    strokes: activePage.strokes,
  };
}

function createFallbackWhiteboardState(): WhiteboardState {
  const initialPage = createWhiteboardPage("grid", []);
  return {
    background: initialPage.background,
    strokes: initialPage.strokes,
    stylusOnly: false,
    smartSmoothing: false,
    pages: [initialPage],
    activePageId: initialPage.id,
  };
}

export function readWhiteboardState(): WhiteboardState {
  if (typeof window === "undefined") {
    return createFallbackWhiteboardState();
  }
  try {
    const raw = window.localStorage.getItem(WHITEBOARD_STORAGE_KEY);
    if (!raw) return createFallbackWhiteboardState();
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return createFallbackWhiteboardState();
    }
    const obj = parsed as {
      background?: unknown;
      strokes?: unknown;
      stylusOnly?: unknown;
      smartSmoothing?: unknown;
      pages?: unknown;
      activePageId?: unknown;
    };
    const stylusOnly = typeof obj.stylusOnly === "boolean" ? obj.stylusOnly : false;
    const smartSmoothing = typeof obj.smartSmoothing === "boolean" ? obj.smartSmoothing : false;

    if (Array.isArray(obj.pages) && obj.pages.length > 0) {
      const pages: WhiteboardPage[] = [];
      const seenIds = new Set<string>();
      for (const rawPage of obj.pages) {
        if (!rawPage || typeof rawPage !== "object") continue;
        const p = rawPage as {
          id?: unknown;
          background?: unknown;
          strokes?: unknown;
          updatedAt?: unknown;
        };
        const candidateId =
          typeof p.id === "string" && p.id.trim() && !seenIds.has(p.id.trim())
            ? p.id.trim().slice(0, 64)
            : createWorkspaceId("page");
        seenIds.add(candidateId);
        const bg = VALID_BACKGROUNDS.has(p.background as CanvasBackgroundPreset)
          ? (p.background as CanvasBackgroundPreset)
          : "grid";
        pages.push({
          id: candidateId,
          background: bg,
          strokes: sanitizeStrokes(p.strokes),
          updatedAt:
            typeof p.updatedAt === "number" && Number.isFinite(p.updatedAt)
              ? p.updatedAt
              : Date.now(),
        });
        if (pages.length >= MAX_WHITEBOARD_PAGES) break;
      }

      if (pages.length > 0) {
        const activePageId =
          typeof obj.activePageId === "string" && pages.some((p) => p.id === obj.activePageId)
            ? obj.activePageId
            : pages[0]!.id;
        return syncActiveWhiteboardPage({
          background: pages[0]!.background,
          strokes: pages[0]!.strokes,
          stylusOnly,
          smartSmoothing,
          pages,
          activePageId,
        });
      }
    }

    // Legacy single-page migration
    const legacyBg = VALID_BACKGROUNDS.has(obj.background as CanvasBackgroundPreset)
      ? (obj.background as CanvasBackgroundPreset)
      : "grid";
    const legacyStrokes = sanitizeStrokes(obj.strokes);
    const migratedPage = createWhiteboardPage(legacyBg, legacyStrokes);
    return {
      background: migratedPage.background,
      strokes: migratedPage.strokes,
      stylusOnly,
      smartSmoothing,
      pages: [migratedPage],
      activePageId: migratedPage.id,
    };
  } catch {
    return createFallbackWhiteboardState();
  }
}

export function saveWhiteboardState(state: WhiteboardState): void {
  if (typeof window === "undefined") return;
  const synced = syncActiveWhiteboardPage(state);
  let pages: WhiteboardPage[] = synced.pages.map((p) => ({
    id: p.id,
    background: p.background,
    strokes: p.strokes.slice(-MAX_STORED_STROKES),
    updatedAt: p.updatedAt,
  }));

  // Enforce global stroke budget across all sheets by trimming oldest inactive strokes first
  let totalStrokes = pages.reduce((sum, p) => sum + p.strokes.length, 0);
  if (totalStrokes > MAX_TOTAL_STORED_STROKES) {
    for (let i = 0; i < pages.length && totalStrokes > MAX_TOTAL_STORED_STROKES; i += 1) {
      const page = pages[i];
      if (!page || page.id === synced.activePageId || page.strokes.length === 0) continue;
      const excess = totalStrokes - MAX_TOTAL_STORED_STROKES;
      const drop = Math.min(page.strokes.length, excess);
      pages[i] = { ...page, strokes: page.strokes.slice(drop) };
      totalStrokes -= drop;
    }
  }

  const meta = {
    stylusOnly: Boolean(synced.stylusOnly),
    smartSmoothing: Boolean(synced.smartSmoothing),
    activePageId: synced.activePageId,
  };

  // Persist compact multi-page format without duplicating active strokes at root
  while (true) {
    try {
      window.localStorage.setItem(WHITEBOARD_STORAGE_KEY, JSON.stringify({ ...meta, pages }));
      return;
    } catch {
      // Quota tight: prune oldest strokes from inactive pages first, then active page
      let pruned = false;
      for (let i = 0; i < pages.length; i += 1) {
        const page = pages[i];
        if (!page || page.id === synced.activePageId || page.strokes.length === 0) continue;
        const drop = Math.max(1, Math.ceil(page.strokes.length * 0.25));
        pages = pages.map((p, idx) => (idx === i ? { ...p, strokes: p.strokes.slice(drop) } : p));
        pruned = true;
        break;
      }
      if (!pruned) {
        const activeIdx = pages.findIndex((p) => p.id === synced.activePageId);
        const activePage = activeIdx >= 0 ? pages[activeIdx] : undefined;
        if (!activePage || activePage.strokes.length === 0) return;
        const drop = Math.max(1, Math.ceil(activePage.strokes.length * 0.25));
        pages = pages.map((p, idx) =>
          idx === activeIdx ? { ...p, strokes: p.strokes.slice(drop) } : p,
        );
      }
    }
  }
}

export function readStudyNotes(): StudyNote[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const notes: StudyNote[] = [];

    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const n = item as Partial<StudyNote>;
      const title = typeof n.title === "string" ? n.title.slice(0, 120) : "";
      const body = typeof n.body === "string" ? n.body.slice(0, 8000) : "";
      const subject = VALID_SUBJECTS.has(n.subject as SubjectTagId)
        ? (n.subject as SubjectTagId)
        : "general";
      notes.push({
        id: typeof n.id === "string" && n.id ? n.id : createWorkspaceId("note"),
        title,
        body,
        subject,
        pinned: Boolean(n.pinned),
        updatedAt:
          typeof n.updatedAt === "number" && Number.isFinite(n.updatedAt)
            ? n.updatedAt
            : Date.now(),
      });
    }
    return sortStudyNotes(notes.slice(0, MAX_STORED_NOTES));
  } catch {
    return [];
  }
}

export function saveStudyNotes(notes: StudyNote[]): void {
  if (typeof window === "undefined") return;
  let trimmed = notes.slice(0, MAX_STORED_NOTES);
  while (true) {
    try {
      window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(trimmed));
      return;
    } catch {
      if (trimmed.length === 0) return;
      trimmed = trimmed.slice(
        0,
        Math.max(0, trimmed.length - Math.max(1, Math.ceil(trimmed.length * 0.2))),
      );
    }
  }
}

export function sortStudyNotes(notes: readonly StudyNote[]): StudyNote[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt - a.updatedAt;
  });
}

export function countWordsAndChars(title: string, body: string): { words: number; chars: number } {
  const combined = `${title} ${body}`.trim();
  const chars = body.length + title.length;
  if (!combined) return { words: 0, chars: 0 };
  const words = combined.split(/\s+/).filter(Boolean).length;
  return { words, chars };
}
