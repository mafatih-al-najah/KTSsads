import type { CSSProperties } from "react";
import { useScrollReveal } from "@/components/MotionEffects";

interface SnowParticle {
  id: number;
  leftPercent: number;
  sizePx: number;
  opacity: number;
  durationSec: number;
  delaySec: number;
  driftPx: number;
}

const WINTER_SNOW_PARTICLES: readonly SnowParticle[] = [
  { id: 1, leftPercent: 4, sizePx: 3, opacity: 0.34, durationSec: 18, delaySec: -4, driftPx: 14 },
  { id: 2, leftPercent: 9, sizePx: 4, opacity: 0.28, durationSec: 23, delaySec: -11, driftPx: -12 },
  {
    id: 3,
    leftPercent: 15,
    sizePx: 2.5,
    opacity: 0.4,
    durationSec: 16,
    delaySec: -2,
    driftPx: 18,
  },
  {
    id: 4,
    leftPercent: 21,
    sizePx: 4.5,
    opacity: 0.26,
    durationSec: 25,
    delaySec: -9,
    driftPx: -16,
  },
  { id: 5, leftPercent: 27, sizePx: 3, opacity: 0.36, durationSec: 19, delaySec: -15, driftPx: 10 },
  {
    id: 6,
    leftPercent: 33,
    sizePx: 3.5,
    opacity: 0.3,
    durationSec: 21,
    delaySec: -6,
    driftPx: -10,
  },
  {
    id: 7,
    leftPercent: 39,
    sizePx: 2.5,
    opacity: 0.38,
    durationSec: 17,
    delaySec: -12,
    driftPx: 15,
  },
  { id: 8, leftPercent: 45, sizePx: 4, opacity: 0.27, durationSec: 24, delaySec: -3, driftPx: -14 },
  { id: 9, leftPercent: 52, sizePx: 3, opacity: 0.35, durationSec: 20, delaySec: -14, driftPx: 12 },
  {
    id: 10,
    leftPercent: 58,
    sizePx: 4.5,
    opacity: 0.25,
    durationSec: 26,
    delaySec: -8,
    driftPx: -18,
  },
  {
    id: 11,
    leftPercent: 64,
    sizePx: 2.5,
    opacity: 0.39,
    durationSec: 16,
    delaySec: -5,
    driftPx: 13,
  },
  {
    id: 12,
    leftPercent: 70,
    sizePx: 3.5,
    opacity: 0.31,
    durationSec: 22,
    delaySec: -17,
    driftPx: -11,
  },
  { id: 13, leftPercent: 76, sizePx: 3, opacity: 0.34, durationSec: 18, delaySec: -7, driftPx: 16 },
  {
    id: 14,
    leftPercent: 84,
    sizePx: 3.5,
    opacity: 0.29,
    durationSec: 23,
    delaySec: -13,
    driftPx: -13,
  },
];

export function WinterSnowfall() {
  return (
    <div
      aria-hidden="true"
      data-testid="winter-snow-layer"
      className="winter-snow-layer pointer-events-none fixed inset-0 z-30 overflow-hidden"
      style={{ contain: "strict" }}
    >
      {WINTER_SNOW_PARTICLES.map((particle, idx) => {
        const style = {
          left: `${particle.leftPercent}%`,
          width: `${particle.sizePx}px`,
          height: `${particle.sizePx}px`,
          opacity: particle.opacity,
          animationDuration: `${particle.durationSec}s`,
          animationDelay: `${particle.delaySec}s`,
          "--snow-drift": `${particle.driftPx}px`,
        } as CSSProperties;
        return (
          <span
            key={particle.id}
            className={`winter-flake ${idx % 3 === 2 ? "hidden sm:block" : ""}`.trim()}
            style={style}
          />
        );
      })}
    </div>
  );
}

export function WinterFrostRim({
  align = "center",
  className = "",
}: {
  align?: "right" | "left" | "center";
  className?: string;
}) {
  const positionClass =
    align === "right" ? "right-6 left-1/3" : align === "left" ? "left-6 right-1/3" : "inset-x-10";

  return (
    <span
      aria-hidden="true"
      className={`card-hover-hairline pointer-events-none absolute top-0 z-10 h-[2px] rounded-full ${positionClass} ${className}`.trim()}
      style={{
        background:
          "linear-gradient(90deg, transparent, color-mix(in oklab, var(--lime) 78%, white 35%), color-mix(in oklab, var(--violet) 52%, white 25%), transparent)",
      }}
    />
  );
}

export function StudioDivider({ className = "" }: { className?: string }) {
  const {
    ref,
    "data-reveal-state": dataRevealState,
    "data-revealed": dataRevealed,
  } = useScrollReveal<HTMLDivElement>();

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-reveal-state={dataRevealState}
      data-revealed={dataRevealed}
      data-testid="studio-divider"
      className={`studio-divider-wrap geo-blueprint-field pointer-events-none relative z-0 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 ${className}`.trim()}
    >
      <div className="relative flex items-center gap-3">
        <span className="editorial-hairline-draw h-px flex-1 bg-gradient-to-l from-primary/50 via-border to-transparent" />
        <svg
          viewBox="0 0 280 34"
          fill="none"
          preserveAspectRatio="none"
          className="h-7 w-44 shrink-0 text-primary sm:h-8 sm:w-64"
        >
          <path
            d="M4 18C52 4 98 30 140 17C182 4 228 30 276 16"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeOpacity="0.65"
            pathLength={1}
            className="svg-stroke-draw"
          />
          <path
            d="M28 18C74 28 112 7 140 17C168 27 206 6 252 16"
            stroke="var(--accent)"
            strokeWidth="1.35"
            strokeOpacity="0.72"
            pathLength={1}
            className="svg-stroke-draw svg-stroke-draw-delayed"
          />
          <rect
            x="136"
            y="13"
            width="8"
            height="8"
            rx="1.5"
            transform="rotate(45 140 17)"
            fill="var(--violet)"
            fillOpacity="0.85"
          />
        </svg>
        <span className="editorial-hairline-draw h-px flex-1 bg-gradient-to-r from-primary/50 via-border to-transparent" />
      </div>
    </div>
  );
}

export function HeroConnectorAccents({ variant = "light" }: { variant?: "light" | "brand" }) {
  const strokeColor = variant === "brand" ? "rgba(127, 232, 255, 0.38)" : "var(--violet)";
  const accentColor = variant === "brand" ? "rgba(255, 255, 255, 0.38)" : "var(--accent)";

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 420"
      fill="none"
      preserveAspectRatio="none"
      className="heading-blueprint-mask geo-blueprint-field pointer-events-none absolute inset-0 z-0 h-full w-full opacity-65"
    >
      {/* Diagonal architectural editorial lines that draw smoothly on entry */}
      <path
        d="M-40 360 L340 40 L680 40 L1080 390"
        stroke={strokeColor}
        strokeWidth="1.15"
        strokeOpacity="0.34"
        pathLength={1}
        className="hero-stroke-draw"
      />
      <path
        d="M1240 80 L860 360 L480 360 L120 70"
        stroke={accentColor}
        strokeWidth="1"
        strokeOpacity="0.46"
        pathLength={1}
        className="hero-stroke-draw hero-stroke-draw-delayed"
      />
      <path
        d="M60 210 H1140"
        stroke={strokeColor}
        strokeWidth="0.75"
        strokeOpacity="0.18"
        pathLength={1}
        className="hero-stroke-draw hero-stroke-draw-delayed"
      />
      <circle cx="340" cy="40" r="2.5" fill={accentColor} fillOpacity="0.55" />
      <circle cx="860" cy="360" r="2.5" fill={strokeColor} fillOpacity="0.45" />
    </svg>
  );
}

export function HeroTypographyBlueprint() {
  return (
    <svg
      aria-hidden="true"
      data-testid="hero-typography-blueprint"
      viewBox="0 0 760 320"
      fill="none"
      className="heading-blueprint-mask geo-blueprint-field pointer-events-none absolute -inset-x-6 -inset-y-5 z-0 h-[calc(100%+2.5rem)] w-[calc(100%+3rem)] select-none opacity-80"
    >
      {/* Subtle coordinate hairline grid guides */}
      <g stroke="var(--violet)" strokeWidth="0.65" strokeOpacity="0.16">
        <path d="M40 76 H720" pathLength={1} className="hero-stroke-draw" />
        <path
          d="M24 162 H736"
          pathLength={1}
          className="hero-stroke-draw hero-stroke-draw-delayed"
        />
        <path
          d="M60 248 H700"
          pathLength={1}
          className="hero-stroke-draw hero-stroke-draw-delayed"
        />
        <path d="M180 18 V302" pathLength={1} className="hero-stroke-draw" />
        <path
          d="M410 10 V310"
          pathLength={1}
          className="hero-stroke-draw hero-stroke-draw-delayed"
        />
        <path d="M598 22 V298" pathLength={1} className="hero-stroke-draw" />
      </g>

      {/* Expressive blueprint diagonal lines & sweeping parabolic arcs */}
      <path
        d="M52 276 L268 48 L516 48 L708 268"
        stroke="color-mix(in oklab, var(--lime) 72%, #7fe8ff)"
        strokeWidth="1.15"
        strokeOpacity="0.42"
        pathLength={1}
        className="hero-stroke-draw"
      />
      <path
        d="M74 114 Q380 -8 692 152"
        stroke="color-mix(in oklab, var(--violet) 68%, #3f719c)"
        strokeWidth="1.05"
        strokeOpacity="0.3"
        pathLength={1}
        className="hero-stroke-draw hero-stroke-draw-delayed"
      />
      <path
        d="M92 224 Q395 292 674 104"
        stroke="color-mix(in oklab, var(--lime) 68%, #7fe8ff)"
        strokeWidth="0.95"
        strokeOpacity="0.34"
        pathLength={1}
        className="hero-stroke-draw hero-stroke-draw-delayed"
      />
      <circle
        cx="410"
        cy="162"
        r="108"
        stroke="var(--violet)"
        strokeWidth="0.8"
        strokeOpacity="0.16"
        pathLength={1}
        className="hero-stroke-draw hero-stroke-draw-delayed"
      />

      {/* Coordinate intersection nodes & precision crosshair ticks */}
      <g>
        <circle
          cx="180"
          cy="162"
          r="2.4"
          fill="color-mix(in oklab, var(--lime) 85%, #7fe8ff)"
          fillOpacity="0.72"
        />
        <circle
          cx="410"
          cy="76"
          r="2.4"
          fill="color-mix(in oklab, var(--violet) 72%, #3f719c)"
          fillOpacity="0.55"
        />
        <circle
          cx="598"
          cy="162"
          r="3"
          stroke="color-mix(in oklab, var(--lime) 85%, #7fe8ff)"
          strokeWidth="1"
          strokeOpacity="0.7"
        />
        <circle
          cx="268"
          cy="48"
          r="2.2"
          fill="color-mix(in oklab, var(--lime) 80%, #7fe8ff)"
          fillOpacity="0.65"
        />
        <circle
          cx="516"
          cy="48"
          r="2.2"
          fill="color-mix(in oklab, var(--violet) 68%, #3f719c)"
          fillOpacity="0.52"
        />
        <path
          d="M174 162 H186 M180 156 V168 M592 162 H604 M598 156 V168"
          stroke="var(--violet)"
          strokeWidth="0.85"
          strokeOpacity="0.34"
        />
      </g>
    </svg>
  );
}

export function HeadingBlueprintBackdrop({
  variant = "light",
  className = "",
}: {
  variant?: "light" | "brand";
  className?: string;
}) {
  const {
    ref,
    "data-reveal-state": dataRevealState,
    "data-revealed": dataRevealed,
  } = useScrollReveal<HTMLDivElement>();

  const primaryStroke =
    variant === "brand"
      ? "rgba(127, 232, 255, 0.55)"
      : "color-mix(in oklab, var(--lime) 72%, #7fe8ff)";
  const secondaryStroke =
    variant === "brand"
      ? "rgba(255, 255, 255, 0.32)"
      : "color-mix(in oklab, var(--violet) 65%, #3f719c)";

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-reveal-state={dataRevealState}
      data-revealed={dataRevealed}
      data-testid="heading-blueprint-backdrop"
      className={`studio-divider-wrap geo-blueprint-field heading-blueprint-mask pointer-events-none absolute -inset-x-6 -inset-y-4 z-0 overflow-visible select-none ${className}`.trim()}
      style={{ contain: "layout style" }}
    >
      <svg viewBox="0 0 640 160" fill="none" className="h-full w-full opacity-75">
        <path
          d="M44 80 H596 M190 18 V142 M450 18 V142"
          stroke={secondaryStroke}
          strokeWidth="0.65"
          strokeOpacity="0.24"
          pathLength={1}
          className="svg-stroke-draw"
        />
        <path
          d="M78 134 Q320 12 562 134"
          stroke={primaryStroke}
          strokeWidth="1.05"
          strokeOpacity="0.44"
          pathLength={1}
          className="svg-stroke-draw"
        />
        <path
          d="M116 32 L320 132 L524 32"
          stroke={secondaryStroke}
          strokeWidth="0.95"
          strokeOpacity="0.34"
          pathLength={1}
          className="svg-stroke-draw svg-stroke-draw-delayed"
        />
        <circle
          cx="320"
          cy="80"
          r="54"
          stroke={primaryStroke}
          strokeWidth="0.8"
          strokeOpacity="0.28"
          pathLength={1}
          className="svg-stroke-draw svg-stroke-draw-delayed"
        />
        <circle cx="190" cy="80" r="2.2" fill={primaryStroke} fillOpacity="0.7" />
        <circle cx="450" cy="80" r="2.2" fill={primaryStroke} fillOpacity="0.7" />
        <circle
          cx="320"
          cy="132"
          r="2.6"
          stroke={secondaryStroke}
          strokeWidth="0.95"
          strokeOpacity="0.58"
        />
      </svg>
    </div>
  );
}

export function EditorialCardRule({
  className = "",
  delayMs = 0,
}: {
  className?: string;
  delayMs?: number;
}) {
  const {
    ref,
    "data-reveal-state": dataRevealState,
    "data-revealed": dataRevealed,
  } = useScrollReveal<HTMLDivElement>({ delayMs });

  return (
    <div
      ref={ref}
      aria-hidden="true"
      data-reveal-state={dataRevealState}
      data-revealed={dataRevealed}
      className={`editorial-card-rule-wrap pointer-events-none mt-3.5 flex items-center gap-2 ${className}`.trim()}
      style={delayMs ? ({ "--reveal-delay": `${delayMs}ms` } as CSSProperties) : undefined}
    >
      <span className="editorial-hairline-draw h-[1.5px] flex-1 rounded-full bg-gradient-to-l from-primary/55 via-accent/65 to-transparent" />
      <span className="h-1.5 w-1.5 shrink-0 rotate-45 rounded-[1.5px] bg-primary/60 transition-transform duration-300 group-hover:rotate-180 group-hover:scale-125" />
    </div>
  );
}
