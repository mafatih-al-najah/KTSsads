export type WorkspaceFontId =
  | "cairo-inter"
  | "ibm-plex"
  | "tajawal-jakarta"
  | "almarai-inter"
  | "amiri-playfair"
  | "amiri-caveat"
  | "jetbrains-formula";

export interface WorkspaceFontOption {
  id: WorkspaceFontId;
  label: string;
  pairing: string;
  cssFamily: string;
}

export const WORKSPACE_FONTS: readonly WorkspaceFontOption[] = [
  {
    id: "cairo-inter",
    label: "Cairo + Inter",
    pairing: "متوازن للدراسة",
    cssFamily: '"Cairo", "Inter", "AA-TYPO", "Tajawal", system-ui, -apple-system, sans-serif',
  },
  {
    id: "ibm-plex",
    label: "IBM Plex Arabic + Inter",
    pairing: "هندسي واضح",
    cssFamily: '"IBM Plex Sans Arabic", "Inter", "Cairo", system-ui, -apple-system, sans-serif',
  },
  {
    id: "tajawal-jakarta",
    label: "Tajawal + Plus Jakarta Sans",
    pairing: "مريح للقراءة",
    cssFamily: '"Tajawal", "Plus Jakarta Sans", "Cairo", system-ui, -apple-system, sans-serif',
  },
  {
    id: "almarai-inter",
    label: "Almarai + Inter",
    pairing: "عصري واضح",
    cssFamily: '"Almarai", "Inter", "Cairo", system-ui, -apple-system, sans-serif',
  },
  {
    id: "amiri-playfair",
    label: "Amiri + Playfair Display",
    pairing: "أكاديمي كلاسيكي",
    cssFamily: '"Amiri", "Playfair Display", "Cairo", serif',
  },
  {
    id: "amiri-caveat",
    label: "Amiri + Caveat",
    pairing: "ملاحظات بخط يدوي",
    cssFamily: '"Caveat", "Amiri", "Tajawal", cursive, sans-serif',
  },
  {
    id: "jetbrains-formula",
    label: "JetBrains Mono + IBM Plex",
    pairing: "معادلات وأكواد",
    cssFamily: '"JetBrains Mono", "IBM Plex Sans Arabic", "Cairo", ui-monospace, monospace',
  },
];

export interface StudyShortcutRule {
  trigger: string;
  replacement: string;
}

export const DEFAULT_STUDY_SHORTCUTS: readonly StudyShortcutRule[] = [
  { trigger: "ف1", replacement: "الفصل الأول" },
  { trigger: "ف2", replacement: "الفصل الثاني" },
  { trigger: "ف3", replacement: "الفصل الثالث" },
  { trigger: "س/", replacement: "السؤال:" },
  { trigger: "ج/", replacement: "الجواب:" },
  { trigger: "قانون/", replacement: "القانون:" },
  { trigger: "علل/", replacement: "علّل:" },
  { trigger: "ملاحظة/", replacement: "ملاحظة مهمة:" },
  { trigger: "->", replacement: "→" },
  { trigger: "=>", replacement: "⇒" },
  { trigger: "!=", replacement: "≠" },
  { trigger: ">=", replacement: "≥" },
  { trigger: "<=", replacement: "≤" },
  { trigger: "+-", replacement: "±" },
  { trigger: "bc", replacement: "because" },
  { trigger: "eq.", replacement: "equation" },
  { trigger: "def.", replacement: "definition" },
];

export interface WorkspaceTextPrefs {
  smartAutoCorrect: boolean;
  fontId: WorkspaceFontId;
  canvasFontSize: number;
  shortcuts: StudyShortcutRule[];
}

export interface AutoCorrectResult {
  value: string;
  corrected: boolean;
  undoValue: string;
  reason: string;
}

const TEXT_PREFS_STORAGE_KEY = "kts_workspace_text_prefs_v1";
const VALID_FONT_IDS = new Set<WorkspaceFontId>(WORKSPACE_FONTS.map((f) => f.id));
const MAX_SHORTCUTS = 60;
const MIN_CANVAS_FONT_SIZE = 14;
const MAX_CANVAS_FONT_SIZE = 44;

export function clampCanvasFontSize(size: number): number {
  if (!Number.isFinite(size)) return 20;
  return Math.min(MAX_CANVAS_FONT_SIZE, Math.max(MIN_CANVAS_FONT_SIZE, Math.round(size)));
}

export function getWorkspaceFont(fontId: WorkspaceFontId | undefined): WorkspaceFontOption {
  const matched = WORKSPACE_FONTS.find((f) => f.id === fontId);
  return (
    matched ??
    WORKSPACE_FONTS[0] ?? {
      id: "cairo-inter",
      label: "Cairo + Inter",
      pairing: "متوازن للدراسة",
      cssFamily: '"Cairo", "Inter", "Tajawal", system-ui, sans-serif',
    }
  );
}

export function isValidWorkspaceFontId(value: unknown): value is WorkspaceFontId {
  return typeof value === "string" && VALID_FONT_IDS.has(value as WorkspaceFontId);
}

export function detectTextDirection(text: string): "rtl" | "ltr" {
  const trimmed = text.trim();
  if (!trimmed) return "rtl";
  for (const ch of trimmed) {
    if (/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/.test(ch)) return "rtl";
    if (/[A-Za-z]/.test(ch)) return "ltr";
  }
  return "rtl";
}

export function readWorkspaceTextPrefs(): WorkspaceTextPrefs {
  const fallback: WorkspaceTextPrefs = {
    smartAutoCorrect: false,
    fontId: "cairo-inter",
    canvasFontSize: 20,
    shortcuts: [...DEFAULT_STUDY_SHORTCUTS],
  };

  if (typeof window === "undefined") return fallback;

  try {
    const raw = window.localStorage.getItem(TEXT_PREFS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return fallback;
    const obj = parsed as {
      smartAutoCorrect?: unknown;
      fontId?: unknown;
      canvasFontSize?: unknown;
      shortcuts?: unknown;
    };

    const smartAutoCorrect =
      typeof obj.smartAutoCorrect === "boolean" ? obj.smartAutoCorrect : false;
    const fontId = isValidWorkspaceFontId(obj.fontId) ? obj.fontId : "cairo-inter";
    const canvasFontSize =
      typeof obj.canvasFontSize === "number" ? clampCanvasFontSize(obj.canvasFontSize) : 20;

    let shortcuts: StudyShortcutRule[] = [...DEFAULT_STUDY_SHORTCUTS];
    if (Array.isArray(obj.shortcuts)) {
      const cleaned: StudyShortcutRule[] = [];
      for (const item of obj.shortcuts) {
        if (!item || typeof item !== "object") continue;
        const r = item as { trigger?: unknown; replacement?: unknown };
        const trigger = typeof r.trigger === "string" ? r.trigger.trim().slice(0, 24) : "";
        const replacement =
          typeof r.replacement === "string" ? r.replacement.trim().slice(0, 120) : "";
        if (!trigger || !replacement || /\s/.test(trigger)) continue;
        cleaned.push({ trigger, replacement });
      }
      shortcuts = cleaned.slice(0, MAX_SHORTCUTS);
    }

    return { smartAutoCorrect, fontId, canvasFontSize, shortcuts };
  } catch {
    return fallback;
  }
}

export function saveWorkspaceTextPrefs(prefs: WorkspaceTextPrefs): void {
  if (typeof window === "undefined") return;
  try {
    const cleanShortcuts = prefs.shortcuts
      .map((s) => ({
        trigger: s.trigger.trim().slice(0, 24),
        replacement: s.replacement.trim().slice(0, 120),
      }))
      .filter((s) => Boolean(s.trigger) && Boolean(s.replacement) && !/\s/.test(s.trigger))
      .slice(0, MAX_SHORTCUTS);

    window.localStorage.setItem(
      TEXT_PREFS_STORAGE_KEY,
      JSON.stringify({
        smartAutoCorrect: Boolean(prefs.smartAutoCorrect),
        fontId: isValidWorkspaceFontId(prefs.fontId) ? prefs.fontId : "cairo-inter",
        canvasFontSize: clampCanvasFontSize(prefs.canvasFontSize),
        shortcuts: cleanShortcuts,
      }),
    );
  } catch {
    /* Storage quota or privacy mode fallback */
  }
}

function normalizeArabicPunctuationAndSpacing(text: string): string {
  let out = text;
  // Convert English punctuation immediately following an Arabic letter/digit context to Arabic punctuation
  out = out.replace(/([\u0600-\u06FF])\?/g, "$1؟");
  out = out.replace(/([\u0600-\u06FF]),/g, "$1،");
  out = out.replace(/([\u0600-\u06FF]);/g, "$1؛");

  // Remove accidental whitespace before punctuation marks
  out = out.replace(/[ \t]+([،؛؟.!?,;:])/g, "$1");

  // Collapse repeated horizontal spaces inside lines (keep newlines intact)
  out = out.replace(/ {2,}/g, " ");

  // Capitalize standalone English "i" surrounded by whitespace/start
  out = out.replace(/(^|[\s(])i(?=[\s.,!?;:)])/g, "$1I");

  // Auto-capitalize first letter at start or after sentence punctuation + space
  out = out.replace(/(^|[.!?]\s+)([a-z])/g, (_m, prefix: string, ch: string) => {
    return `${prefix}${ch.toUpperCase()}`;
  });

  return out;
}

/**
 * Applies lightweight local auto-correction only on forward word/boundary insertion
 * so deletions/backspacing or mid-word typing are never hijacked.
 */
export function applySmartAutoCorrect(
  prevValue: string,
  nextValue: string,
  shortcuts: readonly StudyShortcutRule[],
  enabled: boolean,
): AutoCorrectResult {
  if (!enabled || nextValue.length <= prevValue.length) {
    return { value: nextValue, corrected: false, undoValue: nextValue, reason: "" };
  }

  // Trigger only when a whitespace or punctuation boundary was just typed
  const lastChar = nextValue.slice(-1);
  const isBoundary = /[\s\n.,،؛؟!?;:]/.test(lastChar);
  if (!isBoundary) {
    return { value: nextValue, corrected: false, undoValue: nextValue, reason: "" };
  }

  let updated = nextValue;
  let reason = "";

  // 1. Expand trailing shortcut right before space or newline (if previous ended differently)
  if (lastChar === " " || lastChar === "\n") {
    const beforeBoundary = updated.slice(0, -1);
    const tokenMatch = /(?:^|([\s\n(]))([^\s\n(]+)$/.exec(beforeBoundary);
    if (tokenMatch) {
      const lead = tokenMatch[1] ?? "";
      const token = tokenMatch[2] ?? "";
      if (token) {
        const lowerToken = token.toLowerCase();
        const found = shortcuts.find(
          (rule) => rule.trigger === token || rule.trigger.toLowerCase() === lowerToken,
        );
        if (found) {
          const prefixEnd = beforeBoundary.length - token.length - lead.length;
          const rebuilt = `${beforeBoundary.slice(0, prefixEnd)}${lead}${found.replacement}${lastChar}`;
          if (rebuilt !== updated) {
            updated = rebuilt;
            reason = `اختصار: ${found.trigger} ← ${found.replacement}`;
          }
        }
      }
    }
  }

  // 2. Clean punctuation & spacing issues gently
  const normalized = normalizeArabicPunctuationAndSpacing(updated);
  if (normalized !== updated) {
    updated = normalized;
    if (!reason) {
      reason = "تصحيح علامات الترقيم والمسافات";
    }
  }

  if (updated === nextValue) {
    return { value: nextValue, corrected: false, undoValue: nextValue, reason: "" };
  }

  return {
    value: updated,
    corrected: true,
    undoValue: nextValue,
    reason,
  };
}
