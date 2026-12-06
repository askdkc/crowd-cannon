import { BattleMusic, type MusicCue } from './BattleMusic';

// Synthesized effects and bundled music share one master gain. The context is
// created on the first user gesture; mute applies immediately.
export class Audio {
  muted = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private lastShot = 0;
  private music?: BattleMusic;

  get running(): boolean {
    return this.ctx?.state === 'running';
  }

  onStateChange?: () => void;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.ctx.onstatechange = () => this.onStateChange?.();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      this.music = new BattleMusic(this.ctx, this.master);
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null;
    }
  }

  setMusic(cue: MusicCue | null): void {
    this.music?.set(cue);
  }

  resetMusic(): void {
    this.music?.reset();
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.5, this.ctx.currentTime, 0.01);
    }
  }

  shot(now: number): void {
    // Aggregate: at most one shot sound per 90 ms.
    if (now - this.lastShot < 0.09) return;
    this.lastShot = now;
    this.blip(180 + Math.random() * 40, 0.05, 'square', 0.06);
  }

  clash(now: number): void {
    if (now - this.lastShot < 0.07) return;
    this.lastShot = now;
    this.blip(90 + Math.random() * 30, 0.06, 'sawtooth', 0.05);
  }

  pickup(): void {
    this.blip(660, 0.09, 'sine', 0.14);
    window.setTimeout(() => this.blip(990, 0.12, 'sine', 0.12), 70);
  }

  wallBreak(): void {
    this.noise(0.25, 0.2);
  }

  tankFired(): void {
    this.noise(0.19, 0.16);
    this.blip(66, 0.24, 'triangle', 0.29);
  }

  cannonLost(): void {
    this.blip(140, 0.15, 'triangle', 0.15);
  }

  fanfare(victory: boolean): void {
    const notes = victory ? [523, 659, 784] : [330, 262, 196];
    notes.forEach((f, i) => window.setTimeout(() => this.blip(f, 0.22, 'sine', 0.16), i * 160));
  }

  dispose(): void {
    this.resetMusic();
    this.music = undefined;
    void this.ctx?.close();
    this.ctx = null;
  }

  private blip(freq: number, dur: number, type: OscillatorType, gain: number): void {
    if (!this.ctx || !this.master || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(dur: number, gain: number): void {
    if (!this.ctx || !this.master || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(this.master);
    src.start(t);
  }
}