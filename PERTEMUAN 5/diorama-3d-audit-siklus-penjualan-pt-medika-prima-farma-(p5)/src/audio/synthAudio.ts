// Zero-dependency procedural Web Audio synthesizer for audit diorama & game interactions

class SynthAudioEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private lastStepTime = 0;

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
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
    type: OscillatorType,
    peakGain: number,
    delay = 0,
    endFreq?: number
  ): void {
    const ac = this.ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public footstep(running: boolean): void {
    const now = performance.now();
    const interval = running ? 235 : 335;
    if (now - this.lastStepTime < interval) return;
    this.lastStepTime = now;
    this.playTone(running ? 148 : 118, 0.055, 'triangle', 0.032, 0, 82);
  }

  public jump(): void {
    this.playTone(250, 0.11, 'sine', 0.048, 0, 410);
  }

  public click(): void {
    this.playTone(420, 0.065, 'sine', 0.038, 0, 360);
  }

  public select(): void {
    this.playTone(520, 0.09, 'triangle', 0.052, 0, 760);
  }

  public proximity(): void {
    this.playTone(640, 0.1, 'sine', 0.04, 0);
    this.playTone(860, 0.14, 'sine', 0.032, 0.065);
  }

  public ajeToggle(): void {
    this.playTone(440, 0.09, 'sine', 0.048, 0);
    this.playTone(659.25, 0.14, 'sine', 0.048, 0.06);
  }

  public success(): void {
    this.playTone(523.25, 0.13, 'sine', 0.055, 0);
    this.playTone(659.25, 0.15, 'sine', 0.055, 0.085);
    this.playTone(783.99, 0.22, 'sine', 0.055, 0.17);
  }

  public error(): void {
    this.playTone(195, 0.14, 'sawtooth', 0.035, 0);
    this.playTone(150, 0.18, 'sawtooth', 0.032, 0.1);
  }

  public fanfare(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.26, 'triangle', 0.06, idx * 0.095);
    });
  }
}

export const synthAudio = new SynthAudioEngine();
