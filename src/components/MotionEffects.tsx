import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
} from "react";
import { playActionClickSound, playRecoilRevealSound } from "@/lib/action-sound";
import { prefersReducedMotion } from "@/lib/smooth-scroll";

const TACTILE_SELECTOR =
  "button, [role='button'], [role='tab'], .btn-brand, .btn-lime, .btn-surface, .card-lift, .part-card, .tactile-card, [data-card-trace='true'], a[data-tactile='true']";

const CARD_TRACE_SELECTOR = ".card-lift, .part-card, .tactile-card, [data-card-trace='true']";
const RECOIL_DURATION_MS = 380;

function findCardTitleElement(card: HTMLElement): HTMLElement | null {
  return (
    card.querySelector<HTMLElement>("[data-card-title]") ??
    card.querySelector<HTMLElement>("h1, h2, h3, h4") ??
    card.querySelector<HTMLElement>(".font-display") ??
    card.querySelector<HTMLElement>("span.font-bold")
  );
}

type RevealState = "idle" | "ready" | "revealed";

export interface ScrollRevealOptions {
  delayMs?: number;
  threshold?: number;
  fallbackMs?: number;
}

export function useScrollReveal<T extends HTMLElement = HTMLElement>(
  options: ScrollRevealOptions = {},
) {
  const { delayMs = 0, threshold = 0.01, fallbackMs = 1400 } = options;
  const ref = useRef<T | null>(null);
  const [revealState, setRevealState] = useState<RevealState>("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === "undefined") {
      setRevealState("revealed");
      return;
    }

    const isNearViewport = () => {
      const viewHeight = window.innerHeight || document.documentElement.clientHeight || 900;
      const rect = el.getBoundingClientRect();
      return rect.top <= viewHeight * 1.08 && rect.bottom >= -48;
    };

    if (isNearViewport()) {
      setRevealState("revealed");
      return;
    }

    setRevealState("ready");

    let settled = false;
    let observer: IntersectionObserver | null = null;
    let fallbackTimer: number | null = null;
    let checkRafId = 0;

    const cleanup = () => {
      observer?.disconnect();
      observer = null;
      if (checkRafId) {
        window.cancelAnimationFrame(checkRafId);
        checkRafId = 0;
      }
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = null;
      }
      window.removeEventListener("scroll", handleViewportCheck);
      window.removeEventListener("resize", handleViewportCheck);
    };

    const finishReveal = () => {
      if (settled) return;
      settled = true;
      setRevealState("revealed");
      cleanup();
    };

    const handleViewportCheck = () => {
      if (settled || checkRafId) return;
      checkRafId = window.requestAnimationFrame(() => {
        checkRafId = 0;
        if (!settled && isNearViewport()) {
          finishReveal();
        }
      });
    };

    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting || entry.intersectionRatio > 0) {
            finishReveal();
            break;
          }
        }
      },
      { threshold, rootMargin: "80px 0px 80px 0px" },
    );

    observer.observe(el);
    window.addEventListener("scroll", handleViewportCheck, { passive: true });
    window.addEventListener("resize", handleViewportCheck, { passive: true });
    fallbackTimer = window.setTimeout(finishReveal, fallbackMs);

    return cleanup;
  }, [threshold, fallbackMs]);

  const revealStyle: CSSProperties | undefined =
    delayMs > 0 ? ({ "--reveal-delay": `${delayMs}ms` } as CSSProperties) : undefined;

  return {
    ref,
    revealState,
    revealClassName: revealState === "idle" ? "" : "reveal-ready",
    "data-reveal-state": revealState !== "idle" ? revealState : undefined,
    "data-revealed": revealState === "revealed" ? "true" : undefined,
    revealStyle,
  } as const;
}

export function Reveal({
  as = "div",
  className = "",
  delay = 0,
  style,
  children,
  ...props
}: HTMLAttributes<HTMLElement> & { as?: "div" | "article"; delay?: number }) {
  const {
    ref,
    revealClassName,
    "data-reveal-state": dataRevealState,
    "data-revealed": dataRevealed,
    revealStyle,
  } = useScrollReveal<HTMLDivElement>({ delayMs: delay });
  const Tag = as;
  const mergedClassName = revealClassName ? `${className} ${revealClassName}`.trim() : className;
  const mergedStyle = revealStyle || style ? { ...revealStyle, ...style } : undefined;

  return (
    <Tag
      ref={ref}
      className={mergedClassName}
      data-reveal-state={dataRevealState}
      data-revealed={dataRevealed}
      style={mergedStyle}
      {...props}
    >
      {children}
    </Tag>
  );
}

export function usePointerTilt<T extends HTMLElement = HTMLElement>(
  maxDeg = 3.8,
  maxParallaxPx = 9,
) {
  const ref = useRef<T | null>(null);
  const rafRef = useRef<number>(0);
  const finePointerRef = useRef<boolean | null>(null);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<T>) => {
      const el = ref.current;
      if (!el || event.pointerType !== "mouse" || prefersReducedMotion()) return;
      if (finePointerRef.current === null) {
        finePointerRef.current =
          typeof window.matchMedia === "function"
            ? window.matchMedia("(hover: hover) and (pointer: fine)").matches
            : false;
      }
      if (!finePointerRef.current) {
        return;
      }

      const clientX = event.clientX;
      const clientY = event.clientY;
      if (rafRef.current) cancelAnimationFrame(rafRef.current);

      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        const rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const nx = Math.max(-0.5, Math.min(0.5, (clientX - rect.left) / rect.width - 0.5));
        const ny = Math.max(-0.5, Math.min(0.5, (clientY - rect.top) / rect.height - 0.5));
        const rx = (-ny * maxDeg * 2).toFixed(2);
        const ry = (nx * maxDeg * 2).toFixed(2);
        const px = (nx * maxParallaxPx * 2).toFixed(1);
        const py = (ny * maxParallaxPx * 2).toFixed(1);
        const mx = ((nx + 0.5) * 100).toFixed(1);
        const my = ((ny + 0.5) * 100).toFixed(1);

        el.style.setProperty("--rx", `${rx}deg`);
        el.style.setProperty("--ry", `${ry}deg`);
        el.style.setProperty("--px", `${px}px`);
        el.style.setProperty("--py", `${py}px`);
        el.style.setProperty("--mx", `${mx}%`);
        el.style.setProperty("--my", `${my}%`);
        el.style.setProperty("--ty", "-4px");
        el.dataset["tilting"] = "true";
      });
    },
    [maxDeg, maxParallaxPx],
  );

  const handlePointerLeave = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--px", "0px");
    el.style.setProperty("--py", "0px");
    el.style.setProperty("--ty", "0px");
    delete el.dataset["tilting"];
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return {
    ref,
    onPointerMove: handlePointerMove,
    onPointerLeave: handlePointerLeave,
  } as const;
}

export function useSlidingTabIndicator<T extends HTMLElement = HTMLElement>(
  activeKey: string | number,
) {
  const listRef = useRef<T | null>(null);
  const [indicator, setIndicator] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useEffect(() => {
    const container = listRef.current;
    if (!container) return;

    const measure = () => {
      const activeEl = container.querySelector<HTMLElement>(
        '[aria-selected="true"], [aria-current="page"], [data-active-tab="true"]',
      );
      if (!activeEl) {
        setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
        return;
      }
      const cRect = container.getBoundingClientRect();
      const aRect = activeEl.getBoundingClientRect();
      if (cRect.width === 0 || aRect.width === 0) return;

      setIndicator({
        left: aRect.left - cRect.left + container.scrollLeft,
        width: aRect.width,
        ready: true,
      });
    };

    let raf = 0;

    const scheduleMeasure = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        measure();
      });
    };

    scheduleMeasure();
    window.addEventListener("resize", scheduleMeasure, { passive: true });
    container.addEventListener("scroll", scheduleMeasure, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", scheduleMeasure);
      container.removeEventListener("scroll", scheduleMeasure);
    };
  }, [activeKey]);

  const indicatorStyle: CSSProperties = {
    width: `${indicator.width}px`,
    transform: `translate3d(${indicator.left}px, 0, 0)`,
    opacity: indicator.ready ? 1 : 0,
  };

  return { listRef, indicatorStyle } as const;
}

export function MotionEffects() {
  const progressBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const doc = document.documentElement;
    const reduced = prefersReducedMotion();
    if (!reduced) {
      doc.classList.add("kts-motion-ready");
    } else {
      doc.classList.remove("kts-motion-ready");
    }

    let rafId = 0;
    let lastRatio = -1;

    const updateProgress = () => {
      rafId = 0;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      const ratio = maxScroll <= 0 ? 0 : Math.min(1, Math.max(0, window.scrollY / maxScroll));
      if (Math.abs(ratio - lastRatio) < 0.002) return;
      lastRatio = ratio;
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio.toFixed(4)})`;
      }
      doc.style.setProperty("--kts-scroll", reduced ? "0" : ratio.toFixed(3));
    };

    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(updateProgress);
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  useEffect(() => {
    const clearTapTimers = new WeakMap<HTMLElement, number>();
    const clearRecoilTimers = new WeakMap<HTMLElement, number>();
    const clearGeoTimers = new WeakMap<Element, number>();
    const pendingRafs = new Set<number>();
    const SVG_NS = "http://www.w3.org/2000/svg";

    const activateWithRestart = (
      el: HTMLElement,
      attrKey: string,
      timerMap: WeakMap<Element, number>,
      durationMs: number,
      onCleanup?: () => void,
    ) => {
      const prevTimer = timerMap.get(el);
      if (prevTimer) window.clearTimeout(prevTimer);

      const wasActive = el.dataset[attrKey] === "active";
      if (wasActive) {
        delete el.dataset[attrKey];
        const rafId = window.requestAnimationFrame(() => {
          pendingRafs.delete(rafId);
          el.dataset[attrKey] = "active";
        });
        pendingRafs.add(rafId);
      } else {
        el.dataset[attrKey] = "active";
      }

      const timer = window.setTimeout(() => {
        delete el.dataset[attrKey];
        onCleanup?.();
        timerMap.delete(el);
      }, durationMs);
      timerMap.set(el, timer);
    };

    const spawnCardLineTrace = (card: HTMLElement, precomputedRect?: DOMRect) => {
      const rect = precomputedRect ?? card.getBoundingClientRect();
      if (rect.width < 32 || rect.height < 32) return;

      const existing = card.querySelector(":scope > .card-click-trace");
      const computedRadius = Number.parseFloat(window.getComputedStyle(card).borderRadius || "26");
      const w = Math.max(40, Math.round(rect.width));
      const h = Math.max(40, Math.round(rect.height));
      const rx = Number.isFinite(computedRadius)
        ? Math.min(Math.max(12, computedRadius), w / 2, h / 2)
        : Math.min(26, w / 2, h / 2);

      if (existing) existing.remove();

      const svg = document.createElementNS(SVG_NS, "svg");
      svg.setAttribute("class", "card-click-trace");
      svg.setAttribute("aria-hidden", "true");
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.setAttribute("fill", "none");

      const borderRect = document.createElementNS(SVG_NS, "rect");
      borderRect.setAttribute("x", "1");
      borderRect.setAttribute("y", "1");
      borderRect.setAttribute("width", String(Math.max(2, w - 2)));
      borderRect.setAttribute("height", String(Math.max(2, h - 2)));
      borderRect.setAttribute("rx", String(rx));
      borderRect.setAttribute("stroke", "var(--lime)");
      borderRect.setAttribute("stroke-width", "1.8");
      borderRect.setAttribute("pathLength", "1");
      borderRect.setAttribute("class", "card-click-trace-rect");
      svg.appendChild(borderRect);

      const cornerInset = Math.min(18, Math.floor(Math.min(w, h) * 0.22));
      const cornerLen = Math.min(16, Math.floor(Math.min(w, h) * 0.18));

      // Outward corner brackets: top-right & bottom-left primary diagonal ticks
      const tickTopRight = document.createElementNS(SVG_NS, "path");
      tickTopRight.setAttribute(
        "d",
        `M ${w - cornerInset - cornerLen} 3 H ${w - cornerInset} V ${3 + cornerLen}`,
      );
      tickTopRight.setAttribute("stroke", "var(--violet)");
      tickTopRight.setAttribute("stroke-width", "1.6");
      tickTopRight.setAttribute("stroke-linecap", "round");
      tickTopRight.setAttribute("pathLength", "1");
      tickTopRight.setAttribute("class", "card-click-trace-tick");
      svg.appendChild(tickTopRight);

      const tickBottomLeft = document.createElementNS(SVG_NS, "path");
      tickBottomLeft.setAttribute(
        "d",
        `M ${cornerInset + cornerLen} ${h - 3} H ${cornerInset} V ${h - 3 - cornerLen}`,
      );
      tickBottomLeft.setAttribute("stroke", "var(--violet)");
      tickBottomLeft.setAttribute("stroke-width", "1.6");
      tickBottomLeft.setAttribute("stroke-linecap", "round");
      tickBottomLeft.setAttribute("pathLength", "1");
      tickBottomLeft.setAttribute("class", "card-click-trace-tick");
      svg.appendChild(tickBottomLeft);

      // Complementary outward corner brackets (top-left & bottom-right) for full frame expansion
      const cornerTopLeft = document.createElementNS(SVG_NS, "path");
      cornerTopLeft.setAttribute(
        "d",
        `M ${cornerInset + cornerLen} 3 H ${cornerInset} V ${3 + cornerLen}`,
      );
      cornerTopLeft.setAttribute("stroke", "var(--lime)");
      cornerTopLeft.setAttribute("stroke-width", "1.35");
      cornerTopLeft.setAttribute("stroke-linecap", "round");
      cornerTopLeft.setAttribute("pathLength", "1");
      cornerTopLeft.setAttribute("class", "card-click-trace-corner");
      svg.appendChild(cornerTopLeft);

      const cornerBottomRight = document.createElementNS(SVG_NS, "path");
      cornerBottomRight.setAttribute(
        "d",
        `M ${w - cornerInset - cornerLen} ${h - 3} H ${w - cornerInset} V ${h - 3 - cornerLen}`,
      );
      cornerBottomRight.setAttribute("stroke", "var(--lime)");
      cornerBottomRight.setAttribute("stroke-width", "1.35");
      cornerBottomRight.setAttribute("stroke-linecap", "round");
      cornerBottomRight.setAttribute("pathLength", "1");
      cornerBottomRight.setAttribute("class", "card-click-trace-corner");
      svg.appendChild(cornerBottomRight);

      card.appendChild(svg);
      window.setTimeout(() => {
        svg.remove();
      }, 420);
    };

    const pulseNearbyGeometricLines = (card: HTMLElement) => {
      const sectionScope = card.closest("section, main");
      if (!sectionScope) return;
      const layers = sectionScope.querySelectorAll<HTMLElement>(".geo-blueprint-field");
      for (const layer of layers) {
        activateWithRestart(layer, "geoPulse", clearGeoTimers, RECOIL_DURATION_MS);
      }
    };

    const triggerTactile = (target: HTMLElement, clientX?: number, clientY?: number) => {
      if (
        (target as HTMLButtonElement).disabled ||
        target.getAttribute("aria-disabled") === "true"
      ) {
        return;
      }

      const traceCard = target.matches(CARD_TRACE_SELECTOR)
        ? target
        : target.closest<HTMLElement>(CARD_TRACE_SELECTOR);

      if (target.dataset["soundToggle"] !== "true") {
        if (traceCard) {
          playRecoilRevealSound();
        } else {
          playActionClickSound();
        }
      }

      if (prefersReducedMotion()) return;

      const prevTimer = clearTapTimers.get(target);
      if (prevTimer) window.clearTimeout(prevTimer);

      target.dataset["tapping"] = "true";
      const timer = window.setTimeout(() => {
        delete target.dataset["tapping"];
        clearTapTimers.delete(target);
      }, 190);
      clearTapTimers.set(target, timer);

      // Measure layout & computed styles BEFORE mutating the DOM to prevent forced synchronous reflow
      const targetRect = target.getBoundingClientRect();
      const targetComputed = window.getComputedStyle(target);
      const shouldSpawnRipple =
        (targetComputed.overflow === "hidden" || target.classList.contains("ripple-surface")) &&
        targetRect.width > 0 &&
        targetRect.height > 0;

      const titleEl = traceCard ? findCardTitleElement(traceCard) : null;
      const isInlineTitle = titleEl ? window.getComputedStyle(titleEl).display === "inline" : false;

      if (traceCard) {
        activateWithRestart(traceCard, "recoilCard", clearRecoilTimers, RECOIL_DURATION_MS);
        if (titleEl) {
          if (isInlineTitle) {
            titleEl.dataset["recoilInline"] = "true";
          }
          activateWithRestart(titleEl, "recoilTitle", clearRecoilTimers, RECOIL_DURATION_MS, () => {
            delete titleEl.dataset["recoilInline"];
          });
        }
        pulseNearbyGeometricLines(traceCard);
        spawnCardLineTrace(traceCard, traceCard === target ? targetRect : undefined);
      }

      if (!shouldSpawnRipple) {
        return;
      }

      const diameter = Math.max(targetRect.width, targetRect.height) * 1.45;
      const x =
        typeof clientX === "number" && clientX > 0
          ? clientX - targetRect.left
          : targetRect.width / 2;
      const y =
        typeof clientY === "number" && clientY > 0
          ? clientY - targetRect.top
          : targetRect.height / 2;

      const ripple = document.createElement("span");
      ripple.className = "tap-ripple";
      ripple.setAttribute("aria-hidden", "true");
      ripple.style.width = `${diameter}px`;
      ripple.style.height = `${diameter}px`;
      ripple.style.left = `${x}px`;
      ripple.style.top = `${y}px`;

      target.appendChild(ripple);
      window.setTimeout(() => {
        ripple.remove();
      }, 560);
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      const el = (event.target as Element | null)?.closest<HTMLElement>(TACTILE_SELECTOR);
      if (!el) return;
      triggerTactile(el, event.clientX, event.clientY);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      const el = (event.target as Element | null)?.closest<HTMLElement>(TACTILE_SELECTOR);
      if (!el) return;
      triggerTactile(el);
    };

    document.addEventListener("pointerdown", onPointerDown, { capture: true, passive: true });
    document.addEventListener("keydown", onKeyDown, { capture: true, passive: true });

    return () => {
      for (const rafId of pendingRafs) {
        window.cancelAnimationFrame(rafId);
      }
      pendingRafs.clear();
      document.removeEventListener("pointerdown", onPointerDown, { capture: true });
      document.removeEventListener("keydown", onKeyDown, { capture: true });
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[2.5px] overflow-hidden bg-transparent"
    >
      <div
        ref={progressBarRef}
        className="h-full w-full origin-right bg-gradient-to-l from-primary via-accent to-primary will-change-transform"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
