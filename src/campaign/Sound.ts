import type { Cue } from './arena';
const notes: Record<Cue, [number, number, number, OscillatorType]> = {
  shot: [195, 91, 0.055, 'triangle'],
  hit: [116, 47, 0.07, 'triangle'],
  gate: [440, 640, 0.085, 'sine'],
  upgrade: [510, 1150, 0.22, 'sine'],
  impact: [158, 31, 0.35, 'sawtooth'],
  victory: [430, 872, 0.55, 'triangle'],
};
export class Sound {
  private ctx?: AudioContext;
  private active = new Set<OscillatorNode>();
  private last = new Map<Cue, number>();
  muted = false;
  unlock() {
    try {
      this.ctx ??= new AudioContext();
      void this.ctx.resume().catch(() => {});
    } catch {
      /* Audio is optional on unsupported devices. */
    }
  }
  clear() {
    for (const osc of this.active) osc.stop();
    this.active.clear();
    this.last.clear();
  }
  play(cue: Cue) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || this.muted || this.active.size >= 12) return;
    const t = ctx.currentTime;
    if (t - (this.last.get(cue) ?? -1) < 0.09) return;
    this.last.set(cue, t);
    const [start, end, duration, type] = notes[cue],
      osc = ctx.createOscillator(),
      gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(start, t);
    osc.frequency.exponentialRampToValueAtTime(end, t + duration);
    gain.gain.setValueAtTime(cue === 'shot' ? 0.035 : 0.075, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(ctx.destination);
    this.active.add(osc);
    osc.onended = () => {
      this.active.delete(osc);
      gain.disconnect();
      osc.disconnect();
    };
    osc.start();
    osc.stop(t + duration);
  }
}
