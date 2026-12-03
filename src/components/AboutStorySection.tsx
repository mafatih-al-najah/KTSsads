import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Palette, RotateCcw, X } from "lucide-react";
import { keystrokeAudio } from "@/lib/keystroke-audio";

export interface StoryMessage {
  id: string;
  chapterNumber: string;
  chapterLabel: string;
  paragraphs: readonly [string, string];
  milestones: readonly string[];
}

export const ABOUT_STORY_MESSAGES: readonly [StoryMessage, StoryMessage, StoryMessage] = [
  {
    id: "archive",
    chapterNumber: "01",
    chapterLabel: "البداية والمحتوى",
    paragraphs: [
      "سنة ونصف مرت واحنا شغالين، مو بس نرفع ملفات ونمشي.",
      "خلال هاي الفترة صارت عدنا أكثر من 1,000 ملزمة، وأكثر من 50 ملف لكتاب مؤشر، وفوك الـ 2,000 ملخص ومخطط حتى لا تتيه بالمادة وتختصر على نفسك هواي وقت.",
    ],
    milestones: ["1,000 ملزمة", "50 ملف", "2,000 ملخص ومخطط"],
  },
  {
    id: "courses",
    chapterNumber: "02",
    chapterLabel: "الدورات والزيارات",
    paragraphs: [
      "الشي اللي يخليني أوقف عنده هو الدورات المجانية: أكثر من 12 دورة، واستفاد منها أكثر من 10,000 طالب، ووراهن فريق يضم أكثر من 200 مصحح تعبوا وصححوا وتابعوا وياكم خطوة بخطوة.",
      "وبآخر شهرين ونصف بس، صارت أكثر من 3 ملايين زيارة—يعني الناس جانت موجودة وتعتمد على هذا المكان بجد.",
    ],
    milestones: ["12 دورة", "10,000 طالب", "200 مصحح", "3 ملايين زيارة"],
  },
  {
    id: "support",
    chapterNumber: "03",
    chapterLabel: "الشراكات والسند",
    paragraphs: [
      "أكثر من 28 تعاون ويا مدرسين وقنوات حتى نجمعلكم الأفضل، والأهم من كل الأرقام هو المتابعة والحجي والتوجيه بكل الأوقات؛ نسمع، نساعد، ونحاول نكون سند بفترات الضغط اللي تمرون بيها.",
      "شكراً لكل واحد وثق، وشارك، وكان وياي من البداية لليوم",
    ],
    milestones: ["28 تعاون"],
  },
] as const;

const THEME_TEST_SWATCHES = [
  { id: "default", name: "الأصلي", colors: ["#033030", "#4f68c8", "#d7f53c"] },
  { id: "ocean", name: "محيطي", colors: ["#06263f", "#1f6fd0", "#7fdcff"] },
  { id: "teal", name: "زمردي", colors: ["#033030", "#0f948c", "#d6fff5"] },
  { id: "indigo", name: "نيلي", colors: ["#151a3d", "#4650cf", "#c9d0ff"] },
  { id: "rose", name: "وردي", colors: ["#4a0f1e", "#d9306a", "#f5a070"] },
  { id: "amber", name: "كهرماني", colors: ["#4a2a10", "#d9821a", "#f7e04a"] },
  { id: "lavender", name: "لافندر", colors: ["#2a2440", "#7a68d0", "#e6dcff"] },
] as const;

const HOLD_DURATION_MS = 4500;
const TRANSITION_OUT_MS = 420;

function getCharDelayMs(char: string, index: number): number {
  if (char === "\n") return 320;
  if (char === "." || char === ":" || char === "—" || char === "؛") return 240;
  if (char === "،") return 150;
  if (char === " ") return 24;
  return 36 + (index % 3) * 3;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function renderTextWithMilestones(text: string, milestones: readonly string[]) {
  if (!text || milestones.length === 0) return text;
  const pattern = new RegExp(`(${milestones.map(escapeRegExp).join("|")})`, "g");
  const segments = text.split(pattern);
  const milestoneSet = new Set(milestones);

  return segments.map((segment, idx) => {
    if (!segment) return null;
    if (milestoneSet.has(segment)) {
      return (
        <span key={`${segment}-${idx}`} className="story-milestone">
          {segment}
        </span>
      );
    }
    return <span key={`txt-${idx}`}>{segment}</span>;
  });
}

function getCombinedMessageText(message: StoryMessage): string {
  return `${message.paragraphs[0]}\n${message.paragraphs[1]}`;
}

type StoryPhase = "showcase" | "unified";

interface AboutStorySectionProps {
  holdDurationMs?: number;
  showThemeTester?: boolean;
}

export function AboutStorySection({
  holdDurationMs = HOLD_DURATION_MS,
  showThemeTester = true,
}: AboutStorySectionProps) {
  const [phase, setPhase] = useState<StoryPhase>("showcase");
  const [activeIndex, setActiveIndex] = useState(0);
  const [typedCount, setTypedCount] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [isTransitioningOut, setIsTransitioningOut] = useState(false);
  const [holdProgressActive, setHoldProgressActive] = useState(false);
  const [replayEpoch, setReplayEpoch] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const [testerOpen, setTesterOpen] = useState(true);
  const [activePalette, setActivePalette] = useState("default");

  const typingTimerRef = useRef<number | null>(null);
  const holdTimerRef = useRef<number | null>(null);
  const transitionTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const clearAllTimers = useCallback(() => {
    if (typingTimerRef.current !== null) {
      window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = null;
    }
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (transitionTimerRef.current !== null) {
      window.clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  // Silent Web Audio unlock on first page interaction
  useEffect(() => {
    const detach = keystrokeAudio.attachAutoUnlock();
    return detach;
  }, []);

  // Respect prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setPrefersReducedMotion(mql.matches);
      if (mql.matches && replayEpoch === 0) {
        setPhase("unified");
      }
    };
    sync();
    mql.addEventListener?.("change", sync);
    return () => mql.removeEventListener?.("change", sync);
  }, [replayEpoch]);

  // Sync palette tester with host document dataset.palette
  useEffect(() => {
    if (typeof document === "undefined") return;
    const current = document.documentElement.dataset["palette"] || "default";
    setActivePalette(current);

    const observer = new MutationObserver(() => {
      const next = document.documentElement.dataset["palette"] || "default";
      setActivePalette(next);
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-palette"],
    });
    return () => observer.disconnect();
  }, []);

  const applyThemePalette = useCallback((paletteId: string) => {
    setActivePalette(paletteId);
    if (typeof document !== "undefined") {
      document.documentElement.dataset["palette"] = paletteId;
    }
    try {
      localStorage.setItem("palette", paletteId);
    } catch {
      /* Storage may be unavailable in restricted contexts. */
    }
  }, []);

  const currentMessage =
    ABOUT_STORY_MESSAGES.find((_, idx) => idx === activeIndex) ?? ABOUT_STORY_MESSAGES[0];
  const combinedText = useMemo(() => getCombinedMessageText(currentMessage), [currentMessage]);

  // Sequential Typewriter + Comfortable Hold + Smooth Transition Effect
  useEffect(() => {
    clearAllTimers();
    if (phase !== "showcase") return;

    if (prefersReducedMotion) {
      setTypedCount(combinedText.length);
      setIsHolding(true);
      setIsTransitioningOut(false);
      setHoldProgressActive(true);
      return;
    }

    setTypedCount(0);
    setIsHolding(false);
    setIsTransitioningOut(false);
    setHoldProgressActive(false);

    let cursor = 0;

    const stepType = () => {
      if (cursor >= combinedText.length) {
        setIsHolding(true);
        rafRef.current = window.requestAnimationFrame(() => {
          setHoldProgressActive(true);
        });
        holdTimerRef.current = window.setTimeout(() => {
          setIsTransitioningOut(true);
          transitionTimerRef.current = window.setTimeout(() => {
            if (activeIndex < ABOUT_STORY_MESSAGES.length - 1) {
              setActiveIndex((prev) => prev + 1);
            } else {
              setPhase("unified");
            }
          }, TRANSITION_OUT_MS);
        }, holdDurationMs);
        return;
      }

      const nextChar = combinedText[cursor] ?? "";
      cursor += 1;
      setTypedCount(cursor);
      keystrokeAudio.playKeystroke(nextChar);

      const delay = getCharDelayMs(nextChar, cursor);
      typingTimerRef.current = window.setTimeout(stepType, delay);
    };

    typingTimerRef.current = window.setTimeout(stepType, 260);

    return clearAllTimers;
  }, [
    activeIndex,
    combinedText,
    holdDurationMs,
    phase,
    prefersReducedMotion,
    replayEpoch,
    clearAllTimers,
  ]);

  const handleSelectStep = useCallback(
    (index: number) => {
      clearAllTimers();
      setPhase("showcase");
      setActiveIndex(index);
      setReplayEpoch((prev) => prev + 1);
    },
    [clearAllTimers],
  );

  const handleReplay = useCallback(() => {
    clearAllTimers();
    keystrokeAudio.unlock();
    setPhase("showcase");
    setActiveIndex(0);
    setTypedCount(0);
    setIsHolding(false);
    setIsTransitioningOut(false);
    setHoldProgressActive(false);
    setReplayEpoch((prev) => prev + 1);
  }, [clearAllTimers]);

  const firstPara = currentMessage.paragraphs[0];
  const visibleFirstPara = combinedText.slice(0, Math.min(typedCount, firstPara.length));
  const secondParaOffset = firstPara.length + 1;
  const visibleSecondPara =
    typedCount > secondParaOffset ? combinedText.slice(secondParaOffset, typedCount) : "";
  const isTypingFirstPara = typedCount <= firstPara.length;
  const isTypingSecondPara = typedCount > secondParaOffset && typedCount < combinedText.length;

  const sectionVars = {
    "--story-primary": "var(--primary-color, var(--primary, var(--violet)))",
    "--story-accent": "var(--accent-color, var(--accent, var(--lime)))",
  } as CSSProperties;

  return (
    <section
      aria-labelledby="about-story-heading"
      style={sectionVars}
      className="relative overflow-hidden py-10 md:py-14"
    >
      <div className="relative mx-auto max-w-5xl px-4">
        <div
          className="relative overflow-hidden rounded-[2rem] border border-border/80 bg-card/92 p-6 shadow-glow backdrop-blur-md transition-colors duration-300 sm:p-10 md:p-14"
          style={{
            borderColor: "color-mix(in oklab, var(--story-primary) 22%, var(--border))",
          }}
        >
          {/* Educational & Academic Visual Identity Layers */}
          <div
            aria-hidden="true"
            className="about-academic-grid pointer-events-none absolute inset-0 opacity-85"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-[78px] transition-colors duration-500"
            style={{
              background: "color-mix(in oklab, var(--story-primary) 24%, transparent)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full blur-[84px] transition-colors duration-500"
            style={{
              background: "color-mix(in oklab, var(--story-accent) 26%, transparent)",
            }}
          />

          {/* Minimalist Bookmark Ribbon Accent */}
          <svg
            aria-hidden="true"
            viewBox="0 0 36 56"
            className="pointer-events-none absolute left-6 top-0 h-12 w-8 sm:left-10 sm:h-14 sm:w-9"
          >
            <path
              d="M2 0H34V52L18 41L2 52V0Z"
              style={{
                fill: "color-mix(in oklab, var(--story-primary) 16%, transparent)",
                stroke: "color-mix(in oklab, var(--story-primary) 42%, transparent)",
              }}
              strokeWidth="1.25"
            />
            <path
              d="M10 14H26"
              style={{ stroke: "var(--story-accent)" }}
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>

          {/* Editorial Header */}
          <header className="relative border-b border-border/70 pb-6">
            <p className="text-xs font-semibold text-muted-foreground sm:text-sm">
              من نحن
              <span aria-hidden="true" className="mx-2 text-border">
                ·
              </span>
              رحلتنا التعليمية
              <span aria-hidden="true" className="mx-2 text-border">
                ·
              </span>
              سنة ونصف من العمل المستمر
            </p>
            <h2
              id="about-story-heading"
              className="mt-3 max-w-2xl font-display text-[clamp(1.65rem,3.2vw,2.5rem)] font-black leading-[1.25] text-balance text-foreground"
            >
              قصة بناء مساحة دراسية{" "}
              <span
                className="transition-colors duration-300"
                style={{ color: "var(--story-primary)" }}
              >
                يعتمد عليها الطالب
              </span>
            </h2>
          </header>

          {/* Phase 1: Sequential Typewriter Showcase */}
          {phase === "showcase" ? (
            <div className="relative pt-7 sm:pt-9">
              {/* Quiet Chapter Navigation Steps */}
              <nav
                aria-label="فصول القصة"
                className="flex flex-wrap items-center gap-x-6 gap-y-2 border-b border-border/60 pb-4"
              >
                {ABOUT_STORY_MESSAGES.map((msg, idx) => {
                  const isActive = idx === activeIndex;
                  const isDone = idx < activeIndex;
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => handleSelectStep(idx)}
                      aria-current={isActive ? "step" : undefined}
                      className={`group relative whitespace-nowrap shrink-0 pb-2 text-xs font-bold transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-sm ${
                        isActive
                          ? "text-foreground"
                          : isDone
                            ? "text-muted-foreground hover:text-foreground"
                            : "text-muted-foreground/60 hover:text-muted-foreground"
                      }`}
                    >
                      <span
                        className="me-1.5 font-mono tabular-nums transition-colors duration-200"
                        style={{
                          color: isActive ? "var(--story-primary)" : undefined,
                        }}
                      >
                        {msg.chapterNumber}.
                      </span>
                      <span>{msg.chapterLabel}</span>
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-[2px] rounded-full transition-transform duration-300"
                        style={{
                          background: "var(--story-primary)",
                          transform: isActive ? "scaleX(1)" : "scaleX(0)",
                          transformOrigin: "right center",
                        }}
                      />
                    </button>
                  );
                })}
              </nav>

              {/* Active Message Stage */}
              <div
                key={`${currentMessage.id}-${replayEpoch}`}
                aria-live="polite"
                className={`story-stage-in mt-7 min-h-[15.5rem] max-w-3xl transition-all duration-400 sm:min-h-[13.5rem] ${
                  isTransitioningOut ? "translate-y-[-8px] opacity-0 blur-[3px]" : "opacity-100"
                }`}
              >
                <div className="space-y-5 text-lg leading-[1.9] text-foreground sm:text-xl md:text-[1.35rem] md:leading-[1.95]">
                  {visibleFirstPara.length > 0 && (
                    <p className="story-para-enter">
                      {renderTextWithMilestones(visibleFirstPara, currentMessage.milestones)}
                      {(isTypingFirstPara || (isHolding && !visibleSecondPara)) && (
                        <span aria-hidden="true" className="story-caret" />
                      )}
                    </p>
                  )}

                  {visibleSecondPara.length > 0 && (
                    <p className="story-para-enter text-foreground/90">
                      {renderTextWithMilestones(visibleSecondPara, currentMessage.milestones)}
                      {(isTypingSecondPara || isHolding) && (
                        <span aria-hidden="true" className="story-caret" />
                      )}
                    </p>
                  )}
                </div>
              </div>

              {/* Subtle Hold Progress Line (adapts to theme color) */}
              <div className="mt-8 border-t border-border/60 pt-4">
                <div className="h-[2px] w-full overflow-hidden rounded-full bg-border/50">
                  <div
                    aria-hidden="true"
                    className="h-full w-full origin-right rounded-full"
                    style={{
                      background:
                        "linear-gradient(90deg, var(--story-accent), var(--story-primary))",
                      transform: isHolding && holdProgressActive ? "scaleX(1)" : "scaleX(0)",
                      transition:
                        isHolding && holdProgressActive
                          ? `transform ${holdDurationMs}ms linear`
                          : "none",
                    }}
                  />
                </div>
              </div>
            </div>
          ) : (
            /* Phase 2: Clean Unified Finale View */
            <div className="story-stage-in relative pt-4">
              <div className="divide-y divide-border/70">
                {ABOUT_STORY_MESSAGES.map((msg, idx) => (
                  <article
                    key={msg.id}
                    className="story-para-enter flex flex-col gap-3 py-7 first:pt-6 last:pb-4 md:flex-row md:gap-10"
                    style={{ animationDelay: `${idx * 110}ms` }}
                  >
                    <div className="flex shrink-0 items-baseline gap-2.5 md:w-44 md:flex-col md:gap-1">
                      <span
                        className="font-mono text-sm font-bold tabular-nums transition-colors duration-300"
                        style={{ color: "var(--story-primary)" }}
                      >
                        {msg.chapterNumber}
                      </span>
                      <h3 className="font-display text-sm font-bold text-muted-foreground sm:text-base">
                        {msg.chapterLabel}
                      </h3>
                    </div>

                    <div className="min-w-0 flex-1 space-y-3.5 text-base leading-[1.9] text-foreground sm:text-lg">
                      <p>{renderTextWithMilestones(msg.paragraphs[0], msg.milestones)}</p>
                      <p className="text-foreground/90">
                        {renderTextWithMilestones(msg.paragraphs[1], msg.milestones)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              {/* Minimal Corner Replay Control Only (No Sound/Mute Button) */}
              <div className="mt-4 flex justify-end border-t border-border/60 pt-4">
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold text-muted-foreground transition-colors duration-200 hover:bg-secondary/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-sm"
                >
                  <RotateCcw className="h-3.5 w-3.5" style={{ color: "var(--story-primary)" }} />
                  <span>إعادة العرض</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Temporary Floating Color-Swatch Tester for Theme Preview */}
      {showThemeTester && (
        <aside
          aria-label="تجربة ألوان الثيم"
          className="fixed bottom-3 left-3 z-40 sm:bottom-5 sm:left-5"
        >
          {testerOpen ? (
            <div className="flex items-center gap-2 rounded-full border border-border/80 bg-card/95 px-3 py-1.5 text-card-foreground shadow-glow backdrop-blur-xl">
              <span className="hidden items-center gap-1.5 whitespace-nowrap text-xs font-bold text-muted-foreground sm:inline-flex">
                <Palette className="h-3.5 w-3.5 text-primary" />
                لون الثيم
              </span>
              <div className="flex items-center gap-1.5" role="group" aria-label="اختيار لون الثيم">
                {THEME_TEST_SWATCHES.map((swatch) => {
                  const selected = activePalette === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      title={swatch.name}
                      aria-label={`ثيم ${swatch.name}`}
                      aria-pressed={selected}
                      onClick={() => applyThemePalette(swatch.id)}
                      className={`h-6 w-6 shrink-0 rounded-full transition-transform duration-150 hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        selected
                          ? "ring-2 ring-primary ring-offset-2 ring-offset-card scale-105"
                          : "ring-1 ring-black/15"
                      }`}
                      style={{
                        background: `linear-gradient(135deg, ${swatch.colors[0]}, ${swatch.colors[1]}, ${swatch.colors[2]})`,
                      }}
                    />
                  );
                })}
              </div>
              <button
                type="button"
                onClick={() => setTesterOpen(false)}
                aria-label="إخفاء شريط تجربة الألوان"
                title="إخفاء"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setTesterOpen(true)}
              aria-label="فتح شريط تجربة الألوان"
              title="تجربة ألوان الثيم"
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full border border-border/80 bg-card/95 px-3.5 text-xs font-bold text-foreground shadow-glow backdrop-blur-xl transition-transform hover:scale-105"
            >
              <Palette className="h-3.5 w-3.5 text-primary" />
              <span>الألوان</span>
            </button>
          )}
        </aside>
      )}
    </section>
  );
}
