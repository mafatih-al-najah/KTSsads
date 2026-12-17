import type { CSSProperties } from "react";

/**
 * Seasonal Christmas decoration toggle.
 * Set to `false` after the holiday season to cleanly disable all Christmas decorations across the site.
 */
export const CHRISTMAS_THEME_ENABLED = true;

type SnowflakeSpec = {
  id: number;
  left: string;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
  drift: string;
};

const SNOWFLAKES: SnowflakeSpec[] = [
  { id: 1, left: "4%", size: 4, opacity: 0.34, duration: "19s", delay: "-3s", drift: "16px" },
  { id: 2, left: "9%", size: 3, opacity: 0.24, duration: "24s", delay: "-14s", drift: "-14px" },
  { id: 3, left: "14%", size: 5, opacity: 0.38, duration: "17s", delay: "-7s", drift: "20px" },
  { id: 4, left: "20%", size: 3.5, opacity: 0.28, duration: "22s", delay: "-18s", drift: "-18px" },
  { id: 5, left: "26%", size: 4.5, opacity: 0.32, duration: "20s", delay: "-5s", drift: "14px" },
  { id: 6, left: "32%", size: 3, opacity: 0.22, duration: "26s", delay: "-11s", drift: "-12px" },
  { id: 7, left: "38%", size: 5, opacity: 0.36, duration: "18s", delay: "-2s", drift: "18px" },
  { id: 8, left: "44%", size: 3.5, opacity: 0.26, duration: "23s", delay: "-16s", drift: "-16px" },
  { id: 9, left: "50%", size: 4, opacity: 0.3, duration: "21s", delay: "-9s", drift: "15px" },
  { id: 10, left: "56%", size: 3, opacity: 0.25, duration: "25s", delay: "-20s", drift: "-14px" },
  { id: 11, left: "62%", size: 5, opacity: 0.35, duration: "18.5s", delay: "-6s", drift: "22px" },
  {
    id: 12,
    left: "68%",
    size: 3.5,
    opacity: 0.27,
    duration: "22.5s",
    delay: "-13s",
    drift: "-18px",
  },
  { id: 13, left: "74%", size: 4.5, opacity: 0.33, duration: "19.5s", delay: "-4s", drift: "16px" },
  { id: 14, left: "80%", size: 3, opacity: 0.23, duration: "24.5s", delay: "-17s", drift: "-12px" },
  { id: 15, left: "86%", size: 5, opacity: 0.37, duration: "17.5s", delay: "-8s", drift: "18px" },
  {
    id: 16,
    left: "92%",
    size: 3.5,
    opacity: 0.28,
    duration: "21.5s",
    delay: "-12s",
    drift: "-16px",
  },
  { id: 17, left: "96%", size: 4, opacity: 0.31, duration: "20.5s", delay: "-1s", drift: "12px" },
  { id: 18, left: "17%", size: 4, opacity: 0.25, duration: "25s", delay: "-19s", drift: "14px" },
  {
    id: 19,
    left: "47%",
    size: 4.5,
    opacity: 0.29,
    duration: "23.5s",
    delay: "-15s",
    drift: "-20px",
  },
  { id: 20, left: "77%", size: 4, opacity: 0.26, duration: "22s", delay: "-10s", drift: "16px" },
];

type FairyLightSpec = {
  cx: number;
  color: string;
  glow: string;
  delay: string;
  duration: string;
};

const HEADER_LIGHTS: FairyLightSpec[] = [
  { cx: 5, color: "#F6C95E", glow: "rgba(246, 201, 94, 0.55)", delay: "0s", duration: "4.2s" },
  { cx: 14, color: "#D45D6A", glow: "rgba(212, 93, 106, 0.48)", delay: "1.1s", duration: "4.8s" },
  { cx: 23, color: "#F6C95E", glow: "rgba(246, 201, 94, 0.55)", delay: "2.3s", duration: "3.9s" },
  { cx: 32, color: "#4D9A7A", glow: "rgba(77, 154, 122, 0.48)", delay: "0.7s", duration: "4.6s" },
  { cx: 41, color: "#F6C95E", glow: "rgba(246, 201, 94, 0.55)", delay: "1.9s", duration: "4.1s" },
  { cx: 50, color: "#D45D6A", glow: "rgba(212, 93, 106, 0.48)", delay: "0.4s", duration: "5.1s" },
  { cx: 59, color: "#F6C95E", glow: "rgba(246, 201, 94, 0.55)", delay: "2.7s", duration: "4.4s" },
  { cx: 68, color: "#4D9A7A", glow: "rgba(77, 154, 122, 0.48)", delay: "1.4s", duration: "4.0s" },
  { cx: 77, color: "#F6C95E", glow: "rgba(246, 201, 94, 0.55)", delay: "0.9s", duration: "4.9s" },
  { cx: 86, color: "#D45D6A", glow: "rgba(212, 93, 106, 0.48)", delay: "2.1s", duration: "4.3s" },
  { cx: 95, color: "#F6C95E", glow: "rgba(246, 201, 94, 0.55)", delay: "1.6s", duration: "4.7s" },
];

/**
 * Gentle, slow-falling snow layer across the whole viewport.
 * Non-interactive (`pointer-events-none`) so clicks and scrolling are never affected.
 */
export function ChristmasSnowfall() {
  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <div
      aria-hidden="true"
      className="christmas-snow-layer pointer-events-none fixed inset-0 z-30 overflow-hidden"
    >
      {SNOWFLAKES.map((flake) => {
        const style = {
          left: flake.left,
          width: `${flake.size}px`,
          height: `${flake.size}px`,
          opacity: flake.opacity,
          animationDuration: flake.duration,
          animationDelay: flake.delay,
          "--snow-drift": flake.drift,
        } as CSSProperties;

        return <span key={flake.id} className="christmas-snowflake" style={style} />;
      })}
    </div>
  );
}

/**
 * Subtle golden/seasonal fairy lights draped delicately along the bottom edge of the header.
 */
export function ChristmasHeaderLights() {
  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <div
      aria-hidden="true"
      className="christmas-header-lights pointer-events-none absolute inset-x-0 -bottom-[9px] z-30 h-[10px] overflow-hidden"
    >
      <div className="relative mx-auto h-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative h-full w-full">
          <div className="absolute inset-x-2 top-[1px] h-[1px] bg-gradient-to-l from-transparent via-amber-400/35 to-transparent" />
          {HEADER_LIGHTS.map((bulb, index) => (
            <span
              key={bulb.cx}
              className={`christmas-fairy-bulb ${index % 2 === 1 ? "hidden sm:block" : ""}`}
              style={
                {
                  left: `${bulb.cx}%`,
                  backgroundColor: bulb.color,
                  boxShadow: `0 0 6px 1px ${bulb.glow}`,
                  animationDelay: bulb.delay,
                  animationDuration: bulb.duration,
                } as CSSProperties
              }
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Small minimalist holly leaves and berries accent for card/banner corners.
 */
export function ChristmasHollyAccent({ className = "" }: { className?: string }) {
  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 28"
      className={`pointer-events-none select-none ${className}`.trim()}
      fill="none"
    >
      <path
        d="M19 15C15 11 10 9 5 11C7 14 7 17 4 20C9 21 15 19 19 15Z"
        fill="#246A4D"
        fillOpacity="0.88"
      />
      <path
        d="M21 15C25 11 30 9 35 11C33 14 33 17 36 20C31 21 25 19 21 15Z"
        fill="#2E7D5B"
        fillOpacity="0.88"
      />
      <path d="M9 14L17 15.5" stroke="#8AD0B0" strokeOpacity="0.35" strokeWidth="0.9" />
      <path d="M31 14L23 15.5" stroke="#8AD0B0" strokeOpacity="0.35" strokeWidth="0.9" />
      <circle cx="20" cy="14" r="2.7" fill="#C83E4D" />
      <circle cx="17.2" cy="16.8" r="2.3" fill="#B2303F" />
      <circle cx="22.8" cy="16.8" r="2.3" fill="#D45361" />
      <circle cx="19.3" cy="13.2" r="0.7" fill="#FFE6E9" fillOpacity="0.75" />
    </svg>
  );
}

/**
 * Soft frosted-glass snow cap tucked onto the top corner of selected cards.
 */
export function ChristmasFrostCap({
  corner = "right",
  className = "",
}: {
  corner?: "right" | "left";
  className?: string;
}) {
  if (!CHRISTMAS_THEME_ENABLED) return null;

  const isRight = corner === "right";
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 ${isRight ? "right-0" : "left-0"} z-10 overflow-hidden ${className}`.trim()}
    >
      <svg
        viewBox="0 0 120 34"
        className={`h-7 w-24 sm:h-8 sm:w-28 ${isRight ? "" : "-scale-x-100"}`}
        fill="none"
      >
        <path
          d="M0 0H120C106 3 96 14 82 13C69 12 63 22 48 21C35 20 26 28 12 24C5 22 2 14 0 8V0Z"
          className="fill-sky-100/80 dark:fill-sky-100/18"
        />
        <path
          d="M0 0H104C92 2 84 9 72 9C60 9 54 15 41 14C29 13 21 19 9 16C4 14 2 8 0 4V0Z"
          className="fill-white/85 dark:fill-white/14"
        />
        <circle cx="90" cy="7" r="1.4" className="fill-amber-300/75 dark:fill-amber-200/65" />
        <circle cx="52" cy="11" r="1.1" className="fill-sky-300/80 dark:fill-sky-200/60" />
      </svg>
    </div>
  );
}

export type ChristmasCharacterVariant = "boy" | "girl" | "scholar";

/**
 * Cute minimalist flat-illustration student character wearing cozy Christmas attire
 * (Santa hat, knitted winter scarf, sweater, and mittens) peeking over and hugging
 * the top-left border of selected cards.
 *
 * Placement requirement: wrap the target card in a `relative` non-overflow-hidden container,
 * give the card itself `relative z-10`, and render `<ChristmasStudentHug />` inside the wrapper.
 */
export function ChristmasStudentHug({
  variant,
  className = "",
}: {
  variant: ChristmasCharacterVariant;
  className?: string;
}) {
  if (!CHRISTMAS_THEME_ENABLED) return null;

  const palette =
    variant === "girl"
      ? {
          sweater: "#C83E4D",
          sweaterShade: "#A62E3C",
          scarf: "#246A4D",
          scarfStripe: "#F6C95E",
          hat: "#C83E4D",
          hatShade: "#A62E3C",
          mitten: "#246A4D",
          mittenCuff: "#FFF8F0",
          hair: "#3C251C",
          glasses: false,
          hasBook: true,
        }
      : variant === "scholar"
        ? {
            sweater: "#246A4D",
            sweaterShade: "#1A503A",
            scarf: "#C83E4D",
            scarfStripe: "#FFF8F0",
            hat: "#246A4D",
            hatShade: "#1A503A",
            mitten: "#C83E4D",
            mittenCuff: "#FFF8F0",
            hair: "#2E1E17",
            glasses: true,
            hasBook: false,
          }
        : {
            sweater: "#246A4D",
            sweaterShade: "#1A503A",
            scarf: "#C83E4D",
            scarfStripe: "#F6C95E",
            hat: "#C83E4D",
            hatShade: "#A62E3C",
            mitten: "#C83E4D",
            mittenCuff: "#FFF8F0",
            hair: "#2B1C16",
            glasses: false,
            hasBook: false,
          };

  return (
    <div
      aria-hidden="true"
      className={`christmas-hug-character pointer-events-none select-none ${className}`.trim()}
    >
      {/* Back peeking layer (sits behind the card's z-10 top border) */}
      <svg
        viewBox="0 0 112 78"
        className="christmas-character-bob absolute bottom-[calc(100%-10px)] left-5 z-0 w-[86px] drop-shadow-sm sm:left-8 sm:w-[96px]"
        fill="none"
      >
        {/* Girl pigtails / longer hair behind head */}
        {variant === "girl" && (
          <>
            <ellipse cx="30" cy="48" rx="8" ry="12" fill={palette.hair} />
            <ellipse cx="82" cy="48" rx="8" ry="12" fill={palette.hair} />
            <circle cx="31" cy="40" r="3" fill="#F6C95E" />
            <circle cx="81" cy="40" r="3" fill="#F6C95E" />
          </>
        )}

        {/* Shoulders & sweater peeking behind card */}
        <path d="M27 78C28 63 39 56 56 56C73 56 84 63 85 78H27Z" fill={palette.sweater} />
        <path d="M36 66C44 63 68 63 76 66" stroke={palette.sweaterShade} strokeWidth="2.5" />

        {/* Ears */}
        <circle cx="35" cy="45" r="4.5" fill="#F5C7A4" />
        <circle cx="77" cy="45" r="4.5" fill="#F5C7A4" />

        {/* Head */}
        <rect x="37" y="25" width="38" height="35" rx="18" fill="#F9D5B7" />

        {/* Hairline */}
        {variant === "girl" ? (
          <path
            d="M36 39C37 26 46 21 56 21C66 21 75 26 76 39C71 33 65 31 56 32C47 31 41 33 36 39Z"
            fill={palette.hair}
          />
        ) : (
          <path
            d="M37 37C38 25 46 21 56 21C66 21 74 25 75 37C70 33 65 30 58 31C52 32 45 31 37 37Z"
            fill={palette.hair}
          />
        )}

        {/* Cozy Santa Hat with hanging pom-pom */}
        <path
          d="M35 28C37 14 48 6 62 7C72 8 81 14 86 23C83 25 79 25 75 22C74 25 74 27 75 28H35Z"
          fill={palette.hat}
        />
        <path
          d="M62 7C72 8 81 14 86 23C82 23 78 20 74 16C70 12 66 9 62 7Z"
          fill={palette.hatShade}
        />
        {/* Fluffy white hat brim */}
        <rect x="33" y="24" width="46" height="9" rx="4.5" fill="#FFF9F2" />
        {/* Hat pom-pom */}
        <circle cx="88" cy="24" r="5" fill="#FFF9F2" />

        {/* Cute eyes & rosy cheeks */}
        <circle cx="48.5" cy="43.5" r="2.3" fill="#2A1D17" />
        <circle cx="63.5" cy="43.5" r="2.3" fill="#2A1D17" />
        <circle cx="49.2" cy="42.7" r="0.8" fill="#FFFFFF" />
        <circle cx="64.2" cy="42.7" r="0.8" fill="#FFFFFF" />
        <ellipse cx="43.5" cy="47.5" rx="3.4" ry="2" fill="#F2958D" fillOpacity="0.6" />
        <ellipse cx="68.5" cy="47.5" rx="3.4" ry="2" fill="#F2958D" fillOpacity="0.6" />

        {/* Optional round study glasses for scholar character */}
        {palette.glasses && (
          <g stroke="#2F3B47" strokeWidth="1.5">
            <circle cx="48.5" cy="43.5" r="5.3" fill="none" />
            <circle cx="63.5" cy="43.5" r="5.3" fill="none" />
            <path d="M53.8 43.5H58.2" />
          </g>
        )}

        {/* Warm smile */}
        <path
          d="M52 49.5C53.8 51.6 58.2 51.6 60 49.5"
          stroke="#6D4337"
          strokeWidth="1.8"
          strokeLinecap="round"
        />

        {/* Knitted scarf wrapped around neck */}
        <rect x="37" y="55" width="38" height="10" rx="5" fill={palette.scarf} />
        <path
          d="M45 55.5V64.5M56 55.5V64.5M67 55.5V64.5"
          stroke={palette.scarfStripe}
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.85"
        />
      </svg>

      {/* Front hugging layer (sits in front of card's z-10 top border with mittens gripping rim) */}
      <svg
        viewBox="0 0 112 28"
        className="christmas-character-bob absolute -top-[10px] left-5 z-20 w-[86px] drop-shadow-sm sm:left-8 sm:w-[96px]"
        fill="none"
      >
        {/* Scarf tail draping softly over the card border */}
        <path d="M59 4H69L71 19C68 21 63 21 60 19L59 4Z" fill={palette.scarf} />
        <path d="M61 13H69.5" stroke={palette.scarfStripe} strokeWidth="2" strokeOpacity="0.88" />

        {/* Left cozy sleeve + mitten hugging card edge */}
        <rect x="27" y="2" width="12" height="9" rx="4.5" fill={palette.sweater} />
        <rect x="26" y="7" width="14" height="4.5" rx="2.2" fill={palette.mittenCuff} />
        <rect x="26.5" y="10" width="13" height="10" rx="5" fill={palette.mitten} />
        <circle cx="38" cy="14" r="2.6" fill={palette.mitten} />

        {/* Right cozy sleeve + mitten hugging card edge */}
        <rect x="73" y="2" width="12" height="9" rx="4.5" fill={palette.sweater} />
        <rect x="72" y="7" width="14" height="4.5" rx="2.2" fill={palette.mittenCuff} />
        <rect x="72.5" y="10" width="13" height="10" rx="5" fill={palette.mitten} />
        <circle cx="74" cy="14" r="2.6" fill={palette.mitten} />

        {/* Tiny golden star bookmark / mini study notebook peeking for girl character */}
        {palette.hasBook && (
          <g transform="translate(46 11)">
            <rect
              x="0"
              y="0"
              width="16"
              height="11"
              rx="2"
              fill="#FFFDF8"
              stroke="#D4A64A"
              strokeWidth="1.2"
            />
            <path d="M8 1V10" stroke="#E5C175" strokeWidth="1" />
            <circle cx="12" cy="4.5" r="1.4" fill="#C83E4D" />
          </g>
        )}
      </svg>
    </div>
  );
}
