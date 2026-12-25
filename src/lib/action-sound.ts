import { prefersReducedMotion } from "@/lib/smooth-scroll";

const SOUND_STORAGE_KEY = "kts_sound_enabled";
const SOUND_EVENT = "kts:sound-preference-changed";

let sharedAudioContext: AudioContext | null = null;
let noiseBufferCache: AudioBuffer | null = null;
const memoryListeners = new Set<(enabled: boolean) => void>();

export function readSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === "false" || raw === "0") return false;
    return true;
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? "true" : "false");
  } catch {
    /* Storage may be unavailable in restricted contexts. */
  }
  for (const listener of memoryListeners) {
    listener(enabled);
  }
  window.dispatchEvent(new CustomEvent<boolean>(SOUND_EVENT, { detail: enabled }));
}

export function subscribeToSoundChanges(onChange: (enabled: boolean) => void): () => void {
  memoryListeners.add(onChange);
  if (typeof window === "undefined") {
    return () => {
      memoryListeners.delete(onChange);
    };
  }

  const handleCustom = (event: Event) => {
    const detail = (event as CustomEvent<boolean>).detail;
    if (typeof detail === "boolean") onChange(detail);
  };
  const handleStorage = (event: StorageEvent) => {
    if (event.key === SOUND_STORAGE_KEY) {
      onChange(readSoundEnabled());
    }
  };

  window.addEventListener(SOUND_EVENT, handleCustom);
  window.addEventListener("storage", handleStorage);
  return () => {
    memoryListeners.delete(onChange);
    window.removeEventListener(SOUND_EVENT, handleCustom);
    window.removeEventListener("storage", handleStorage);
  };
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioContext || sharedAudioContext.state === "closed") {
    sharedAudioContext = new AudioCtx();
    noiseBufferCache = null;
  }
  if (sharedAudioContext.state === "suspended") {
    void sharedAudioContext.resume().catch(() => {});
  }
  return sharedAudioContext;
}

function getAiryNoiseBuffer(ctx: AudioContext): AudioBuffer {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = Math.max(1, Math.floor(ctx.sampleRate * 0.14));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) {
    const progress = i / length;
    const envelope = Math.sin(progress * Math.PI) * (1 - progress * 0.35);
    channel[i] = (Math.random() * 2 - 1) * envelope;
  }
  noiseBufferCache = buffer;
  return buffer;
}

/**
 * Synthesizes an ultra-short, subtle Winter crystal click + soft airy swoosh
 * via the Web Audio API (zero external audio dependencies or network lag).
 */
export function playActionClickSound(): void {
  if (!readSoundEnabled() || prefersReducedMotion()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // 1. Crisp micro-click transient
    const clickOsc = ctx.createOscillator();
    const clickGain = ctx.createGain();
    clickOsc.type = "triangle";
    clickOsc.frequency.setValueAtTime(1180, now);
    clickOsc.frequency.exponentialRampToValueAtTime(480, now + 0.026);
    clickGain.gain.setValueAtTime(0.0001, now);
    clickGain.gain.linearRampToValueAtTime(0.055, now + 0.003);
    clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    clickOsc.connect(clickGain);
    clickGain.connect(ctx.destination);
    clickOsc.start(now);
    clickOsc.stop(now + 0.036);

    // 2. Subtle harmonic winter chime shimmer
    const chimeOsc = ctx.createOscillator();
    const chimeGain = ctx.createGain();
    chimeOsc.type = "sine";
    chimeOsc.frequency.setValueAtTime(920, now + 0.004);
    chimeOsc.frequency.exponentialRampToValueAtTime(1380, now + 0.065);
    chimeGain.gain.setValueAtTime(0.0001, now + 0.004);
    chimeGain.gain.linearRampToValueAtTime(0.026, now + 0.012);
    chimeGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.082);
    chimeOsc.connect(chimeGain);
    chimeGain.connect(ctx.destination);
    chimeOsc.start(now + 0.004);
    chimeOsc.stop(now + 0.088);

    // 3. Soft airy high-band whoosh accent
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = getAiryNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1800, now);
    filter.frequency.exponentialRampToValueAtTime(3400, now + 0.055);
    filter.Q.value = 1.6;
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.022, now + 0.008);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);
    noiseSource.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noiseSource.start(now);
    noiseSource.stop(now + 0.07);
  } catch {
    /* Ignore Web Audio errors in restricted environments */
  }
}

/**
 * Paired Web Audio synthesis for card "Recoil-to-Reveal" choreography:
 * - Phase 1 (0–80ms): soft micro-click on inward title recoil
 * - Phase 2–3 (80–260ms): airy upward sweep + delicate shimmer synced with SVG trace & expand
 */
export function playRecoilRevealSound(): void {
  if (!readSoundEnabled() || prefersReducedMotion()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    // Phase 1 (0–80ms): Soft inward micro-click on recoil
    const recoilOsc = ctx.createOscillator();
    const recoilGain = ctx.createGain();
    recoilOsc.type = "triangle";
    recoilOsc.frequency.setValueAtTime(980, now);
    recoilOsc.frequency.exponentialRampToValueAtTime(420, now + 0.028);
    recoilGain.gain.setValueAtTime(0.0001, now);
    recoilGain.gain.linearRampToValueAtTime(0.048, now + 0.003);
    recoilGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);
    recoilOsc.connect(recoilGain);
    recoilGain.connect(ctx.destination);
    recoilOsc.start(now);
    recoilOsc.stop(now + 0.04);

    // Phase 2–3 (~82–220ms): Airy upward sweep paired with outward line trace & title expand
    const sweepStart = now + 0.08;
    const sweepSource = ctx.createBufferSource();
    sweepSource.buffer = getAiryNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1350, sweepStart);
    filter.frequency.exponentialRampToValueAtTime(3600, sweepStart + 0.125);
    filter.Q.value = 1.45;
    const sweepGain = ctx.createGain();
    sweepGain.gain.setValueAtTime(0.0001, sweepStart);
    sweepGain.gain.linearRampToValueAtTime(0.026, sweepStart + 0.025);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, sweepStart + 0.135);
    sweepSource.connect(filter);
    filter.connect(sweepGain);
    sweepGain.connect(ctx.destination);
    sweepSource.start(sweepStart);
    sweepSource.stop(sweepStart + 0.14);

    // Phase 3 (~130–250ms): Soft harmonic reveal shimmer
    const revealStart = now + 0.125;
    const revealOsc = ctx.createOscillator();
    const revealGain = ctx.createGain();
    revealOsc.type = "sine";
    revealOsc.frequency.setValueAtTime(880, revealStart);
    revealOsc.frequency.exponentialRampToValueAtTime(1320, revealStart + 0.095);
    revealGain.gain.setValueAtTime(0.0001, revealStart);
    revealGain.gain.linearRampToValueAtTime(0.022, revealStart + 0.016);
    revealGain.gain.exponentialRampToValueAtTime(0.0001, revealStart + 0.12);
    revealOsc.connect(revealGain);
    revealGain.connect(ctx.destination);
    revealOsc.start(revealStart);
    revealOsc.stop(revealStart + 0.125);
  } catch {
    /* Ignore Web Audio errors in restricted environments */
  }
}

export function playSoundToggleCue(nextEnabled: boolean): void {
  if (!nextEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(784, now);
    osc.frequency.exponentialRampToValueAtTime(1174.66, now + 0.055);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.095);
  } catch {
    /* Ignore Web Audio errors in restricted environments */
  }
}

export type WorkspaceTickKind = "tool" | "pin" | "export";

/**
 * Ultra-light synthesized Web Audio micro-ticks for Whiteboard & Notes actions
 * (respects header mute preference and prefers-reduced-motion).
 */
export function playWorkspaceTick(kind: WorkspaceTickKind = "tool"): void {
  if (!readSoundEnabled() || prefersReducedMotion()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;

    if (kind === "tool") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(1420, now);
      osc.frequency.exponentialRampToValueAtTime(840, now + 0.018);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.028, now + 0.002);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.028);
      return;
    }

    if (kind === "pin") {
      const freqs = [960, 1280];
      freqs.forEach((freq, idx) => {
        const start = now + idx * 0.036;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.linearRampToValueAtTime(0.026, start + 0.005);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.055);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.06);
      });
      return;
    }

    // "export": crisp ascending studio chord shimmer
    const exportFreqs = [880, 1174.66, 1567.98];
    exportFreqs.forEach((freq, idx) => {
      const start = now + idx * 0.038;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(0.025, start + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.11);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.115);
    });
  } catch {
    /* Ignore Web Audio errors in restricted environments */
  }
}

export type GateDirection = "enter" | "exit";

/**
 * Synthesizes a nostalgic, sci-fi/SpaceToon-inspired planet-gate sound on close:
 * low-mid resonant lock/seal sweep + crisp latch transient at seal completion.
 * Strictly silent when muted or prefers-reduced-motion is active.
 */
export function playGeometricGateClose(direction: GateDirection = "enter"): void {
  if (!readSoundEnabled() || prefersReducedMotion()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const isEnter = direction === "enter";

    // 1. Low-mid resonant gate sweep
    const bodyOsc = ctx.createOscillator();
    const bodySub = ctx.createOscillator();
    const bodyFilter = ctx.createBiquadFilter();
    const bodyGain = ctx.createGain();

    bodyOsc.type = "sawtooth";
    bodySub.type = "triangle";
    const startFreq = isEnter ? 220 : 196;
    const endFreq = isEnter ? 98 : 82.4;
    bodyOsc.frequency.setValueAtTime(startFreq, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(endFreq, now + 0.25);
    bodySub.frequency.setValueAtTime(startFreq * 0.5, now);
    bodySub.frequency.exponentialRampToValueAtTime(endFreq * 0.5, now + 0.25);

    bodyFilter.type = "lowpass";
    bodyFilter.Q.value = 3.2;
    bodyFilter.frequency.setValueAtTime(isEnter ? 680 : 520, now);
    bodyFilter.frequency.exponentialRampToValueAtTime(160, now + 0.26);

    bodyGain.gain.setValueAtTime(0.0001, now);
    bodyGain.gain.linearRampToValueAtTime(0.055, now + 0.032);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.29);

    bodyOsc.connect(bodyFilter);
    bodySub.connect(bodyFilter);
    bodyFilter.connect(bodyGain);
    bodyGain.connect(ctx.destination);

    bodyOsc.start(now);
    bodySub.start(now);
    bodyOsc.stop(now + 0.31);
    bodySub.stop(now + 0.31);

    // 2. Airy shutter swoosh
    const swoosh = ctx.createBufferSource();
    swoosh.buffer = getAiryNoiseBuffer(ctx);
    const swooshFilter = ctx.createBiquadFilter();
    swooshFilter.type = "bandpass";
    swooshFilter.Q.value = 1.9;
    swooshFilter.frequency.setValueAtTime(isEnter ? 1900 : 1400, now);
    swooshFilter.frequency.exponentialRampToValueAtTime(420, now + 0.23);
    const swooshGain = ctx.createGain();
    swooshGain.gain.setValueAtTime(0.0001, now);
    swooshGain.gain.linearRampToValueAtTime(0.032, now + 0.055);
    swooshGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    swoosh.connect(swooshFilter);
    swooshFilter.connect(swooshGain);
    swooshGain.connect(ctx.destination);
    swoosh.start(now);
    swoosh.stop(now + 0.28);

    // 3. Crisp metallic lock chime at seal completion
    const latchTime = now + 0.22;
    const latchOsc = ctx.createOscillator();
    const latchGain = ctx.createGain();
    latchOsc.type = "sine";
    latchOsc.frequency.setValueAtTime(isEnter ? 659.25 : 523.25, latchTime);
    latchOsc.frequency.exponentialRampToValueAtTime(isEnter ? 987.77 : 392, latchTime + 0.05);
    latchGain.gain.setValueAtTime(0.0001, latchTime);
    latchGain.gain.linearRampToValueAtTime(0.042, latchTime + 0.006);
    latchGain.gain.exponentialRampToValueAtTime(0.0001, latchTime + 0.095);

    latchOsc.connect(latchGain);
    latchGain.connect(ctx.destination);
    latchOsc.start(latchTime);
    latchOsc.stop(latchTime + 0.11);
  } catch {
    /* Ignore Web Audio errors in restricted environments */
  }
}

/**
 * Synthesizes a crisp harmonic rising shimmer when the Geometric Gate parts open:
 * ascending crystalline chord on enter, soft home-docking chord on exit.
 * Strictly silent when muted or prefers-reduced-motion is active.
 */
export function playGeometricGateOpen(direction: GateDirection = "enter"): void {
  if (!readSoundEnabled() || prefersReducedMotion()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const isEnter = direction === "enter";

    // 1. Harmonic SpaceToon planet-gate triad arpeggio
    const freqs = isEnter ? [523.25, 783.99, 1046.5, 1318.51] : [783.99, 659.25, 523.25];
    freqs.forEach((freq, idx) => {
      const start = now + idx * (isEnter ? 0.045 : 0.05);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);
      osc.frequency.exponentialRampToValueAtTime(freq * (isEnter ? 1.012 : 0.996), start + 0.22);

      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(isEnter ? 0.032 : 0.028, start + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.26);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.28);
    });

    // 2. Rising crystalline airy shimmer sweep
    const shimmer = ctx.createBufferSource();
    shimmer.buffer = getAiryNoiseBuffer(ctx);
    const shimmerFilter = ctx.createBiquadFilter();
    shimmerFilter.type = "bandpass";
    shimmerFilter.Q.value = 1.6;
    shimmerFilter.frequency.setValueAtTime(isEnter ? 1200 : 1800, now);
    shimmerFilter.frequency.exponentialRampToValueAtTime(isEnter ? 4400 : 2800, now + 0.24);
    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.0001, now);
    shimmerGain.gain.linearRampToValueAtTime(0.026, now + 0.045);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    shimmer.connect(shimmerFilter);
    shimmerFilter.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);
    shimmer.start(now);
    shimmer.stop(now + 0.28);
  } catch {
    /* Ignore Web Audio errors in restricted environments */
  }
}
