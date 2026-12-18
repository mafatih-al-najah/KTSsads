import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL =
  (import.meta.env?.["VITE_SUPABASE_URL"] as string | undefined)?.trim() ||
  "https://goccwwzasuimuekszxjc.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY =
  (import.meta.env?.["VITE_SUPABASE_ANON_KEY"] as string | undefined)?.trim() ||
  (import.meta.env?.["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined)?.trim() ||
  "sb_publishable_mOPR3DlEsbyHVRqAUtMVig_4yvUmQHq";

if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(SUPABASE_URL)) {
  throw new Error("VITE_SUPABASE_URL must be a valid https://*.supabase.co URL");
}
if (!SUPABASE_PUBLISHABLE_KEY) {
  throw new Error("VITE_SUPABASE_ANON_KEY is required");
}

export const OWNER_USERNAME = "Domustéon";
export const OWNER_EMAIL = "Sx97623@gmail.com";

export const SUGGESTION_MAX_LENGTH = 400;
export const AUTHOR_NAME_MAX_LENGTH = 60;
export const DEFAULT_AUTHOR_NAME = "زائر";
export const SUGGESTION_COOLDOWN_MS = 10_000;

export type VoteType = "like" | "dislike";

export type OwnerSessionUser = {
  email: string;
};

export type Suggestion = {
  id: string;
  content: string;
  author_name: string;
  likes_count: number;
  dislikes_count: number;
  is_approved: boolean;
  created_at: string;
};

export type SuggestionInsert = {
  id?: string;
  content: string;
  author_name: string;
  likes_count?: number;
  dislikes_count?: number;
  is_approved?: boolean;
  created_at?: string;
};

export type SuggestionUpdate = {
  content?: string;
  author_name?: string;
  likes_count?: number;
  dislikes_count?: number;
  is_approved?: boolean;
};

export type SiteAnalytics = {
  id: number;
  views_count: number;
  visits_count: number;
  total_views?: number | null;
  updated_at?: string | null;
};

export type SiteAnalyticsSummary = {
  viewsCount: number;
  visitsCount: number;
};

export type TreeOrnamentRow = {
  id: string;
  tree_index?: number | null;
  tree_id?: string | null;
  x: number;
  y: number;
  type: string;
  color: string;
  student_name?: string | null;
  created_at: string;
};

export type TreeOrnamentInsert = {
  id?: string;
  tree_index?: number;
  tree_id?: string;
  x: number;
  y: number;
  type: string;
  color: string;
  student_name?: string;
  client_token?: string;
  created_at?: string;
};

export type SuggestionsDatabase = {
  public: {
    Tables: {
      suggestions: {
        Row: Suggestion;
        Insert: SuggestionInsert;
        Update: SuggestionUpdate;
        Relationships: [];
      };
      site_analytics: {
        Row: SiteAnalytics;
        Insert: Partial<SiteAnalytics>;
        Update: Partial<SiteAnalytics>;
        Relationships: [];
      };
      tree_ornaments: {
        Row: TreeOrnamentRow;
        Insert: TreeOrnamentInsert;
        Update: Partial<TreeOrnamentInsert>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      track_site_visit: {
        Args: { is_new_visitor?: boolean };
        Returns: unknown;
      };
      increment_page_view: {
        Args: Record<string, never>;
        Returns: unknown;
      };
      increment_visit: {
        Args: { p_visitor_id?: string | null };
        Returns: unknown;
      };
      increment_site_views: {
        Args: Record<string, never>;
        Returns: unknown;
      };
      delete_own_ornament: {
        Args: { p_id: string; p_token: string };
        Returns: boolean;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

function isOpaquePublishableKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createReusableSupabaseFetch(supabaseKey: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(
      typeof Request !== "undefined" && input instanceof Request ? input.headers : undefined,
    );

    if (init?.headers) {
      new Headers(init.headers).forEach((value, key) => headers.set(key, value));
    }

    // Remove the opaque publishable key when sent as a synthetic Bearer token, while preserving real user JWTs.
    if (
      isOpaquePublishableKey(supabaseKey) &&
      headers.get("Authorization") === `Bearer ${supabaseKey}`
    ) {
      headers.delete("Authorization");
    }

    headers.set("apikey", supabaseKey);
    return fetch(input, { ...init, headers });
  };
}

let cachedClient: SupabaseClient<SuggestionsDatabase> | undefined;

export function getSupabaseClient(): SupabaseClient<SuggestionsDatabase> {
  if (!cachedClient) {
    cachedClient = createClient<SuggestionsDatabase>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      global: {
        fetch: createReusableSupabaseFetch(SUPABASE_PUBLISHABLE_KEY),
      },
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    });
  }
  return cachedClient;
}

export const supabaseClient: SupabaseClient<SuggestionsDatabase> = new Proxy(
  {} as SupabaseClient<SuggestionsDatabase>,
  {
    get(_, prop, receiver) {
      return Reflect.get(getSupabaseClient(), prop, receiver);
    },
  },
);

export function mapOwnerUsernameToEmail(rawUsername: string): string | null {
  const normalized = rawUsername
    .trim()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

  if (normalized === "domusteon" || normalized === OWNER_EMAIL.toLowerCase()) {
    return OWNER_EMAIL;
  }

  return null;
}

export function isOwnerUser(user: { email?: string | null } | null | undefined): boolean {
  return (user?.email ?? "").trim().toLowerCase() === OWNER_EMAIL.toLowerCase();
}

export async function getOwnerSession(): Promise<OwnerSessionUser | null> {
  const { data, error } = await supabaseClient.auth.getSession();
  if (error || !isOwnerUser(data.session?.user)) {
    return null;
  }
  return { email: data.session?.user.email ?? OWNER_EMAIL };
}

export function subscribeToOwnerAuthChanges(
  onAuthChange: (owner: OwnerSessionUser | null) => void,
): () => void {
  const { data } = supabaseClient.auth.onAuthStateChange((_event, session) => {
    onAuthChange(isOwnerUser(session?.user) ? { email: session?.user.email ?? OWNER_EMAIL } : null);
  });

  return () => {
    data.subscription.unsubscribe();
  };
}

export async function signInAsOwner(input: {
  username: string;
  password: string;
}): Promise<OwnerSessionUser> {
  const GENERIC_OWNER_LOGIN_ERROR = "بيانات الدخول غير صحيحة أو تم تقييد المحاولات مؤقتاً";

  const username = input.username.trim().slice(0, 60);
  const email = mapOwnerUsernameToEmail(username);
  if (!email || !input.password || input.password.length > 128) {
    throw new Error(GENERIC_OWNER_LOGIN_ERROR);
  }

  const { data, error } = await supabaseClient.auth.signInWithPassword({
    email,
    password: input.password,
  });

  if (error || !isOwnerUser(data.user)) {
    throw new Error(GENERIC_OWNER_LOGIN_ERROR);
  }

  return { email: data.user?.email ?? OWNER_EMAIL };
}

export async function signOutOwner(): Promise<void> {
  const { error } = await supabaseClient.auth.signOut();
  if (error) {
    throw new Error(error.message || "تعذّر تسجيل الخروج حالياً.");
  }
}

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

export function containsMaliciousPayload(value: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(value));
}

function stripMarkupTags(value: string): string {
  return value
    .replace(/<[^>]*>/g, " ")
    .replace(/&lt;[^&]*&gt;/g, " ")
    .replace(/&#\d+;?/g, " ")
    .replace(/&[a-z]+;/gi, " ");
}

export function sanitizeSuggestionContent(raw: string): string {
  const cleaned = stripUnsafeControlChars(stripMarkupTags(raw), true)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return cleaned.slice(0, SUGGESTION_MAX_LENGTH);
}

export function sanitizeAuthorName(raw: string): string {
  const cleaned = stripUnsafeControlChars(stripMarkupTags(raw), false).replace(/\s+/g, " ").trim();
  if (!cleaned) return DEFAULT_AUTHOR_NAME;
  return cleaned.slice(0, AUTHOR_NAME_MAX_LENGTH);
}

export function normalizeSuggestionRow(row: Partial<Suggestion>): Suggestion {
  return {
    id: String(row.id ?? ""),
    content: String(row.content ?? ""),
    author_name: String(row.author_name ?? "").trim() || DEFAULT_AUTHOR_NAME,
    likes_count: Math.max(0, Number.isFinite(row.likes_count) ? Math.trunc(row.likes_count!) : 0),
    dislikes_count: Math.max(
      0,
      Number.isFinite(row.dislikes_count) ? Math.trunc(row.dislikes_count!) : 0,
    ),
    is_approved: Boolean(row.is_approved),
    created_at: String(row.created_at ?? new Date().toISOString()),
  };
}

export function sortSuggestions(items: readonly Suggestion[]): Suggestion[] {
  return [...items].sort((a, b) => {
    if (b.likes_count !== a.likes_count) {
      return b.likes_count - a.likes_count;
    }
    const timeDiff = Date.parse(b.created_at) - Date.parse(a.created_at);
    if (Number.isFinite(timeDiff) && timeDiff !== 0) {
      return timeDiff;
    }
    return b.id.localeCompare(a.id);
  });
}

const SUGGESTION_COLUMNS =
  "id, content, author_name, likes_count, dislikes_count, is_approved, created_at";

export async function fetchSuggestions(): Promise<Suggestion[]> {
  const { data, error } = await supabaseClient
    .from("suggestions")
    .select(SUGGESTION_COLUMNS)
    .eq("is_approved", true)
    .order("likes_count", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "تعذّر تحميل الاقتراحات حالياً.");
  }

  return sortSuggestions(
    (data ?? [])
      .map((row) => normalizeSuggestionRow(row as Partial<Suggestion>))
      .filter((row) => row.is_approved),
  );
}

export async function fetchPendingSuggestions(): Promise<Suggestion[]> {
  const owner = await getOwnerSession();
  if (!owner) {
    throw new Error("غير مصرح بعرض الاقتراحات المعلقة.");
  }

  const { data, error } = await supabaseClient
    .from("suggestions")
    .select(SUGGESTION_COLUMNS)
    .eq("is_approved", false)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "تعذّر تحميل الاقتراحات المنتظرة حالياً.");
  }

  return (data ?? [])
    .map((row) => normalizeSuggestionRow(row as Partial<Suggestion>))
    .filter((row) => !row.is_approved);
}

async function extractEdgeFunctionError(error: unknown, fallback: string): Promise<string> {
  if (error && typeof error === "object" && "context" in error) {
    const context = (error as { context?: unknown }).context;
    if (context && typeof (context as Response).clone === "function") {
      try {
        const parsed = (await (context as Response).clone().json()) as { error?: unknown };
        if (typeof parsed?.error === "string" && parsed.error.trim().length > 0) {
          return parsed.error.trim();
        }
      } catch {
        /* Ignore non-JSON error responses and fall back cleanly. */
      }
    }
  }

  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message;
  }

  return fallback;
}

export async function createSuggestion(input: {
  content: string;
  authorName?: string;
  turnstileToken: string;
  honeypot?: string;
}): Promise<Suggestion> {
  if (input.honeypot && input.honeypot.trim().length > 0) {
    throw new Error("تعذّر حفظ الاقتراح. حاول مرة أخرى.");
  }

  const token = input.turnstileToken?.trim() ?? "";
  if (!token || token.length > 4096) {
    throw new Error("يرجى إكمال التحقق الأمني (Turnstile) قبل إرسال الاقتراح.");
  }

  const cleanedContent = sanitizeSuggestionContent(input.content);
  if (!cleanedContent || containsMaliciousPayload(cleanedContent)) {
    throw new Error("يرجى كتابة نص الاقتراح قبل الإرسال.");
  }

  const cleanedAuthor = sanitizeAuthorName(input.authorName ?? "");
  if (containsMaliciousPayload(cleanedAuthor)) {
    throw new Error("يرجى كتابة نص الاقتراح قبل الإرسال.");
  }
  const createdAt = new Date().toISOString();

  const { data, error } = await supabaseClient.functions.invoke<{
    suggestion?: Partial<Suggestion>;
    error?: string;
  }>("submit-suggestion", {
    body: {
      content: cleanedContent,
      author_name: cleanedAuthor,
      turnstileToken: token,
    },
  });

  if (error) {
    const message = await extractEdgeFunctionError(
      error,
      "تعذّر التحقق أو حفظ الاقتراح. حاول مرة أخرى.",
    );
    throw new Error(message);
  }

  if (data?.error) {
    throw new Error(data.error);
  }

  const generatedId =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `pending-${Date.now()}`;

  return normalizeSuggestionRow(
    data?.suggestion ?? {
      id: generatedId,
      content: cleanedContent,
      author_name: cleanedAuthor,
      likes_count: 0,
      dislikes_count: 0,
      is_approved: false,
      created_at: createdAt,
    },
  );
}

export async function approveSuggestion(id: string): Promise<Suggestion> {
  const owner = await getOwnerSession();
  if (!owner) {
    throw new Error("غير مصرح باعتماد الاقتراحات.");
  }

  const { data, error } = await supabaseClient
    .from("suggestions")
    .update({ is_approved: true })
    .eq("id", id)
    .select(SUGGESTION_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || "تعذّر اعتماد الاقتراح حالياً.");
  }

  return normalizeSuggestionRow(data as Partial<Suggestion>);
}

export async function deleteSuggestion(id: string): Promise<void> {
  const owner = await getOwnerSession();
  if (!owner) {
    throw new Error("غير مصرح بحذف الاقتراحات.");
  }

  const { error } = await supabaseClient.from("suggestions").delete().eq("id", id);
  if (error) {
    throw new Error(error.message || "تعذّر حذف الاقتراح حالياً.");
  }
}

export function computeVoteTransition(params: {
  previousVote: VoteType | null;
  clickedVote: VoteType;
  likesCount: number;
  dislikesCount: number;
}): {
  nextVote: VoteType | null;
  likesCount: number;
  dislikesCount: number;
  likeDelta: number;
  dislikeDelta: number;
} {
  const { previousVote, clickedVote, likesCount, dislikesCount } = params;
  const nextVote: VoteType | null = previousVote === clickedVote ? null : clickedVote;

  const likeDelta = (nextVote === "like" ? 1 : 0) - (previousVote === "like" ? 1 : 0);
  const dislikeDelta = (nextVote === "dislike" ? 1 : 0) - (previousVote === "dislike" ? 1 : 0);

  return {
    nextVote,
    likesCount: Math.max(0, likesCount + likeDelta),
    dislikesCount: Math.max(0, dislikesCount + dislikeDelta),
    likeDelta,
    dislikeDelta,
  };
}

export async function submitSuggestionVote(params: {
  id: string;
  likeDelta: number;
  dislikeDelta: number;
  fallbackLikes: number;
  fallbackDislikes: number;
}): Promise<Suggestion> {
  const { id, likeDelta, dislikeDelta, fallbackLikes, fallbackDislikes } = params;

  let baseLikes = fallbackLikes;
  let baseDislikes = fallbackDislikes;

  const { data: latestRow } = await supabaseClient
    .from("suggestions")
    .select("likes_count, dislikes_count")
    .eq("id", id)
    .maybeSingle();

  if (latestRow) {
    baseLikes = Math.max(0, Number(latestRow.likes_count ?? fallbackLikes));
    baseDislikes = Math.max(0, Number(latestRow.dislikes_count ?? fallbackDislikes));
  }

  const nextLikes = Math.max(0, baseLikes + likeDelta);
  const nextDislikes = Math.max(0, baseDislikes + dislikeDelta);

  const { data, error } = await supabaseClient
    .from("suggestions")
    .update({
      likes_count: nextLikes,
      dislikes_count: nextDislikes,
    })
    .eq("id", id)
    .select(SUGGESTION_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || "تعذّر تحديث التقييم حالياً.");
  }

  return normalizeSuggestionRow(data as Partial<Suggestion>);
}

export function subscribeToSuggestions(onChange: () => void): () => void {
  const channel = supabaseClient
    .channel(`suggestions-realtime-${Math.random().toString(36).slice(2, 8)}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "suggestions",
      },
      () => {
        onChange();
      },
    )
    .subscribe();

  return () => {
    void supabaseClient.removeChannel(channel);
  };
}

export const UNIQUE_VISITOR_ID_KEY = "kts_unique_visitor_id";
export const SITE_VIEW_COUNTED_KEY = "kts_view_counted";
export const VISITOR_ID_STORAGE_KEY = UNIQUE_VISITOR_ID_KEY;
export const VISIT_RECORDED_STORAGE_KEY = "kts_visit_recorded_v1";

const VISITOR_ID_PATTERN = /^[A-Za-z0-9_-]{8,128}$/;

function sanitizeCounterValue(value: unknown): number {
  const numeric = Number(value ?? 0);
  return Number.isFinite(numeric) ? Math.max(0, Math.trunc(numeric)) : 0;
}

function generateVisitorId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
}

function isMissingDatabaseColumnOrFunctionError(
  error: { code?: string; message?: string } | null,
): boolean {
  if (!error) return false;
  if (error.code === "PGRST202" || error.code === "42703" || error.code === "42883") {
    return true;
  }
  const msg = (error.message ?? "").toLowerCase();
  return msg.includes("does not exist") || msg.includes("could not find the function");
}

export async function trackSiteVisitOnLoad(): Promise<{
  viewsTracked: boolean;
  isNewVisitor: boolean;
}> {
  if (typeof window === "undefined") {
    return { viewsTracked: false, isNewVisitor: false };
  }

  let isNewVisitor = false;
  let resolvedVisitorId: string | null = null;

  try {
    const existingVisitorId = window.localStorage.getItem(UNIQUE_VISITOR_ID_KEY)?.trim();
    if (!existingVisitorId || !VISITOR_ID_PATTERN.test(existingVisitorId)) {
      const uuid = generateVisitorId();
      window.localStorage.setItem(UNIQUE_VISITOR_ID_KEY, uuid);
      resolvedVisitorId = uuid;
      isNewVisitor = true;
    } else {
      resolvedVisitorId = existingVisitorId;
      isNewVisitor = false;
    }
  } catch {
    // If localStorage is blocked/unavailable, never inflate unique visits_count.
    isNewVisitor = false;
  }

  try {
    const { error } = await supabaseClient.rpc("track_site_visit", {
      is_new_visitor: isNewVisitor,
    });

    if (!error) {
      return { viewsTracked: true, isNewVisitor };
    }

    if (isMissingDatabaseColumnOrFunctionError(error)) {
      const viewRes = await supabaseClient.rpc("increment_page_view");
      if (isNewVisitor) {
        await supabaseClient.rpc(
          "increment_visit",
          resolvedVisitorId ? { p_visitor_id: resolvedVisitorId } : {},
        );
      }
      return { viewsTracked: !viewRes.error, isNewVisitor };
    }

    return { viewsTracked: false, isNewVisitor };
  } catch {
    return { viewsTracked: false, isNewVisitor };
  }
}

export async function trackPageViewOnly(): Promise<boolean> {
  if (typeof window === "undefined") {
    return false;
  }

  try {
    const { error } = await supabaseClient.rpc("track_site_visit", {
      is_new_visitor: false,
    });

    if (!error) {
      return true;
    }

    if (isMissingDatabaseColumnOrFunctionError(error)) {
      const fallbackRes = await supabaseClient.rpc("increment_page_view");
      return !fallbackRes.error;
    }

    return false;
  } catch {
    return false;
  }
}

export async function recordPageView(): Promise<boolean> {
  return trackPageViewOnly();
}

export async function recordVisitOncePerVisitor(): Promise<boolean> {
  const result = await trackSiteVisitOnLoad();
  return result.isNewVisitor;
}

export async function recordSiteViewOncePerSession(): Promise<boolean> {
  const result = await trackSiteVisitOnLoad();
  return result.viewsTracked;
}

export async function fetchSiteAnalytics(): Promise<SiteAnalyticsSummary> {
  const owner = await getOwnerSession();
  if (!owner) {
    throw new Error("غير مصرح بعرض إحصائيات الزيارات.");
  }

  const { data, error } = await supabaseClient
    .from("site_analytics")
    .select("visits_count, views_count")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    if (isMissingDatabaseColumnOrFunctionError(error)) {
      throw new Error(
        "لم يتم تفعيل عمودَي عدد الزيارات والمشاهدات في قاعدة البيانات بعد — يرجى تشغيل ملف الترحيل في Supabase.",
      );
    }

    throw new Error(error.message || "تعذّر تحميل إحصائيات الزيارات حالياً.");
  }

  return {
    visitsCount: sanitizeCounterValue(data?.visits_count),
    viewsCount: sanitizeCounterValue(data?.views_count),
  };
}

export async function fetchSiteTotalViews(): Promise<number> {
  const analytics = await fetchSiteAnalytics();
  return analytics.viewsCount;
}
