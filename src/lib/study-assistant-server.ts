import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { EdgeRateLimiter, extractClientIp } from "@/lib/security";
import {
  buildCompactStudyAssistantSystemPrompt,
  buildStudyAssistantSystemPrompt,
  needsFullSiteKnowledge,
} from "@/lib/site-knowledge";

export type AssistantProviderId = "gemini" | "groq" | "openrouter";

export interface AssistantImageAttachment {
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  data: string;
}

export interface AssistantChatMessage {
  role: "user" | "assistant";
  content: string;
  image?: AssistantImageAttachment;
}

export interface AssistantSuccessPayload {
  reply: string;
  provider: AssistantProviderId;
  model: string;
}

export interface AssistantErrorPayload {
  error: string;
  code: "BAD_REQUEST" | "RATE_LIMITED" | "UNAVAILABLE";
}

const MAX_BODY_BYTES = 2_800_000;
const MAX_IMAGE_BASE64_CHARS = 2_100_000;
const MAX_CONTEXT_MESSAGES = 8;
const GEMINI_TEXT_TIMEOUT_MS = 9_500;
const GEMINI_VISION_TIMEOUT_MS = 16_000;
const GROQ_TIMEOUT_MS = 9_500;
const OPENROUTER_TIMEOUT_MS = 12_000;
const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const DEFAULT_IMAGE_PROMPT = "حلل هذه الصورة واشرح المسألة أو السؤال الموضح فيها خطوة بخطوة.";
const COMPLEX_REASONING_RE = /(اشتق|برهن|أثبت|اثبت|معقد|مقارن|تحليل شامل|حل كامل بالتفصيل)/i;

const assistantRateLimiter = new EdgeRateLimiter(25, 60_000, 2000);

let cachedFullSystemPrompt: string | null = null;
let cachedCompactSystemPrompt: string | null = null;
const geminiClientCache = new Map<string, GoogleGenAI>();

function getGeminiClient(apiKey: string): GoogleGenAI {
  const existing = geminiClientCache.get(apiKey);
  if (existing) return existing;
  const created = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
  if (geminiClientCache.size >= 4) {
    geminiClientCache.clear();
  }
  geminiClientCache.set(apiKey, created);
  return created;
}

function getSystemPrompt(useFullSiteKnowledge: boolean): string {
  if (useFullSiteKnowledge) {
    if (!cachedFullSystemPrompt) {
      cachedFullSystemPrompt = buildStudyAssistantSystemPrompt();
    }
    return cachedFullSystemPrompt;
  }
  if (!cachedCompactSystemPrompt) {
    cachedCompactSystemPrompt = buildCompactStudyAssistantSystemPrompt();
  }
  return cachedCompactSystemPrompt;
}

/**
 * Caps conversation history to the latest turns and retains image attachments
 * only on the newest user turn to minimize token bloat and request latency.
 */
export function trimConversationContext(messages: AssistantChatMessage[]): AssistantChatMessage[] {
  const recent = messages.slice(-MAX_CONTEXT_MESSAGES);
  const lastIdx = recent.length - 1;
  return recent.map((msg, idx) =>
    msg.image && idx !== lastIdx ? { role: msg.role, content: msg.content } : msg,
  );
}

function resolveThinkingLevel(
  model: string,
  hasVisionAttachment: boolean,
  messages: AssistantChatMessage[],
): "minimal" | "low" | undefined {
  const m = model.toLowerCase();
  const lastUserText = messages[messages.length - 1]?.content ?? "";
  const needsMoreCare = hasVisionAttachment || COMPLEX_REASONING_RE.test(lastUserText);

  if (m === "gemini-3.5-flash-lite") {
    return needsMoreCare ? "low" : "minimal";
  }
  if (m === "gemini-helium") {
    return needsMoreCare ? "low" : "minimal";
  }
  if (m.startsWith("gemini-4-") || m.startsWith("gemini-3")) {
    return "low";
  }
  return undefined;
}

/**
 * Strips unsafe control characters while preserving tabs and newlines for math/code formatting.
 */
export function sanitizeChatContent(raw: string, maxLength: number): string {
  let out = "";
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (
      (code >= 0 && code <= 8) ||
      code === 11 ||
      code === 12 ||
      (code >= 14 && code <= 31) ||
      code === 127
    ) {
      continue;
    }
    out += raw[i];
  }
  return out.trim().slice(0, maxLength);
}

const imageAttachmentSchema = z.object({
  mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
  data: z
    .string()
    .min(16)
    .max(MAX_IMAGE_BASE64_CHARS)
    .regex(BASE64_PATTERN, "Invalid base64 image payload"),
});

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().max(6000),
  image: imageAttachmentSchema.optional(),
});

const requestSchema = z.object({
  messages: z.array(messageSchema).min(1).max(16),
});

export function validateAssistantMessages(payload: unknown): AssistantChatMessage[] | null {
  const parsed = requestSchema.safeParse(payload);
  if (!parsed.success) return null;

  const cleaned: AssistantChatMessage[] = [];
  for (const msg of parsed.data.messages) {
    if (msg.role === "assistant" && msg.image) {
      return null;
    }
    const cleanText = sanitizeChatContent(msg.content, msg.role === "user" ? 2000 : 6000);
    if (!cleanText && !msg.image) {
      continue;
    }
    cleaned.push({
      role: msg.role,
      content: cleanText || DEFAULT_IMAGE_PROMPT,
      ...(msg.image ? { image: msg.image } : {}),
    });
  }

  if (cleaned.length === 0) return null;
  const last = cleaned[cleaned.length - 1];
  if (!last || last.role !== "user") return null;
  return cleaned;
}

export interface ProviderEnvConfig {
  geminiApiKey: string;
  geminiModels: string[];
  groqApiKey: string;
  groqModels: string[];
  openrouterApiKey: string;
  openrouterModel: string;
  siteReferer: string;
}

export function readProviderEnvConfig(
  env: Record<string, string | undefined> = process.env,
): ProviderEnvConfig {
  const geminiPrimary = env["GEMINI_MODEL"]?.trim() || "gemini-3.5-flash-lite";
  const geminiFallback = env["GEMINI_FALLBACK_MODEL"]?.trim() || "gemini-helium";
  const groqPrimary = env["GROQ_MODEL"]?.trim() || "openai/gpt-oss-120b";
  const groqFallback = env["GROQ_FALLBACK_MODEL"]?.trim() || "qwen/qwen3-8-27b";

  return {
    geminiApiKey: env["GEMINI_API_KEY"]?.trim() || "",
    geminiModels: Array.from(new Set([geminiPrimary, geminiFallback].filter(Boolean))),
    groqApiKey: env["GROQ_API_KEY"]?.trim() || "",
    groqModels: Array.from(new Set([groqPrimary, groqFallback].filter(Boolean))),
    openrouterApiKey: env["OPENROUTER_API_KEY"]?.trim() || "",
    openrouterModel: env["OPENROUTER_MODEL"]?.trim() || "openrouter/free",
    siteReferer: env["APP_URL"]?.trim() || "https://mafateeh.edu.iq",
  };
}

class ProviderAttemptError extends Error {
  readonly statusCode: number;
  readonly isRateLimit: boolean;

  constructor(message: string, statusCode = 500, isRateLimit = false) {
    super(message);
    this.statusCode = statusCode;
    this.isRateLimit = isRateLimit;
  }
}

function classifyErrorStatus(err: unknown): { statusCode: number; isRateLimit: boolean } {
  if (err instanceof ProviderAttemptError) {
    return { statusCode: err.statusCode, isRateLimit: err.isRateLimit };
  }
  const anyErr = err as { status?: number; code?: number; message?: string } | null;
  const numericStatus =
    typeof anyErr?.status === "number"
      ? anyErr.status
      : typeof anyErr?.code === "number"
        ? anyErr.code
        : 500;
  const msg = String(anyErr?.message ?? err ?? "").toLowerCase();
  const isRateLimit =
    numericStatus === 429 ||
    msg.includes("429") ||
    msg.includes("resource_exhausted") ||
    msg.includes("rate limit") ||
    msg.includes("quota");
  return { statusCode: numericStatus, isRateLimit };
}

type GeminiContentPart =
  | { type: "text"; text: string }
  | { type: "image"; mime_type: "image/jpeg" | "image/png" | "image/webp"; data: string };

function buildGeminiUserParts(msg: AssistantChatMessage): GeminiContentPart[] {
  const parts: GeminiContentPart[] = [];
  if (msg.image) {
    parts.push({
      type: "image",
      mime_type: msg.image.mimeType,
      data: msg.image.data,
    });
  }
  parts.push({ type: "text", text: msg.content });
  return parts;
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number, label: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new ProviderAttemptError(`${label} timed out after ${timeoutMs}ms`, 504, false));
    }, timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

async function callGeminiProvider(
  apiKey: string,
  model: string,
  messages: AssistantChatMessage[],
  systemInstruction: string,
): Promise<string> {
  const ai = getGeminiClient(apiKey);
  const hasVision = messages.some((msg) => Boolean(msg.image));
  const thinkingLevel = resolveThinkingLevel(model, hasVision, messages);

  const singleMessage = messages.length === 1 ? messages[0] : null;
  const inputSteps = singleMessage
    ? singleMessage.image
      ? buildGeminiUserParts(singleMessage)
      : singleMessage.content
    : messages.map((msg) =>
        msg.role === "user"
          ? {
              type: "user_input" as const,
              content: buildGeminiUserParts(msg),
            }
          : {
              type: "model_output" as const,
              content: [{ type: "text" as const, text: msg.content }],
            },
      );

  const timeoutMs = hasVision ? GEMINI_VISION_TIMEOUT_MS : GEMINI_TEXT_TIMEOUT_MS;
  const interaction = await withTimeout(
    ai.interactions.create({
      model,
      input: inputSteps,
      system_instruction: systemInstruction,
      ...(thinkingLevel ? { generation_config: { thinking_level: thinkingLevel } } : {}),
      store: false,
    }),
    timeoutMs,
    `Gemini (${model})`,
  );

  const text = interaction.output_text?.trim();
  if (!text) {
    throw new ProviderAttemptError("Empty Gemini response", 502, false);
  }
  return text;
}

interface OpenAICompatibleChoiceResponse {
  choices?: Array<{
    message?: {
      content?: string | null;
    };
  }>;
}

async function callOpenAICompatibleProvider(options: {
  endpoint: string;
  apiKey: string;
  model: string;
  messages: AssistantChatMessage[];
  systemInstruction: string;
  timeoutMs?: number;
  extraHeaders?: Record<string, string>;
}): Promise<string> {
  const response = await fetch(options.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${options.apiKey}`,
      ...(options.extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model: options.model,
      messages: [
        { role: "system", content: options.systemInstruction },
        ...options.messages.map((m) => ({ role: m.role, content: m.content })),
      ],
      temperature: 0.3,
      max_tokens: 1200,
    }),
    signal: AbortSignal.timeout(options.timeoutMs ?? GROQ_TIMEOUT_MS),
  });

  if (!response.ok) {
    throw new ProviderAttemptError(
      `Upstream status ${response.status}`,
      response.status,
      response.status === 429,
    );
  }

  const data = (await response.json()) as OpenAICompatibleChoiceResponse;
  const text = data.choices?.[0]?.message?.content?.trim();
  if (!text) {
    throw new ProviderAttemptError("Empty completion response", 502, false);
  }
  return text;
}

export interface AssistantFailoverDeps {
  callGemini?: typeof callGeminiProvider;
  callOpenAICompatible?: typeof callOpenAICompatibleProvider;
  envConfig?: ProviderEnvConfig;
  systemInstruction?: string;
}

export async function executeStudyAssistantFailover(
  messages: AssistantChatMessage[],
  deps: AssistantFailoverDeps = {},
): Promise<
  | { ok: true; data: AssistantSuccessPayload }
  | { ok: false; status: 429 | 503; error: AssistantErrorPayload }
> {
  const cfg = deps.envConfig ?? readProviderEnvConfig();
  const contextMessages = trimConversationContext(messages);
  const systemInstruction =
    deps.systemInstruction ?? getSystemPrompt(needsFullSiteKnowledge(contextMessages));
  const runGemini = deps.callGemini ?? callGeminiProvider;
  const runOpenAI = deps.callOpenAICompatible ?? callOpenAICompatibleProvider;
  const hasVisionAttachment = contextMessages.some((msg) => Boolean(msg.image));

  let sawAnyConfiguredKey = false;
  let sawRateLimit = false;

  // 1. Primary: Google Gemini Free Tier (text + multimodal vision)
  if (cfg.geminiApiKey) {
    sawAnyConfiguredKey = true;
    for (const model of cfg.geminiModels) {
      try {
        const reply = await runGemini(cfg.geminiApiKey, model, contextMessages, systemInstruction);
        return { ok: true, data: { reply, provider: "gemini", model } };
      } catch (err) {
        const info = classifyErrorStatus(err);
        if (info.isRateLimit) sawRateLimit = true;
        console.warn(
          `[study-assistant] Gemini (${model}) failed (${info.statusCode}); failing over.`,
        );
      }
    }
  }

  // Image/vision queries route exclusively to Gemini free multimodal so text-only fallbacks never hallucinate answers.
  if (hasVisionAttachment) {
    if (!cfg.geminiApiKey) {
      return {
        ok: false,
        status: 503,
        error: {
          code: "UNAVAILABLE",
          error:
            "تحليل الصور يتطلب تفعيل مفتاح Google Gemini المجاني على الخادم. يمكنك كتابة المسألة نصياً الآن وسأحلها لك فوراً.",
        },
      };
    }

    return sawRateLimit
      ? {
          ok: false,
          status: 429,
          error: {
            code: "RATE_LIMITED",
            error:
              "خادم قراءة الصور المجاني وصل للحد المؤقت لكثرة الطلبات. انتظر ثواني قليلة ثم أعد المحاولة، أو اكتب نص المسألة مباشرة.",
          },
        }
      : {
          ok: false,
          status: 503,
          error: {
            code: "UNAVAILABLE",
            error:
              "تعذر تحليل الصورة المرفقة حالياً. يُرجى التأكد من وضوح الصورة والمحاولة مجدداً أو كتابة السؤال نصياً.",
          },
        };
  }

  // 2. Fallback 1: Groq Cloud Free Tier (text queries)
  if (cfg.groqApiKey) {
    sawAnyConfiguredKey = true;
    for (const model of cfg.groqModels) {
      try {
        const reply = await runOpenAI({
          endpoint: "https://api.groq.com/openai/v1/chat/completions",
          apiKey: cfg.groqApiKey,
          model,
          messages: contextMessages,
          systemInstruction,
          timeoutMs: GROQ_TIMEOUT_MS,
        });
        return { ok: true, data: { reply, provider: "groq", model } };
      } catch (err) {
        const info = classifyErrorStatus(err);
        if (info.isRateLimit) sawRateLimit = true;
        console.warn(
          `[study-assistant] Groq (${model}) failed (${info.statusCode}); failing over.`,
        );
      }
    }
  }

  // 3. Fallback 2: OpenRouter Free Router (openrouter/free)
  if (cfg.openrouterApiKey) {
    sawAnyConfiguredKey = true;
    try {
      const reply = await runOpenAI({
        endpoint: "https://openrouter.ai/api/v1/chat/completions",
        apiKey: cfg.openrouterApiKey,
        model: cfg.openrouterModel,
        messages: contextMessages,
        systemInstruction,
        timeoutMs: OPENROUTER_TIMEOUT_MS,
        extraHeaders: {
          "HTTP-Referer": cfg.siteReferer,
          "X-Title": "Mafateeh Al-Najah Study Assistant",
        },
      });
      return {
        ok: true,
        data: { reply, provider: "openrouter", model: cfg.openrouterModel },
      };
    } catch (err) {
      const info = classifyErrorStatus(err);
      if (info.isRateLimit) sawRateLimit = true;
      console.warn(
        `[study-assistant] OpenRouter (${cfg.openrouterModel}) failed (${info.statusCode}).`,
      );
    }
  }

  if (!sawAnyConfiguredKey) {
    return {
      ok: false,
      status: 503,
      error: {
        code: "UNAVAILABLE",
        error:
          "المساعد الدراسي الذكي بانتظار تفعيل مفاتيح الخادم المجانية (Gemini أو Groq أو OpenRouter). يمكنك الاستفادة من الملازم والكتب الرسمية في الأقسام الآن.",
      },
    };
  }

  if (sawRateLimit) {
    return {
      ok: false,
      status: 429,
      error: {
        code: "RATE_LIMITED",
        error:
          "وصلت الخوادم المجانية للحد المؤقت لكثرة أسئلة الطلبة الآن. انتظر ثواني قليلة ثم أعد المحاولة، أو تصفّح الملازم والكتب مباشرة.",
      },
    };
  }

  return {
    ok: false,
    status: 503,
    error: {
      code: "UNAVAILABLE",
      error: "تعذر الحصول على رد من المساعد الدراسي حالياً. يُرجى المحاولة مجدداً بعد لحظات.",
    },
  };
}

function jsonResponse(
  body: unknown,
  status: number,
  extraHeaders?: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...(extraHeaders ?? {}),
    },
  });
}

export async function handleStudyAssistantRequest(
  request: Request,
  deps?: AssistantFailoverDeps,
): Promise<Response> {
  if (request.method.toUpperCase() !== "POST") {
    return jsonResponse({ code: "BAD_REQUEST", error: "طريقة الطلب غير مدعومة." }, 405, {
      Allow: "POST",
    });
  }

  const clientIp = extractClientIp(request);
  const limit = assistantRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return jsonResponse(
      {
        code: "RATE_LIMITED",
        error: "تجاوزت الحد المؤقت للأسئلة في الدقيقة. انتظر قليلاً ثم أعد المحاولة.",
      },
      429,
      { "Retry-After": String(limit.resetSeconds) },
    );
  }

  const contentType = request.headers.get("content-type")?.toLowerCase() ?? "";
  if (!contentType.includes("application/json")) {
    return jsonResponse({ code: "BAD_REQUEST", error: "صيغة البيانات غير صالحة." }, 415);
  }

  let rawBody = "";
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse({ code: "BAD_REQUEST", error: "تعذر قراءة الطلب." }, 400);
  }

  if (new TextEncoder().encode(rawBody).length > MAX_BODY_BYTES) {
    return jsonResponse(
      { code: "BAD_REQUEST", error: "حجم الرسالة أو الصورة أطول من المسموح به." },
      413,
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ code: "BAD_REQUEST", error: "بيانات JSON غير صالحة." }, 400);
  }

  const messages = validateAssistantMessages(parsedJson);
  if (!messages) {
    return jsonResponse(
      { code: "BAD_REQUEST", error: "يرجى كتابة سؤال دراسي صحيح أو إرفاق صورة واضحة." },
      400,
    );
  }

  const result = await executeStudyAssistantFailover(messages, deps);
  if (!result.ok) {
    return jsonResponse(result.error, result.status);
  }

  return jsonResponse(result.data, 200);
}
