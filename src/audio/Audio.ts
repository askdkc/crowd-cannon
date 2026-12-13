import { playEffect, prepareEffect, type Effect } from '../../mob-rush-fixed/assets/sound-effects.js';
import { BattleMusic, type MusicCue } from './BattleMusic';

// Synthesized effects and bundled music share one master gain. The context is
// created on the first user gesture; mute applies immediately.
export class Audio {
  constructor(private frost = false) {}
  private effects = new Set<AudioScheduledSourceNode>();
  muted = false;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private lastShot = 0;
  private music?: BattleMusic;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state !== 'running') void this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const Ctor =
        window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
      prepareEffect(this.ctx, this.frost ? 'shatter' : 'blast');
      this.music = new BattleMusic(this.ctx, this.master, this.frost);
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
    this.stopEffects();
    this.lastShot = 0;
  }

  stopEffects(): void {
    for (const voice of this.effects) voice.stop();
    this.effects.clear();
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
    this.effect('shot');
  }

  clash(now: number): void {
    if (now - this.lastShot < 0.07) return;
    this.lastShot = now;
    this.effect('hit');
  }

  pickup(): void {
    this.effect('reward');
  }

  wallBreak(): void {
    this.effect('break');
  }

  // Each attacked lane has a distinct pitch even on a mono phone speaker.
  frostWarning(lanes: readonly number[]): void {
    for (const lane of lanes) {
      const note = [392, 587.33, 880][lane];
      const pan = (lane - 1) * 0.86;
      this.blip(note, 0.21, 'triangle', 0.24, pan);
      this.blip(note * 2, 0.085, 'sine', 0.1, pan);
    }
  }

  eclipseCue(move: 'front' | 'back' | 'left' | 'right'): void {
    if (move === 'left' || move === 'right') {
      this.blip(587, .31, 'triangle', .39, move === 'left' ? -.9 : .9);
      return;
    }
    const notes = move === 'front' ? [784, 1175] : [440, 294];
    notes.forEach((note, i) => {
      this.blip(note, .29, 'triangle', .36, 0, i * .074);
      this.blip(note * 2, .12, 'sine', .09, 0, i * .074);
    });
  }

  eclipseDelay(): void {
    // A dissonant, centered pulse. No pitch or stereo mapping to the next move.
    this.blip(147, 0.2, 'triangle', 0.39);
    this.blip(156, 0.19, 'triangle', 0.31);
    this.blip(622, 0.1, 'sine', 0.17);
  }

  eclipseRebirth(): void {
    for (const note of [73.42, 110, 155.56, 220]) {
      this.blip(note, 3, 'triangle', 0.26);
      this.blip(note * 1.016, 2.6, 'sine', 0.17);
    }
  }

  eclipseRoll(): void {
    this.blip(245, .16, 'sine', .16);
    this.blip(165, .21, 'sine', .16, 0, .066);
  }

  frostStrike(): void {
    this.blip(98, 0.13, 'triangle', 0.32);
    this.effect('hit');
  }

  tankFired(): void {
    this.effect('heavy');
  }

  tankExplosion(): void {
    this.effect(this.frost ? 'shatter' : 'blast');
  }

  cannonLost(): void {
    this.effect('loss');
  }

  fanfare(victory: boolean): void {
    const delay = this.frost && victory ? 0.83 : 0;
    const notes = victory ? [392, 494, 587, 784, 988] : [330, 262, 196];
    notes.forEach((f, i) => {
      this.blip(f, 0.58, 'sine', 0.19, 0, delay + i * 0.115);
      this.blip(f / 2, 0.71, 'triangle', 0.12, 0, delay + i * 0.115);
    });
  }

  dispose(): void {
    this.resetMusic();
    this.music = undefined;
    void this.ctx?.close();
    this.ctx = null;
  }

  private blip(freq: number, dur: number, type: OscillatorType, gain: number, pan = 0, delay = 0): void {
    if (!this.ctx || !this.master || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    if (pan && this.ctx.createStereoPanner) {
      const stereo = this.ctx.createStereoPanner();
      stereo.pan.value = pan;
      g.connect(stereo).connect(this.master);
    } else g.connect(this.master);
    this.effects.add(osc);
    osc.onended = () => this.effects.delete(osc);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private effect(name: Effect) {
    if (!this.muted) playEffect(this.ctx, this.master, name, this.effects);
  }
}
