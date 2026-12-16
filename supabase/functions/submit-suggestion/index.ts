declare const Deno: {
  env: {
    get(key: string): string | undefined;
  };
  serve(handler: (req: Request) => Response | Promise<Response>): void;
};

const SUGGESTION_MAX_LENGTH = 400;
const AUTHOR_NAME_MAX_LENGTH = 60;
const DEFAULT_AUTHOR_NAME = "زائر";
const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

const corsHeaders: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
};

const INJECTION_PATTERNS: RegExp[] = [
  /<\s*script/i,
  /<\s*\/\s*script/i,
  /javascript\s*:/i,
  /vbscript\s*:/i,
  /data\s*:\s*text\/html/i,
  /on(?:error|load|click|mouseover|focus|blur|submit|input|change)\s*=/i,
  /<\s*(?:iframe|embed|object|form|img|svg|video|audio|link|meta)\b/i,
  /\b(?:union\s+all\s+select|union\s+select|drop\s+table|truncate\s+table|insert\s+into|delete\s+from|update\s+\w+\s+set)\b/i,
  /--\s*$|\/\*|\*\/|;\s*drop\b/i,
  /\bor\b\s+1\s*=\s*1|\band\b\s+1\s*=\s*1/i,
  /<\s*\/\s*(?:b|i|u|div|span|p)\s*>/i,
  /\b(?:eval|exec|system|passthru|shell_exec)\s*\(/i,
];

function stripUnsafeControlChars(value: string, preserveNewlines: boolean): string {
  let result = "";
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (preserveNewlines && (code === 10 || code === 13)) {
      if (code === 10) result += "\n";
      continue;
    }
    if ((code >= 0 && code <= 31) || code === 127) {
      continue;
    }
    result += value[i];
  }
  return result;
}

function stripMarkupTags(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&lt;[^&]*&gt;/g, " ")
    .replace(/&#\d+;?/g, " ")
    .replace(/&[a-z]+;/gi, " ");
}

function containsMaliciousPayload(value: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(value));
}

function sanitizeSuggestionContent(raw: string): string {
  return stripUnsafeControlChars(stripMarkupTags(raw), true)
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, SUGGESTION_MAX_LENGTH);
}

function sanitizeAuthorName(raw: string): string {
  const cleaned = stripUnsafeControlChars(stripMarkupTags(raw), false).replace(/\s+/g, " ").trim();
  if (!cleaned) return DEFAULT_AUTHOR_NAME;
  return cleaned.slice(0, AUTHOR_NAME_MAX_LENGTH);
}

function jsonResponse(payload: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json; charset=utf-8",
    },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return jsonResponse({ error: "طريقة الطلب غير مدعومة." }, 405);
  }

  const turnstileSecret = Deno.env.get("TURNSTILE_SECRET_KEY")?.trim() ?? "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim() ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim() ?? "";

  if (!turnstileSecret || !supabaseUrl || !serviceRoleKey) {
    return jsonResponse({ error: "تعذّر إكمال التحقق الأمني على الخادم حالياً." }, 500);
  }

  let body: Record<string, unknown>;
  try {
    const parsed = await req.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return jsonResponse({ error: "بيانات الطلب غير صالحة." }, 400);
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "تعذّر قراءة بيانات الطلب." }, 400);
  }

  if (typeof body["honeypot"] === "string" && body["honeypot"].trim().length > 0) {
    return jsonResponse({ error: "تعذّر حفظ الاقتراح. حاول مرة أخرى." }, 400);
  }

  const rawToken = typeof body["turnstileToken"] === "string" ? body["turnstileToken"].trim() : "";
  if (!rawToken || rawToken.length > 4096) {
    return jsonResponse({ error: "يرجى إكمال التحقق الأمني (Turnstile) قبل إرسال الاقتراح." }, 400);
  }

  const rawContent = typeof body["content"] === "string" ? body["content"] : "";
  const rawAuthor =
    typeof body["author_name"] === "string"
      ? body["author_name"]
      : typeof body["authorName"] === "string"
        ? body["authorName"]
        : "";

  if (rawContent.trim().length === 0) {
    return jsonResponse({ error: "يرجى كتابة نص الاقتراح قبل الإرسال." }, 400);
  }

  if (rawContent.trim().length > SUGGESTION_MAX_LENGTH) {
    return jsonResponse({ error: `يجب ألا يتجاوز نص الاقتراح ${SUGGESTION_MAX_LENGTH} حرف.` }, 400);
  }

  const cleanedContent = sanitizeSuggestionContent(rawContent);
  if (!cleanedContent || containsMaliciousPayload(cleanedContent)) {
    return jsonResponse({ error: "يرجى كتابة نص اقتراح صالح قبل الإرسال." }, 400);
  }

  const cleanedAuthor = sanitizeAuthorName(rawAuthor);
  if (containsMaliciousPayload(cleanedAuthor)) {
    return jsonResponse({ error: "يرجى إدخال اسم كاتب صالح." }, 400);
  }

  const remoteIp =
    req.headers.get("cf-connecting-ip")?.trim() ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "";

  const verifyForm = new URLSearchParams();
  verifyForm.set("secret", turnstileSecret);
  verifyForm.set("response", rawToken);
  if (remoteIp) {
    verifyForm.set("remoteip", remoteIp);
  }

  let verified = false;
  try {
    const verifyRes = await fetch(TURNSTILE_VERIFY_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: verifyForm.toString(),
    });
    if (verifyRes.ok) {
      const verifyData = (await verifyRes.json()) as { success?: boolean };
      verified = verifyData?.success === true;
    }
  } catch {
    return jsonResponse({ error: "تعذّر الاتصال بخدمة التحقق الأمني. حاول مرة أخرى." }, 502);
  }

  if (!verified) {
    return jsonResponse(
      { error: "فشل التحقق الأمني (Turnstile). يرجى إعادة التحقق والمحاولة." },
      403,
    );
  }

  const normalizedBaseUrl = supabaseUrl.replace(/\/+$/, "");
  try {
    const insertRes = await fetch(`${normalizedBaseUrl}/rest/v1/suggestions`, {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        content: cleanedContent,
        author_name: cleanedAuthor,
        likes_count: 0,
        dislikes_count: 0,
        is_approved: false,
      }),
    });

    if (!insertRes.ok) {
      return jsonResponse({ error: "تعذّر حفظ الاقتراح في قاعدة البيانات. حاول مرة أخرى." }, 500);
    }

    const rows = (await insertRes.json()) as Record<string, unknown>[];
    const suggestion = rows[0] ?? {
      content: cleanedContent,
      author_name: cleanedAuthor,
      likes_count: 0,
      dislikes_count: 0,
      is_approved: false,
    };

    return jsonResponse({ suggestion }, 201);
  } catch {
    return jsonResponse({ error: "تعذّر حفظ الاقتراح. حاول مرة أخرى." }, 500);
  }
});
