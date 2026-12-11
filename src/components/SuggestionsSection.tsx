import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  Award,
  Check,
  ChevronDown,
  Clock,
  Loader2,
  LockKeyhole,
  LogOut,
  MessageSquarePlus,
  Palette,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
  X,
} from "lucide-react";
import { OwnerViewsCard } from "@/components/OwnerSiteAnalytics";
import {
  approveSuggestion,
  AUTHOR_NAME_MAX_LENGTH,
  computeVoteTransition,
  createSuggestion,
  DEFAULT_AUTHOR_NAME,
  deleteSuggestion,
  fetchPendingSuggestions,
  fetchSuggestions,
  getOwnerSession,
  OWNER_USERNAME,
  sanitizeSuggestionContent,
  signInAsOwner,
  signOutOwner,
  sortSuggestions,
  submitSuggestionVote,
  subscribeToOwnerAuthChanges,
  subscribeToSuggestions,
  SUGGESTION_COOLDOWN_MS,
  SUGGESTION_MAX_LENGTH,
  type OwnerSessionUser,
  type Suggestion,
  type VoteType,
} from "@/lib/supabaseClient";

const VOTES_STORAGE_KEY = "suggestions_votes_v1";
const COOLDOWN_STORAGE_KEY = "suggestions_last_submitted_at_v1";
const HONEYPOT_FIELD_NAME = "website_url_confirmation";

interface ThemePreset {
  id: string;
  label: string;
  primary: string;
  accent: string;
}

const PREVIEW_THEME_PRESETS: readonly ThemePreset[] = [
  { id: "emerald", label: "زمردي", primary: "#0f766e", accent: "#2dd4bf" },
  { id: "indigo", label: "نيلي", primary: "#4338ca", accent: "#818cf8" },
  { id: "rose", label: "ياقوتي", primary: "#be123c", accent: "#fb7185" },
  { id: "amber", label: "كهرماني", primary: "#b45309", accent: "#fbbf24" },
  { id: "sky", label: "سماوي", primary: "#0369a1", accent: "#38bdf8" },
];

type VoteMap = Record<string, VoteType>;

function readStoredVotes(): VoteMap {
  try {
    const raw = window.localStorage.getItem(VOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const next: VoteMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (val === "like" || val === "dislike") {
        next[key] = val;
      }
    }
    return next;
  } catch {
    return {};
  }
}

function writeStoredVotes(votes: VoteMap): void {
  try {
    window.localStorage.setItem(VOTES_STORAGE_KEY, JSON.stringify(votes));
  } catch {
    /* Storage may be unavailable in restricted contexts. */
  }
}

function readCooldownRemainingSec(): number {
  try {
    const raw = window.localStorage.getItem(COOLDOWN_STORAGE_KEY);
    if (!raw) return 0;
    const lastMs = Number(raw);
    if (!Number.isFinite(lastMs)) return 0;
    const remainingMs = lastMs + SUGGESTION_COOLDOWN_MS - Date.now();
    return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
  } catch {
    return 0;
  }
}

function writeCooldownTimestamp(timestampMs: number): void {
  try {
    window.localStorage.setItem(COOLDOWN_STORAGE_KEY, String(timestampMs));
  } catch {
    /* Storage may be unavailable in restricted contexts. */
  }
}

function formatSuggestionTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "الآن";
  try {
    return new Intl.DateTimeFormat("ar-IQ", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export interface SuggestionsSectionProps {
  id?: string;
  showHeading?: boolean;
  showThemeTester?: boolean;
}

export function SuggestionsSection({
  id = "suggestions",
  showHeading = true,
  showThemeTester = false,
}: SuggestionsSectionProps) {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [pendingSuggestions, setPendingSuggestions] = useState<Suggestion[]>([]);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [moderationActionIds, setModerationActionIds] = useState<Record<string, boolean>>({});
  const [moderationError, setModerationError] = useState<string | null>(null);

  const [owner, setOwner] = useState<OwnerSessionUser | null>(null);
  const [ownerLoginOpen, setOwnerLoginOpen] = useState(false);
  const [ownerUsername, setOwnerUsername] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [ownerAuthLoading, setOwnerAuthLoading] = useState(false);
  const [ownerAuthError, setOwnerAuthError] = useState<string | null>(null);
  const [ownerLockRemainingMs, setOwnerLockRemainingMs] = useState(0);

  const [content, setContent] = useState("");
  const [authorName, setAuthorName] = useState("");
  const [honeypotValue, setHoneypotValue] = useState("");
  const [isComposerFocused, setIsComposerFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState(0);

  const [votes, setVotes] = useState<VoteMap>({});
  const [pendingVoteIds, setPendingVoteIds] = useState<Record<string, boolean>>({});
  const [voteError, setVoteError] = useState<string | null>(null);

  const [testerOpen, setTesterOpen] = useState(false);
  const [customTheme, setCustomTheme] = useState<{ primary: string; accent: string } | null>(null);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const cardElementsRef = useRef<Map<string, HTMLElement>>(new Map());
  const prevTopsRef = useRef<Map<string, number>>(new Map());
  const shouldAnimateOrderRef = useRef(false);
  const ownerRef = useRef<OwnerSessionUser | null>(null);
  ownerRef.current = owner;

  const captureCardPositions = useCallback(() => {
    if (prefersReducedMotion) return;
    const positions = new Map<string, number>();
    cardElementsRef.current.forEach((el, itemId) => {
      positions.set(itemId, el.getBoundingClientRect().top);
    });
    prevTopsRef.current = positions;
    shouldAnimateOrderRef.current = true;
  }, [prefersReducedMotion]);

  const setCardElement = useCallback(
    (itemId: string) => (el: HTMLElement | null) => {
      if (el) {
        cardElementsRef.current.set(itemId, el);
      } else {
        cardElementsRef.current.delete(itemId);
      }
    },
    [],
  );

  // Smooth FLIP vertical reordering animation whenever ranked order changes
  useLayoutEffect(() => {
    if (!shouldAnimateOrderRef.current || prefersReducedMotion) {
      shouldAnimateOrderRef.current = false;
      return;
    }
    shouldAnimateOrderRef.current = false;

    const prevTops = prevTopsRef.current;
    if (prevTops.size === 0) return;

    cardElementsRef.current.forEach((el, itemId) => {
      const prevTop = prevTops.get(itemId);
      if (prevTop === undefined) return;
      const nextTop = el.getBoundingClientRect().top;
      const deltaY = prevTop - nextTop;
      if (Math.abs(deltaY) < 2) return;

      el.style.transition = "none";
      el.style.transform = `translateY(${deltaY}px)`;

      requestAnimationFrame(() => {
        el.style.transition = "transform 420ms cubic-bezier(0.16, 1, 0.3, 1)";
        el.style.transform = "translateY(0)";
      });
    });
  }, [suggestions, prefersReducedMotion]);

  const loadPendingSuggestions = useCallback(async (options?: { silent?: boolean }) => {
    const silent = options?.silent ?? false;
    if (!silent) {
      setPendingLoading(true);
    }
    setModerationError(null);
    try {
      const pending = await fetchPendingSuggestions();
      setPendingSuggestions(pending);
    } catch (err) {
      if (!silent) {
        setModerationError(err instanceof Error ? err.message : "تعذّر تحميل الاقتراحات المنتظرة.");
      }
    } finally {
      if (!silent) {
        setPendingLoading(false);
      }
    }
  }, []);

  const loadSuggestions = useCallback(
    async (options?: { animateReorder?: boolean; silent?: boolean }) => {
      const silent = options?.silent ?? false;
      if (!silent) {
        setLoading(true);
      }
      setLoadError(null);
      try {
        const rows = await fetchSuggestions();
        if (options?.animateReorder) {
          captureCardPositions();
        }
        setSuggestions(rows);
      } catch (err) {
        if (!silent) {
          setLoadError(err instanceof Error ? err.message : "تعذّر تحميل الاقتراحات.");
        }
      } finally {
        if (!silent) {
          setLoading(false);
        }
      }
    },
    [captureCardPositions],
  );

  useEffect(() => {
    setVotes(readStoredVotes());
    setCooldownSec(readCooldownRemainingSec());

    let active = true;
    void getOwnerSession().then((sessionOwner) => {
      if (!active) return;
      setOwner(sessionOwner);
      if (sessionOwner) {
        void loadPendingSuggestions();
      }
    });

    const unsubscribeAuth = subscribeToOwnerAuthChanges((nextOwner) => {
      if (!active) return;
      setOwner(nextOwner);
      if (nextOwner) {
        void loadPendingSuggestions();
      } else {
        setPendingSuggestions([]);
      }
    });

    const syncAll = () => {
      void loadSuggestions({ animateReorder: true, silent: true });
      if (ownerRef.current) {
        void loadPendingSuggestions({ silent: true });
      }
    };

    if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
      const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
      const syncMotion = () => setPrefersReducedMotion(mql.matches);
      syncMotion();
      mql.addEventListener?.("change", syncMotion);
      void loadSuggestions();
      const unsubscribeRealtime = subscribeToSuggestions(syncAll);
      return () => {
        active = false;
        mql.removeEventListener?.("change", syncMotion);
        unsubscribeAuth();
        unsubscribeRealtime();
      };
    }

    void loadSuggestions();
    const unsubscribeRealtime = subscribeToSuggestions(syncAll);
    return () => {
      active = false;
      unsubscribeAuth();
      unsubscribeRealtime();
    };
  }, [loadSuggestions, loadPendingSuggestions]);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      const next = readCooldownRemainingSec();
      setCooldownSec(next);
    }, 500);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  useEffect(() => {
    if (!submitSuccess) return;
    const timer = window.setTimeout(() => setSubmitSuccess(null), 6500);
    return () => window.clearTimeout(timer);
  }, [submitSuccess]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;

    setSubmitError(null);
    setSubmitSuccess(null);

    const activeCooldown = readCooldownRemainingSec();
    if (activeCooldown > 0) {
      setCooldownSec(activeCooldown);
      setSubmitError(`يرجى الانتظار ${activeCooldown} ثوانٍ قبل إرسال اقتراح جديد.`);
      return;
    }

    const cleanedContent = sanitizeSuggestionContent(content);
    if (!cleanedContent) {
      setSubmitError("يرجى كتابة اقتراح واضح قبل النشر.");
      return;
    }

    setSubmitting(true);
    try {
      await createSuggestion({
        content: cleanedContent,
        authorName,
      });

      const nowMs = Date.now();
      writeCooldownTimestamp(nowMs);
      setCooldownSec(Math.ceil(SUGGESTION_COOLDOWN_MS / 1000));

      if (owner) {
        void loadPendingSuggestions({ silent: true });
      }

      setContent("");
      setAuthorName("");
      setSubmitSuccess("شكراً لاقتراحك! سيظهر للجميع فور مراجعته والموافقة عليه من قبل المالك.");
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "تعذّر نشر الاقتراح. حاول مرة أخرى.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprovePending = async (item: Suggestion) => {
    if (moderationActionIds[item.id]) return;
    setModerationError(null);
    setModerationActionIds((prev) => ({ ...prev, [item.id]: true }));
    try {
      const approved = await approveSuggestion(item.id);
      setPendingSuggestions((prev) => prev.filter((row) => row.id !== item.id));
      captureCardPositions();
      setSuggestions((prev) => {
        const withoutDup = prev.filter((row) => row.id !== approved.id);
        return sortSuggestions([approved, ...withoutDup]);
      });
    } catch (err) {
      setModerationError(err instanceof Error ? err.message : "تعذّر اعتماد الاقتراح.");
    } finally {
      setModerationActionIds((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  };

  const handleDeleteSuggestion = async (item: Suggestion, fromPending: boolean) => {
    if (moderationActionIds[item.id]) return;
    setModerationError(null);
    setModerationActionIds((prev) => ({ ...prev, [item.id]: true }));
    try {
      await deleteSuggestion(item.id);
      if (fromPending) {
        setPendingSuggestions((prev) => prev.filter((row) => row.id !== item.id));
      } else {
        captureCardPositions();
        setSuggestions((prev) => prev.filter((row) => row.id !== item.id));
      }
    } catch (err) {
      setModerationError(err instanceof Error ? err.message : "تعذّر حذف الاقتراح.");
    } finally {
      setModerationActionIds((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  };

  const handleOwnerLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (ownerAuthLoading) return;
    setOwnerAuthError(null);
    setOwnerAuthLoading(true);
    try {
      const sessionOwner = await signInAsOwner({
        username: ownerUsername,
        password: ownerPassword,
      });
      setOwner(sessionOwner);
      setOwnerPassword("");
      setOwnerUsername("");
      setOwnerLoginOpen(false);
      await loadPendingSuggestions();
    } catch (err) {
      setOwnerAuthError(err instanceof Error ? err.message : "تعذّر تسجيل الدخول.");
    } finally {
      setOwnerAuthLoading(false);
    }
  };

  const handleOwnerLogout = async () => {
    if (ownerAuthLoading) return;
    setOwnerAuthError(null);
    setOwnerAuthLoading(true);
    try {
      await signOutOwner();
      setOwner(null);
      setPendingSuggestions([]);
    } catch (err) {
      setOwnerAuthError(err instanceof Error ? err.message : "تعذّر تسجيل الخروج.");
    } finally {
      setOwnerAuthLoading(false);
    }
  };

  const handleVote = async (item: Suggestion, clickedVote: VoteType) => {
    if (pendingVoteIds[item.id]) return;
    setVoteError(null);

    const previousVote = votes[item.id] ?? null;
    const transition = computeVoteTransition({
      previousVote,
      clickedVote,
      likesCount: item.likes_count,
      dislikesCount: item.dislikes_count,
    });

    const prevVotesSnapshot = votes;
    const nextVotes: VoteMap = { ...votes };
    if (transition.nextVote) {
      nextVotes[item.id] = transition.nextVote;
    } else {
      delete nextVotes[item.id];
    }

    // Optimistic update + animated reordering
    captureCardPositions();
    setVotes(nextVotes);
    writeStoredVotes(nextVotes);
    setPendingVoteIds((prev) => ({ ...prev, [item.id]: true }));

    setSuggestions((prev) =>
      sortSuggestions(
        prev.map((row) =>
          row.id === item.id
            ? {
                ...row,
                likes_count: transition.likesCount,
                dislikes_count: transition.dislikesCount,
              }
            : row,
        ),
      ),
    );

    try {
      const updated = await submitSuggestionVote({
        id: item.id,
        likeDelta: transition.likeDelta,
        dislikeDelta: transition.dislikeDelta,
        fallbackLikes: item.likes_count,
        fallbackDislikes: item.dislikes_count,
      });

      captureCardPositions();
      setSuggestions((prev) =>
        sortSuggestions(prev.map((row) => (row.id === updated.id ? updated : row))),
      );
    } catch (err) {
      // Roll back optimistic state if Supabase rejects or fails
      captureCardPositions();
      setVotes(prevVotesSnapshot);
      writeStoredVotes(prevVotesSnapshot);
      setSuggestions((prev) =>
        sortSuggestions(prev.map((row) => (row.id === item.id ? item : row))),
      );
      setVoteError(err instanceof Error ? err.message : "تعذّر حفظ تقييمك الآن.");
    } finally {
      setPendingVoteIds((prev) => {
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
    }
  };

  const remainingChars = SUGGESTION_MAX_LENGTH - content.length;
  const charProgress = Math.min(1, content.length / SUGGESTION_MAX_LENGTH);
  const isNearLimit = remainingChars <= 45;

  const sectionVars = useMemo(() => {
    const vars: Record<string, string> = {
      "--sug-primary": customTheme
        ? customTheme.primary
        : "var(--primary-color, var(--primary, var(--violet)))",
      "--sug-accent": customTheme
        ? customTheme.accent
        : "var(--accent-color, var(--accent, var(--lime)))",
    };
    if (customTheme) {
      vars["--primary-color"] = customTheme.primary;
      vars["--accent-color"] = customTheme.accent;
    }
    return vars as CSSProperties;
  }, [customTheme]);

  return (
    <section
      id={id}
      dir="rtl"
      aria-labelledby={`${id}-heading`}
      style={sectionVars}
      className="relative overflow-hidden py-12 md:py-16"
    >
      {/* Subtle ambient background accents adapted to theme */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-10 h-72 w-72 rounded-full blur-[95px] transition-colors duration-500"
        style={{
          background: "color-mix(in oklab, var(--sug-primary) 16%, transparent)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-10 h-72 w-72 rounded-full blur-[100px] transition-colors duration-500"
        style={{
          background: "color-mix(in oklab, var(--sug-accent) 18%, transparent)",
        }}
      />

      <div className="relative mx-auto max-w-5xl px-4">
        {showHeading && (
          <header className="mb-8 text-center md:mb-10">
            <p className="text-xs font-semibold text-muted-foreground sm:text-sm">
              صوت الطالب
              <span aria-hidden="true" className="mx-2 text-border">
                ·
              </span>
              تطوير مستمر
              <span aria-hidden="true" className="mx-2 text-border">
                ·
              </span>
              تصويت مباشر
            </p>
            <h2
              id={`${id}-heading`}
              className="mt-2 font-display text-2xl font-black text-balance sm:text-3xl md:text-4xl"
            >
              مساحة{" "}
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    "linear-gradient(120deg, var(--sug-primary), color-mix(in oklab, var(--sug-primary) 55%, var(--sug-accent)))",
                }}
              >
                الاقتراحات والأفكار
              </span>
            </h2>
            <p className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              اقترح ميزة جديدة، ملفاً تحتاجه، أو تحسيناً للمنصة — وصوّت للاقتراحات الأكثر فائدة لتتصدر
              القائمة تلقائياً.
            </p>
          </header>
        )}

        {!showHeading && (
          <h2 id={`${id}-heading`} className="sr-only">
            الاقتراحات
          </h2>
        )}

        {/* Artistic Suggestion Composer */}
        <div
          className="relative overflow-hidden rounded-[2rem] border bg-card/90 p-5 backdrop-blur-xl transition-all duration-300 sm:p-8"
          style={{
            borderColor: isComposerFocused
              ? "color-mix(in oklab, var(--sug-primary) 65%, var(--border))"
              : "color-mix(in oklab, var(--sug-primary) 24%, var(--border))",
            boxShadow: isComposerFocused
              ? "0 24px 60px -24px color-mix(in oklab, var(--sug-primary) 42%, transparent)"
              : "0 16px 42px -26px color-mix(in oklab, var(--sug-primary) 28%, transparent)",
          }}
        >
          {/* Decorative editorial corner highlight */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85 transition-opacity duration-300"
            style={{
              background:
                "linear-gradient(90deg, transparent, var(--sug-accent), var(--sug-primary), transparent)",
            }}
          />
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full blur-[65px] transition-opacity duration-300 ${
              isComposerFocused ? "opacity-90" : "opacity-45"
            }`}
            style={{
              background: "color-mix(in oklab, var(--sug-primary) 24%, transparent)",
            }}
          />

          <form onSubmit={handleSubmit} noValidate className="relative space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white shadow-sm transition-transform duration-300"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--sug-primary), color-mix(in oklab, var(--sug-primary) 65%, var(--sug-accent)))",
                    transform: isComposerFocused ? "scale(1.04)" : "scale(1)",
                  }}
                >
                  <MessageSquarePlus className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-extrabold text-foreground sm:text-xl">
                    أضف اقتراحك
                  </h3>
                  <p className="text-xs text-muted-foreground sm:text-sm">
                    تتم مراجعة الاقتراحات ونشرها فور موافقة المالك
                  </p>
                </div>
              </div>

              <span
                className={`font-mono text-xs font-semibold tabular-nums transition-colors ${
                  isNearLimit ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground"
                }`}
                aria-live="polite"
              >
                {content.length} / {SUGGESTION_MAX_LENGTH}
              </span>
            </div>

            <div>
              <label htmlFor={`${id}-content`} className="sr-only">
                نص الاقتراح
              </label>
              <textarea
                id={`${id}-content`}
                value={content}
                onChange={(e) => {
                  setContent(e.target.value.slice(0, SUGGESTION_MAX_LENGTH));
                  if (submitError) setSubmitError(null);
                }}
                onFocus={() => setIsComposerFocused(true)}
                onBlur={() => setIsComposerFocused(false)}
                maxLength={SUGGESTION_MAX_LENGTH}
                rows={isComposerFocused || content.length > 0 ? 4 : 3}
                placeholder="شاركنا فكرتك أو اقتراحك لتطوير المنصة..."
                className="w-full resize-none rounded-2xl border bg-background/85 px-4 py-3.5 text-sm leading-relaxed text-foreground placeholder:text-muted-foreground/75 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 sm:text-base"
                style={{
                  borderColor: isComposerFocused
                    ? "color-mix(in oklab, var(--sug-primary) 70%, var(--border))"
                    : "color-mix(in oklab, var(--border) 85%, transparent)",
                }}
              />
              {/* Thin live character progress hairline */}
              <div
                aria-hidden="true"
                className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-border/50"
              >
                <div
                  className="h-full origin-right rounded-full transition-transform duration-150"
                  style={{
                    background: isNearLimit
                      ? "linear-gradient(90deg, #f59e0b, var(--sug-primary))"
                      : "linear-gradient(90deg, var(--sug-accent), var(--sug-primary))",
                    transform: `scaleX(${charProgress})`,
                  }}
                />
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1 sm:max-w-xs">
                <label htmlFor={`${id}-author`} className="sr-only">
                  اسم الكاتب (اختياري)
                </label>
                <User
                  aria-hidden="true"
                  className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                />
                <input
                  id={`${id}-author`}
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value.slice(0, AUTHOR_NAME_MAX_LENGTH))}
                  onFocus={() => setIsComposerFocused(true)}
                  onBlur={() => setIsComposerFocused(false)}
                  maxLength={AUTHOR_NAME_MAX_LENGTH}
                  placeholder={`الاسم (اختياري · الافتراضي: ${DEFAULT_AUTHOR_NAME})`}
                  className="h-11 w-full rounded-xl border border-border/80 bg-background/85 pe-3.5 ps-10 text-sm text-foreground placeholder:text-muted-foreground/75 transition-colors focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || cooldownSec > 0}
                data-tactile="true"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-6 py-2.5 text-sm font-extrabold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-65 disabled:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
                style={{
                  background:
                    "linear-gradient(135deg, var(--sug-primary), color-mix(in oklab, var(--sug-primary) 62%, var(--sug-accent)))",
                  boxShadow:
                    "0 12px 28px -12px color-mix(in oklab, var(--sug-primary) 65%, transparent)",
                }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>جاري النشر...</span>
                  </>
                ) : cooldownSec > 0 ? (
                  <>
                    <Loader2 className="h-4 w-4" />
                    <span className="tabular-nums">انتظر {cooldownSec} ث</span>
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    <span>نشر الاقتراح</span>
                  </>
                )}
              </button>
            </div>

            {submitError && (
              <p
                role="alert"
                className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs font-semibold text-destructive sm:text-sm"
              >
                {submitError}
              </p>
            )}

            {submitSuccess && (
              <p
                role="status"
                className="flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-semibold text-foreground sm:text-sm"
                style={{
                  borderColor: "color-mix(in oklab, var(--sug-primary) 35%, transparent)",
                  backgroundColor: "color-mix(in oklab, var(--sug-primary) 10%, transparent)",
                }}
              >
                <Check className="h-4 w-4 shrink-0" style={{ color: "var(--sug-primary)" }} />
                <span>{submitSuccess}</span>
              </p>
            )}
          </form>
        </div>

        {/* Owner Analytics & Pending Moderation Panel (Visible Only When Authenticated as Domustéon) */}
        {owner && (
          <div className="mt-8 space-y-6">
            <OwnerViewsCard owner={owner} showLogout={false} useSectionAccent />

            <section
              aria-label="اقتراحات بانتظار الموافقة"
              data-testid="pending-moderation-panel"
              className="announce-in relative overflow-hidden rounded-[2rem] border bg-card/92 p-5 shadow-sm backdrop-blur-xl sm:p-7"
              style={{
                borderColor: "color-mix(in oklab, var(--sug-primary) 38%, var(--border))",
                boxShadow:
                  "0 18px 46px -26px color-mix(in oklab, var(--sug-primary) 40%, transparent)",
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                style={{
                  background:
                    "linear-gradient(90deg, transparent, var(--sug-primary), var(--sug-accent), transparent)",
                }}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-4">
                <div className="flex items-center gap-3">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white shadow-sm"
                    style={{
                      background:
                        "linear-gradient(135deg, var(--sug-primary), color-mix(in oklab, var(--sug-primary) 65%, var(--sug-accent)))",
                    }}
                  >
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-display text-base font-black text-foreground sm:text-lg">
                      اقتراحات بانتظار الموافقة
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono font-bold tabular-nums">
                        {pendingSuggestions.length}
                      </span>{" "}
                      قيد المراجعة قبل النشر العام
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void loadPendingSuggestions()}
                  disabled={pendingLoading}
                  className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground disabled:opacity-50"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${pendingLoading ? "animate-spin" : ""}`} />
                  <span>تحديث المعلقة</span>
                </button>
              </div>

              {moderationError && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs font-semibold text-destructive sm:text-sm"
                >
                  {moderationError}
                </p>
              )}

              {pendingLoading && pendingSuggestions.length === 0 ? (
                <div className="mt-4 space-y-3" aria-label="جاري تحميل الاقتراحات المعلقة">
                  <div className="h-20 animate-pulse rounded-2xl border border-border/60 bg-muted/50" />
                </div>
              ) : pendingSuggestions.length === 0 ? (
                <div className="mt-4 rounded-2xl border border-dashed border-border/70 bg-background/55 px-4 py-6 text-center text-sm text-muted-foreground">
                  لا توجد اقتراحات بانتظار الموافقة حالياً.
                </div>
              ) : (
                <ul className="mt-4 space-y-3" data-testid="pending-suggestions-list">
                  {pendingSuggestions.map((pendingItem) => {
                    const busy = Boolean(moderationActionIds[pendingItem.id]);
                    return (
                      <li
                        key={pendingItem.id}
                        className="rounded-2xl border border-border/75 bg-background/75 p-4 transition-colors sm:p-5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                              <Clock className="h-3.5 w-3.5" />
                              <span>قيد المراجعة</span>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-display font-bold text-foreground">
                              {pendingItem.author_name}
                            </span>
                            <span aria-hidden="true">·</span>
                            <time dateTime={pendingItem.created_at} className="tabular-nums">
                              {formatSuggestionTimestamp(pendingItem.created_at)}
                            </time>
                          </div>
                        </div>

                        <p className="mt-2.5 whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground sm:text-base">
                          {pendingItem.content}
                        </p>

                        <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-border/50 pt-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleApprovePending(pendingItem)}
                            className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl px-4 py-1.5 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 active:scale-95 disabled:opacity-60 sm:text-sm"
                            style={{
                              background:
                                "linear-gradient(135deg, var(--sug-primary), color-mix(in oklab, var(--sug-primary) 65%, var(--sug-accent)))",
                            }}
                          >
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            <span>موافقة ونشر</span>
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleDeleteSuggestion(pendingItem, true)}
                            className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-1.5 text-xs font-bold text-destructive transition hover:bg-destructive hover:text-white active:scale-95 disabled:opacity-60 sm:text-sm"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>رفض وحذف</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        )}

        {/* Live Ranked Feed Meta Header */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-3.5">
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <h3 className="font-display text-lg font-black text-foreground sm:text-xl">
              اقتراحات الطلبة
            </h3>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-xs font-bold tabular-nums sm:text-sm">
              {suggestions.length} اقتراح
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-xs sm:text-sm">مرتّبة تلقائياً حسب الأكثر تأييداً</span>
          </div>

          <button
            type="button"
            onClick={() => void loadSuggestions({ animateReorder: true })}
            disabled={loading}
            className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-bold text-muted-foreground transition-colors hover:bg-secondary/70 hover:text-foreground disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>تحديث</span>
          </button>
        </div>

        {voteError && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-xs font-semibold text-destructive sm:text-sm"
          >
            {voteError}
          </p>
        )}

        {/* Suggestions Feed States */}
        {loading && suggestions.length === 0 ? (
          <div className="mt-6 grid gap-4" aria-label="جاري تحميل الاقتراحات">
            {[0, 1, 2].map((skeletonIdx) => (
              <div
                key={skeletonIdx}
                className="animate-pulse rounded-3xl border border-border/70 bg-card/70 p-6"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="h-4 w-32 rounded bg-muted" />
                  <div className="h-4 w-20 rounded bg-muted" />
                </div>
                <div className="mt-4 h-4 w-full rounded bg-muted" />
                <div className="mt-2 h-4 w-3/4 rounded bg-muted" />
              </div>
            ))}
          </div>
        ) : loadError && suggestions.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-border/80 bg-card/85 p-8 text-center">
            <p className="font-display text-base font-bold text-foreground">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadSuggestions()}
              className="mt-4 inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-xl px-5 py-2 text-sm font-bold text-white"
              style={{ backgroundColor: "var(--sug-primary)" }}
            >
              <RefreshCw className="h-4 w-4" />
              <span>إعادة المحاولة</span>
            </button>
          </div>
        ) : suggestions.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-border/80 bg-card/65 px-6 py-12 text-center">
            <p className="font-display text-lg font-extrabold text-foreground">
              لا توجد اقتراحات منشورة بعد
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              كن أول من يشارك فكرة أو اقتراحاً لتطوير المنصة في الأعلى.
            </p>
          </div>
        ) : (
          <ol className="mt-6 space-y-4" data-testid="approved-suggestions-list">
            {suggestions.map((item, idx) => {
              const rank = idx + 1;
              const isTopThree = rank <= 3;
              const currentVote = votes[item.id] ?? null;
              const isPendingVote = Boolean(pendingVoteIds[item.id]);
              const isModeratingItem = Boolean(moderationActionIds[item.id]);

              return (
                <li
                  key={item.id}
                  ref={setCardElement(item.id)}
                  data-rank={rank}
                  className="relative overflow-hidden rounded-3xl border bg-card/92 p-5 shadow-sm backdrop-blur-sm transition-colors duration-200 sm:p-6"
                  style={{
                    borderColor: isTopThree
                      ? "color-mix(in oklab, var(--sug-primary) 34%, var(--border))"
                      : "color-mix(in oklab, var(--border) 85%, transparent)",
                    boxShadow:
                      rank === 1
                        ? "0 18px 42px -24px color-mix(in oklab, var(--sug-primary) 42%, transparent)"
                        : undefined,
                  }}
                >
                  {isTopThree && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full blur-[55px]"
                      style={{
                        background:
                          rank === 1
                            ? "color-mix(in oklab, var(--sug-primary) 18%, transparent)"
                            : "color-mix(in oklab, var(--sug-accent) 16%, transparent)",
                      }}
                    />
                  )}

                  <div className="relative flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground sm:text-sm">
                    <div className="flex flex-wrap items-center gap-2">
                      {isTopThree && (
                        <span
                          aria-label={`الترتيب رقم ${rank}`}
                          className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums"
                          style={{
                            color: "var(--sug-primary)",
                            backgroundColor:
                              "color-mix(in oklab, var(--sug-primary) 12%, transparent)",
                            border:
                              "1px solid color-mix(in oklab, var(--sug-primary) 28%, transparent)",
                          }}
                        >
                          {rank === 1 && <Award className="h-3.5 w-3.5" aria-hidden="true" />}
                          <span>#{rank}</span>
                        </span>
                      )}

                      <span className="font-display font-bold text-foreground">
                        {item.author_name}
                      </span>
                      <span aria-hidden="true">·</span>
                      <time dateTime={item.created_at} className="tabular-nums">
                        {formatSuggestionTimestamp(item.created_at)}
                      </time>
                    </div>

                    {owner && (
                      <button
                        type="button"
                        disabled={isModeratingItem}
                        onClick={() => void handleDeleteSuggestion(item, false)}
                        aria-label={`حذف الاقتراح: ${item.content.slice(0, 24)}`}
                        title="حذف الاقتراح"
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-destructive/12 hover:text-destructive disabled:opacity-50"
                      >
                        {isModeratingItem ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </button>
                    )}
                  </div>

                  <p className="relative mt-3.5 whitespace-pre-wrap break-words text-base leading-[1.85] text-foreground/95">
                    {item.content}
                  </p>

                  <div className="relative mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3.5">
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => void handleVote(item, "like")}
                        disabled={isPendingVote}
                        aria-pressed={currentVote === "like"}
                        aria-label={`أعجبني (${item.likes_count})`}
                        className="inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-bold transition-all duration-150 active:scale-95 disabled:opacity-60 sm:text-sm"
                        style={
                          currentVote === "like"
                            ? {
                                backgroundColor: "var(--sug-primary)",
                                borderColor: "var(--sug-primary)",
                                color: "#ffffff",
                                boxShadow:
                                  "0 8px 20px -10px color-mix(in oklab, var(--sug-primary) 70%, transparent)",
                              }
                            : {
                                borderColor: "var(--border)",
                                backgroundColor: "transparent",
                              }
                        }
                      >
                        <ThumbsUp className="h-4 w-4" />
                        <span>تأييد</span>
                        <span className="font-mono tabular-nums">{item.likes_count}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleVote(item, "dislike")}
                        disabled={isPendingVote}
                        aria-pressed={currentVote === "dislike"}
                        aria-label={`لم يعجبني (${item.dislikes_count})`}
                        className="inline-flex min-h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-bold transition-all duration-150 active:scale-95 disabled:opacity-60 sm:text-sm"
                        style={
                          currentVote === "dislike"
                            ? {
                                backgroundColor:
                                  "color-mix(in oklab, var(--sug-primary) 16%, var(--card))",
                                borderColor: "var(--sug-primary)",
                                color: "var(--sug-primary)",
                              }
                            : {
                                borderColor: "var(--border)",
                                backgroundColor: "transparent",
                              }
                        }
                      >
                        <ThumbsDown className="h-4 w-4" />
                        <span>معارضة</span>
                        <span className="font-mono tabular-nums">{item.dislikes_count}</span>
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {/* Compact, Artistic Owner Access Footer Gateway */}
        <footer
          aria-label="بوابة دخول المالك"
          data-testid="owner-access-footer"
          className="mt-14 flex flex-col items-center border-t border-border/50 pt-8"
        >
          {owner ? (
            <div
              className="flex w-full max-w-md flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card/85 px-4 py-3 shadow-sm backdrop-blur-xl"
              style={{
                borderColor: "color-mix(in oklab, var(--sug-primary) 32%, var(--border))",
                boxShadow:
                  "0 12px 30px -20px color-mix(in oklab, var(--sug-primary) 45%, transparent)",
              }}
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm">
                <ShieldCheck className="h-4 w-4 shrink-0" style={{ color: "var(--sug-primary)" }} />
                <span className="font-display font-bold text-foreground">{OWNER_USERNAME}</span>
                <span aria-hidden="true" className="text-border">
                  ·
                </span>
                <span className="text-muted-foreground">وضع إدارة المالك</span>
              </div>

              <button
                type="button"
                disabled={ownerAuthLoading}
                onClick={() => void handleOwnerLogout()}
                className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border/75 bg-background/80 px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-destructive/50 hover:text-destructive disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>تسجيل الخروج</span>
              </button>
            </div>
          ) : (
            <div className="flex w-full max-w-md flex-col items-center">
              <button
                type="button"
                aria-expanded={ownerLoginOpen}
                onClick={() => {
                  setOwnerLoginOpen((prev) => !prev);
                  setOwnerAuthError(null);
                }}
                className="inline-flex min-h-10 items-center gap-2 whitespace-nowrap rounded-2xl border bg-card/75 px-4 py-2 text-xs font-bold text-muted-foreground shadow-sm backdrop-blur-md transition-all hover:text-foreground"
                style={{
                  borderColor: ownerLoginOpen
                    ? "color-mix(in oklab, var(--sug-primary) 45%, var(--border))"
                    : "color-mix(in oklab, var(--sug-primary) 20%, var(--border))",
                }}
              >
                <LockKeyhole className="h-3.5 w-3.5" style={{ color: "var(--sug-primary)" }} />
                <span>دخول المالك</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-200 ${
                    ownerLoginOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              {ownerLoginOpen && (
                <div
                  className="announce-in relative mt-3 w-full overflow-hidden rounded-3xl border bg-card/90 p-5 backdrop-blur-xl sm:p-6"
                  style={{
                    borderColor: "color-mix(in oklab, var(--sug-primary) 34%, var(--border))",
                    boxShadow:
                      "0 20px 48px -24px color-mix(in oklab, var(--sug-primary) 45%, transparent)",
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                    style={{
                      background:
                        "linear-gradient(90deg, transparent, var(--sug-accent), var(--sug-primary), transparent)",
                    }}
                  />

                  <div className="flex items-center gap-2.5">
                    <span
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-xl text-white"
                      style={{
                        background:
                          "linear-gradient(135deg, var(--sug-primary), color-mix(in oklab, var(--sug-primary) 65%, var(--sug-accent)))",
                      }}
                    >
                      <LockKeyhole className="h-4 w-4" />
                    </span>
                    <h4 className="font-display text-sm font-black text-foreground sm:text-base">
                      دخول المالك
                    </h4>
                  </div>

                  <p
                    className="mt-3 rounded-xl border px-3 py-2 text-xs font-semibold leading-relaxed text-foreground/90"
                    style={{
                      borderColor: "color-mix(in oklab, var(--sug-primary) 26%, transparent)",
                      backgroundColor: "color-mix(in oklab, var(--sug-primary) 8%, transparent)",
                    }}
                  >
                    هذه البوابة مخصصة لمالك المنصة فقط — لا يُسمح للزوار بتسجيل الدخول.
                  </p>

                  <form onSubmit={handleOwnerLogin} noValidate className="mt-4 space-y-3">
                    <div>
                      <label
                        htmlFor={`${id}-owner-username`}
                        className="mb-1 block text-xs font-bold text-muted-foreground"
                      >
                        اسم المستخدم
                      </label>
                      <input
                        id={`${id}-owner-username`}
                        type="text"
                        dir="ltr"
                        autoComplete="username"
                        value={ownerUsername}
                        onChange={(e) => {
                          setOwnerUsername(e.target.value);
                          if (ownerAuthError) setOwnerAuthError(null);
                        }}
                        placeholder="Domustéon"
                        className="h-10 w-full rounded-xl border border-border/80 bg-background/85 px-3 text-left text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={`${id}-owner-password`}
                        className="mb-1 block text-xs font-bold text-muted-foreground"
                      >
                        كلمة المرور
                      </label>
                      <input
                        id={`${id}-owner-password`}
                        type="password"
                        dir="ltr"
                        autoComplete="current-password"
                        value={ownerPassword}
                        onChange={(e) => {
                          setOwnerPassword(e.target.value);
                          if (ownerAuthError) setOwnerAuthError(null);
                        }}
                        placeholder="••••••••"
                        className="h-10 w-full rounded-xl border border-border/80 bg-background/85 px-3 text-left text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                      />
                    </div>

                    {ownerAuthError && (
                      <p
                        role="alert"
                        className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive"
                      >
                        {ownerAuthError}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={ownerAuthLoading}
                      className="inline-flex min-h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl px-4 py-2 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 active:scale-[0.99] disabled:opacity-60 sm:text-sm"
                      style={{
                        background:
                          "linear-gradient(135deg, var(--sug-primary), color-mix(in oklab, var(--sug-primary) 62%, var(--sug-accent)))",
                      }}
                    >
                      {ownerAuthLoading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>جاري التحقق...</span>
                        </>
                      ) : (
                        <>
                          <LockKeyhole className="h-4 w-4" />
                          <span>تسجيل دخول المالك</span>
                        </>
                      )}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}
        </footer>
      </div>

      {/* Compact Floating Preview Color-Picker Tester */}
      {showThemeTester && (
        <div className="fixed bottom-4 left-4 z-40">
          {testerOpen ? (
            <div
              role="dialog"
              aria-label="تجربة ألوان قسم الاقتراحات"
              className="w-[min(18.5rem,calc(100vw-2rem))] rounded-2xl border border-border/80 bg-card/95 p-4 text-card-foreground shadow-glow backdrop-blur-xl"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-xs font-extrabold sm:text-sm">اختبار ألوان الثيم</p>
                <button
                  type="button"
                  onClick={() => setTesterOpen(false)}
                  aria-label="إغلاق أداة اختبار الألوان"
                  className="grid h-8 w-8 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {PREVIEW_THEME_PRESETS.map((preset) => {
                  const active =
                    customTheme?.primary === preset.primary &&
                    customTheme?.accent === preset.accent;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        setCustomTheme({ primary: preset.primary, accent: preset.accent })
                      }
                      aria-label={`لون ${preset.label}`}
                      title={preset.label}
                      className={`grid h-8 w-8 place-items-center rounded-full transition-transform hover:scale-110 ${
                        active ? "ring-2 ring-foreground ring-offset-2 ring-offset-card" : ""
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${preset.primary}, ${preset.accent})`,
                      }}
                    >
                      {active && <Check className="h-3.5 w-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <label className="flex items-center justify-between gap-2 rounded-lg border border-border/70 px-2.5 py-1.5">
                  <span className="font-semibold text-muted-foreground">الأساسي</span>
                  <input
                    type="color"
                    aria-label="اختيار اللون الأساسي"
                    value={customTheme?.primary ?? "#4338ca"}
                    onChange={(e) =>
                      setCustomTheme((prev) => ({
                        primary: e.target.value,
                        accent: prev?.accent ?? "#818cf8",
                      }))
                    }
                    className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>

                <label className="flex items-center justify-between gap-2 rounded-lg border border-border/70 px-2.5 py-1.5">
                  <span className="font-semibold text-muted-foreground">الثانوي</span>
                  <input
                    type="color"
                    aria-label="اختيار اللون الثانوي"
                    value={customTheme?.accent ?? "#818cf8"}
                    onChange={(e) =>
                      setCustomTheme((prev) => ({
                        primary: prev?.primary ?? "#4338ca",
                        accent: e.target.value,
                      }))
                    }
                    className="h-5 w-7 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                </label>
              </div>

              {customTheme && (
                <button
                  type="button"
                  onClick={() => setCustomTheme(null)}
                  className="mt-3 inline-flex min-h-9 w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-border/70 px-3 py-1.5 text-xs font-bold text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>استعادة ثيم الموقع</span>
                </button>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setTesterOpen(true)}
              aria-label="فتح اختبار ألوان الثيم"
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border/80 bg-card/90 px-3 text-xs font-bold text-foreground shadow-sm backdrop-blur-md transition-transform hover:scale-[1.02]"
            >
              <Palette className="h-4 w-4" style={{ color: "var(--sug-primary)" }} />
              <span>ألوان المعاينة</span>
            </button>
          )}
        </div>
      )}
    </section>
  );
}
