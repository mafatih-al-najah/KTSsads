import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
} from "react";
import {
  clampPointToTreeCanopy,
  fetchTreeOrnaments,
  hasDeviceDecoratedTree,
  insertTreeOrnament,
  markDeviceDecoratedTree,
  pickOrnamentPointFromIndex,
  pickRandomOrnamentSpec,
  subscribeToTreeOrnaments,
  TREE_VIEWBOX_HEIGHT,
  TREE_VIEWBOX_WIDTH,
  type TreeOrnament,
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

function TreeOrnamentGlyph({ ornament }: { ornament: TreeOrnament }) {
  const { type, color } = ornament;
  const contrastRibbon = color === "#E8B948" ? "#C83E4D" : "#F8D46A";

  return (
    <g
      data-testid="tree-ornament"
      data-ornament-type={type}
      data-ornament-color={color}
      transform={`translate(${ornament.x} ${ornament.y})`}
      className="pointer-events-none"
    >
      <g className="christmas-ornament-pop">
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
      </g>
    </g>
  );
}

/**
 * Large, community-shared interactive inline SVG Christmas tree.
 * Starts completely bare (layered forest-green pine tiers, snow dusting, glowing star),
 * loads existing ornaments from Supabase, subscribes to real-time INSERT updates,
 * and allows each student/device to place one ornament directly onto the branches.
 */
export function ChristmasTree({
  className = "",
  svgClassName = "h-[310px] w-auto sm:h-[380px] lg:h-[440px] xl:h-[490px]",
  onOrnamentsCountChange,
}: {
  className?: string;
  svgClassName?: string;
  onOrnamentsCountChange?: (count: number) => void;
}) {
  const [ornaments, setOrnaments] = useState<TreeOrnament[]>([]);
  const [hasDecorated, setHasDecorated] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{
    message: string;
    tone: "success" | "info" | "error";
  } | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const feedbackTimerRef = useRef<number | null>(null);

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

  useEffect(() => {
    let active = true;
    setHasDecorated(hasDeviceDecoratedTree());

    void fetchTreeOrnaments().then((rows) => {
      if (!active || rows.length === 0) return;
      setOrnaments(rows);
    });

    const unsubscribe = subscribeToTreeOrnaments((incoming) => {
      if (!active) return;
      mergeOrnament(incoming);
    });

    return () => {
      active = false;
      unsubscribe();
      if (feedbackTimerRef.current !== null && typeof window !== "undefined") {
        window.clearTimeout(feedbackTimerRef.current);
      }
    };
  }, [mergeOrnament]);

  useEffect(() => {
    onOrnamentsCountChange?.(ornaments.length);
  }, [onOrnamentsCountChange, ornaments.length]);

  const placeOrnamentAt = useCallback(
    async (rawX: number, rawY: number) => {
      if (hasDecorated) {
        showFeedback("لقد أضفت زينتك للشجرة مسبقاً 🎄", "info");
        return;
      }
      if (isSubmitting) return;

      const coords = clampPointToTreeCanopy(rawX, rawY);
      const spec = pickRandomOrnamentSpec();
      setIsSubmitting(true);

      try {
        const saved = await insertTreeOrnament({
          x: coords.x,
          y: coords.y,
          type: spec.type,
          color: spec.color,
        });
        mergeOrnament(saved);
        markDeviceDecoratedTree(saved.id);
        setHasDecorated(true);
        showFeedback("شكراً! لقد أضفت زينتك للشجرة بنجاح", "success");
      } catch {
        showFeedback("تعذّر إضافة الزينة حالياً، يرجى المحاولة لاحقاً", "error");
      } finally {
        setIsSubmitting(false);
      }
    },
    [hasDecorated, isSubmitting, mergeOrnament, showFeedback],
  );

  const resolveSvgCoords = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } => {
      const svg = svgRef.current;
      if (!svg) {
        return pickOrnamentPointFromIndex(ornaments.length + 1);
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

      return pickOrnamentPointFromIndex(ornaments.length + 1);
    },
    [ornaments.length],
  );

  const handleCanopyClick = useCallback(
    (event: MouseEvent<SVGGElement>) => {
      event.stopPropagation();
      const { x, y } = resolveSvgCoords(event.clientX, event.clientY);
      void placeOrnamentAt(x, y);
    },
    [placeOrnamentAt, resolveSvgCoords],
  );

  const handleCanopyKeyDown = useCallback(
    (event: KeyboardEvent<SVGGElement>) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      const point = pickOrnamentPointFromIndex(ornaments.length + 1);
      void placeOrnamentAt(point.x, point.y);
    },
    [ornaments.length, placeOrnamentAt],
  );

  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <div className={`christmas-tree-wrap select-none ${className}`.trim()}>
      <div className="relative flex flex-col items-center">
        {feedback && (
          <div
            role="status"
            aria-live="polite"
            data-testid="christmas-tree-feedback"
            className={`pointer-events-none absolute -top-3 left-1/2 z-30 w-max max-w-[15rem] -translate-x-1/2 rounded-2xl border px-3 py-1.5 text-center text-[11px] font-bold shadow-lg backdrop-blur-md sm:max-w-[17rem] sm:text-xs ${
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

        <svg
          ref={svgRef}
          viewBox={`0 0 ${TREE_VIEWBOX_WIDTH} ${TREE_VIEWBOX_HEIGHT}`}
          className={`drop-shadow-[0_14px_28px_rgba(0,0,0,0.42)] ${svgClassName}`.trim()}
          fill="none"
          aria-label="شجرة الكريسماس التفاعلية لطلبة مفاتيح النجاح"
        >
          <defs>
            <radialGradient id="christmas-tree-aura" cx="50%" cy="46%" r="50%">
              <stop offset="0%" stopColor="#F8D46A" stopOpacity="0.2" />
              <stop offset="60%" stopColor="#4D9A7A" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#F8D46A" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Soft ambient halo behind tree */}
          <ellipse
            cx="110"
            cy="142"
            rx="95"
            ry="118"
            fill="url(#christmas-tree-aura)"
            className="pointer-events-none"
          />

          {/* Cozy snow bank & soft ground shadow */}
          <g className="pointer-events-none">
            <ellipse cx="110" cy="264" rx="88" ry="8" fill="#09111E" fillOpacity="0.32" />
            <ellipse cx="110" cy="261" rx="78" ry="6.5" fill="#F1F7FC" fillOpacity="0.88" />
            <ellipse cx="110" cy="260" rx="56" ry="4" fill="#FFFFFF" fillOpacity="0.92" />

            {/* Warm wooden trunk */}
            <rect x="99" y="216" width="22" height="42" rx="4" fill="#5A3724" />
            <rect x="99" y="216" width="8" height="42" rx="3" fill="#734831" fillOpacity="0.65" />
          </g>

          {/* Interactive bare layered pine canopy */}
          <g
            role="button"
            tabIndex={0}
            data-testid="christmas-tree-canopy"
            aria-label="اضغط على الشجرة لإضافة زينتك"
            aria-busy={isSubmitting}
            onClick={handleCanopyClick}
            onKeyDown={handleCanopyKeyDown}
            className={`focus:outline-none ${hasDecorated ? "cursor-default" : "cursor-pointer"}`}
          >
            {/* Tier 5 (Bottom-most pine tier) */}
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

            {/* Tier 4 */}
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

            {/* Tier 3 */}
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

            {/* Tier 2 */}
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

            {/* Tier 1 (Top pine tier) */}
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

          {/* Warm glowing star on top */}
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

          {/* Community-shared ornaments loaded from Supabase & live Realtime */}
          <g aria-hidden="true" className="pointer-events-none">
            {ornaments.map((ornament) => (
              <TreeOrnamentGlyph key={ornament.id} ornament={ornament} />
            ))}
          </g>
        </svg>

        {/* Cozy, unobtrusive Arabic hint tooltip */}
        <button
          type="button"
          data-testid="christmas-tree-hint"
          onClick={() => {
            const point = pickOrnamentPointFromIndex(ornaments.length + 1);
            void placeOrnamentAt(point.x, point.y);
          }}
          disabled={isSubmitting}
          className={`christmas-tree-hint-pulse -mt-1 inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-black/70 px-4 py-1.5 text-xs font-bold text-white shadow-md backdrop-blur-md transition hover:border-amber-300/70 hover:bg-black/85 sm:text-sm ${
            hasDecorated ? "opacity-90" : ""
          }`}
        >
          <span>
            {hasDecorated
              ? `أضفت زينتك (${ornaments.length}) 🎄`
              : "اضغط على الشجرة لإضافة زينتك 🎄"}
          </span>
        </button>
      </div>
    </div>
  );
}

/**
 * Spacious seasonal showcase section giving the community-shared interactive
 * Christmas tree ample room to stand tall and clearly display every student's ornament.
 */
export function ChristmasTreeShowcase() {
  const [count, setCount] = useState(0);

  if (!CHRISTMAS_THEME_ENABLED) return null;

  return (
    <section
      aria-labelledby="christmas-tree-showcase-heading"
      className="relative px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8"
    >
      <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] border border-emerald-900/35 bg-gradient-to-br from-[#071f1a] via-[#0c2d25] to-[#081a24] text-white shadow-glow sm:rounded-[2.5rem] dark:border-white/10">
        <ChristmasFrostCap corner="right" />
        <ChristmasHollyAccent className="pointer-events-none absolute bottom-5 right-6 z-10 hidden h-6 w-9 opacity-80 sm:block" />

        {/* Soft ambient winter night glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(38rem_24rem_at_24%_48%,rgba(248,212,106,0.12),transparent_65%),radial-gradient(34rem_22rem_at_88%_18%,rgba(77,154,122,0.14),transparent_65%)]"
        />

        <div className="relative grid items-center gap-6 px-6 py-8 sm:px-10 sm:py-10 lg:grid-cols-12 lg:gap-8 lg:px-14 lg:py-10">
          <div className="space-y-4 text-center lg:col-span-5 lg:text-right">
            <p className="text-xs font-semibold text-amber-200/90 sm:text-sm">
              مساحة تشاركية موسمية لطلبة المنصة
            </p>
            <h2
              id="christmas-tree-showcase-heading"
              className="font-display text-2xl font-black leading-snug text-white sm:text-3xl lg:text-[2.15rem]"
            >
              شجرة مفاتيح النجاح التشاركية
            </h2>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-emerald-100/85 sm:text-base lg:mx-0">
              اضغط في أي مكان على أغصان الشجرة لتعليق زينتك الخاصة من الكرات والهدايا والأجراس
              والأشرطة، وتبقى ظاهرة لجميع الطلبة بشكل فوري ومباشر.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-1 text-xs font-semibold text-amber-100/90 sm:text-sm lg:justify-start">
              <span>
                {count > 0 ? `الزينة المعلّقة حالياً: ${count}` : "الشجرة بانتظار أول زينة منك ✨"}
              </span>
              <span aria-hidden="true" className="text-white/25">
                ·
              </span>
              <span className="text-emerald-200/80">كرة · هدية · جرس · شريط</span>
            </div>
          </div>

          <div className="relative flex justify-center lg:col-span-7">
            <ChristmasTree
              onOrnamentsCountChange={setCount}
              svgClassName="h-[340px] w-auto sm:h-[420px] lg:h-[465px] xl:h-[505px]"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
