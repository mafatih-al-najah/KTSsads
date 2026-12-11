import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { Eye, LogOut, RefreshCw, ShieldCheck } from "lucide-react";
import {
  fetchSiteTotalViews,
  getOwnerSession,
  OWNER_USERNAME,
  recordSiteViewOncePerSession,
  signOutOwner,
  subscribeToOwnerAuthChanges,
  type OwnerSessionUser,
} from "@/lib/supabaseClient";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

function formatViewsCount(count: number): string {
  try {
    return new Intl.NumberFormat("en-US").format(count);
  } catch {
    return String(count);
  }
}

export function OwnerViewsCard({
  owner,
  onLogout,
  authLoading = false,
  showLogout = true,
  useSectionAccent = false,
}: {
  owner: OwnerSessionUser | null;
  onLogout?: () => void;
  authLoading?: boolean;
  showLogout?: boolean;
  useSectionAccent?: boolean;
}) {
  const [totalViews, setTotalViews] = useState<number | null>(null);
  const [viewsLoading, setViewsLoading] = useState(false);
  const [viewsError, setViewsError] = useState<string | null>(null);

  const loadViews = useCallback(async () => {
    if (!owner) return;
    setViewsLoading(true);
    setViewsError(null);
    try {
      const count = await fetchSiteTotalViews();
      setTotalViews(count);
    } catch (err) {
      setViewsError(err instanceof Error ? err.message : "تعذّر تحميل إحصائيات الزيارات.");
    } finally {
      setViewsLoading(false);
    }
  }, [owner]);

  useEffect(() => {
    if (!owner) {
      setTotalViews(null);
      setViewsError(null);
      return;
    }
    void loadViews();
  }, [owner, loadViews]);

  if (!owner) {
    return null;
  }

  const accentVar = useSectionAccent ? "var(--sug-primary)" : "var(--primary)";
  const secondaryAccentVar = useSectionAccent ? "var(--sug-accent)" : "var(--accent)";

  return (
    <section
      aria-label="إحصائيات الزيارات"
      data-testid="owner-views-widget"
      className="announce-in relative overflow-hidden rounded-[1.75rem] border bg-card/95 p-5 shadow-sm backdrop-blur-xl sm:p-6"
      style={{
        borderColor: `color-mix(in oklab, ${accentVar} 34%, var(--border))`,
        boxShadow: `0 16px 40px -24px color-mix(in oklab, ${accentVar} 40%, transparent)`,
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
        style={{
          background: `linear-gradient(90deg, transparent, ${accentVar}, ${secondaryAccentVar}, transparent)`,
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <span
            className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl text-white shadow-sm"
            style={{
              background: `linear-gradient(135deg, ${accentVar}, color-mix(in oklab, ${accentVar} 65%, ${secondaryAccentVar}))`,
            }}
          >
            <Eye className="h-5 w-5" />
          </span>

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display text-base font-black text-foreground sm:text-lg">
                إحصائيات الزيارات
              </h3>
              <span
                className="inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-bold"
                style={{
                  color: accentVar,
                  backgroundColor: `color-mix(in oklab, ${accentVar} 11%, transparent)`,
                  border: `1px solid color-mix(in oklab, ${accentVar} 24%, transparent)`,
                }}
              >
                <ShieldCheck className="h-3 w-3" />
                <span>{OWNER_USERNAME}</span>
              </span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              إجمالي زيارات المنصة المسجّلة للمالك فقط
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <div
            className="flex items-baseline gap-2 rounded-2xl border px-4 py-2"
            style={{
              borderColor: `color-mix(in oklab, ${accentVar} 24%, var(--border))`,
              backgroundColor: `color-mix(in oklab, ${accentVar} 7%, var(--background))`,
            }}
          >
            <span className="text-xs font-semibold text-muted-foreground">إجمالي الزيارات</span>
            <span
              data-testid="owner-views-count"
              className="font-mono text-xl font-black tabular-nums text-foreground sm:text-2xl"
              style={{ color: accentVar }}
            >
              {viewsLoading && totalViews === null
                ? "..."
                : totalViews !== null
                  ? formatViewsCount(totalViews)
                  : "0"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => void loadViews()}
            disabled={viewsLoading}
            aria-label="تحديث إحصائيات الزيارات"
            className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border/80 bg-background/85 px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${viewsLoading ? "animate-spin" : ""}`} />
            <span>تحديث</span>
          </button>

          {showLogout && onLogout && (
            <button
              type="button"
              disabled={authLoading}
              onClick={onLogout}
              className="inline-flex min-h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border/80 bg-background/85 px-3.5 py-2 text-xs font-bold text-foreground transition-colors hover:border-destructive/50 hover:text-destructive disabled:opacity-60"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>تسجيل الخروج</span>
            </button>
          )}
        </div>
      </div>

      {viewsError && (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-destructive/30 bg-destructive/10 px-3.5 py-2 text-xs font-semibold text-destructive"
        >
          {viewsError}
        </p>
      )}
    </section>
  );
}

export function SiteViewTrackerAndOwnerBar({ hideBar = false }: { hideBar?: boolean }) {
  const [owner, setOwner] = useState<OwnerSessionUser | null>(null);
  const [totalViews, setTotalViews] = useState<number | null>(null);
  const [viewsLoading, setViewsLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  const loadViews = useCallback(async () => {
    setViewsLoading(true);
    try {
      const count = await fetchSiteTotalViews();
      setTotalViews(count);
    } catch {
      /* Keep last displayed value silently if background fetch fails. */
    } finally {
      setViewsLoading(false);
    }
  }, []);

  useEffect(() => {
    void recordSiteViewOncePerSession();

    let active = true;
    void getOwnerSession().then((sessionOwner) => {
      if (!active) return;
      setOwner(sessionOwner);
      if (sessionOwner) {
        void loadViews();
      }
    });

    const unsubscribe = subscribeToOwnerAuthChanges((nextOwner) => {
      if (!active) return;
      setOwner(nextOwner);
      if (nextOwner) {
        void loadViews();
      } else {
        setTotalViews(null);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, [loadViews]);

  const handleLogout = async () => {
    if (logoutLoading) return;
    setLogoutLoading(true);
    try {
      await signOutOwner();
      setOwner(null);
      setTotalViews(null);
    } catch {
      /* Auth state listener remains authoritative. */
    } finally {
      setLogoutLoading(false);
    }
  };

  if (!owner || hideBar) {
    return null;
  }

  return (
    <aside
      aria-label="لوحة إحصائيات المالك"
      data-testid="owner-global-views-bar"
      className="border-b border-border bg-card/90 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm">
          <span className="inline-flex items-center gap-1.5 font-display font-bold text-primary">
            <ShieldCheck className="h-4 w-4" />
            <span>{OWNER_USERNAME}</span>
          </span>
          <span aria-hidden="true" className="text-border">
            ·
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground">
            <Eye className="h-4 w-4 text-primary" />
            <span>إحصائيات الزيارات:</span>
            <strong
              data-testid="owner-global-views-count"
              className="font-mono font-black tabular-nums text-primary"
            >
              {viewsLoading && totalViews === null
                ? "..."
                : totalViews !== null
                  ? formatViewsCount(totalViews)
                  : "0"}
            </strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadViews()}
            disabled={viewsLoading}
            aria-label="تحديث إحصائيات الزيارات"
            className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${viewsLoading ? "animate-spin" : ""}`} />
            <span>تحديث</span>
          </button>

          <Link
            to="/suggestions"
            onClick={smoothScrollToTop}
            className="inline-flex min-h-8 items-center rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            إدارة الاقتراحات
          </Link>

          <button
            type="button"
            disabled={logoutLoading}
            onClick={() => void handleLogout()}
            className="inline-flex min-h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-bold text-foreground transition-colors hover:border-destructive/50 hover:text-destructive disabled:opacity-60"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
