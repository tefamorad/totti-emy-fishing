// Lightweight Web Audio API sound synthesizer — zero external audio assets needed!

class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private ensureContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.14,
    endFreq?: number,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playTap() {
    this.playTone(540, 0.06, 'triangle', 0.08, 680);
  }

  playCast() {
    this.playTone(520, 0.16, 'sine', 0.11, 210);
    this.playTone(300, 0.09, 'triangle', 0.07, 150, 0.1);
  }

  playCatch(combo = 1) {
    const base = 460 + Math.min(combo, 6) * 55;
    this.playTone(base, 0.11, 'triangle', 0.14, base * 1.25);
    this.playTone(base * 1.25, 0.15, 'sine', 0.12, base * 1.5, 0.08);
  }

  playRareCatch() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, i) => {
      this.playTone(n, 0.16, 'triangle', 0.14, undefined, i * 0.07);
    });
  }

  playZap() {
    this.playTone(220, 0.18, 'sawtooth', 0.12, 90);
    this.playTone(170, 0.15, 'square', 0.08, 60, 0.08);
  }

  playFreeze() {
    this.playTone(1180, 0.12, 'sine', 0.11, 880);
    this.playTone(980, 0.2, 'triangle', 0.1, 620, 0.07);
  }

  playPowerUp() {
    this.playTone(440, 0.1, 'sine', 0.12, 660);
    this.playTone(660, 0.14, 'triangle', 0.12, 990, 0.08);
  }

  playSharkAlert() {
    // Dramatic low double-pulse warning
    this.playTone(92, 0.24, 'sawtooth', 0.16, 86, 0);
    this.playTone(104, 0.28, 'sawtooth', 0.17, 96, 0.26);
    this.playTone(92, 0.22, 'sawtooth', 0.15, 86, 0.56);
    this.playTone(112, 0.34, 'sawtooth', 0.18, 98, 0.8);
  }

  playReelTick() {
    this.playTone(640, 0.045, 'square', 0.07, 780);
  }

  playSharkWin() {
    const fanfare = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    fanfare.forEach((n, i) => {
      this.playTone(n, i === fanfare.length - 1 ? 0.45 : 0.13, 'triangle', 0.16, undefined, i * 0.085);
    });
  }

  playVictory() {
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((n, i) => {
      this.playTone(n, i === 3 ? 0.4 : 0.14, 'triangle', 0.15, undefined, i * 0.1);
    });
  }

  playBuy() {
    this.playTone(740, 0.09, 'sine', 0.13);
    this.playTone(987, 0.16, 'triangle', 0.14, undefined, 0.08);
  }

  playWheelTick() {
    this.playTone(820, 0.03, 'triangle', 0.07, 620);
  }
}

export const sound = new SoundEngine();
