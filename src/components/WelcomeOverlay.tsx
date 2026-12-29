import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, BookMarked, Sparkles, X } from "lucide-react";
import { site } from "@/data/site";
import { playWorkspaceTick } from "@/lib/action-sound";
import { prefersReducedMotion, smoothScrollToTop } from "@/lib/smooth-scroll";
import { markWelcomeOverlayDismissed } from "@/lib/welcome-overlay";

const EXIT_DURATION_MS = 260;

type WelcomeOverlayProps = {
  open: boolean;
  onDismissed: () => void;
};

function ToyKeyMascot({ hopping }: { hopping: boolean }) {
  return (
    <div className={hopping ? "toy-key-hop-active" : "toy-key-stage"}>
      <svg
        viewBox="0 0 220 240"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="تميمة مفتاح النجاح الصغيرة"
        className="mx-auto h-40 w-40 select-none sm:h-48 sm:w-48"
      >
        <defs>
          <linearGradient
            id="toy-key-body-grad"
            x1="56"
            y1="24"
            x2="164"
            y2="210"
            gradientUnits="userSpaceOnUse"
          >
            <stop
              offset="0%"
              stopColor="color-mix(in oklab, var(--primary) 86%, var(--accent) 14%)"
            />
            <stop offset="100%" stopColor="var(--primary)" />
          </linearGradient>
          <linearGradient
            id="toy-key-accent-grad"
            x1="70"
            y1="18"
            x2="150"
            y2="120"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="color-mix(in oklab, var(--accent) 88%, white 12%)" />
            <stop offset="100%" stopColor="var(--accent)" />
          </linearGradient>
        </defs>

        {/* Ground shadow synced with float */}
        <ellipse
          cx="110"
          cy="224"
          rx="42"
          ry="8"
          fill="var(--foreground)"
          className="toy-key-shadow"
        />

        {/* Twinkling geometric sparkles */}
        <g className="toy-key-sparkle-1">
          <path
            d="M42 66 L45.5 76.5 L56 80 L45.5 83.5 L42 94 L38.5 83.5 L28 80 L38.5 76.5 Z"
            fill="var(--accent)"
          />
        </g>
        <g className="toy-key-sparkle-2">
          <path
            d="M178 48 L180.5 55.5 L188 58 L180.5 60.5 L178 68 L175.5 60.5 L168 58 L175.5 55.5 Z"
            fill="color-mix(in oklab, var(--primary) 65%, var(--accent) 35%)"
          />
        </g>
        <g className="toy-key-sparkle-3">
          <path
            d="M180 148 L182 154 L188 156 L182 158 L180 164 L178 158 L172 156 L178 154 Z"
            fill="var(--accent)"
          />
        </g>

        {/* Tiny swaying top keyring charm */}
        <g className="toy-key-charm">
          <circle cx="110" cy="24" r="9" stroke="var(--accent)" strokeWidth="4.5" />
          <rect
            x="105.5"
            y="10"
            width="9"
            height="9"
            rx="2"
            transform="rotate(45 110 14.5)"
            fill="url(#toy-key-accent-grad)"
          />
        </g>

        {/* Plush teddy-bear ears on the rounded key bow */}
        <g>
          <circle cx="67" cy="48" r="19" fill="url(#toy-key-body-grad)" />
          <circle cx="67" cy="49" r="10.5" fill="url(#toy-key-accent-grad)" opacity="0.88" />
          <circle cx="153" cy="48" r="19" fill="url(#toy-key-body-grad)" />
          <circle cx="153" cy="49" r="10.5" fill="url(#toy-key-accent-grad)" opacity="0.88" />
        </g>

        {/* Cute waving left arm */}
        <g className="toy-key-arm-left">
          <path
            d="M78 129 C60 124, 48 134, 52 146 C55 154, 67 151, 80 142 Z"
            fill="url(#toy-key-body-grad)"
          />
          <circle cx="56" cy="142" r="5" fill="url(#toy-key-accent-grad)" opacity="0.8" />
        </g>

        {/* Cute waving right arm */}
        <g className="toy-key-arm-right">
          <path
            d="M142 129 C161 118, 174 106, 171 95 C168 87, 155 92, 146 112 L139 124 Z"
            fill="url(#toy-key-body-grad)"
          />
          <circle cx="164" cy="99" r="5" fill="url(#toy-key-accent-grad)" opacity="0.85" />
        </g>

        {/* Stylized geometric key blade (body + friendly stepped teeth) */}
        <g>
          {/* Main vertical blade */}
          <rect x="94" y="126" width="32" height="78" rx="14" fill="url(#toy-key-body-grad)" />
          {/* Inner glossy highlight along shaft */}
          <rect x="100" y="136" width="6" height="54" rx="3" fill="white" opacity="0.22" />
          {/* Friendly rounded key teeth (classic key silhouette) */}
          <rect x="118" y="158" width="28" height="14" rx="6.5" fill="url(#toy-key-body-grad)" />
          <rect x="118" y="180" width="22" height="14" rx="6.5" fill="url(#toy-key-body-grad)" />
          {/* Small geometric diamond notch on the shaft */}
          <rect
            x="105"
            y="168"
            width="10"
            height="10"
            rx="2"
            transform="rotate(45 110 173)"
            fill="var(--card)"
            opacity="0.92"
          />
        </g>

        {/* Rounded collar ring & tiny geometric diamond bow-tie */}
        <g>
          <rect x="84" y="119" width="52" height="15" rx="7.5" fill="url(#toy-key-accent-grad)" />
          <path d="M101 126.5 L92 121 V132 Z" fill="var(--card)" opacity="0.9" />
          <path d="M119 126.5 L128 121 V132 Z" fill="var(--card)" opacity="0.9" />
          <rect
            x="105.5"
            y="122"
            width="9"
            height="9"
            rx="2"
            transform="rotate(45 110 126.5)"
            fill="var(--primary)"
          />
        </g>

        {/* Chubby rounded-squircle plush key bow (head) */}
        <g>
          <rect x="56" y="34" width="108" height="90" rx="44" fill="url(#toy-key-body-grad)" />
          {/* Top glossy toy sheen */}
          <path
            d="M78 52 C92 40, 128 40, 142 52"
            stroke="white"
            strokeWidth="4"
            strokeLinecap="round"
            opacity="0.28"
          />
          {/* High-contrast inner face plate so face pops in both light & dark themes */}
          <rect
            x="67"
            y="49"
            width="86"
            height="64"
            rx="31"
            fill="var(--card)"
            stroke="color-mix(in oklab, var(--accent) 55%, var(--border))"
            strokeWidth="2"
          />

          {/* Cute blinking eyes */}
          <g className="toy-key-eye">
            <ellipse cx="92" cy="79" rx="6.5" ry="7.8" fill="var(--foreground)" />
            <circle cx="94.2" cy="75.8" r="2.3" fill="white" />
            <circle cx="90.3" cy="81.6" r="1.1" fill="white" opacity="0.7" />
          </g>
          <g className="toy-key-eye">
            <ellipse cx="128" cy="79" rx="6.5" ry="7.8" fill="var(--foreground)" />
            <circle cx="130.2" cy="75.8" r="2.3" fill="white" />
            <circle cx="126.3" cy="81.6" r="1.1" fill="white" opacity="0.7" />
          </g>

          {/* Soft rosy cheeks */}
          <ellipse cx="81" cy="91" rx="7" ry="4.2" fill="#f48fb1" opacity="0.48" />
          <ellipse cx="139" cy="91" rx="7" ry="4.2" fill="#f48fb1" opacity="0.48" />

          {/* Tiny button teddy nose & sweet smile */}
          <ellipse cx="110" cy="85" rx="4.2" ry="3.2" fill="var(--primary)" />
          <path
            d="M101 93 Q105.5 98 110 92.5 Q114.5 98 119 93"
            stroke="var(--foreground)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}

export function WelcomeOverlay({ open, onDismissed }: WelcomeOverlayProps) {
  const [closing, setClosing] = useState(false);
  const [hopping, setHopping] = useState(false);
  const enterButtonRef = useRef<HTMLButtonElement | null>(null);
  const exitTimerRef = useRef<number | null>(null);
  const hopTimerRef = useRef<number | null>(null);
  const previousOverflowRef = useRef<string | null>(null);
  const dismissedRef = useRef(false);

  const restoreScrollLock = useCallback(() => {
    if (typeof document === "undefined") return;
    if (previousOverflowRef.current !== null) {
      document.body.style.overflow = previousOverflowRef.current;
      previousOverflowRef.current = null;
    }
  }, []);

  const clearTimers = useCallback(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (hopTimerRef.current !== null) {
      window.clearTimeout(hopTimerRef.current);
      hopTimerRef.current = null;
    }
  }, []);

  const triggerMascotHop = useCallback(() => {
    playWorkspaceTick("tool");
    if (prefersReducedMotion()) return;
    if (hopTimerRef.current !== null) {
      window.clearTimeout(hopTimerRef.current);
    }
    setHopping(false);
    window.requestAnimationFrame(() => {
      setHopping(true);
      hopTimerRef.current = window.setTimeout(() => {
        hopTimerRef.current = null;
        setHopping(false);
      }, 580);
    });
  }, []);

  const finishDismiss = useCallback(
    (playCue = false) => {
      if (dismissedRef.current) return;
      dismissedRef.current = true;
      markWelcomeOverlayDismissed();
      if (playCue) {
        playWorkspaceTick("tool");
      }
      restoreScrollLock();
      clearTimers();

      if (prefersReducedMotion()) {
        onDismissed();
        return;
      }

      setClosing(true);
      exitTimerRef.current = window.setTimeout(() => {
        exitTimerRef.current = null;
        onDismissed();
      }, EXIT_DURATION_MS);
    },
    [clearTimers, onDismissed, restoreScrollLock],
  );

  // Scroll lock & Escape listener (always restores body overflow on close/unmount)
  useEffect(() => {
    if (!open || typeof document === "undefined") {
      restoreScrollLock();
      return;
    }

    dismissedRef.current = false;
    setClosing(false);

    if (previousOverflowRef.current === null) {
      previousOverflowRef.current = document.body.style.overflow;
    }
    document.body.style.overflow = "hidden";

    enterButtonRef.current?.focus({ preventScroll: true });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        finishDismiss(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearTimers();
      restoreScrollLock();
    };
  }, [open, clearTimers, finishDismiss, restoreScrollLock]);

  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-overlay-title"
      aria-describedby="welcome-overlay-subtitle"
      dir="rtl"
      data-testid="welcome-overlay"
      data-state={closing ? "closing" : "open"}
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          finishDismiss(false);
        }
      }}
      className={`fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto p-4 sm:p-6 transition-[opacity,transform] duration-[260ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
        closing ? "pointer-events-none scale-[0.99] opacity-0" : "scale-100 opacity-100"
      }`}
      style={{
        backgroundColor: "var(--background)",
        backgroundImage:
          "radial-gradient(54rem 32rem at 85% 12%, color-mix(in oklab, var(--primary) 16%, transparent), transparent 64%), radial-gradient(46rem 28rem at 15% 88%, color-mix(in oklab, var(--accent) 20%, transparent), transparent 62%)",
      }}
    >
      {/* Subtle geometric vector backdrop (no heavy full-screen blur filters) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 800"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none fixed inset-0 h-full w-full opacity-55"
      >
        <path
          d="M0 140 L260 400 L0 660 M1200 140 L940 400 L1200 660"
          stroke="var(--border)"
          strokeWidth="1"
          strokeOpacity="0.8"
        />
        <path
          d="M200 0 L600 400 L1000 0 M200 800 L600 400 L1000 800"
          stroke="color-mix(in oklab, var(--primary) 30%, var(--border))"
          strokeWidth="0.85"
          strokeOpacity="0.4"
        />
        <polygon
          points="600,85 915,400 600,715 285,400"
          stroke="color-mix(in oklab, var(--accent) 52%, var(--primary) 24%)"
          strokeWidth="1"
          strokeOpacity="0.34"
        />
      </svg>

      {/* Top-left RTL Skip button */}
      <button
        type="button"
        data-testid="welcome-overlay-skip"
        onClick={() => finishDismiss(true)}
        className="fixed left-4 top-4 z-20 inline-flex min-h-11 items-center gap-1.5 whitespace-nowrap rounded-xl border border-border/80 bg-card/95 px-4 py-2 text-sm font-bold text-foreground shadow-sm transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:left-6 sm:top-6 motion-reduce:transition-none"
      >
        <span>تخطي</span>
        <X className="h-4 w-4 shrink-0" aria-hidden="true" />
      </button>

      {/* Centered chamfered-diamond welcome card */}
      <div
        className={`diamond-frame-card relative z-10 w-full max-w-xl border border-border/85 px-6 py-8 text-center sm:px-10 sm:py-10 transition-transform duration-[260ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
          closing ? "translate-y-2 scale-[0.97]" : "translate-y-0 scale-100"
        }`}
        style={{
          backdropFilter: "none",
          WebkitBackdropFilter: "none",
          backgroundColor: "var(--card)",
        }}
      >
        {/* Top hairline accent */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-[2px]"
          style={{
            background:
              "linear-gradient(90deg, transparent, color-mix(in oklab, var(--accent) 78%, white 20%), color-mix(in oklab, var(--primary) 65%, transparent), transparent)",
          }}
        />

        <div className="relative z-10 flex flex-col items-center">
          {/* Interactive adorable Toy Key mascot */}
          <button
            type="button"
            data-testid="welcome-mascot-button"
            onClick={triggerMascotHop}
            aria-label="تحريك مفتاح النجاح الصغير"
            className="toy-key-trigger group mb-1 cursor-pointer rounded-3xl p-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ToyKeyMascot hopping={hopping} />
          </button>

          <h2
            id="welcome-overlay-title"
            className="mt-1 font-display text-[clamp(1.85rem,4.5vw,2.75rem)] font-black leading-[1.2] text-balance text-foreground"
          >
            أهلاً بك في <span className="text-gradient">{site.name}</span>
          </h2>

          {/* Angled geometric divider rule */}
          <div aria-hidden="true" className="my-4 flex w-36 items-center gap-2">
            <span className="h-px flex-1 bg-gradient-to-l from-primary/65 to-transparent" />
            <span className="h-2 w-2 rotate-45 rounded-[2px] border border-primary/70 bg-accent/70" />
            <span className="h-px flex-1 bg-gradient-to-r from-primary/65 to-transparent" />
          </div>

          <p
            id="welcome-overlay-subtitle"
            className="max-w-md text-sm leading-[1.8] text-muted-foreground sm:text-base"
          >
            رفيقك الدراسي لطلبة السادس الإعدادي — الملازم، الكتب الرسمية، الوزاريات، والمساعد الذكي
            في مكان واحد.
          </p>

          {/* Primary Enter button */}
          <button
            ref={enterButtonRef}
            type="button"
            data-testid="welcome-overlay-enter"
            onClick={() => finishDismiss(true)}
            className="btn-brand group mt-6 inline-flex min-h-12 items-center justify-center gap-2 whitespace-nowrap px-8 py-3 text-base font-extrabold shadow-glow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>ادخل إلى الموقع</span>
            <ArrowLeft className="arrow-nudge h-4 w-4 shrink-0" aria-hidden="true" />
          </button>

          {/* Optional quick jump links */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              to="/partners/study/ministerial"
              data-testid="welcome-overlay-jump-ministerial"
              onClick={() => {
                finishDismiss(true);
                smoothScrollToTop();
              }}
              className="btn-surface inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-border/80 bg-background/90 px-4 py-2 text-sm font-bold text-foreground transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
            >
              <BookMarked className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>الوزاريات</span>
            </Link>

            <Link
              to="/ai"
              data-testid="welcome-overlay-jump-ai"
              onClick={() => {
                finishDismiss(true);
                smoothScrollToTop();
              }}
              className="btn-surface inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-border/80 bg-background/90 px-4 py-2 text-sm font-bold text-foreground transition-colors duration-150 hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
            >
              <Sparkles className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <span>المساعد الذكي</span>
              <span dir="ltr" className="text-xs font-semibold text-muted-foreground">
                /ai
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default WelcomeOverlay;
