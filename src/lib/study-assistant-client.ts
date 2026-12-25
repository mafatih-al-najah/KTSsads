export const STUDY_ASSISTANT_STORAGE_KEY = "kts_study_assistant_history_v1";
export const STUDY_ASSISTANT_SESSIONS_KEY = "kts_study_assistant_sessions_v2";
const MAX_STORED_MESSAGES = 30;
const MAX_STORED_SESSIONS = 14;
const MAX_STORED_CONTENT_CHARS = 6000;
const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024;
const MAX_IMAGE_DIMENSION = 1280;
const TARGET_BASE64_LIMIT = 950_000;

export type SupportedVisionMime = "image/jpeg" | "image/png" | "image/webp";

export interface AssistantClientImage {
  mimeType: SupportedVisionMime;
  data: string;
}

export interface AssistantStoredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  hadImage?: boolean;
  provider?: "gemini" | "groq" | "openrouter";
  model?: string;
}

export interface AssistantRuntimeMessage extends AssistantStoredMessage {
  /** In-memory preview only for current browser tab session; NEVER persisted to localStorage. */
  transientPreviewUrl?: string;
  /** In-memory compressed payload for retry within active session; NEVER persisted to localStorage. */
  transientImage?: AssistantClientImage;
}

export interface AssistantSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: AssistantRuntimeMessage[];
}

export interface StarterPromptChip {
  id: string;
  label: string;
  subtitle: string;
  prompt: string;
}

export const STUDY_STARTER_CHIPS: readonly StarterPromptChip[] = [
  {
    id: "law",
    label: "اشرح لي قانوناً",
    subtitle: "صيغة رياضية، اشتقاق، ووحدات قياس",
    prompt: "اشرح لي قانوناً أساسياً في فيزياء السادس الإعدادي مع الصيغة الرياضية ووحدات القياس.",
  },
  {
    id: "solve",
    label: "حل مسألة خطوة بخطوة",
    subtitle: "المعطيات، القانون، التعويض، والناتج",
    prompt: "أعطني مسألة وزارية نموذجية في السادس الإعدادي وحلها خطوة بخطوة بالمعطيات والقانون.",
  },
  {
    id: "quiz",
    label: "اسألني سؤال وزاري",
    subtitle: "اختبار تفاعلي وتصحيح فوري لإجابتك",
    prompt: "اسألني سؤالاً وزارياً واحداً في مواد السادس الإعدادي وانتظر إجابتي لتصحيحها.",
  },
  {
    id: "booklet",
    label: "هل تتوفر ملزمة...؟",
    subtitle: "فحص الملازم والكتب المتوفرة في الموقع",
    prompt: "هل تتوفر ملزمة الكيمياء أو الفيزياء لمدارس المتميزين في الموقع؟ وكيف أصل إليها؟",
  },
];

export function createAssistantMessageId(): string {
  return `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createAssistantSessionId(): string {
  return `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function deriveSessionTitle(messages: AssistantRuntimeMessage[]): string {
  const firstUser = messages.find((m) => m.role === "user");
  if (!firstUser) return "محادثة دراسية جديدة";
  const singleLine = firstUser.content.replace(/\s+/g, " ").trim();
  if (!singleLine) return firstUser.hadImage ? "سؤال بالصورة" : "محادثة دراسية جديدة";
  return singleLine.length > 44 ? `${singleLine.slice(0, 44)}…` : singleLine;
}

function sanitizeStoredMessages(rawList: unknown): AssistantStoredMessage[] {
  if (!Array.isArray(rawList)) return [];
  const valid: AssistantStoredMessage[] = [];
  for (const item of rawList) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Partial<AssistantStoredMessage>;
    if (
      typeof rec.id !== "string" ||
      (rec.role !== "user" && rec.role !== "assistant") ||
      typeof rec.content !== "string" ||
      typeof rec.createdAt !== "number"
    ) {
      continue;
    }
    const cleanContent = rec.content.trim().slice(0, MAX_STORED_CONTENT_CHARS);
    if (!cleanContent && !rec.hadImage) continue;
    valid.push({
      id: rec.id,
      role: rec.role,
      content: cleanContent,
      createdAt: rec.createdAt,
      ...(rec.hadImage ? { hadImage: true } : {}),
      ...(rec.provider === "gemini" || rec.provider === "groq" || rec.provider === "openrouter"
        ? { provider: rec.provider }
        : {}),
      ...(typeof rec.model === "string" && rec.model ? { model: rec.model.slice(0, 80) } : {}),
    });
  }
  return valid.slice(-MAX_STORED_MESSAGES);
}

/**
 * Strips any transient in-memory image payloads before persisting text-only history + metadata.
 */
function stripTransientImagePayloads(sessions: AssistantSession[]): Array<{
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: AssistantStoredMessage[];
}> {
  return sessions
    .filter((ses) => ses.messages.length > 0)
    .slice(0, MAX_STORED_SESSIONS)
    .map((ses) => ({
      id: ses.id,
      title: ses.title.trim().slice(0, 80) || deriveSessionTitle(ses.messages),
      createdAt: ses.createdAt,
      updatedAt: ses.updatedAt,
      messages: sanitizeStoredMessages(ses.messages),
    }))
    .filter((ses) => ses.messages.length > 0);
}

export function readAssistantSessions(): AssistantSession[] {
  if (typeof window === "undefined") return [];
  try {
    const rawV2 = window.localStorage.getItem(STUDY_ASSISTANT_SESSIONS_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as unknown;
      if (Array.isArray(parsed)) {
        const clean: AssistantSession[] = [];
        for (const item of parsed) {
          if (!item || typeof item !== "object") continue;
          const rec = item as Partial<AssistantSession>;
          const msgs = sanitizeStoredMessages(rec.messages);
          if (typeof rec.id !== "string" || msgs.length === 0) continue;
          clean.push({
            id: rec.id,
            title:
              typeof rec.title === "string" && rec.title.trim()
                ? rec.title.trim().slice(0, 80)
                : deriveSessionTitle(msgs),
            createdAt: typeof rec.createdAt === "number" ? rec.createdAt : msgs[0]!.createdAt,
            updatedAt:
              typeof rec.updatedAt === "number" ? rec.updatedAt : msgs[msgs.length - 1]!.createdAt,
            messages: msgs,
          });
        }
        return clean.sort((a, b) => b.updatedAt - a.updatedAt).slice(0, MAX_STORED_SESSIONS);
      }
    }

    // One-time migration from legacy single-thread v1 storage key
    const legacy = readAssistantHistory();
    if (legacy.length > 0) {
      const migrated: AssistantSession = {
        id: createAssistantSessionId(),
        title: deriveSessionTitle(legacy),
        createdAt: legacy[0]?.createdAt ?? Date.now(),
        updatedAt: legacy[legacy.length - 1]?.createdAt ?? Date.now(),
        messages: legacy,
      };
      saveAssistantSessions([migrated]);
      return [migrated];
    }

    return [];
  } catch {
    return [];
  }
}

export function saveAssistantSessions(sessions: AssistantSession[]): void {
  if (typeof window === "undefined") return;
  let compact = stripTransientImagePayloads(sessions);
  try {
    if (compact.length === 0) {
      window.localStorage.removeItem(STUDY_ASSISTANT_SESSIONS_KEY);
      return;
    }
    while (compact.length > 0) {
      try {
        window.localStorage.setItem(STUDY_ASSISTANT_SESSIONS_KEY, JSON.stringify(compact));
        return;
      } catch {
        // Automatic pruning if localStorage quota is tight: drop oldest session
        compact = compact.slice(0, -1);
      }
    }
  } catch {
    /* Storage may be unavailable in restricted/private contexts. */
  }
}

export function clearAllAssistantSessions(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STUDY_ASSISTANT_SESSIONS_KEY);
    window.localStorage.removeItem(STUDY_ASSISTANT_STORAGE_KEY);
  } catch {
    /* Ignore storage errors. */
  }
}

export function readAssistantHistory(): AssistantStoredMessage[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STUDY_ASSISTANT_STORAGE_KEY);
    if (!raw) return [];
    return sanitizeStoredMessages(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function saveAssistantHistory(messages: AssistantStoredMessage[]): void {
  if (typeof window === "undefined") return;
  try {
    const trimmed = sanitizeStoredMessages(messages);
    if (trimmed.length === 0) {
      window.localStorage.removeItem(STUDY_ASSISTANT_STORAGE_KEY);
    } else {
      window.localStorage.setItem(STUDY_ASSISTANT_STORAGE_KEY, JSON.stringify(trimmed));
    }
  } catch {
    /* Storage may be unavailable in restricted browser contexts. */
  }
}

export function clearAssistantHistory(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STUDY_ASSISTANT_STORAGE_KEY);
  } catch {
    /* Ignore storage errors. */
  }
}

export interface CompressedStudyImage {
  mimeType: SupportedVisionMime;
  data: string;
  previewUrl: string;
  width: number;
  height: number;
  sizeKb: number;
}

const ALLOWED_INPUT_IMAGE_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp"]);

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") resolve(reader.result);
      else reject(new Error("تعذر قراءة الصورة."));
    };
    reader.onerror = () => reject(new Error("تعذر قراءة ملف الصورة."));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("تعذر تحميل الصورة للمعالجة."));
    img.src = src;
  });
}

/**
 * Compresses and resizes a student's problem image client-side before sending to /api/study-assistant.
 * Images are kept strictly in React memory and NEVER written into localStorage.
 */
export async function compressImageForStudyAssistant(file: Blob): Promise<CompressedStudyImage> {
  const rawType = (file.type || "").toLowerCase();
  if (!ALLOWED_INPUT_IMAGE_TYPES.has(rawType)) {
    throw new Error("يُسمح فقط برفع صور بصيغة PNG أو JPG أو WebP.");
  }
  if (file.size <= 0) {
    throw new Error("ملف الصورة فارغ.");
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error("حجم الصورة كبير جداً. يرجى اختيار صورة أقل من 15 ميجابايت.");
  }

  const objectUrl =
    typeof URL !== "undefined" && typeof URL.createObjectURL === "function"
      ? URL.createObjectURL(file)
      : await readFileAsDataUrl(file);

  try {
    const img = await loadImageElement(objectUrl);
    const naturalW = Math.max(1, img.naturalWidth || img.width || 800);
    const naturalH = Math.max(1, img.naturalHeight || img.height || 600);
    const scale = Math.min(1, MAX_IMAGE_DIMENSION / Math.max(naturalW, naturalH));
    const width = Math.max(1, Math.round(naturalW * scale));
    const height = Math.max(1, Math.round(naturalH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new Error("المتصفح لا يدعم ضغط الصور حالياً.");
    }

    // White backdrop guarantees crisp legibility for transparent PNG handwritten equations
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = canvas.toDataURL("image/jpeg", 0.84);
    let mimeType: SupportedVisionMime = "image/jpeg";
    if (!dataUrl.startsWith("data:image/jpeg")) {
      dataUrl = canvas.toDataURL("image/png");
      mimeType = "image/png";
    }

    let base64 = dataUrl.split(",")[1] ?? "";
    if (mimeType === "image/jpeg" && base64.length > TARGET_BASE64_LIMIT) {
      dataUrl = canvas.toDataURL("image/jpeg", 0.68);
      base64 = dataUrl.split(",")[1] ?? "";
    }

    if (!base64 || base64.length > 2_000_000) {
      throw new Error("تعذر تصغير الصورة للحجم المناسب. جرّب قصّ الصورة حول السؤال.");
    }

    const sizeKb = Math.max(1, Math.round((base64.length * 3) / 4 / 1024));
    return {
      mimeType,
      data: base64,
      previewUrl: dataUrl,
      width,
      height,
      sizeKb,
    };
  } finally {
    if (objectUrl.startsWith("blob:") && typeof URL.revokeObjectURL === "function") {
      URL.revokeObjectURL(objectUrl);
    }
  }
}

export const MAX_REQUEST_MESSAGES = 8;

export type MessageBlock =
  | { type: "code"; content: string; lang: string }
  | { type: "math"; content: string }
  | { type: "heading"; level: 1 | 2 | 3 | 4; content: string }
  | { type: "quote"; content: string }
  | { type: "hr" }
  | { type: "list"; ordered: boolean; items: string[] }
  | { type: "text"; content: string };

export type InlineSegment =
  | { type: "text"; value: string }
  | { type: "bold"; value: string }
  | { type: "code"; value: string }
  | { type: "math"; value: string }
  | { type: "link"; href: string; label: string };

const SAFE_INTERNAL_ROUTE_RE =
  /^\/(?:notes|books|ai|suggestions|excellence|minimums|tips|partners|about|announcements|contact|search|correctors)(?:\/[A-Za-z0-9._~:/?#[\]@!$&'()*+,;=-]*)?$/;

export function isSafeInternalRoute(rawHref: string): boolean {
  const href = rawHref.trim();
  if (!href.startsWith("/") || href.startsWith("//")) return false;
  if (/[<>"'\\\s]/.test(href)) return false;
  return SAFE_INTERNAL_ROUTE_RE.test(href);
}

/**
 * Strips stray control characters from a LaTeX expression before passing it to KaTeX.
 */
export function sanitizeLatexFormula(raw: string): string {
  let cleaned = "";
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code <= 8 || code === 11 || code === 12 || (code >= 14 && code <= 31) || code === 127) {
      continue;
    }
    cleaned += raw[i];
  }
  return cleaned.trim().slice(0, 1200);
}

/**
 * Normalizes trailing punctuation attached to bare internal routes (e.g. `/notes/teachers،`).
 */
function splitTrailingPathPunctuation(path: string): { clean: string; trailing: string } {
  const match = path.match(/^(\/[A-Za-z0-9._~/-]*?)([.,،؛;:!؟?)\]]*)$/);
  if (!match) return { clean: path, trailing: "" };
  return { clean: match[1] ?? path, trailing: match[2] ?? "" };
}

/**
 * Parses inline markdown safely into React-renderable segments:
 * - Inline LaTeX math (`$...$` and `\(...\)`)
 * - Inline code (`` `...` ``)
 * - Bold (`**...**`)
 * - Markdown internal links (`[label](/notes/...)`)
 * - Bare internal site paths (`/notes/teachers`, `/books/arabic`, `/suggestions`, `/ai`, ...)
 */
export function parseInlineSegments(text: string): InlineSegment[] {
  const segments: InlineSegment[] = [];
  const tokenRe =
    /(\\\([\s\S]+?\\\)|\$(?!\s)(?:\\.|[^$\n])+?(?<!\s)\$|`[^`\n]+`|\*\*[^*\n]+\*\*|\[[^\]\n]+\]\(\/(?:notes|books|ai|suggestions|excellence|minimums|tips|partners|about|announcements|contact|search|correctors)(?:\/[^\s)"'<>]*)?\)|(?<![A-Za-z0-9_:/])\/(?:notes|books|ai|suggestions|excellence|minimums|tips|partners|about|announcements|contact|search|correctors)(?:\/[A-Za-z0-9._~/-]*)?)/g;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tokenRe.exec(text)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }

    const token = match[0] ?? "";
    if (token.startsWith("\\(") && token.endsWith("\\)") && token.length > 4) {
      segments.push({ type: "math", value: token.slice(2, -2) });
    } else if (token.startsWith("$") && token.endsWith("$") && token.length > 2) {
      const inner = token.slice(1, -1);
      // Skip likely standalone currency values like "$50" or "$1,200"
      if (/^\d[\d,.]*$/.test(inner.trim())) {
        segments.push({ type: "text", value: token });
      } else {
        segments.push({ type: "math", value: inner });
      }
    } else if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
      const inner = token.slice(1, -1).trim();
      if (isSafeInternalRoute(inner)) {
        segments.push({ type: "link", href: inner, label: inner });
      } else {
        segments.push({ type: "code", value: token.slice(1, -1) });
      }
    } else if (token.startsWith("**") && token.endsWith("**") && token.length >= 4) {
      segments.push({ type: "bold", value: token.slice(2, -2) });
    } else if (token.startsWith("[")) {
      const linkMatch = token.match(/^\[([^\]\n]+)\]\((\/[^)\s]+)\)$/);
      if (linkMatch && linkMatch[1] && linkMatch[2] && isSafeInternalRoute(linkMatch[2])) {
        segments.push({ type: "link", label: linkMatch[1].trim(), href: linkMatch[2].trim() });
      } else {
        segments.push({ type: "text", value: token });
      }
    } else if (token.startsWith("/")) {
      const { clean, trailing } = splitTrailingPathPunctuation(token);
      if (isSafeInternalRoute(clean)) {
        segments.push({ type: "link", href: clean, label: clean });
        if (trailing) segments.push({ type: "text", value: trailing });
      } else {
        segments.push({ type: "text", value: token });
      }
    } else {
      segments.push({ type: "text", value: token });
    }

    lastIndex = tokenRe.lastIndex;
  }

  if (lastIndex < text.length) {
    segments.push({ type: "text", value: text.slice(lastIndex) });
  }

  return segments;
}

function parsePlainSegmentIntoBlocks(chunk: string, out: MessageBlock[]): void {
  const lines = chunk.replace(/\r\n/g, "\n").split("\n");
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i] ?? "";
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Drop stray orphan blockquote markers like ">" alone on a line
    if (/^>+$/.test(trimmed)) {
      i += 1;
      continue;
    }

    // Horizontal divider (`---`, `***`, `___`)
    if (/^(?:---+|\*\*\*+|___+)$/.test(trimmed)) {
      if (out[out.length - 1]?.type !== "hr") {
        out.push({ type: "hr" });
      }
      i += 1;
      continue;
    }

    // Heading (`# ...` .. `#### ...`)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch && headingMatch[1] && headingMatch[2]) {
      const level = Math.min(4, headingMatch[1].length) as 1 | 2 | 3 | 4;
      out.push({ type: "heading", level, content: headingMatch[2].trim() });
      i += 1;
      continue;
    }

    // Blockquote lines (`> ...`), normalized cleanly into a single quote block
    if (/^>\s?/.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length) {
        const qTrim = (lines[i] ?? "").trim();
        if (!/^>\s?/.test(qTrim)) break;
        const stripped = qTrim.replace(/^>+\s?/, "").trim();
        if (stripped) quoteLines.push(stripped);
        i += 1;
      }
      if (quoteLines.length > 0) {
        out.push({ type: "quote", content: quoteLines.join("\n") });
      }
      continue;
    }

    // Unordered bullet list (`- ...`, `* ...`, `• ...`)
    if (/^(?:[-*•])\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const lTrim = (lines[i] ?? "").trim();
        if (!/^(?:[-*•])\s+/.test(lTrim)) break;
        const item = lTrim.replace(/^(?:[-*•])\s+/, "").trim();
        if (item) items.push(item);
        i += 1;
      }
      if (items.length > 0) {
        out.push({ type: "list", ordered: false, items });
      }
      continue;
    }

    // Ordered list (`1. ...` or `1) ...`)
    if (/^\d+[.)]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length) {
        const lTrim = (lines[i] ?? "").trim();
        if (!/^\d+[.)]\s+/.test(lTrim)) break;
        const item = lTrim.replace(/^\d+[.)]\s+/, "").trim();
        if (item) items.push(item);
        i += 1;
      }
      if (items.length > 0) {
        out.push({ type: "list", ordered: true, items });
      }
      continue;
    }

    // Regular paragraph lines grouped until the next structural block or blank line
    const paraLines: string[] = [];
    while (i < lines.length) {
      const pTrim = (lines[i] ?? "").trim();
      if (
        !pTrim ||
        /^>+$/.test(pTrim) ||
        /^(?:---+|\*\*\*+|___+)$/.test(pTrim) ||
        /^(#{1,4})\s+/.test(pTrim) ||
        /^>\s?/.test(pTrim) ||
        /^(?:[-*•])\s+/.test(pTrim) ||
        /^\d+[.)]\s+/.test(pTrim)
      ) {
        break;
      }
      paraLines.push(pTrim);
      i += 1;
    }
    if (paraLines.length > 0) {
      out.push({ type: "text", content: paraLines.join("\n") });
    }
  }
}

function parseMathAndMarkdownSegment(chunk: string, out: MessageBlock[]): void {
  const displayMathRe = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = displayMathRe.exec(chunk)) !== null) {
    if (match.index > lastIndex) {
      parsePlainSegmentIntoBlocks(chunk.slice(lastIndex, match.index), out);
    }
    const formula = sanitizeLatexFormula(match[1] ?? match[2] ?? "");
    if (formula) {
      out.push({ type: "math", content: formula });
    }
    lastIndex = displayMathRe.lastIndex;
  }

  if (lastIndex < chunk.length) {
    parsePlainSegmentIntoBlocks(chunk.slice(lastIndex), out);
  }
}

/**
 * Splits assistant response safely into fenced code blocks, display LaTeX math,
 * headings, blockquotes, dividers, lists, and text paragraphs without raw HTML injection.
 */
export function parseMessageBlocks(content: string): MessageBlock[] {
  const blocks: MessageBlock[] = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      const before = content.slice(lastIndex, match.index).trim();
      if (before) parseMathAndMarkdownSegment(before, blocks);
    }
    const lang = (match[1] ?? "").trim();
    const codeBody = (match[2] ?? "").replace(/^\n+|\n+$/g, "");
    if (codeBody) {
      blocks.push({ type: "code", lang, content: codeBody });
    }
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    const trailing = content.slice(lastIndex).trim();
    if (trailing) parseMathAndMarkdownSegment(trailing, blocks);
  }

  if (blocks.length === 0 && content.trim()) {
    blocks.push({ type: "text", content: content.trim() });
  }
  return blocks;
}

export type AssistantApiResponse =
  | { ok: true; reply: string; provider?: "gemini" | "groq" | "openrouter"; model?: string }
  | { ok: false; error: string; code?: string };

export async function requestStudyAssistantReply(
  messages: Array<{
    role: "user" | "assistant";
    content: string;
    image?: AssistantClientImage;
  }>,
  signal?: AbortSignal,
): Promise<AssistantApiResponse> {
  try {
    const payloadMessages = messages.slice(-MAX_REQUEST_MESSAGES).map((m, idx, arr) => ({
      role: m.role,
      content: m.content,
      // Only attach image bytes for the latest user turn to keep repeat requests fast and lean.
      ...(m.role === "user" && m.image && idx === arr.length - 1 ? { image: m.image } : {}),
    }));
    const response = await fetch("/api/study-assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: payloadMessages }),
      ...(signal ? { signal } : {}),
    });

    const data = (await response.json().catch(() => null)) as {
      reply?: string;
      provider?: "gemini" | "groq" | "openrouter";
      model?: string;
      error?: string;
      code?: string;
    } | null;

    if (!response.ok || !data?.reply) {
      return {
        ok: false,
        error: data?.error || "تعذر الحصول على إجابة حالياً. انتظر لحظات ثم أعد المحاولة.",
        ...(data?.code ? { code: data.code } : {}),
      };
    }

    return {
      ok: true,
      reply: data.reply,
      ...(data.provider ? { provider: data.provider } : {}),
      ...(data.model ? { model: data.model } : {}),
    };
  } catch (err) {
    if ((err as { name?: string } | null)?.name === "AbortError") {
      return { ok: false, error: "تم إلغاء الطلب." };
    }
    return {
      ok: false,
      error: "تعذر الاتصال بالمساعد الدراسي. تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.",
    };
  }
}
