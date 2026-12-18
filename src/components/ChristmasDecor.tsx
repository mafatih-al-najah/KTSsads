import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import {
  clampPointToTreeCanopy,
  DEFAULT_STUDENT_NAME,
  deleteOwnTreeOrnament,
  fetchTreeOrnaments,
  getDeviceDecoratedIds,
  insertTreeOrnament,
  markDeviceDecoratedTree,
  MAX_ORNAMENTS_PER_DEVICE,
  MAX_ORNAMENTS_PER_TREE,
  pickOrnamentPointFromIndex,
  sanitizeStudentName,
  STUDENT_NAME_MAX_LENGTH,
  subscribeToTreeOrnaments,
  TREE_ORNAMENT_COLOR_LABELS,
  TREE_ORNAMENT_COLORS,
  TREE_ORNAMENT_LABELS,
  TREE_ORNAMENT_TYPES,
  TREE_SPECS,
  TREE_VIEWBOX_HEIGHT,
  TREE_VIEWBOX_WIDTH,
  type TreeId,
  type TreeOrnament,
  type TreeOrnamentColor,
  type TreeOrnamentType,
  type TreeSpec,
  unmarkDeviceDecoratedTree,
} from "@/lib/tree-ornaments";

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

function OrnamentArtwork({ type, color }: { type: TreeOrnamentType; color: string }) {
  const contrastRibbon = color === "#E8B948" ? "#C83E4D" : "#F8D46A";

  return (
    <g>
      {type === "ball" && (
        <g>
          <path d="M0 -8.2V-5.1" stroke="#F8D46A" strokeWidth="1.15" strokeLinecap="round" />
          <rect x="-2" y="-5.6" width="4" height="2" rx="0.7" fill="#F8D46A" />
          <circle
            cx="0"
            cy="0.8"
            r="5.8"
            fill={color}
            stroke="#081C13"
            strokeOpacity="0.32"
            strokeWidth="0.7"
          />
          <circle cx="-1.9" cy="-1.2" r="1.7" fill="#FFFFFF" fillOpacity="0.72" />
        </g>
      )}

      {type === "bell" && (
        <g>
          <circle cx="0" cy="-6" r="1.25" fill="#F8D46A" />
          <path
            d="M0 -5.2C-3.2 -5.2 -4.6 -2.4 -5 1.5L-6.3 3.7H6.3L5 1.5C4.6 -2.4 3.2 -5.2 0 -5.2Z"
            fill={color}
            stroke="#081C13"
            strokeOpacity="0.32"
            strokeWidth="0.65"
          />
          <circle cx="0" cy="4.6" r="1.5" fill="#F8D46A" />
          <path
            d="M-2.2 -2.6C-2.6 -0.8 -3 0.6 -3.4 2"
            stroke="#FFFFFF"
            strokeOpacity="0.65"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </g>
      )}

      {type === "ribbon" && (
        <g>
          <path
            d="M0 0C-3.1 -4.6 -7.6 -3.6 -6.8 0.3C-6.1 3 -2 2 0 0Z"
            fill={color}
            stroke="#081C13"
            strokeOpacity="0.3"
            strokeWidth="0.6"
          />
          <path
            d="M0 0C3.1 -4.6 7.6 -3.6 6.8 0.3C6.1 3 2 2 0 0Z"
            fill={color}
            stroke="#081C13"
            strokeOpacity="0.3"
            strokeWidth="0.6"
          />
          <path d="M-0.9 0.9L-4.5 6.8L-2 5.9L-0.4 7.3L0 1.5Z" fill={color} fillOpacity="0.94" />
          <path d="M0.9 0.9L4.5 6.8L2 5.9L0.4 7.3L0 1.5Z" fill={color} fillOpacity="0.94" />
          <circle cx="0" cy="0.3" r="1.9" fill={contrastRibbon} />
        </g>
      )}

      {type === "gift" && (
        <g>
          <path d="M0 -8.2V-4.9" stroke="#F8D46A" strokeWidth="1.05" strokeLinecap="round" />
          <rect
            x="-5.4"
            y="-3.1"
            width="10.8"
            height="9.2"
            rx="1.5"
            fill={color}
            stroke="#081C13"
            strokeOpacity="0.3"
            strokeWidth="0.65"
          />
          <rect x="-6" y="-4.6" width="12" height="2.5" rx="0.9" fill={color} />
          <rect x="-1.1" y="-4.6" width="2.2" height="10.7" fill={contrastRibbon} />
          <rect x="-5.4" y="0.3" width="10.8" height="1.9" fill={contrastRibbon} />
          <path d="M0 -4.6C-1.9 -6.6 -3.8 -5.4 -2.3 -4.1H0Z" fill={contrastRibbon} />
          <path d="M0 -4.6C1.9 -6.6 3.8 -5.4 2.3 -4.1H0Z" fill={contrastRibbon} />
        </g>
      )}

      {type === "star" && (
        <g>
          <path d="M0 -8.5V-5.8" stroke="#F8D46A" strokeWidth="1" strokeLinecap="round" />
          <path
            d="M0 -6.4L1.9 -2.2L6.4 -1.8L2.9 1.3L3.9 5.8L0 3.4L-3.9 5.8L-2.9 1.3L-6.4 -1.8L-1.9 -2.2L0 -6.4Z"
            fill={color}
            stroke="#081C13"
            strokeOpacity="0.28"
            strokeWidth="0.6"
          />
          <path
            d="M0 -3.4L0.9 -1.1L3.2 -0.9L1.4 0.7L1.9 3L0 1.8L-1.9 3L-1.4 0.7L-3.2 -0.9L-0.9 -1.1L0 -3.4Z"
            fill="#FFFFFF"
            fillOpacity="0.58"
          />
        </g>
      )}

      {type === "candy" && (
        <g transform="rotate(-14)">
          <path
            d="M-2.2 -2.6C-2.2 -5.8 2.4 -5.8 2.4 -2.6V5.8"
            stroke={color}
            strokeWidth="3.1"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M-2.2 -2.6C-2.2 -5.8 2.4 -5.8 2.4 -2.6V5.8"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            strokeDasharray="2.1 2.1"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      )}

      {type === "snowflake" && (
        <g>
          <path d="M0 -8V-6" stroke="#F8D46A" strokeWidth="0.95" strokeLinecap="round" />
          <g stroke={color} strokeWidth="1.35" strokeLinecap="round">
            <path d="M0 -6.2V6.2" />
            <path d="M-5.4 -3.1L5.4 3.1" />
            <path d="M-5.4 3.1L5.4 -3.1" />
          </g>
          <g stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="0.8" strokeLinecap="round">
            <path d="M-1.5 -4.4L0 -3.2L1.5 -4.4" />
            <path d="M-1.5 4.4L0 3.2L1.5 4.4" />
            <path d="M-4.2 -1.2L-2.6 -1.5L-3 -3.2" />
            <path d="M4.2 1.2L2.6 1.5L3 3.2" />
          </g>
          <circle cx="0" cy="0" r="1.4" fill="#FFFFFF" fillOpacity="0.88" />
        </g>
      )}

      {type === "sock" && (
        <g>
          <path d="M-1 -8V-5.6" stroke="#F8D46A" strokeWidth="1" strokeLinecap="round" />
          <path
            d="M-2.8 -4.4H2.4V0.6C2.4 2 4.6 2.5 5 4.4C5.4 6 3.9 7 2 6.8L-2.1 6.1C-3.5 5.8 -4.1 4.4 -3.5 2.7L-2.8 0.5V-4.4Z"
            fill={color}
            stroke="#081C13"
            strokeOpacity="0.3"
            strokeWidth="0.6"
          />
          <rect x="-3.4" y="-6.1" width="6.4" height="2.4" rx="1.1" fill="#FFF8F0" />
          <circle cx="4.1" cy="4.8" r="1.35" fill={contrastRibbon} fillOpacity="0.85" />
        </g>
      )}
    </g>
  );
}

function TreeOrnamentGlyph({
  ornament,
  isOwned,
  isActiveTooltip,
  onSelect,
  onHover,
  onLeave,
}: {
  ornament: TreeOrnament;
  isOwned: boolean;
  isActiveTooltip: boolean;
  onSelect: (ornament: TreeOrnament) => void;
  onHover: (ornament: TreeOrnament) => void;
  onLeave: (ornamentId: string) => void;
}) {
  const ownerLabel = ornament.student_name || DEFAULT_STUDENT_NAME;

  return (
    <g
      data-testid="tree-ornament"
      data-ornament-id={ornament.id}
      data-ornament-type={ornament.type}
      data-ornament-color={ornament.color}
      data-tree-id={ornament.tree_id}
      data-own-ornament={isOwned ? "true" : "false"}
      transform={`translate(${ornament.x} ${ornament.y})`}
      role="button"
      tabIndex={0}
      aria-label={`${TREE_ORNAMENT_LABELS[ornament.type]} — ${ownerLabel}`}
      onMouseEnter={() => onHover(ornament)}
      onMouseLeave={() => onLeave(ornament.id)}
      onFocus={() => onHover(ornament)}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(ornament);
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          e.stopPropagation();
          onSelect(ornament);
        }
      }}
      className="pointer-events-auto cursor-pointer focus:outline-none"
    >
      {/* Generous invisible hit area for mobile taps & desktop hover */}
      <circle cx="0" cy="0" r="10.5" fill="transparent" />
      {(isOwned || isActiveTooltip) && (
        <circle
          cx="0"
          cy="0"
          r="8.8"
          fill="none"
          stroke="#F8D46A"
          strokeOpacity={isActiveTooltip ? 0.95 : 0.65}
          strokeWidth={isActiveTooltip ? 1.3 : 0.95}
          strokeDasharray={isOwned && !isActiveTooltip ? "2 1.8" : undefined}
        />
      )}
      <OrnamentArtwork type={ornament.type} color={ornament.color} />
    </g>
  );
}

function OrnamentPreviewIcon({ type, color }: { type: TreeOrnamentType; color: string }) {
  return (
    <svg viewBox="-10 -10 20 20" className="h-4 w-4 shrink-0" fill="none" aria-hidden="true">
      <OrnamentArtwork type={type} color={color} />
    </svg>
  );
}

/**
 * Renders one of 4 artistically distinct, initially bare tree silhouettes & postures.
 */
function TreeSilhouetteLayers({
  treeId,
  isBusy,
  isInteractive,
  ariaLabel,
  onClick,
  onKeyDown,
}: {
  treeId: TreeId;
  isBusy: boolean;
  isInteractive: boolean;
  ariaLabel: string;
  onClick: (event: MouseEvent<SVGGElement>) => void;
  onKeyDown: (event: KeyboardEvent<SVGGElement>) => void;
}) {
  const canopyProps = {
    role: "button" as const,
    tabIndex: 0,
    "data-testid": `christmas-tree-canopy-${treeId}`,
    "aria-label": ariaLabel,
    "aria-busy": isBusy,
    onClick,
    onKeyDown,
    className: `focus:outline-none ${isInteractive ? "cursor-pointer" : "cursor-default"}`,
  };

  if (treeId === "tree-2") {
    // الأرزة المائلة: curving trunk, asymmetrical wind-swept boughs & crescent-moon topper
    return (
      <>
        <g className="pointer-events-none">
          <ellipse cx="110" cy="264" rx="84" ry="8" fill="#09111E" fillOpacity="0.32" />
          <ellipse cx="110" cy="261" rx="74" ry="6" fill="#F1F7FC" fillOpacity="0.88" />
          <ellipse cx="110" cy="260" rx="52" ry="3.8" fill="#FFFFFF" fillOpacity="0.92" />
          <path
            d="M101 258C99 240 102 224 105 210H120C117 226 117 242 118 258H101Z"
            fill="#5D3A26"
          />
          <path d="M104 258C102 240 105 224 107 210H112L109 258H104Z" fill="#774C34" />
        </g>

        <g {...canopyProps}>
          {/* Tier 4 (sweeping asymmetrical bottom skirt) */}
          <path
            d="M111 124C138 148 164 185 174 214C176 220 172 225 166 224C144 220 124 226 104 224C84 222 65 226 48 220C43 218 42 212 46 207C66 180 86 150 111 124Z"
            fill="#164633"
          />
          <path
            d="M49 208C58 214 70 218 84 216C99 219 114 216 130 219C145 220 158 216 170 213C173 218 170 223 164 223C144 220 125 225 104 223C84 222 66 225 48 220C45 217 46 212 49 208Z"
            fill="#F4F9FD"
            fillOpacity="0.72"
          />

          {/* Tier 3 (graceful curve rightward) */}
          <path
            d="M115 88C138 112 156 142 165 168C167 173 163 178 157 177C137 173 119 178 100 176C83 174 71 177 61 172C57 169 57 163 61 159C78 135 94 110 115 88Z"
            fill="#1F5B42"
          />
          <path
            d="M64 162C74 168 88 170 102 168C117 171 133 169 148 171C156 172 161 169 164 167C166 172 162 177 156 176C137 173 119 177 100 175C83 174 72 176 61 172C59 169 60 165 64 162Z"
            fill="#F5FAFE"
            fillOpacity="0.78"
          />

          {/* Tier 2 (tilting crown curve) */}
          <path
            d="M118 55C136 74 148 99 154 122C155 127 151 131 146 130C129 127 113 130 98 128C86 127 79 128 74 124C70 121 71 115 75 111C90 92 103 73 118 55Z"
            fill="#287053"
          />
          <path
            d="M78 115C87 121 98 122 110 121C122 123 134 122 146 124C150 124 152 122 153 120C154 125 150 130 145 129C129 126 113 129 98 127C86 126 80 127 74 123C73 120 74 117 78 115Z"
            fill="#F8FBFF"
            fillOpacity="0.82"
          />

          {/* Tier 1 (curling whimsical apex leaning gracefully right) */}
          <path
            d="M124 27C134 45 141 64 145 83C146 87 142 91 137 90C124 88 112 90 100 88C94 87 91 83 94 78C103 61 112 44 124 27Z"
            fill="#328865"
          />
          <path
            d="M97 78C105 82 116 83 128 82C136 83 141 82 144 80C145 84 142 89 137 89C124 87 112 89 100 87C95 86 94 82 97 78Z"
            fill="#FFFFFF"
            fillOpacity="0.88"
          />
        </g>

        {/* Golden Crescent Moon & Little Star Topper */}
        <g className="pointer-events-none">
          <circle
            cx="124"
            cy="19"
            r="13"
            fill="#F8D46A"
            fillOpacity="0.22"
            className="christmas-tree-star"
          />
          <path
            d="M128 9C121 9 116 14 116 20C116 26 121 31 128 31C124 29 122 25 122 20C122 15 124 11 128 9Z"
            fill="#F8D46A"
            className="christmas-tree-star"
          />
          <circle cx="131" cy="18" r="2.2" fill="#FFFBEB" className="christmas-tree-star" />
        </g>
      </>
    );
  }

  if (treeId === "tree-3") {
    // سرو الشمال: tall slender 6-tier Nordic cypress with icy teal needles & crystal star
    return (
      <>
        <g className="pointer-events-none">
          <ellipse cx="110" cy="264" rx="76" ry="7.5" fill="#09111E" fillOpacity="0.32" />
          <ellipse cx="110" cy="261" rx="68" ry="5.8" fill="#EAF5FC" fillOpacity="0.9" />
          <ellipse cx="110" cy="260" rx="48" ry="3.6" fill="#FFFFFF" fillOpacity="0.94" />
          <rect x="102" y="218" width="16" height="40" rx="3" fill="#503222" />
          <rect x="102" y="218" width="5.5" height="40" rx="2" fill="#69422E" fillOpacity="0.7" />
        </g>

        <g {...canopyProps}>
          {[
            { topY: 158, bottomY: 226, half: 58, fill: "#13473C", snowOpacity: 0.72 },
            { topY: 126, bottomY: 202, half: 51, fill: "#165447", snowOpacity: 0.75 },
            { topY: 96, bottomY: 168, half: 43, fill: "#1A6152", snowOpacity: 0.78 },
            { topY: 68, bottomY: 134, half: 35, fill: "#20705E", snowOpacity: 0.82 },
            { topY: 42, bottomY: 102, half: 27, fill: "#27816D", snowOpacity: 0.85 },
            { topY: 20, bottomY: 72, half: 19, fill: "#2F947D", snowOpacity: 0.9 },
          ].map((tier, idx) => (
            <g key={idx}>
              <path
                d={`M110 ${tier.topY}L${110 + tier.half} ${tier.bottomY - 4}Q110 ${tier.bottomY + 5} ${110 - tier.half} ${tier.bottomY - 4}Z`}
                fill={tier.fill}
              />
              <path
                d={`M110 ${tier.topY}L${110 + tier.half - 2} ${tier.bottomY - 3}Q110 ${tier.bottomY + 2} 110 ${tier.bottomY - 1}Z`}
                fill="#0D352D"
                fillOpacity="0.4"
              />
              <path
                d={`M${110 - tier.half + 5} ${tier.bottomY - 7}Q110 ${tier.bottomY + 2} ${110 + tier.half - 5} ${tier.bottomY - 7}Q110 ${tier.bottomY + 6} ${110 - tier.half + 5} ${tier.bottomY - 7}Z`}
                fill="#F0F9FF"
                fillOpacity={tier.snowOpacity}
              />
            </g>
          ))}
        </g>

        {/* Glowing Nordic Crystal Star Topper */}
        <g className="pointer-events-none">
          <circle
            cx="110"
            cy="15"
            r="13"
            fill="#BAE6FD"
            fillOpacity="0.24"
            className="christmas-tree-star"
          />
          <path
            d="M110 3L112.5 11.5L121 14L112.5 16.5L110 25L107.5 16.5L99 14L107.5 11.5L110 3Z"
            fill="#E0F2FE"
            className="christmas-tree-star"
          />
          <circle cx="110" cy="14" r="3" fill="#F8D46A" className="christmas-tree-star" />
        </g>
      </>
    );
  }

  if (treeId === "tree-4") {
    // صنوبر الدفء: plush wide rounded village pine with soft scalloped cushions & 8-ray starburst
    return (
      <>
        <g className="pointer-events-none">
          <ellipse cx="110" cy="264" rx="92" ry="8.5" fill="#09111E" fillOpacity="0.34" />
          <ellipse cx="110" cy="261" rx="84" ry="6.8" fill="#F1F7FC" fillOpacity="0.88" />
          <ellipse cx="110" cy="260" rx="62" ry="4.2" fill="#FFFFFF" fillOpacity="0.92" />
          <rect x="96" y="216" width="28" height="42" rx="6" fill="#5D3723" />
          <rect x="96" y="216" width="10" height="42" rx="4" fill="#774830" fillOpacity="0.7" />
        </g>

        <g {...canopyProps}>
          {/* Tier 4 (wide plush cushion skirt) */}
          <path
            d="M110 144C144 156 174 182 186 214C188 221 182 227 174 226C155 223 142 230 128 227C116 225 104 225 92 227C78 230 65 223 46 226C38 227 32 221 34 214C46 182 76 156 110 144Z"
            fill="#194B35"
          />
          <path
            d="M42 213C55 219 69 216 83 220C97 222 104 219 110 220C116 219 123 222 137 220C151 216 165 219 178 213C182 218 179 225 172 225C154 223 141 229 128 227C116 225 104 225 92 227C79 229 66 223 48 225C41 225 38 218 42 213Z"
            fill="#F4F9FD"
            fillOpacity="0.74"
          />

          {/* Tier 3 */}
          <path
            d="M110 108C138 119 162 142 172 174C174 180 168 186 160 185C143 182 131 188 118 186C110 185 102 186 92 186C79 188 67 182 60 185C52 186 46 180 48 174C58 142 82 119 110 108Z"
            fill="#205C42"
          />
          <path
            d="M54 173C67 179 80 176 92 180C102 182 106 180 110 180C114 180 118 182 128 180C140 176 153 179 166 173C169 178 166 184 159 184C142 182 131 187 118 185C110 184 102 185 92 185C79 187 68 182 61 184C54 184 51 178 54 173Z"
            fill="#F6FAFE"
            fillOpacity="0.8"
          />

          {/* Tier 2 */}
          <path
            d="M110 70C132 82 149 104 156 132C158 138 152 143 145 142C131 140 120 144 110 143C100 144 89 140 75 142C68 143 62 138 64 132C71 104 88 82 110 70Z"
            fill="#287050"
          />
          <path
            d="M70 131C81 136 93 135 110 136C127 135 139 136 150 131C153 136 150 141 144 141C130 139 120 143 110 142C100 143 90 139 76 141C70 141 67 136 70 131Z"
            fill="#F8FBFF"
            fillOpacity="0.84"
          />

          {/* Tier 1 (cozy rounded crown) */}
          <path
            d="M110 38C125 51 136 69 141 91C142 96 137 100 131 99C120 97 115 99 110 99C105 99 100 97 89 99C83 100 78 96 79 91C84 69 95 51 110 38Z"
            fill="#328661"
          />
          <path
            d="M84 89C92 94 101 94 110 94C119 94 128 94 136 89C138 93 135 98 130 98C120 96 115 98 110 98C105 98 100 96 90 98C85 98 82 93 84 89Z"
            fill="#FFFFFF"
            fillOpacity="0.88"
          />
        </g>

        {/* Warm Double-Starburst Sun Star Topper */}
        <g className="pointer-events-none">
          <circle
            cx="110"
            cy="26"
            r="14"
            fill="#F8D46A"
            fillOpacity="0.24"
            className="christmas-tree-star"
          />
          <path
            d="M110 12L112.6 21.8L122.4 19.2L115.6 26L122.4 32.8L112.6 30.2L110 40L107.4 30.2L97.6 32.8L104.4 26L97.6 19.2L107.4 21.8L110 12Z"
            fill="#F8D46A"
            className="christmas-tree-star"
          />
          <circle cx="110" cy="26" r="4.2" fill="#FFFBEB" className="christmas-tree-star" />
        </g>
      </>
    );
  }

  // tree-1: الصنوبر الملكي — Classic majestic symmetrical 5-tier royal alpine pine
  return (
    <>
      <g className="pointer-events-none">
        <ellipse cx="110" cy="264" rx="88" ry="8" fill="#09111E" fillOpacity="0.32" />
        <ellipse cx="110" cy="261" rx="78" ry="6.5" fill="#F1F7FC" fillOpacity="0.88" />
        <ellipse cx="110" cy="260" rx="56" ry="4" fill="#FFFFFF" fillOpacity="0.92" />
        <rect x="99" y="216" width="22" height="42" rx="4" fill="#5A3724" />
        <rect x="99" y="216" width="8" height="42" rx="3" fill="#734831" fillOpacity="0.65" />
      </g>

      <g {...canopyProps}>
        <path
          d="M110 132L182 222C184.5 225.2 182.2 229 178 229H42C37.8 229 35.5 225.2 38 222L110 132Z"
          fill="#15402E"
        />
        <path d="M110 132L180 229H110V132Z" fill="#103425" fillOpacity="0.55" />
        <path
          d="M46 214C42 220 39 224 42 228C49 229 57 227 64 228C71 229 79 226 86 228C94 229 102 227 110 228C118 227 126 229 134 228C141 226 149 229 156 228C163 227 171 229 178 228C181 224 178 220 174 214C167 219 158 221 148 219C138 222 125 220 110 221C95 220 82 222 72 219C62 221 53 219 46 214Z"
          fill="#F4F9FD"
          fillOpacity="0.72"
        />

        <path
          d="M110 102L171 184C173.3 187 171.2 190.5 167.2 190.5H52.8C48.8 190.5 46.7 187 49 184L110 102Z"
          fill="#1B5039"
        />
        <path d="M110 102L169 190.5H110V102Z" fill="#15412E" fillOpacity="0.5" />
        <path
          d="M55 177C51 182 48 186 52 190C59 191 67 189 74 190C83 191 95 189 110 190C125 189 137 191 146 190C153 189 161 191 168 190C172 186 169 182 165 177C157 182 146 184 136 182C126 184 118 183 110 183C102 183 94 184 84 182C74 184 63 182 55 177Z"
          fill="#F4F9FD"
          fillOpacity="0.76"
        />

        <path
          d="M110 74L159 147C161.2 150 159.1 153.5 155.2 153.5H64.8C60.9 153.5 58.8 150 61 147L110 74Z"
          fill="#216146"
        />
        <path d="M110 74L157 153.5H110V74Z" fill="#1B513A" fillOpacity="0.48" />
        <path
          d="M66 140C62 145 60 149 64 153C72 154 81 152 90 153C99 154 105 152 110 153C115 152 121 154 130 153C139 152 148 154 156 153C160 149 158 145 154 140C146 145 135 147 125 145C118 147 114 146 110 146C106 146 102 147 95 145C85 147 74 145 66 140Z"
          fill="#F6FAFE"
          fillOpacity="0.8"
        />

        <path
          d="M110 50L147 111C149 114 147 117.5 143.2 117.5H76.8C73 117.5 71 114 73 111L110 50Z"
          fill="#287354"
        />
        <path d="M110 50L145 117.5H110V50Z" fill="#206046" fillOpacity="0.45" />
        <path
          d="M78 104C74 109 72 113 76 117C85 118 96 116 110 117C124 116 135 118 144 117C148 113 146 109 142 104C133 109 122 111 110 110C98 111 87 109 78 104Z"
          fill="#F8FBFF"
          fillOpacity="0.84"
        />

        <path
          d="M110 29L136 77C137.8 80 135.8 83 132.2 83H87.8C84.2 83 82.2 80 84 77L110 29Z"
          fill="#318763"
        />
        <path d="M110 29L134 83H110V29Z" fill="#266F50" fillOpacity="0.42" />
        <path
          d="M88 71C85 75 83 79 87 82.5C94 83.5 102 82 110 82.5C118 82 126 83.5 133 82.5C137 79 135 75 132 71C125 75 118 77 110 76.5C102 77 95 75 88 71Z"
          fill="#FFFFFF"
          fillOpacity="0.88"
        />
      </g>

      <g className="pointer-events-none">
        <circle
          cx="110"
          cy="19"
          r="15"
          fill="#F8D46A"
          fillOpacity="0.24"
          className="christmas-tree-star"
        />
        <circle
          cx="110"
          cy="19"
          r="9.5"
          fill="#F8D46A"
          fillOpacity="0.34"
          className="christmas-tree-star"
        />
        <path
          d="M110 5L113.8 13.7L123.3 14.6L116.1 20.9L118.2 30.2L110 25.3L101.8 30.2L103.9 20.9L96.7 14.6L106.2 13.7L110 5Z"
          fill="#F8D46A"
          className="christmas-tree-star"
        />
        <path
          d="M110 10.5L112 15.2L117 15.7L113.2 19L114.3 23.9L110 21.3L105.7 23.9L106.8 19L103 15.7L108 15.2L110 10.5Z"
          fill="#FFFBEB"
          fillOpacity="0.82"
        />
      </g>
    </>
  );
}

function InteractiveTreeCard({
  spec,
  ornaments,
  myOrnamentIds,
  remainingForDevice,
  isSubmitting,
  activeTooltipId,
  onSetActiveTooltipId,
  onPlaceAt,
  onDeleteOwnOrnament,
  svgClassName = "h-[310px] w-auto sm:h-[345px] lg:h-[370px]",
  showNameplate = true,
  hintLabel,
}: {
  spec: TreeSpec;
  ornaments: TreeOrnament[];
  myOrnamentIds: readonly string[];
  remainingForDevice: number;
  isSubmitting: boolean;
  activeTooltipId: string | null;
  onSetActiveTooltipId: (id: string | null) => void;
  onPlaceAt: (treeId: TreeId, x: number, y: number) => Promise<void> | void;
  onDeleteOwnOrnament: (ornamentId: string) => Promise<void> | void;
  svgClassName?: string;
  showNameplate?: boolean;
  hintLabel?: string;
}) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const isTreeFull = ornaments.length >= spec.maxOrnaments;
  const isInteractive = !isTreeFull && remainingForDevice > 0;

  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, []);

  const cancelScheduledClose = useCallback(() => {
    if (closeTimerRef.current !== null && typeof window !== "undefined") {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const scheduleClose = useCallback(
    (ornamentId: string) => {
      cancelScheduledClose();
      if (typeof window === "undefined") return;
      closeTimerRef.current = window.setTimeout(() => {
        if (activeTooltipId === ornamentId) {
          onSetActiveTooltipId(null);
        }
        closeTimerRef.current = null;
      }, 180);
    },
    [activeTooltipId, cancelScheduledClose, onSetActiveTooltipId],
  );

  const resolveSvgCoords = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const svg = svgRef.current;
      if (!svg) {
        return pickOrnamentPointFromIndex(ornaments.length + 1, spec.id);
      }

      if (typeof svg.createSVGPoint === "function" && typeof svg.getScreenCTM === "function") {
        const ctm = svg.getScreenCTM();
        if (ctm) {
          const pt = svg.createSVGPoint();
          pt.x = clientX;
          pt.y = clientY;
          const transformed = pt.matrixTransform(ctm.inverse());
          if (Number.isFinite(transformed.x) && Number.isFinite(transformed.y)) {
            return { x: transformed.x, y: transformed.y };
          }
        }
      }

      const rect = svg.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        return {
          x: ((clientX - rect.left) / rect.width) * TREE_VIEWBOX_WIDTH,
          y: ((clientY - rect.top) / rect.height) * TREE_VIEWBOX_HEIGHT,
        };
      }

      return pickOrnamentPointFromIndex(ornaments.length + 1, spec.id);
    },
    [ornaments.length, spec.id],
  );

  const handleCanopyClick = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      event.stopPropagation();
      onSetActiveTooltipId(null);
      const { x, y } = resolveSvgCoords(event.clientX, event.clientY);
      void onPlaceAt(spec.id, x, y);
    },
    [onPlaceAt, onSetActiveTooltipId, resolveSvgCoords, spec.id],
  );

  const handleCanopyKeyDown = useCallback(
    (event: KeyboardEvent<SVGGElement>) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      onSetActiveTooltipId(null);
      const point = pickOrnamentPointFromIndex(ornaments.length + 1, spec.id);
      void onPlaceAt(spec.id, point.x, point.y);
    },
    [onPlaceAt, onSetActiveTooltipId, ornaments.length, spec.id],
  );

  const activeOrnament = useMemo(
    () => ornaments.find((item) => item.id === activeTooltipId) ?? null,
    [activeTooltipId, ornaments],
  );
  const activeOrnamentOwned = activeOrnament ? myOrnamentIds.includes(activeOrnament.id) : false;

  const gradientId = `christmas-tree-aura-${spec.id}`;

  return (
    <div
      data-testid={`christmas-tree-${spec.id}`}
      className="christmas-tree-wrap flex flex-col items-center select-none"
    >
      <div className="relative flex flex-col items-center">
        {/* Coordinate-matched wrapper (dir="ltr" so % matches SVG viewBox left-to-right) */}
        <div dir="ltr" className="relative inline-block">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${TREE_VIEWBOX_WIDTH} ${TREE_VIEWBOX_HEIGHT}`}
            className={`drop-shadow-[0_14px_28px_rgba(0,0,0,0.42)] ${svgClassName}`.trim()}
            fill="none"
            aria-label={`شجرة ${spec.title} التفاعلية`}
          >
            <defs>
              <radialGradient id={gradientId} cx="50%" cy="46%" r="50%">
                <stop offset="0%" stopColor="#F8D46A" stopOpacity="0.2" />
                <stop offset="60%" stopColor="#4D9A7A" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#F8D46A" stopOpacity="0" />
              </radialGradient>
            </defs>

            <ellipse
              cx="110"
              cy="142"
              rx="95"
              ry="118"
              fill={`url(#${gradientId})`}
              className="pointer-events-none"
            />

            <TreeSilhouetteLayers
              treeId={spec.id}
              isBusy={isSubmitting}
              isInteractive={isInteractive}
              ariaLabel={`اضغط على ${spec.title} لإضافة زينتك`}
              onClick={handleCanopyClick}
              onKeyDown={handleCanopyKeyDown}
            />

            <g>
              {ornaments.map((ornament) => (
                <TreeOrnamentGlyph
                  key={ornament.id}
                  ornament={ornament}
                  isOwned={myOrnamentIds.includes(ornament.id)}
                  isActiveTooltip={activeTooltipId === ornament.id}
                  onHover={(target) => {
                    cancelScheduledClose();
                    onSetActiveTooltipId(target.id);
                  }}
                  onLeave={(id) => {
                    scheduleClose(id);
                  }}
                  onSelect={(target) => {
                    cancelScheduledClose();
                    onSetActiveTooltipId(activeTooltipId === target.id ? null : target.id);
                  }}
                />
              ))}
            </g>
          </svg>

          {activeOrnament && (
            <div
              dir="rtl"
              role="dialog"
              aria-label="تفاصيل الزينة"
              data-testid="ornament-tooltip"
              onMouseEnter={cancelScheduledClose}
              onMouseLeave={() => scheduleClose(activeOrnament.id)}
              onClick={(e) => e.stopPropagation()}
              style={{
                left: `${Math.min(82, Math.max(18, (activeOrnament.x / TREE_VIEWBOX_WIDTH) * 100))}%`,
                top: `${Math.max(14, (activeOrnament.y / TREE_VIEWBOX_HEIGHT) * 100)}%`,
              }}
              className="absolute z-40 w-max max-w-[11.5rem] -translate-x-1/2 -translate-y-[calc(100%+10px)] rounded-xl border border-amber-300/45 bg-[#061816]/95 px-3 py-2 text-center text-xs text-white shadow-xl backdrop-blur-md"
            >
              <p className="truncate font-bold text-amber-200">
                {activeOrnament.student_name || DEFAULT_STUDENT_NAME}
              </p>
              <p className="mt-0.5 text-[11px] text-emerald-100/80">
                {TREE_ORNAMENT_LABELS[activeOrnament.type]}
              </p>
              {activeOrnamentOwned && (
                <button
                  type="button"
                  data-testid="delete-own-ornament-btn"
                  disabled={isSubmitting}
                  onClick={(e) => {
                    e.stopPropagation();
                    void onDeleteOwnOrnament(activeOrnament.id);
                  }}
                  className="mt-1.5 inline-flex w-full items-center justify-center rounded-lg border border-rose-400/50 bg-rose-500/20 px-2.5 py-1 text-[11px] font-bold text-rose-100 hover:bg-rose-500/35 disabled:opacity-50"
                >
                  حذف زينتي
                </button>
              )}
            </div>
          )}
        </div>

        {showNameplate ? (
          <div className="mt-2 flex flex-col items-center gap-1 text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3.5 py-1 text-xs font-bold text-white shadow-sm backdrop-blur-md">
              <span>{spec.title}</span>
              <span aria-hidden="true" className="text-white/30">
                ·
              </span>
              <span
                data-testid={`tree-count-${spec.id}`}
                className={`font-mono tabular-nums ${
                  isTreeFull ? "text-amber-300" : "text-emerald-200"
                }`}
              >
                {ornaments.length}/{spec.maxOrnaments}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                const point = pickOrnamentPointFromIndex(ornaments.length + 1, spec.id);
                void onPlaceAt(spec.id, point.x, point.y);
              }}
              disabled={isSubmitting}
              className="text-[11px] font-semibold text-emerald-100/80 underline-offset-4 hover:text-amber-200 hover:underline"
            >
              {isTreeFull ? "اكتملت هذه الشجرة ✓" : "اضغط على الشجرة للتزيين"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            data-testid="christmas-tree-hint"
            onClick={() => {
              const point = pickOrnamentPointFromIndex(ornaments.length + 1, spec.id);
              void onPlaceAt(spec.id, point.x, point.y);
            }}
            disabled={isSubmitting}
            className={`-mt-1 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/70 px-4 py-1.5 text-xs font-bold text-white shadow-md backdrop-blur-md hover:border-amber-300/70 hover:bg-black/85 sm:text-sm ${
              remainingForDevice === 0 ? "opacity-90" : ""
            }`}
          >
            <span>{hintLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Standalone single static interactive Christmas tree (supports up to 3 placements per device, undo, & 40 max per tree).
 */
export function ChristmasTree({
  treeId = "tree-1",
  selectedType = "ball",
  selectedColor = "#E8B948",
  studentName = "",
  className = "",
  svgClassName = "h-[310px] w-auto sm:h-[380px] lg:h-[440px] xl:h-[490px]",
  onOrnamentsCountChange,
}: {
  treeId?: TreeId;
  selectedType?: TreeOrnamentType;
  selectedColor?: TreeOrnamentColor;
  studentName?: string;
  className?: string;
  svgClassName?: string;
  onOrnamentsCountChange?: (count: number) => void;
}) {
  const [ornaments, setOrnaments] = useState<TreeOrnament[]>([]);
  const [myOrnamentIds, setMyOrnamentIds] = useState<string[]>([]);
  const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: "success" | "info" | "error";
  } | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const remaining = Math.max(0, MAX_ORNAMENTS_PER_DEVICE - myOrnamentIds.length);

  const showFeedback = useCallback((message: string, tone: "success" | "info" | "error") => {
    setFeedback({ message, tone });
    if (typeof window !== "undefined") {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
        feedbackTimerRef.current = null;
      }, 4200);
    }
  }, []);

  const mergeOrnament = useCallback((incoming: TreeOrnament) => {
    setOrnaments((prev) => {
      if (prev.some((item) => item.id === incoming.id)) {
        return prev;
      }
      return [...prev, incoming];
    });
  }, []);

  const removeOrnamentById = useCallback((removedId: string) => {
    setOrnaments((prev) => prev.filter((item) => item.id !== removedId));
    setMyOrnamentIds((prev) =>
      prev.includes(removedId) ? unmarkDeviceDecoratedTree(removedId) : prev,
    );
    setActiveTooltipId((prev) => (prev === removedId ? null : prev));
  }, []);

  useEffect(() => {
    let active = true;
    setMyOrnamentIds(getDeviceDecoratedIds());

    void fetchTreeOrnaments().then((rows) => {
      if (!active || rows.length === 0) return;
      setOrnaments(rows);
    });

    const unsubscribe = subscribeToTreeOrnaments({
      onInsert: (incoming) => {
        if (!active) return;
        mergeOrnament(incoming);
      },
      onDelete: (deletedId) => {
        if (!active) return;
        removeOrnamentById(deletedId);
      },
    });

    return () => {
      active = false;
      unsubscribe();
      if (feedbackTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, [mergeOrnament, removeOrnamentById]);

  const treeOrnaments = useMemo(
    () => ornaments.filter((item) => item.tree_id === treeId),
    [ornaments, treeId],
  );

  useEffect(() => {
    onOrnamentsCountChange?.(treeOrnaments.length);
  }, [onOrnamentsCountChange, treeOrnaments.length]);

  const handlePlaceAt = useCallback(
    async (targetTreeId: TreeId, rawX: number, rawY: number) => {
      if (treeOrnaments.length >= MAX_ORNAMENTS_PER_TREE) {
        showFeedback("هذه الشجرة ممتلئة (40/40)، اختر شجرة أخرى!", "info");
        return;
      }
      if (remaining <= 0) {
        showFeedback(
          "لقد أضفت الحد الأقصى (3 زينات) لهذا الجهاز — يمكنك حذف إحدى زيناتك للاستبدال 🎄",
          "info",
        );
        return;
      }
      if (isSubmitting) return;

      const coords = clampPointToTreeCanopy(rawX, rawY, targetTreeId);
      setIsSubmitting(true);

      try {
        const saved = await insertTreeOrnament({
          treeId: targetTreeId,
          x: coords.x,
          y: coords.y,
          type: selectedType,
          color: selectedColor,
          studentName,
        });
        mergeOrnament(saved);
        const updatedIds = markDeviceDecoratedTree(saved.id);
        setMyOrnamentIds(updatedIds);
        showFeedback("شكراً! لقد أضفت زينتك للشجرة بنجاح", "success");
      } catch {
        showFeedback("تعذّر إضافة الزينة حالياً، يرجى المحاولة لاحقاً", "error");
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      isSubmitting,
      mergeOrnament,
      remaining,
      selectedColor,
      selectedType,
      showFeedback,
      studentName,
      treeOrnaments.length,
    ],
  );

  const handleDeleteOwnOrnament = useCallback(
    async (ornamentId: string) => {
      if (isSubmitting) return;
      setIsSubmitting(true);
      try {
        await deleteOwnTreeOrnament(ornamentId);
        removeOrnamentById(ornamentId);
        showFeedback("تم التراجع عن الزينة وإعادة الرصيد بنجاح", "info");
      } catch (err) {
        showFeedback(err instanceof Error ? err.message : "تعذّر حذف الزينة حالياً", "error");
      } finally {
        setIsSubmitting(false);
      }
    },
    [isSubmitting, removeOrnamentById, showFeedback],
  );

  if (!CHRISTMAS_THEME_ENABLED) return null;

  const spec: TreeSpec = TREE_SPECS.find((item) => item.id === treeId) ?? {
    id: "tree-1",
    index: 0,
    title: "الصنوبر الملكي",
    subtitle: "شجرة كلاسيكية متدرجة الأغصان",
    maxOrnaments: MAX_ORNAMENTS_PER_TREE,
  };
  const hintLabel =
    remaining === 0
      ? `أضفت 3 زينات (${treeOrnaments.length}/40) 🎄`
      : "اضغط على الشجرة لإضافة زينتك 🎄";

  return (
    <div
      className={`relative flex flex-col items-center ${className}`.trim()}
      onClick={() => setActiveTooltipId(null)}
    >
      {feedback && (
        <div
          role="status"
          aria-live="polite"
          data-testid="christmas-tree-feedback"
          className={`pointer-events-none absolute -top-3 left-1/2 z-30 w-max max-w-[16rem] -translate-x-1/2 rounded-2xl border px-3 py-1.5 text-center text-[11px] font-bold shadow-lg backdrop-blur-md sm:max-w-[18rem] sm:text-xs ${
            feedback.tone === "success"
              ? "border-emerald-300/60 bg-emerald-950/90 text-emerald-50"
              : feedback.tone === "error"
                ? "border-rose-300/60 bg-rose-950/90 text-rose-50"
                : "border-amber-300/60 bg-slate-950/90 text-amber-50"
          }`}
        >
          {feedback.message}
        </div>
      )}

      <InteractiveTreeCard
        spec={spec}
        ornaments={treeOrnaments}
        myOrnamentIds={myOrnamentIds}
        remainingForDevice={remaining}
        isSubmitting={isSubmitting}
        activeTooltipId={activeTooltipId}
        onSetActiveTooltipId={setActiveTooltipId}
        onPlaceAt={handlePlaceAt}
        onDeleteOwnOrnament={handleDeleteOwnOrnament}
        svgClassName={svgClassName}
        showNameplate={false}
        hintLabel={hintLabel}
      />
    </div>
  );
}

/**
 * Static, interactive community winter pine forest section right above the footer.
 * Features 4 distinct static SVG trees (40 ornaments max per tree = 160 total),
 * optional student name tagging, 8 pill-shaped ornament selectors, 5 color swatches,
 * quota tracking (3 per student/device), and ownership-verified undo via Supabase RPC.
 */
export function ChristmasTreeShowcase() {
  const [ornaments, setOrnaments] = useState<TreeOrnament[]>([]);
  const [myOrnamentIds, setMyOrnamentIds] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<TreeOrnamentType>("ball");
  const [selectedColor, setSelectedColor] = useState<TreeOrnamentColor>("#E8B948");
  const [studentName, setStudentName] = useState("");
  const [activeTooltipId, setActiveTooltipId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: "success" | "info" | "error";
  } | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

  const remaining = Math.max(0, MAX_ORNAMENTS_PER_DEVICE - myOrnamentIds.length);

  const showFeedback = useCallback((message: string, tone: "success" | "info" | "error") => {
    setFeedback({ message, tone });
    if (typeof window !== "undefined") {
      if (feedbackTimerRef.current !== null) {
        window.clearTimeout(feedbackTimerRef.current);
      }
      feedbackTimerRef.current = window.setTimeout(() => {
        setFeedback(null);
        feedbackTimerRef.current = null;
      }, 4200);
    }
  }, []);

  const mergeOrnament = useCallback((incoming: TreeOrnament) => {
    setOrnaments((prev) => {
      if (prev.some((item) => item.id === incoming.id)) {
        return prev;
      }
      return [...prev, incoming];
    });
  }, []);

  const removeOrnamentById = useCallback((removedId: string) => {
    setOrnaments((prev) => prev.filter((item) => item.id !== removedId));
    setMyOrnamentIds((prev) =>
      prev.includes(removedId) ? unmarkDeviceDecoratedTree(removedId) : prev,
    );
    setActiveTooltipId((prev) => (prev === removedId ? null : prev));
  }, []);

  useEffect(() => {
    let active = true;
    setMyOrnamentIds(getDeviceDecoratedIds());

    void fetchTreeOrnaments().then((rows) => {
      if (!active || rows.length === 0) return;
      setOrnaments(rows);
    });

    const unsubscribe = subscribeToTreeOrnaments({
      onInsert: (incoming) => {
        if (!active) return;
        mergeOrnament(incoming);
      },
      onDelete: (deletedId) => {
        if (!active) return;
        removeOrnamentById(deletedId);
      },
    });

    return () => {
      active = false;
      unsubscribe();
      if (feedbackTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, [mergeOrnament, removeOrnamentById]);

  const ornamentsByTree = useMemo(() => {
    const grouped: Record<TreeId, TreeOrnament[]> = {
      "tree-1": [],
      "tree-2": [],
      "tree-3": [],
      "tree-4": [],
    };
    for (const item of ornaments) {
      if (grouped[item.tree_id].length < MAX_ORNAMENTS_PER_TREE) {
        grouped[item.tree_id].push(item);
      }
    }
    return grouped;
  }, [ornaments]);

  const handlePlaceAt = useCallback(
    async (treeId: TreeId, rawX: number, rawY: number) => {
      if (ornamentsByTree[treeId].length >= MAX_ORNAMENTS_PER_TREE) {
        showFeedback("هذه الشجرة ممتلئة (40/40)، اختر شجرة أخرى!", "info");
        return;
      }
      if (remaining <= 0) {
        showFeedback(
          "أكملت جميع زيناتك الـ 3 لهذا الجهاز — تراجع عن إحداها لإضافة زينة جديدة 🎄",
          "info",
        );
        return;
      }
      if (isSubmitting) return;

      const coords = clampPointToTreeCanopy(rawX, rawY, treeId);
      setIsSubmitting(true);

      try {
        const saved = await insertTreeOrnament({
          treeId,
          x: coords.x,
          y: coords.y,
          type: selectedType,
          color: selectedColor,
          studentName,
        });
        mergeOrnament(saved);
        const updatedIds = markDeviceDecoratedTree(saved.id);
        setMyOrnamentIds(updatedIds);
        const nextRemaining = Math.max(0, MAX_ORNAMENTS_PER_DEVICE - updatedIds.length);
        showFeedback(
          nextRemaining > 0
            ? `شكراً! لقد أضفت زينتك للشجرة بنجاح (متبقي لك ${nextRemaining})`
            : "شكراً! لقد أضفت زينتك للشجرة بنجاح",
          "success",
        );
      } catch {
        showFeedback("تعذّر إضافة الزينة حالياً، يرجى المحاولة لاحقاً", "error");
      } finally {
        setIsSubmitting(false);
      }
    },
    [
      isSubmitting,
      mergeOrnament,
      ornamentsByTree,
      remaining,
      selectedColor,
      selectedType,
      showFeedback,
      studentName,
    ],
  );

  const handleDeleteOwnOrnament = useCallback(
    async (ornamentId: string) => {
      if (isSubmitting) return;
      setIsSubmitting(true);
      try {
        await deleteOwnTreeOrnament(ornamentId);
        removeOrnamentById(ornamentId);
        showFeedback("تم حذف زينتك وإعادة الرصيد بنجاح", "info");
      } catch (err) {
        showFeedback(err instanceof Error ? err.message : "تعذّر حذف الزينة حالياً", "error");
      } finally {
        setIsSubmitting(false);
      }
    },
    [isSubmitting, removeOrnamentById, showFeedback],
  );

  const handleUndoLast = useCallback(async () => {
    if (isSubmitting || myOrnamentIds.length === 0) return;
    const latestId =
      [...myOrnamentIds].reverse().find((id) => ornaments.some((item) => item.id === id)) ??
      myOrnamentIds[myOrnamentIds.length - 1];
    if (!latestId) return;
    await handleDeleteOwnOrnament(latestId);
  }, [handleDeleteOwnOrnament, isSubmitting, myOrnamentIds, ornaments]);

  if (!CHRISTMAS_THEME_ENABLED) return null;

  const totalCount = ornaments.length;
  const totalCapacity = TREE_SPECS.length * MAX_ORNAMENTS_PER_TREE;

  return (
    <section
      id="christmas-grove"
      dir="rtl"
      aria-labelledby="christmas-tree-showcase-heading"
      onClick={() => setActiveTooltipId(null)}
      className="relative mx-auto max-w-7xl px-4 pb-4 pt-6 sm:px-6 lg:px-8"
    >
      <div className="relative overflow-hidden rounded-[2rem] border border-emerald-900/40 bg-gradient-to-b from-[#061816] via-[#0b2a23] to-[#081b21] text-white shadow-glow sm:rounded-[2.5rem] dark:border-white/10">
        <ChristmasFrostCap corner="right" />
        <ChristmasHollyAccent className="pointer-events-none absolute left-6 top-5 z-10 hidden h-6 w-9 opacity-80 sm:block" />

        {/* Subtle winter sky ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(46rem_24rem_at_50%_18%,rgba(248,212,106,0.11),transparent_70%),radial-gradient(38rem_24rem_at_15%_80%,rgba(77,154,122,0.14),transparent_65%),radial-gradient(38rem_24rem_at_85%_80%,rgba(125,211,252,0.09),transparent_65%)]"
        />

        {/* Continuous snowy ground along tree bases */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-sky-100/14 via-sky-100/5 to-transparent"
        />

        <div className="relative px-5 py-8 sm:px-9 sm:py-11 lg:px-12 lg:py-12">
          {/* Header & Status Counters */}
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-semibold text-amber-200/90 sm:text-sm">
              لمسة شتوية تشاركية في ختام منصتنا
            </p>
            <h2
              id="christmas-tree-showcase-heading"
              className="mt-2 font-display text-2xl font-black leading-snug text-white sm:text-3xl lg:text-[2.3rem]"
            >
              غابة أشجار مفاتيح النجاح التشاركية
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-emerald-100/85 sm:text-base">
              اختر شكل الزينة ولونها، ثم اضغط في أي موضع على أيٍّ من الأشجار الأربع لتعليق زينتك
              ومشاهدتها فوراً مع جميع الطلبة - تتسع كل شجرة لـ 40 زينة ولكل طالب 3 مشاركات.
            </p>

            {/* Side-by-Side Status Indicators */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-bold sm:text-sm">
              <span data-testid="student-remaining-ornaments" className="text-amber-200">
                رصيدك المتبقي: {remaining} من {MAX_ORNAMENTS_PER_DEVICE} زينات
              </span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span
                data-testid="total-ornaments-count"
                className="font-mono tabular-nums text-emerald-200"
              >
                إجمالي الزينة: {totalCount} / {totalCapacity}
              </span>
            </div>
          </div>

          {/* Ornament & Color Picker Panel (Rounded Dark Bordered Card) */}
          <div
            onClick={(e) => e.stopPropagation()}
            className="mx-auto mt-7 max-w-4xl rounded-3xl border border-white/15 bg-black/35 p-4 backdrop-blur-md sm:p-5"
          >
            <div className="flex flex-col gap-4">
              {/* Top Row: Ornament Shapes + Optional Name Input */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-bold text-emerald-100/85 sm:text-sm">
                  1. اختر شكل الزينة:
                </p>

                <div className="w-full sm:w-56">
                  <label htmlFor="tree-student-name-input" className="sr-only">
                    اسمك (اختياري)
                  </label>
                  <input
                    id="tree-student-name-input"
                    type="text"
                    value={studentName}
                    onChange={(e) =>
                      setStudentName(e.target.value.slice(0, STUDENT_NAME_MAX_LENGTH))
                    }
                    maxLength={STUDENT_NAME_MAX_LENGTH}
                    placeholder="اسمك (اختياري)"
                    className="h-9 w-full rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white placeholder:text-emerald-100/50 focus:border-amber-300/75 focus:outline-none focus:ring-1 focus:ring-amber-300/50"
                  />
                </div>
              </div>

              {/* 8 Rounded Pill-Shaped Ornament Buttons */}
              <div
                role="radiogroup"
                aria-label="اختر شكل الزينة"
                className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8"
              >
                {TREE_ORNAMENT_TYPES.map((type) => {
                  const active = selectedType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      data-testid={`ornament-choice-${type}`}
                      onClick={() => setSelectedType(type)}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-bold ${
                        active
                          ? "border-amber-300 bg-amber-300/18 text-white shadow-[0_0_16px_rgba(252,211,77,0.32)] ring-1 ring-amber-300/80"
                          : "border-white/15 bg-white/5 text-emerald-100/90 hover:border-white/35 hover:bg-white/10"
                      }`}
                    >
                      <OrnamentPreviewIcon type={type} color={selectedColor} />
                      <span>{TREE_ORNAMENT_LABELS[type]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Bottom Row: Colors on Right, Golden Hint + Undo Button on Left */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-xs font-bold text-emerald-100/85">2. اختر اللون:</span>
                  <div
                    role="radiogroup"
                    aria-label="اختر لون الزينة"
                    className="flex items-center gap-2"
                  >
                    {TREE_ORNAMENT_COLORS.map((color) => {
                      const active = selectedColor === color;
                      return (
                        <button
                          key={color}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={TREE_ORNAMENT_COLOR_LABELS[color]}
                          title={TREE_ORNAMENT_COLOR_LABELS[color]}
                          data-testid={`ornament-color-${color}`}
                          onClick={() => setSelectedColor(color)}
                          className={`h-7 w-7 rounded-full border-2 ${
                            active
                              ? "border-white ring-2 ring-amber-300 ring-offset-2 ring-offset-[#09221d]"
                              : "border-white/40 hover:border-white/75"
                          }`}
                          style={{ backgroundColor: color }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <p className="text-xs font-semibold text-amber-200/90">
                    اضغط على أي شجرة بالأسفل لوضع زينتك ✨
                  </p>
                  <button
                    type="button"
                    data-testid="undo-last-ornament-btn"
                    disabled={myOrnamentIds.length === 0 || isSubmitting}
                    onClick={() => void handleUndoLast()}
                    className="inline-flex min-h-8 items-center justify-center rounded-xl border border-amber-300/45 bg-amber-300/12 px-3 py-1.5 text-xs font-bold text-amber-100 hover:bg-amber-300/22 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    تراجع عن آخر زينة
                  </button>
                </div>
              </div>

              {feedback && (
                <div
                  role="status"
                  aria-live="polite"
                  data-testid="christmas-tree-feedback"
                  className={`rounded-xl border px-3.5 py-2 text-center text-xs font-bold ${
                    feedback.tone === "success"
                      ? "border-emerald-300/60 bg-emerald-950/90 text-emerald-100"
                      : feedback.tone === "error"
                        ? "border-rose-300/60 bg-rose-950/90 text-rose-100"
                        : "border-amber-300/60 bg-slate-950/90 text-amber-100"
                  }`}
                >
                  {feedback.message}
                </div>
              )}
            </div>
          </div>

          {/* 4 Static Bare Interactive Trees */}
          <div className="mt-9 grid grid-cols-1 items-end gap-8 sm:grid-cols-2 xl:grid-cols-4 xl:gap-5">
            {TREE_SPECS.map((spec, index) => (
              <div
                key={spec.id}
                className={`flex justify-center ${
                  index === 1 ? "xl:translate-y-1" : index === 2 ? "xl:-translate-y-2" : ""
                }`}
              >
                <InteractiveTreeCard
                  spec={spec}
                  ornaments={ornamentsByTree[spec.id]}
                  myOrnamentIds={myOrnamentIds}
                  remainingForDevice={remaining}
                  isSubmitting={isSubmitting}
                  activeTooltipId={activeTooltipId}
                  onSetActiveTooltipId={setActiveTooltipId}
                  onPlaceAt={handlePlaceAt}
                  onDeleteOwnOrnament={handleDeleteOwnOrnament}
                  svgClassName={
                    spec.id === "tree-3"
                      ? "h-[345px] w-auto sm:h-[385px]"
                      : spec.id === "tree-4"
                        ? "h-[310px] w-auto sm:h-[345px]"
                        : "h-[325px] w-auto sm:h-[365px]"
                  }
                  showNameplate
                />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
