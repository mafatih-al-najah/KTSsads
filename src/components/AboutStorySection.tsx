import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { Play, RotateCcw } from "lucide-react";
import { VoiceWaveformOrb } from "@/components/VoiceWaveformOrb";
import {
  CLIP_TRANSITION_PAUSE_MS,
  sampleClipAmplitude,
  STORY_CLIPS,
  storyAudioPlayer,
  UNIFIED_STORY_MESSAGES,
  type StoryParagraph,
} from "@/lib/story-narration";

const FINALE_TRANSITION_MS = 750;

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

function KaraokeParagraph({
  paragraph,
  currentTimeSec,
  clipCompleted,
  prefersReducedMotion,
  className = "",
}: {
  paragraph: StoryParagraph;
  currentTimeSec: number;
  clipCompleted: boolean;
  prefersReducedMotion: boolean;
  className?: string;
}) {
  const paragraphUnlocked =
    prefersReducedMotion || clipCompleted || currentTimeSec >= paragraph.startTime;

  return (
    <p
      className={`text-center text-base leading-[2] sm:text-xl sm:leading-[2] ${
        paragraphUnlocked ? "story-para-enter" : "opacity-0"
      } ${className}`}
    >
      {paragraph.words.map((word, idx) => {
        const isUnlocked =
          prefersReducedMotion || clipCompleted || currentTimeSec >= word.startTime;
        const isSpeaking =
          !clipCompleted &&
          currentTimeSec >= word.startTime &&
          currentTimeSec <= word.endTime + 0.14;

        let wordClass = "inline-block transition-colors duration-150 ";
        if (!isUnlocked) {
          wordClass += "opacity-0 pointer-events-none select-none";
        } else {
          wordClass += "story-word-unlock ";
          if (word.isMilestone) {
            wordClass += "story-milestone ";
          }
          if (isSpeaking) {
            wordClass += "story-word-active";
          } else if (word.isMilestone) {
            wordClass += "text-foreground";
          } else {
            wordClass += "text-foreground/95";
          }
        }

        return (
          <span key={`${paragraph.id}-w-${idx}`}>
            <span aria-hidden={!isUnlocked} className={wordClass}>
              {word.text}
            </span>
            {!word.noSpaceAfter && idx < paragraph.words.length - 1 ? " " : ""}
          </span>
        );
      })}
    </p>
  );
}

type StoryPhase = "idle" | "playing" | "unified";

interface AboutStorySectionProps {
  clipPauseMs?: number;
}

export function AboutStorySection({
  clipPauseMs = CLIP_TRANSITION_PAUSE_MS,
}: AboutStorySectionProps) {
  const [phase, setPhase] = useState<StoryPhase>("idle");
  const [clipIndex, setClipIndex] = useState(0);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isClipPaused, setIsClipPaused] = useState(false);
  const [isTransitioningOut, setIsTransitioningOut] = useState(false);
  const [replayEpoch, setReplayEpoch] = useState(0);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const pauseTimerRef = useRef<number | null>(null);
  const fadeTimerRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (pauseTimerRef.current !== null) {
      window.clearTimeout(pauseTimerRef.current);
      pauseTimerRef.current = null;
    }
    if (fadeTimerRef.current !== null) {
      window.clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      storyAudioPlayer.stop();
    };
  }, [clearTimers]);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setPrefersReducedMotion(mql.matches);
    sync();
    mql.addEventListener?.("change", sync);
    return () => mql.removeEventListener?.("change", sync);
  }, []);

  const currentClip = STORY_CLIPS.find((_, idx) => idx === clipIndex) ?? STORY_CLIPS[0];

  // Play active audio clip & sync word timestamps directly to audio.currentTime
  useEffect(() => {
    clearTimers();
    if (phase !== "playing") {
      storyAudioPlayer.stop();
      return;
    }

    let cancelled = false;
    setCurrentTimeSec(0);
    setIsClipPaused(false);
    setIsTransitioningOut(false);

    const stopClip = storyAudioPlayer.playClip(currentClip, {
      onTimeUpdate: (timeSec) => {
        if (cancelled) return;
        setCurrentTimeSec(timeSec);
      },
      onEnded: () => {
        if (cancelled) return;
        setCurrentTimeSec(currentClip.durationSec);
        setIsClipPaused(true);

        if (clipIndex < STORY_CLIPS.length - 1) {
          const fadeOutDelay = Math.max(0, clipPauseMs - 260);
          pauseTimerRef.current = window.setTimeout(() => {
            if (cancelled) return;
            setIsTransitioningOut(true);
            fadeTimerRef.current = window.setTimeout(() => {
              if (cancelled) return;
              setClipIndex((prev) => prev + 1);
            }, 260);
          }, fadeOutDelay);
        } else {
          pauseTimerRef.current = window.setTimeout(() => {
            if (cancelled) return;
            storyAudioPlayer.stop();
            setPhase("unified");
          }, FINALE_TRANSITION_MS);
        }
      },
    });

    return () => {
      cancelled = true;
      clearTimers();
      stopClip();
    };
  }, [clipIndex, currentClip, clipPauseMs, phase, replayEpoch, clearTimers]);

  const handleStartListening = useCallback(() => {
    clearTimers();
    storyAudioPlayer.unlockInGesture();
    setPhase("playing");
    setClipIndex(0);
    setCurrentTimeSec(0);
    setIsClipPaused(false);
    setIsTransitioningOut(false);
    setReplayEpoch((prev) => prev + 1);
  }, [clearTimers]);

  const handleReplay = useCallback(() => {
    clearTimers();
    storyAudioPlayer.unlockInGesture();
    setPhase("playing");
    setClipIndex(0);
    setCurrentTimeSec(0);
    setIsClipPaused(false);
    setIsTransitioningOut(false);
    setReplayEpoch((prev) => prev + 1);
  }, [clearTimers]);

  const isActivelySpeaking = phase === "playing" && !isClipPaused && !isTransitioningOut;
  const liveAmplitude = isActivelySpeaking ? sampleClipAmplitude(currentClip, currentTimeSec) : 0;

  const progressRatio = useMemo(() => {
    if (phase === "unified") return 1;
    if (phase === "idle") return 0;
    const totalDuration = STORY_CLIPS.reduce((sum, clip) => sum + clip.durationSec, 0);
    const completedDuration = STORY_CLIPS.slice(0, clipIndex).reduce(
      (sum, clip) => sum + clip.durationSec,
      0,
    );
    const currentProgress = Math.min(currentClip.durationSec, Math.max(0, currentTimeSec));
    const ratio = (completedDuration + currentProgress) / Math.max(1, totalDuration);
    return Math.min(1, Math.max(0.02, ratio));
  }, [phase, clipIndex, currentClip.durationSec, currentTimeSec]);

  const sectionVars = {
    "--story-primary": "var(--primary-color, var(--primary, var(--violet)))",
    "--story-accent": "var(--accent-color, var(--accent, var(--lime)))",
  } as CSSProperties;

  return (
    <section
      aria-label="من نحن"
      style={sectionVars}
      className="relative overflow-hidden py-8 md:py-12"
    >
      <div className="relative mx-auto max-w-5xl px-4">
        <div
          className="relative overflow-hidden rounded-[2rem] border border-border/80 bg-card/92 p-5 shadow-glow backdrop-blur-md transition-colors duration-300 sm:p-9 md:p-12"
          style={{
            borderColor: "color-mix(in oklab, var(--story-primary) 24%, var(--border))",
          }}
        >
          {/* Subtle Academic Grid & Dynamic Theme Glows synced to site palette */}
          <div
            aria-hidden="true"
            className="about-academic-grid pointer-events-none absolute inset-0 opacity-85"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-[80px] transition-colors duration-500"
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

          {/* Subtle Ambient Floating Particles */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <span
              className="story-particle absolute right-[12%] top-[18%] h-2.5 w-2.5 rounded-full blur-[1px]"
              style={{ background: "color-mix(in oklab, var(--story-primary) 55%, transparent)" }}
            />
            <span
              className="story-particle absolute left-[18%] top-[24%] h-2 w-2 rounded-full blur-[1px]"
              style={{
                background: "color-mix(in oklab, var(--story-accent) 65%, transparent)",
                animationDelay: "1.8s",
              }}
            />
            <span
              className="story-particle absolute bottom-[22%] right-[26%] h-3 w-3 rounded-full blur-[1.5px]"
              style={{
                background: "color-mix(in oklab, var(--story-accent) 45%, transparent)",
                animationDelay: "3.2s",
              }}
            />
          </div>

          {phase === "idle" && (
            /* Launch Stage with Calm Audio Orb & Sleek Start Button */
            <div className="story-stage-in relative flex flex-col items-center py-8 text-center sm:py-12">
              <VoiceWaveformOrb
                variant="idle"
                amplitude={0}
                isSpeaking={false}
                className="h-44 w-44 sm:h-52 sm:w-52"
              />

              <button
                type="button"
                onClick={handleStartListening}
                data-tactile="true"
                className="btn-brand mt-8 inline-flex min-h-12 shrink-0 items-center gap-2.5 whitespace-nowrap px-7 py-3.5 text-sm font-extrabold shadow-glow sm:text-base"
              >
                <Play className="h-4 w-4 fill-current" />
                <span>استمع لقصتنا</span>
              </button>
            </div>
          )}

          {phase === "playing" && (
            /* Synchronized Karaoke Voiceover Stage */
            <div className="relative py-2 sm:py-4">
              <div className="flex justify-center">
                <VoiceWaveformOrb
                  amplitude={liveAmplitude}
                  isSpeaking={isActivelySpeaking}
                  className="h-36 w-36 sm:h-44 sm:w-44"
                />
              </div>

              <div
                key={`${currentClip.id}-${replayEpoch}`}
                aria-live="polite"
                className={`story-stage-in relative mx-auto mt-6 min-h-[12rem] max-w-3xl space-y-4 rounded-2xl border bg-background/85 p-5 shadow-sm backdrop-blur-sm transition-all duration-300 sm:min-h-[11.5rem] sm:p-8 ${
                  isTransitioningOut ? "translate-y-[-6px] opacity-0 blur-[3px]" : "opacity-100"
                }`}
                style={{
                  borderColor: "color-mix(in oklab, var(--story-primary) 26%, var(--border))",
                  boxShadow:
                    "0 14px 36px -22px color-mix(in oklab, var(--story-primary) 45%, transparent)",
                }}
              >
                <KaraokeParagraph
                  paragraph={currentClip.paragraphs[0]}
                  currentTimeSec={currentTimeSec}
                  clipCompleted={isClipPaused}
                  prefersReducedMotion={prefersReducedMotion}
                />
                <KaraokeParagraph
                  paragraph={currentClip.paragraphs[1]}
                  currentTimeSec={currentTimeSec}
                  clipCompleted={isClipPaused}
                  prefersReducedMotion={prefersReducedMotion}
                  className="text-foreground/90"
                />
              </div>

              {/* Thin Cinematic Progress Bar Across All 3 Messages */}
              <div className="mt-7 pt-2">
                <div
                  role="progressbar"
                  aria-label="تقدم عرض القصة"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progressRatio * 100)}
                  className="h-[3px] w-full overflow-hidden rounded-full bg-border/60"
                >
                  <div
                    className="h-full w-full origin-right rounded-full transition-transform duration-150 ease-out"
                    style={{
                      background:
                        "linear-gradient(90deg, var(--story-accent), var(--story-primary))",
                      transform: `scaleX(${progressRatio})`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}

          {phase === "unified" && (
            /* Unified Finale View Displaying All 3 Messages Cleanly */
            <div className="story-stage-in relative py-2">
              <div className="grid gap-5 md:grid-cols-3">
                {UNIFIED_STORY_MESSAGES.map((msg, idx) => (
                  <article
                    key={msg.id}
                    className="story-para-enter flex flex-col justify-between rounded-2xl border border-border/80 bg-background/80 p-5 shadow-sm transition-colors duration-300 sm:p-6"
                    style={{
                      animationDelay: `${idx * 110}ms`,
                      borderColor: "color-mix(in oklab, var(--story-primary) 20%, var(--border))",
                    }}
                  >
                    <div className="space-y-3 text-sm leading-[1.95] text-foreground/95 sm:text-base">
                      <p>{renderTextWithMilestones(msg.paragraphs[0], msg.milestones)}</p>
                      <p className="text-foreground/85">
                        {renderTextWithMilestones(msg.paragraphs[1], msg.milestones)}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-6 flex justify-end border-t border-border/60 pt-4">
                <button
                  type="button"
                  onClick={handleReplay}
                  className="inline-flex min-h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-bold text-muted-foreground transition-colors duration-200 hover:bg-secondary/70 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:text-sm"
                >
                  <RotateCcw className="h-4 w-4" style={{ color: "var(--story-primary)" }} />
                  <span>إعادة التشغيل</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
