import { Link, useLocation, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGeometricGate } from "@/components/GeometricGate";
import { historyAvailability, nextHistoryBounds, type HistoryBounds } from "@/lib/page-history";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

export function PageNavigation() {
  const router = useRouter();
  const { pathname } = useLocation();
  const { triggerGate, dockedTitle } = useGeometricGate();
  const [available, setAvailable] = useState({ back: false, forward: false });

  useEffect(() => {
    const index = router.history.location.state.__TSR_index;
    let bounds: HistoryBounds = { first: index, last: index };
    try {
      const saved = JSON.parse(sessionStorage.getItem("site-page-history") || "null");
      if (
        saved &&
        Number.isInteger(saved.first) &&
        Number.isInteger(saved.last) &&
        saved.first <= index &&
        saved.last >= index
      ) {
        bounds = saved;
      }
    } catch {
      /* Browsers may disable storage. */
    }
    setAvailable(historyAvailability(bounds, index));
    return router.history.subscribe(({ location, action }) => {
      const current = location.state.__TSR_index;
      bounds = nextHistoryBounds(bounds, current, action.type);
      setAvailable(historyAvailability(bounds, current));
      try {
        sessionStorage.setItem("site-page-history", JSON.stringify(bounds));
      } catch {
        /* Navigation works without storage. */
      }
    });
  }, [router]);

  // Do not render a redundant sub-navigation bar on the homepage.
  if (pathname === "/") return null;

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 pt-3 sm:px-6 lg:px-8">
      <nav
        aria-label="التنقّل بين الصفحات"
        className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/85 p-1 shadow-sm backdrop-blur-sm"
      >
        <Button
          variant="ghost"
          size="icon"
          aria-label="رجوع"
          title="رجوع"
          disabled={!available.back}
          onClick={() =>
            triggerGate({
              title: "العودة",
              direction: "exit",
              onSwap: () => router.history.back(),
            })
          }
          className="h-8 w-8 rounded-full"
        >
          <ArrowRight className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="تقدّم"
          title="تقدّم"
          disabled={!available.forward}
          onClick={() => router.history.forward()}
          className="h-8 w-8 rounded-full"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <span aria-hidden="true" className="h-4 w-px bg-border/80" />
        <Button variant="ghost" size="sm" asChild className="h-8 rounded-full px-3">
          <Link
            to="/"
            data-gate-direction="exit"
            data-gate-title="الرئيسية"
            onClick={smoothScrollToTop}
            aria-label="العودة للرئيسية"
            title="العودة للرئيسية"
            className="whitespace-nowrap shrink-0"
          >
            <Home className="h-3.5 w-3.5 text-primary" />
            <span className="text-xs font-bold">الرئيسية</span>
          </Link>
        </Button>
      </nav>

      {dockedTitle && (
        <div
          aria-hidden="true"
          className="gate-docked-pill inline-flex max-w-full items-center gap-2 rounded-full border border-primary/25 bg-card/85 px-3.5 py-1.5 text-xs font-extrabold text-foreground shadow-sm backdrop-blur-sm"
        >
          <span className="h-2 w-2 shrink-0 rotate-45 rounded-[2px] bg-primary" />
          <span className="truncate">{dockedTitle}</span>
        </div>
      )}
    </div>
  );
}
