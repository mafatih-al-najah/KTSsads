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

export interface WhiteboardState {
  background: CanvasBackgroundPreset;
  strokes: WhiteboardStroke[];
  stylusOnly: boolean;
  smartSmoothing: boolean;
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
const MAX_STORED_STROKES = 400;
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

export function readWhiteboardState(): WhiteboardState {
  const fallback: WhiteboardState = {
    background: "grid",
    strokes: [],
    stylusOnly: false,
    smartSmoothing: false,
  };
  if (typeof window === "undefined") {
    return fallback;
  }
  try {
    const raw = window.localStorage.getItem(WHITEBOARD_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return fallback;
    }
    const obj = parsed as {
      background?: unknown;
      strokes?: unknown;
      stylusOnly?: unknown;
      smartSmoothing?: unknown;
    };
    const background = VALID_BACKGROUNDS.has(obj.background as CanvasBackgroundPreset)
      ? (obj.background as CanvasBackgroundPreset)
      : "grid";
    const stylusOnly = typeof obj.stylusOnly === "boolean" ? obj.stylusOnly : false;
    const smartSmoothing = typeof obj.smartSmoothing === "boolean" ? obj.smartSmoothing : false;
    const rawStrokes = Array.isArray(obj.strokes) ? obj.strokes : [];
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

    return {
      background,
      strokes: strokes.slice(-MAX_STORED_STROKES),
      stylusOnly,
      smartSmoothing,
    };
  } catch {
    return fallback;
  }
}

export function saveWhiteboardState(state: WhiteboardState): void {
  if (typeof window === "undefined") return;
  let strokes = state.strokes.slice(-MAX_STORED_STROKES);
  const base = {
    background: state.background,
    stylusOnly: Boolean(state.stylusOnly),
    smartSmoothing: Boolean(state.smartSmoothing),
  };

  while (true) {
    try {
      const trimmed: WhiteboardState = { ...base, strokes };
      window.localStorage.setItem(WHITEBOARD_STORAGE_KEY, JSON.stringify(trimmed));
      return;
    } catch {
      if (strokes.length === 0) return;
      strokes = strokes.slice(Math.max(1, Math.ceil(strokes.length * 0.2)));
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
