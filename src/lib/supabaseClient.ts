import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const SUPABASE_URL = "https://goccwwzasuimuekszxjc.supabase.co";
export const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_mOPR3DlEsbyHVRqAUtMVig_4yvUmQHq";

export const SUGGESTION_MAX_LENGTH = 400;
export const AUTHOR_NAME_MAX_LENGTH = 60;
export const DEFAULT_AUTHOR_NAME = "زائر";
export const SUGGESTION_COOLDOWN_MS = 10_000;

export type VoteType = "like" | "dislike";

export type Suggestion = {
  id: string;
  content: string;
  author_name: string;
  likes_count: number;
  dislikes_count: number;
  created_at: string;
};

export type SuggestionInsert = {
  id?: string;
  content: string;
  author_name: string;
  likes_count?: number;
  dislikes_count?: number;
  created_at?: string;
};

export type SuggestionUpdate = {
  content?: string;
  author_name?: string;
  likes_count?: number;
  dislikes_count?: number;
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
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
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

    // Supabase publishable keys are opaque API keys rather than JWT bearer tokens.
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
        persistSession: false,
        autoRefreshToken: false,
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

export function sanitizeSuggestionContent(raw: string): string {
  const cleaned = stripUnsafeControlChars(raw, true)
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return cleaned.slice(0, SUGGESTION_MAX_LENGTH);
}

export function sanitizeAuthorName(raw: string): string {
  const cleaned = stripUnsafeControlChars(raw, false).replace(/\s+/g, " ").trim();
  if (!cleaned) return DEFAULT_AUTHOR_NAME;
  return cleaned.slice(0, AUTHOR_NAME_MAX_LENGTH);
}

export function normalizeSuggestionRow(row: Suggestion): Suggestion {
  return {
    id: String(row.id),
    content: String(row.content ?? ""),
    author_name: String(row.author_name ?? "").trim() || DEFAULT_AUTHOR_NAME,
    likes_count: Math.max(0, Number.isFinite(row.likes_count) ? Math.trunc(row.likes_count) : 0),
    dislikes_count: Math.max(
      0,
      Number.isFinite(row.dislikes_count) ? Math.trunc(row.dislikes_count) : 0,
    ),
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

const SUGGESTION_COLUMNS = "id, content, author_name, likes_count, dislikes_count, created_at";

export async function fetchSuggestions(): Promise<Suggestion[]> {
  const { data, error } = await supabaseClient
    .from("suggestions")
    .select(SUGGESTION_COLUMNS)
    .order("likes_count", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(error.message || "تعذّر تحميل الاقتراحات حالياً.");
  }

  return sortSuggestions((data ?? []).map((row) => normalizeSuggestionRow(row as Suggestion)));
}

export async function createSuggestion(input: {
  content: string;
  authorName?: string;
}): Promise<Suggestion> {
  const cleanedContent = sanitizeSuggestionContent(input.content);
  if (!cleanedContent) {
    throw new Error("يرجى كتابة نص الاقتراح قبل الإرسال.");
  }

  const cleanedAuthor = sanitizeAuthorName(input.authorName ?? "");

  const { data, error } = await supabaseClient
    .from("suggestions")
    .insert({
      content: cleanedContent,
      author_name: cleanedAuthor,
      likes_count: 0,
      dislikes_count: 0,
    })
    .select(SUGGESTION_COLUMNS)
    .single();

  if (error || !data) {
    throw new Error(error?.message || "تعذّر حفظ الاقتراح. حاول مرة أخرى.");
  }

  return normalizeSuggestionRow(data as Suggestion);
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

  return normalizeSuggestionRow(data as Suggestion);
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
