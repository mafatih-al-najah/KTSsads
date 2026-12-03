type WebkitWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

class KeystrokeAudioEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private listenersAttached = false;
  private lastPlayedAt = 0;

  private getAudioContextCtor(): typeof AudioContext | null {
    if (typeof window === "undefined") return null;
    const win = window as WebkitWindow;
    return window.AudioContext ?? win.webkitAudioContext ?? null;
  }

  private ensureContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    const Ctor = this.getAudioContextCtor();
    if (!Ctor) return null;
    try {
      this.ctx = new Ctor();
      return this.ctx;
    } catch {
      return null;
    }
  }

  private ensureNoiseBuffer(ctx: AudioContext): AudioBuffer | null {
    if (this.noiseBuffer && this.noiseBuffer.sampleRate === ctx.sampleRate) {
      return this.noiseBuffer;
    }
    try {
      const length = Math.max(1, Math.floor(ctx.sampleRate * 0.018));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        const decay = 1 - i / length;
        data[i] = (Math.random() * 2 - 1) * decay * decay;
      }
      this.noiseBuffer = buffer;
      return buffer;
    } catch {
      return null;
    }
  }

  unlock = (): void => {
    try {
      const ctx = this.ensureContext();
      if (!ctx) return;
      if (ctx.state === "suspended") {
        void ctx.resume().catch(() => {
          /* Ignore autoplay restriction errors. */
        });
      }
    } catch {
      /* Never surface audio errors to users. */
    }
  };

  attachAutoUnlock(): () => void {
    if (typeof window === "undefined" || this.listenersAttached) {
      return () => {};
    }
    this.listenersAttached = true;

    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "touchstart",
      "wheel",
      "scroll",
    ];

    const onInteract = () => {
      this.unlock();
      if (this.ctx?.state === "running") {
        detach();
      }
    };

    const detach = () => {
      for (const evt of events) {
        window.removeEventListener(evt, onInteract);
      }
      this.listenersAttached = false;
    };

    for (const evt of events) {
      window.addEventListener(evt, onInteract, { passive: true });
    }

    return detach;
  }

  playKeystroke(char: string): void {
    if (!char || char === "\n" || char === " ") return;
    try {
      const ctx = this.ctx;
      if (!ctx || ctx.state !== "running") return;

      const nowMs = performance.now();
      if (nowMs - this.lastPlayedAt < 24) return;
      this.lastPlayedAt = nowMs;

      const now = ctx.currentTime;
      const isPunctuation = /[،.؛:—-]/.test(char);

      // Whisper-soft filtered keycap click
      const buffer = this.ensureNoiseBuffer(ctx);
      if (buffer) {
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(
          isPunctuation ? 1120 : 1420 + (Math.random() * 240 - 120),
          now,
        );
        filter.Q.setValueAtTime(1.8, now);

        const clickGain = ctx.createGain();
        clickGain.gain.setValueAtTime(0.0001, now);
        clickGain.gain.linearRampToValueAtTime(isPunctuation ? 0.015 : 0.022, now + 0.002);
        clickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.016);

        noise.connect(filter);
        filter.connect(clickGain);
        clickGain.connect(ctx.destination);
        noise.start(now);
        noise.stop(now + 0.018);
      }

      // Subtle warm low keycap thock
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      const baseFreq = isPunctuation ? 175 : 210 + (Math.random() * 26 - 13);
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(88, now + 0.016);

      const thockGain = ctx.createGain();
      thockGain.gain.setValueAtTime(0.0001, now);
      thockGain.gain.linearRampToValueAtTime(0.014, now + 0.0015);
      thockGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.018);

      osc.connect(thockGain);
      thockGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.02);
    } catch {
      /* Ignore Web Audio synthesis errors silently. */
    }
  }
}

export const keystrokeAudio = new KeystrokeAudioEngine();
