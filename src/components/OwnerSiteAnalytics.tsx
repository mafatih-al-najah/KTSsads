import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  Check,
  Clock,
  Eye,
  Loader2,
  LockKeyhole,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from "lucide-react";
import {
  approveSuggestion,
  deleteSuggestion,
  fetchPendingSuggestions,
  fetchSiteAnalytics,
  getOwnerSession,
  OWNER_USERNAME,
  signInAsOwner,
  signOutOwner,
  subscribeToOwnerAuthChanges,
  trackPageViewOnly,
  trackSiteVisitOnLoad,
  type OwnerSessionUser,
  type SiteAnalyticsSummary,
  type Suggestion,
} from "@/lib/supabaseClient";
import {
  clearLockoutState,
  formatLockoutSeconds,
  GENERIC_OWNER_LOGIN_ERROR,
  lockoutRemainingMs,
  readLockoutState,
  registerFailedLogin,
  writeLockoutState,
} from "@/lib/owner-lockout";

export const SUGGESTIONS_SYNC_EVENT = "kts:suggestions-updated";

export type SuggestionsSyncDetail =
  { type: "approved"; item: Suggestion } | { type: "deleted"; item: Suggestion };

function emitSuggestionsUpdated(detail?: SuggestionsSyncDetail): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent<SuggestionsSyncDetail | undefined>(SUGGESTIONS_SYNC_EVENT, { detail }),
    );
  }
}

function formatAnalyticsCount(count: number): string {
  try {
    return new Intl.NumberFormat("en-US").format(count);
  } catch {
    return String(count);
  }
}

function formatPendingTimestamp(iso: string): string {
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

export function OwnerControlPanel({
  id,
  owner,
  onLogout,
  onClose,
  onModerationMutated,
  useSectionAccent = false,
  className = "",
}: {
  id?: string;
  owner: OwnerSessionUser | null;
  onLogout?: () => void | Promise<void>;
  onClose?: () => void;
  onModerationMutated?: (event: { type: "approved" | "deleted"; item: Suggestion }) => void;
  useSectionAccent?: boolean;
  className?: string;
}) {
  const [analytics, setAnalytics] = useState<SiteAnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState<string | null>(null);

  const [pendingSuggestions, setPendingSuggestions] = useState<Suggestion[]>([]);
  const [pendingLoading, setPendingLoading] = useState(false);
  const [moderationError, setModerationError] = useState<string | null>(null);
  const [moderationActionIds, setModerationActionIds] = useState<Record<string, boolean>>({});
  const [logoutLoading, setLogoutLoading] = useState(false);

  const loadAnalytics = useCallback(async () => {
    if (!owner) return;
    setAnalyticsLoading(true);
    setAnalyticsError(null);
    try {
      const summary = await fetchSiteAnalytics();
      setAnalytics(summary);
    } catch (err) {
      setAnalyticsError(err instanceof Error ? err.message : "تعذّر تحميل إحصائيات الموقع.");
    } finally {
      setAnalyticsLoading(false);
    }
  }, [owner]);

  const loadPending = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!owner) return;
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
          setModerationError(
            err instanceof Error ? err.message : "تعذّر تحميل الاقتراحات بانتظار الموافقة.",
          );
        }
      } finally {
        if (!silent) {
          setPendingLoading(false);
        }
      }
    },
    [owner],
  );

  useEffect(() => {
    if (!owner) {
      setAnalytics(null);
      setAnalyticsError(null);
      setPendingSuggestions([]);
      setModerationError(null);
      return;
    }
    void loadAnalytics();
    void loadPending();
  }, [owner, loadAnalytics, loadPending]);

  useEffect(() => {
    if (!owner || typeof window === "undefined") return;
    const onSync = (event: Event) => {
      const detail = (event as CustomEvent<SuggestionsSyncDetail | undefined>).detail;
      if (detail?.type === "approved" || detail?.type === "deleted") {
        setPendingSuggestions((prev) => prev.filter((row) => row.id !== detail.item.id));
        return;
      }
      void loadPending({ silent: true });
    };
    window.addEventListener(SUGGESTIONS_SYNC_EVENT, onSync);
    return () => {
      window.removeEventListener(SUGGESTIONS_SYNC_EVENT, onSync);
    };
  }, [owner, loadPending]);

  if (!owner) {
    return null;
  }

  const accentVar = useSectionAccent ? "var(--sug-primary)" : "var(--primary)";
  const secondaryAccentVar = useSectionAccent ? "var(--sug-accent)" : "var(--accent)";

  const handleApprovePending = async (item: Suggestion) => {
    if (moderationActionIds[item.id]) return;
    setModerationError(null);
    setModerationActionIds((prev) => ({ ...prev, [item.id]: true }));
    try {
      const approved = await approveSuggestion(item.id);
      setPendingSuggestions((prev) => prev.filter((row) => row.id !== item.id));
      onModerationMutated?.({ type: "approved", item: approved });
      emitSuggestionsUpdated({ type: "approved", item: approved });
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

  const handleRejectDeletePending = async (item: Suggestion) => {
    if (moderationActionIds[item.id]) return;
    setModerationError(null);
    setModerationActionIds((prev) => ({ ...prev, [item.id]: true }));
    try {
      await deleteSuggestion(item.id);
      setPendingSuggestions((prev) => prev.filter((row) => row.id !== item.id));
      onModerationMutated?.({ type: "deleted", item });
      emitSuggestionsUpdated({ type: "deleted", item });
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

  const handleLogoutClick = async () => {
    if (logoutLoading) return;
    setLogoutLoading(true);
    try {
      if (onLogout) {
        await onLogout();
      } else {
        await signOutOwner();
      }
    } catch (err) {
      setModerationError(err instanceof Error ? err.message : "تعذّر تسجيل الخروج.");
    } finally {
      setLogoutLoading(false);
    }
  };

  return (
    <section
      id={id}
      dir="rtl"
      aria-label="لوحة المالك"
      data-testid="owner-panel"
      className={`announce-in relative overflow-hidden rounded-[2rem] border bg-card/95 p-5 shadow-sm backdrop-blur-xl sm:p-7 ${className}`}
      style={{
        borderColor: `color-mix(in oklab, ${accentVar} 38%, var(--border))`,
        boxShadow: `0 22px 54px -26px color-mix(in oklab, ${accentVar} 42%, transparent)`,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{
          background: `linear-gradient(90deg, transparent, ${accentVar}, ${secondaryAccentVar}, transparent)`,
        }}
      />

      {/* Top Owner Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
        <div className="flex items-center gap-3">
          <span className="soft-diamond-slot relative inline-grid h-11 w-11 shrink-0 place-items-center">
            <span
              className="soft-diamond soft-diamond-custom rotate-45 h-[76%] w-[76%]"
              style={{
                background: `linear-gradient(135deg, ${accentVar}, color-mix(in oklab, ${accentVar} 65%, ${secondaryAccentVar}))`,
              }}
            >
              <span className="soft-diamond-icon -rotate-45">
                <ShieldCheck className="h-[18px] w-[18px]" />
              </span>
            </span>
          </span>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-lg font-black text-foreground sm:text-xl">
                لوحة المالك
              </h2>
              <span
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold"
                style={{
                  color: accentVar,
                  backgroundColor: `color-mix(in oklab, ${accentVar} 11%, transparent)`,
                  border: `1px solid color-mix(in oklab, ${accentVar} 24%, transparent)`,
                }}
              >
                <span>{OWNER_USERNAME}</span>
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              إدارة الإحصائيات ومراجعة الاقتراحات الخاصة بالمالك فقط
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={logoutLoading}
            onClick={() => void handleLogoutClick()}
            className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border/80 bg-background/85 px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-destructive/50 hover:text-destructive disabled:opacity-60"
          >
            {logoutLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <LogOut className="h-3.5 w-3.5" />
            )}
            <span>تسجيل الخروج</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق لوحة المالك"
              className="soft-diamond-utility h-10 w-10 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
                <span className="soft-diamond-icon -rotate-45">
                  <X className="h-4 w-4" />
                </span>
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Section 1: Site Analytics (إحصائيات الموقع) */}
      <div
        aria-label="إحصائيات الموقع"
        data-testid="owner-views-widget"
        className="mt-5 rounded-2xl border border-border/75 bg-background/65 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-black text-foreground">إحصائيات الموقع</h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              الزيارات الفريدة ومشاهدات الصفحات
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadAnalytics()}
            disabled={analyticsLoading}
            aria-label="تحديث إحصائيات الموقع"
            className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border/80 bg-card px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${analyticsLoading ? "animate-spin" : ""}`} />
            <span>تحديث</span>
          </button>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:gap-3" data-testid="owner-metrics-grid">
          <div
            className="flex flex-col justify-center rounded-2xl border px-3.5 py-2.5 sm:px-4"
            style={{
              borderColor: `color-mix(in oklab, ${accentVar} 24%, var(--border))`,
              backgroundColor: `color-mix(in oklab, ${accentVar} 7%, var(--card))`,
            }}
          >
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground sm:text-xs">
              <Users className="h-3.5 w-3.5 shrink-0" style={{ color: accentVar }} />
              <span>عدد الزيارات</span>
            </span>
            <span
              data-testid="owner-visits-count"
              className="mt-1 font-mono text-lg font-black tabular-nums sm:text-2xl"
              style={{ color: accentVar }}
            >
              {analyticsLoading && analytics === null
                ? "..."
                : analytics !== null
                  ? formatAnalyticsCount(analytics.visitsCount)
                  : "0"}
            </span>
          </div>

          <div
            className="flex flex-col justify-center rounded-2xl border px-3.5 py-2.5 sm:px-4"
            style={{
              borderColor: `color-mix(in oklab, ${accentVar} 24%, var(--border))`,
              backgroundColor: `color-mix(in oklab, ${accentVar} 7%, var(--card))`,
            }}
          >
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground sm:text-xs">
              <Eye className="h-3.5 w-3.5 shrink-0" style={{ color: accentVar }} />
              <span>عدد المشاهدات</span>
            </span>
            <span
              data-testid="owner-views-count"
              className="mt-1 font-mono text-lg font-black tabular-nums sm:text-2xl"
              style={{ color: accentVar }}
            >
              {analyticsLoading && analytics === null
                ? "..."
                : analytics !== null
                  ? formatAnalyticsCount(analytics.viewsCount)
                  : "0"}
            </span>
          </div>
        </div>

        {analyticsError && (
          <p
            role="alert"
            className="mt-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2 text-xs font-semibold text-destructive"
          >
            {analyticsError}
          </p>
        )}
      </div>

      {/* Section 2: Pending Suggestions (الاقتراحات بانتظار الموافقة) */}
      <div
        aria-label="الاقتراحات بانتظار الموافقة"
        data-testid="pending-moderation-panel"
        className="mt-5 rounded-2xl border border-border/75 bg-background/65 p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3.5">
          <div>
            <h3 className="font-display text-base font-black text-foreground">
              الاقتراحات بانتظار الموافقة
            </h3>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <span className="font-mono font-bold tabular-nums">{pendingSuggestions.length}</span>{" "}
              قيد المراجعة قبل النشر العام
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadPending()}
            disabled={pendingLoading}
            className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border/80 bg-card px-3 py-1.5 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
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
          <div className="mt-4 rounded-2xl border border-dashed border-border/70 bg-card/55 px-4 py-6 text-center text-sm text-muted-foreground">
            لا توجد اقتراحات بانتظار الموافقة حالياً.
          </div>
        ) : (
          <ul className="mt-4 space-y-3" data-testid="pending-suggestions-list">
            {pendingSuggestions.map((pendingItem) => {
              const busy = Boolean(moderationActionIds[pendingItem.id]);
              return (
                <li
                  key={pendingItem.id}
                  className="rounded-2xl border border-border/75 bg-card/85 p-4 transition-colors sm:p-5"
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
                        {formatPendingTimestamp(pendingItem.created_at)}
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
                        background: `linear-gradient(135deg, ${accentVar}, color-mix(in oklab, ${accentVar} 65%, ${secondaryAccentVar}))`,
                      }}
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      <span>موافقة / نشر</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRejectDeletePending(pendingItem)}
                      className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-xl border border-destructive/35 bg-destructive/10 px-4 py-1.5 text-xs font-bold text-destructive transition hover:bg-destructive hover:text-white active:scale-95 disabled:opacity-60 sm:text-sm"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف / رفض</span>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}

type OwnerPortalContextValue = {
  owner: OwnerSessionUser | null;
  openFooterAction: () => void;
};

const OwnerPortalContext = createContext<OwnerPortalContextValue>({
  owner: null,
  openFooterAction: () => {},
});

export function OwnerPortalProvider({
  pathname = "/",
  children,
}: {
  pathname?: string;
  children: ReactNode;
}) {
  const [owner, setOwner] = useState<OwnerSessionUser | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [ownerPanelModalOpen, setOwnerPanelModalOpen] = useState(false);

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [lockRemainingMs, setLockRemainingMs] = useState(0);

  const hasTrackedMountRef = useRef(false);
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    void getOwnerSession().then((sessionOwner) => {
      if (!active) return;
      setOwner(sessionOwner);
    });

    const unsubscribe = subscribeToOwnerAuthChanges((nextOwner) => {
      if (!active) return;
      setOwner(nextOwner);
      if (!nextOwner) {
        setOwnerPanelModalOpen(false);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!hasTrackedMountRef.current) {
      hasTrackedMountRef.current = true;
      lastTrackedPathRef.current = pathname;
      void trackSiteVisitOnLoad();
      return;
    }

    if (lastTrackedPathRef.current !== pathname) {
      lastTrackedPathRef.current = pathname;
      void trackPageViewOnly();
    }
  }, [pathname]);

  useEffect(() => {
    if (!loginModalOpen) return;
    const syncLockout = () => {
      setLockRemainingMs(lockoutRemainingMs(readLockoutState()));
    };
    syncLockout();
    const timer = window.setInterval(syncLockout, 1000);
    return () => window.clearInterval(timer);
  }, [loginModalOpen]);

  useEffect(() => {
    if (!loginModalOpen && !ownerPanelModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setLoginModalOpen(false);
        setOwnerPanelModalOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [loginModalOpen, ownerPanelModalOpen]);

  const openFooterAction = useCallback(() => {
    if (!owner) {
      setAuthError(null);
      setLoginModalOpen(true);
      return;
    }

    setOwnerPanelModalOpen(true);
  }, [owner]);

  const handleLoginSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (authLoading) return;

    const currentLock = readLockoutState();
    const activeRemaining = lockoutRemainingMs(currentLock);
    if (activeRemaining > 0) {
      setLockRemainingMs(activeRemaining);
      setAuthError(`${GENERIC_OWNER_LOGIN_ERROR} (${formatLockoutSeconds(activeRemaining)}).`);
      return;
    }

    setAuthError(null);
    setAuthLoading(true);
    try {
      const sessionOwner = await signInAsOwner({ username, password });
      clearLockoutState();
      setLockRemainingMs(0);
      setOwner(sessionOwner);
      setUsername("");
      setPassword("");
      setLoginModalOpen(false);
      setOwnerPanelModalOpen(true);
    } catch {
      const { nextState, lockedForMs } = registerFailedLogin(readLockoutState());
      writeLockoutState(nextState);
      setLockRemainingMs(lockedForMs);
      setAuthError(
        lockedForMs > 0
          ? `${GENERIC_OWNER_LOGIN_ERROR} (${formatLockoutSeconds(lockedForMs)}).`
          : GENERIC_OWNER_LOGIN_ERROR,
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleOwnerLogout = async () => {
    await signOutOwner();
    setOwner(null);
    setOwnerPanelModalOpen(false);
  };

  return (
    <OwnerPortalContext.Provider value={{ owner, openFooterAction }}>
      {children}

      {/* Owner Login Modal (Only mounted when discreet footer button is clicked by logged-out user) */}
      {!owner && loginModalOpen && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="تسجيل دخول المالك"
          data-testid="owner-login-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setLoginModalOpen(false);
            }
          }}
        >
          <div className="announce-in relative w-full max-w-md overflow-hidden rounded-3xl border border-border/85 bg-card p-6 text-card-foreground shadow-glow">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
              style={{
                background:
                  "linear-gradient(90deg, transparent, var(--accent), var(--primary), transparent)",
              }}
            />

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="soft-diamond-slot relative inline-grid h-10 w-10 shrink-0 place-items-center">
                  <span className="soft-diamond soft-diamond-brand rotate-45 h-[74%] w-[74%]">
                    <span className="soft-diamond-icon -rotate-45">
                      <LockKeyhole className="h-4 w-4" />
                    </span>
                  </span>
                </span>
                <h2 className="font-display text-base font-black text-foreground sm:text-lg">
                  دخول المالك
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setLoginModalOpen(false)}
                aria-label="إغلاق نافذة تسجيل الدخول"
                className="soft-diamond-utility h-9 w-9 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="soft-diamond soft-diamond-glass rotate-45 h-[72%] w-[72%]">
                  <span className="soft-diamond-icon -rotate-45">
                    <X className="h-4 w-4" />
                  </span>
                </span>
              </button>
            </div>

            <p className="mt-3 rounded-xl border border-primary/25 bg-primary/10 px-3.5 py-2 text-xs font-semibold leading-relaxed text-foreground">
              هذه البوابة مخصصة لمالك المنصة فقط — لا يُسمح للزوار بتسجيل الدخول.
            </p>

            <form onSubmit={handleLoginSubmit} noValidate className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="owner-modal-username"
                  className="mb-1 block text-xs font-bold text-muted-foreground"
                >
                  اسم المستخدم
                </label>
                <input
                  id="owner-modal-username"
                  type="text"
                  dir="ltr"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="Domustéon"
                  className="h-10 w-full rounded-xl border border-border/80 bg-background/85 px-3 text-left text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                />
              </div>

              <div>
                <label
                  htmlFor="owner-modal-password"
                  className="mb-1 block text-xs font-bold text-muted-foreground"
                >
                  كلمة المرور
                </label>
                <input
                  id="owner-modal-password"
                  type="password"
                  dir="ltr"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (authError) setAuthError(null);
                  }}
                  placeholder="••••••••"
                  className="h-10 w-full rounded-xl border border-border/80 bg-background/85 px-3 text-left text-sm text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
                />
              </div>

              {authError && (
                <p
                  role="alert"
                  className="rounded-xl border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-semibold text-destructive"
                >
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authLoading || lockRemainingMs > 0}
                className="btn-brand inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-extrabold disabled:opacity-60"
              >
                {authLoading ? (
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
        </div>
      )}

      {/* Private Owner-Only Panel Drawer/Modal (Never rendered for visitors) */}
      {owner && ownerPanelModalOpen && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="لوحة المالك"
          data-testid="owner-panel-modal"
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/55 p-4 pt-8 backdrop-blur-sm sm:pt-12"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setOwnerPanelModalOpen(false);
            }
          }}
        >
          <div className="w-full max-w-3xl">
            <OwnerControlPanel
              owner={owner}
              onLogout={handleOwnerLogout}
              onClose={() => setOwnerPanelModalOpen(false)}
            />
          </div>
        </div>
      )}
    </OwnerPortalContext.Provider>
  );
}

export function OwnerFooterTrigger() {
  const { owner, openFooterAction } = useContext(OwnerPortalContext);

  return (
    <button
      type="button"
      data-testid="footer-owner-trigger"
      onClick={openFooterAction}
      aria-label={owner ? "فتح لوحة المالك" : "دخول المالك"}
      title={owner ? "لوحة المالك" : "دخول المالك"}
      className="soft-diamond-utility h-9 w-9 rounded-full text-teal-foreground/75 opacity-75 transition-opacity duration-200 hover:text-teal-foreground hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/70 sm:h-10 sm:w-10"
    >
      <span className="soft-diamond soft-diamond-frost rotate-45 h-[70%] w-[70%]">
        <span className="soft-diamond-icon -rotate-45">
          {owner ? (
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </span>
      </span>
    </button>
  );
}

export function useOwnerPortal() {
  return useContext(OwnerPortalContext);
}
