import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useLocation, useRouter } from "@tanstack/react-router";
import {
  playGeometricGateClose,
  playGeometricGateOpen,
  type GateDirection,
} from "@/lib/action-sound";
import { smoothScrollToTop } from "@/lib/smooth-scroll";

type GatePhase = "idle" | "closing" | "locked" | "opening";

export type TriggerGateOptions = {
  title: string;
  direction?: GateDirection;
  onSwap: () => void;
  scrollTop?: boolean;
};

type GeometricGateContextValue = {
  triggerGate: (options: TriggerGateOptions) => void;
  dockedTitle: string | null;
  isActive: boolean;
};

const GeometricGateContext = createContext<GeometricGateContextValue>({
  triggerGate: ({ onSwap }) => onSwap(),
  dockedTitle: null,
  isActive: false,
});

const CLOSE_MS = 300;
const LOCK_MS = 70;
const OPEN_MS = 460;
const REDUCED_MS = 220;
const FAILSAFE_MS = 1400;

function isReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function cleanGateTitle(raw: string | null | undefined, fallback: string): string {
  const normalized = (raw ?? "").replace(/\s+/g, " ").trim();
  if (!normalized) return fallback;
  return normalized.length > 42 ? `${normalized.slice(0, 41)}…` : normalized;
}

function extractAnchorGateTitle(anchor: HTMLAnchorElement, targetPath: string): string {
  const explicit = anchor.getAttribute("data-gate-title");
  if (explicit) return cleanGateTitle(explicit, "مفاتيح النجاح");

  const cardTitle = anchor.querySelector<HTMLElement>("[data-card-title]");
  if (cardTitle?.textContent) return cleanGateTitle(cardTitle.textContent, "مفاتيح النجاح");

  const heading = anchor.querySelector<HTMLElement>("h1, h2, h3, .font-display");
  if (heading?.textContent) return cleanGateTitle(heading.textContent, "مفاتيح النجاح");

  const ariaLabel = anchor.getAttribute("aria-label");
  if (ariaLabel) return cleanGateTitle(ariaLabel, "مفاتيح النجاح");

  const text = anchor.textContent;
  if (text && text.trim().length > 0 && text.trim().length <= 42) {
    return cleanGateTitle(text, "مفاتيح النجاح");
  }

  if (targetPath === "/") return "الرئيسية";
  if (targetPath === "/ai") return "المساعد الدراسي الذكي";
  return "مفاتيح النجاح";
}

function shouldInterceptAnchor(
  event: MouseEvent,
  anchor: HTMLAnchorElement,
  currentPathname: string,
): { targetUrl: URL; direction: GateDirection; title: string } | null {
  if (event.defaultPrevented) return null;
  if (event.button !== 0) return null;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null;
  if (anchor.hasAttribute("download")) return null;
  if (anchor.getAttribute("data-no-gate") === "true") return null;

  const targetAttr = anchor.getAttribute("target");
  if (targetAttr && targetAttr !== "_self") return null;

  const rawHref = anchor.getAttribute("href");
  if (!rawHref) return null;
  if (
    rawHref.startsWith("#") ||
    rawHref.startsWith("mailto:") ||
    rawHref.startsWith("tel:") ||
    rawHref.startsWith("javascript:")
  ) {
    return null;
  }

  let targetUrl: URL;
  try {
    targetUrl = new URL(anchor.href, window.location.origin);
  } catch {
    return null;
  }

  if (targetUrl.origin !== window.location.origin) return null;

  // Same-pathname hash scrolls or redundant self-links should bypass the gate.
  if (targetUrl.pathname === currentPathname) return null;

  const explicitDirection = anchor.getAttribute("data-gate-direction");
  const direction: GateDirection =
    explicitDirection === "exit"
      ? "exit"
      : explicitDirection === "enter"
        ? "enter"
        : targetUrl.pathname === "/" && currentPathname !== "/"
          ? "exit"
          : "enter";

  return {
    targetUrl,
    direction,
    title: extractAnchorGateTitle(anchor, targetUrl.pathname),
  };
}

export function GeometricGateProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { pathname } = useLocation();
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  const [phase, setPhase] = useState<GatePhase>("idle");
  const [title, setTitle] = useState("");
  const [direction, setDirection] = useState<GateDirection>("enter");
  const [reduced, setReduced] = useState(false);
  const [dockedTitle, setDockedTitle] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  const timersRef = useRef<number[]>([]);
  const activeRef = useRef(false);
  const dockedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const clearDockedTimer = useCallback(() => {
    if (dockedTimerRef.current !== null) {
      window.clearTimeout(dockedTimerRef.current);
      dockedTimerRef.current = null;
    }
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const resetToIdle = useCallback(() => {
    clearTimers();
    activeRef.current = false;
    setPhase("idle");
    setReduced(false);
  }, [clearTimers]);

  useEffect(() => {
    return () => {
      clearTimers();
      clearDockedTimer();
    };
  }, [clearTimers, clearDockedTimer]);

  // Clear docked pill automatically when returning to the homepage.
  useEffect(() => {
    if (pathname === "/") {
      clearDockedTimer();
      setDockedTitle(null);
    }
  }, [pathname, clearDockedTimer]);

  const triggerGate = useCallback(
    ({
      title: nextTitle,
      direction: nextDirection = "enter",
      onSwap,
      scrollTop = true,
    }: TriggerGateOptions) => {
      const safeTitle = cleanGateTitle(nextTitle, "مفاتيح النجاح");

      // Prevent stacking overlapping transitions; swap immediately if already closing.
      if (activeRef.current) {
        onSwap();
        return;
      }

      if (typeof window === "undefined") {
        onSwap();
        return;
      }

      clearTimers();
      clearDockedTimer();

      if (isReducedMotion()) {
        activeRef.current = true;
        setTitle(safeTitle);
        setDirection(nextDirection);
        setReduced(true);
        setPhase("closing");
        onSwap();
        if (scrollTop) smoothScrollToTop();
        if (nextDirection === "enter") {
          setDockedTitle(safeTitle);
          dockedTimerRef.current = window.setTimeout(() => setDockedTitle(null), 3200);
        } else {
          setDockedTitle(null);
        }
        schedule(resetToIdle, REDUCED_MS);
        return;
      }

      activeRef.current = true;
      setReduced(false);
      setTitle(safeTitle);
      setDirection(nextDirection);
      setPhase("closing");
      playGeometricGateClose(nextDirection);

      schedule(() => {
        setPhase("locked");
        try {
          onSwap();
          if (scrollTop) {
            window.scrollTo({ top: 0, behavior: "auto" });
          }
        } catch {
          resetToIdle();
          return;
        }

        if (nextDirection === "enter") {
          setDockedTitle(safeTitle);
          dockedTimerRef.current = window.setTimeout(() => setDockedTitle(null), 4000);
        } else {
          setDockedTitle(null);
        }

        schedule(() => {
          setPhase("opening");
          playGeometricGateOpen(nextDirection);

          schedule(() => {
            resetToIdle();
          }, OPEN_MS);
        }, LOCK_MS);
      }, CLOSE_MS);

      // Hard failsafe ensures the overlay can never stay stuck.
      schedule(resetToIdle, FAILSAFE_MS);
    },
    [clearTimers, clearDockedTimer, schedule, resetToIdle],
  );

  // Capture-phase delegation for internal <Link>/<a> navigations across the entire app (including /ai).
  useEffect(() => {
    const onClickCapture = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;

      const intercepted = shouldInterceptAnchor(event, anchor, pathnameRef.current);
      if (!intercepted) return;

      // Ignore if clicking a button inside an anchor.
      if (target && target.closest("button") && anchor.contains(target.closest("button"))) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      const nextHref = `${intercepted.targetUrl.pathname}${intercepted.targetUrl.search}${intercepted.targetUrl.hash}`;

      triggerGate({
        title: intercepted.title,
        direction: intercepted.direction,
        scrollTop: !intercepted.targetUrl.hash,
        onSwap: () => {
          void router.navigate({ to: nextHref as never });
        },
      });
    };

    document.addEventListener("click", onClickCapture, true);
    return () => document.removeEventListener("click", onClickCapture, true);
  }, [router, triggerGate]);

  const value = useMemo<GeometricGateContextValue>(
    () => ({
      triggerGate,
      dockedTitle,
      isActive: phase !== "idle",
    }),
    [triggerGate, dockedTitle, phase],
  );

  return (
    <GeometricGateContext.Provider value={value}>
      {children}
      {mounted &&
        phase !== "idle" &&
        createPortal(
          <div
            aria-hidden="true"
            data-phase={phase}
            data-direction={direction}
            data-reduced={reduced ? "true" : undefined}
            className="geometric-gate-overlay"
          >
            {!reduced && (
              <>
                <div className="geometric-gate-panel geometric-gate-panel-right" />
                <div className="geometric-gate-panel geometric-gate-panel-left" />
                <div className="geometric-gate-blade geometric-gate-blade-top" />
                <div className="geometric-gate-blade geometric-gate-blade-bottom" />
                <div className="geometric-gate-center">
                  <div className="geometric-gate-reticle" />
                  <div className="geometric-gate-pulse-ring" />
                  <div className="geometric-gate-title-wrap">
                    <span className="font-display text-xl font-black tracking-tight sm:text-2xl md:text-3xl">
                      {title}
                    </span>
                    <span className="geometric-gate-title-rule">
                      <span className="geometric-gate-title-diamond" />
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>,
          document.body,
        )}
    </GeometricGateContext.Provider>
  );
}

export function useGeometricGate() {
  return useContext(GeometricGateContext);
}
