interface VoiceWaveformOrbProps {
  amplitude?: number;
  isSpeaking: boolean;
  variant?: "stage" | "idle" | "finale";
  className?: string;
}

const WAVE_BARS = [
  { id: 0, weight: 0.24, phase: 0.1 },
  { id: 1, weight: 0.38, phase: 0.4 },
  { id: 2, weight: 0.56, phase: 0.8 },
  { id: 3, weight: 0.44, phase: 0.25 },
  { id: 4, weight: 0.72, phase: 0.65 },
  { id: 5, weight: 0.86, phase: 0.95 },
  { id: 6, weight: 0.64, phase: 0.35 },
  { id: 7, weight: 0.94, phase: 0.75 },
  { id: 8, weight: 0.78, phase: 0.15 },
  { id: 9, weight: 1.0, phase: 0.55 },
  { id: 10, weight: 0.78, phase: 0.85 },
  { id: 11, weight: 0.94, phase: 0.2 },
  { id: 12, weight: 0.64, phase: 0.6 },
  { id: 13, weight: 0.86, phase: 0.9 },
  { id: 14, weight: 0.72, phase: 0.3 },
  { id: 15, weight: 0.44, phase: 0.7 },
  { id: 16, weight: 0.56, phase: 0.05 },
  { id: 17, weight: 0.38, phase: 0.5 },
  { id: 18, weight: 0.24, phase: 0.88 },
] as const;

export function VoiceWaveformOrb({
  amplitude = 0,
  isSpeaking,
  variant = "stage",
  className = "",
}: VoiceWaveformOrbProps) {
  const clampedAmp = Math.min(1, Math.max(0, amplitude));
  const boostedAmp = isSpeaking ? Math.min(1, Math.pow(clampedAmp, 0.72) * 1.08) : 0;

  const orbCoreGradient =
    variant === "finale"
      ? "radial-gradient(circle at 35% 30%, color-mix(in oklab, var(--story-accent) 45%, white 12%), color-mix(in oklab, var(--story-primary) 72%, transparent) 62%, color-mix(in oklab, var(--story-primary) 28%, transparent) 100%)"
      : "radial-gradient(circle at 38% 30%, color-mix(in oklab, var(--story-primary) 88%, white 14%), color-mix(in oklab, var(--story-primary) 64%, var(--story-accent) 26%) 64%, color-mix(in oklab, var(--story-primary) 24%, transparent) 100%)";

  const outerAuraGradient =
    "radial-gradient(circle, color-mix(in oklab, var(--story-primary) 38%, transparent) 0%, color-mix(in oklab, var(--story-accent) 20%, transparent) 52%, transparent 74%)";

  const ariaLabel = isSpeaking ? "موجة صوتية متفاعلة" : "هالة صوتية";
  const auraScale = isSpeaking ? 0.96 + boostedAmp * 0.28 : 0.95;
  const coreScale = isSpeaking ? 1 + boostedAmp * 0.075 : 1;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className={`relative flex items-center justify-center select-none ${className}`}
    >
      {/* Ambient Reactive Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full blur-2xl transition-transform duration-150"
        style={{
          background: outerAuraGradient,
          transform: `scale(${auraScale.toFixed(3)})`,
          opacity: isSpeaking ? 0.58 + boostedAmp * 0.42 : 0.55,
        }}
      />

      {/* Concentric Harmonic Rings */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute h-[86%] w-[86%] rounded-full border transition-all duration-300 ${
          isSpeaking ? "orb-speak-ring opacity-75" : "orb-breathe opacity-35"
        }`}
        style={{
          borderColor: "color-mix(in oklab, var(--story-primary) 44%, transparent)",
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute h-[100%] w-[100%] rounded-full border border-dashed transition-all duration-300 ${
          isSpeaking ? "orb-speak-ring opacity-45" : "opacity-20"
        }`}
        style={{
          animationDelay: "420ms",
          borderColor: "color-mix(in oklab, var(--story-accent) 52%, transparent)",
        }}
      />

      {/* Core Reactive Gradient Orb */}
      <div
        aria-hidden="true"
        className={`relative flex h-[72%] w-[72%] items-center justify-center overflow-hidden rounded-full border shadow-glow transition-transform duration-100 ${
          isSpeaking ? "" : "orb-breathe"
        }`}
        style={{
          background: orbCoreGradient,
          transform: isSpeaking ? `scale(${coreScale.toFixed(3)})` : undefined,
          borderColor: "color-mix(in oklab, white 30%, transparent)",
          boxShadow: isSpeaking
            ? `0 0 ${Math.round(28 + boostedAmp * 26)}px -4px color-mix(in oklab, var(--story-primary) 68%, transparent)`
            : "0 12px 30px -12px color-mix(in oklab, var(--story-primary) 45%, transparent)",
        }}
      >
        <span
          className="pointer-events-none absolute inset-x-[14%] top-[8%] h-[34%] rounded-full opacity-35 blur-[2px]"
          style={{
            background: "linear-gradient(180deg, rgba(255,255,255,0.65), transparent)",
          }}
        />

        {/* Real-Time Amplitude Soundwave Bars */}
        <div className="relative z-10 flex h-16 items-center justify-center gap-[3px] px-3 sm:gap-1">
          {WAVE_BARS.map((bar) => {
            const harmonic = 0.72 + 0.28 * Math.sin((boostedAmp * 9 + bar.phase) * Math.PI);
            const activeHeight = Math.round(9 + boostedAmp * 54 * bar.weight * harmonic);
            const restingHeight = Math.max(7, Math.round(bar.weight * 12));
            const heightPx = isSpeaking ? activeHeight : restingHeight;

            return (
              <span
                key={bar.id}
                className={`block w-[3px] rounded-full transition-[height,opacity] duration-75 sm:w-[3.5px] ${
                  isSpeaking ? "" : "wave-bar-idle"
                }`}
                style={{
                  height: `${heightPx}px`,
                  opacity: isSpeaking ? 0.72 + boostedAmp * 0.28 : 0.65,
                  background:
                    "linear-gradient(180deg, rgba(255,255,255,0.96), color-mix(in oklab, var(--story-accent) 82%, white))",
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
