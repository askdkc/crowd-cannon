import battleUrl from './tracks/bridge-drive.mp3';
import bossUrl from './tracks/crimson-regent.mp3';
import titleUrl from './tracks/sortie-signal.mp3';

import aurora from './tracks/aurora.mp3';
import whiteout from './tracks/whiteout.mp3';

const cues = { title: titleUrl, battle: battleUrl, boss: bossUrl, aurora, whiteout };
export type MusicCue = keyof typeof cues;
const fadeSeconds = 0.08;
const musicLevel = 0.46;

export class BattleMusic {
  private buffers = new Map<MusicCue, Promise<AudioBuffer>>();
  private requested: MusicCue | null = null;
  private lastCue: MusicCue | null = null;
  private offset = 0;
  private voice?: { source: AudioBufferSourceNode; gain: GainNode; started: number };

  constructor(private context: AudioContext, private output: GainNode, frost = false) {
    // Decode both short loops ahead of combat so the boss entrance hits on cue.
    const preload: MusicCue[] = frost ? ['aurora', 'whiteout'] : ['battle', 'boss'];
    for (const cue of preload) void this.load(cue).catch(() => {});
  }

  set(cue: MusicCue | null): void {
    if (cue === this.requested) return;
    this.requested = cue;
    this.fadeOut();
    if (cue === null) return;
    if (cue !== this.lastCue) this.offset = 0;
    this.lastCue = cue;
    void this.start(cue);
  }

  reset(): void {
    this.set(null);
    this.lastCue = null;
    this.offset = 0;
  }

  private load(cue: MusicCue): Promise<AudioBuffer> {
    const cached = this.buffers.get(cue);
    if (cached) return cached;
    const loading = fetch(cues[cue])
      .then((response) => {
        if (!response.ok) throw new Error('Music download failed: ' + response.status);
        return response.arrayBuffer();
      })
      .then((bytes) => this.context.decodeAudioData(bytes))
      .catch((error: unknown) => {
        this.buffers.delete(cue);
        throw error;
      });
    this.buffers.set(cue, loading);
    return loading;
  }

  private async start(cue: MusicCue): Promise<void> {
    let buffer: AudioBuffer;
    try {
      buffer = await this.load(cue);
    } catch {
      // A failed download can be retried on the next deploy or resume.
      return;
    }
    if (cue !== this.requested || this.voice || this.context.state === 'closed') return;
    const time = this.context.currentTime;
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    source.buffer = buffer;
    source.loop = true;
    gain.gain.setValueAtTime(0, time);
    gain.gain.linearRampToValueAtTime(cue === 'whiteout' ? .34 : musicLevel, time + fadeSeconds);
    source.connect(gain);
    gain.connect(this.output);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
    };
    source.start(time, this.offset);
    this.voice = { source, gain, started: time };
  }

  private fadeOut(): void {
    if (!this.voice) return;
    const { source, gain, started } = this.voice;
    const time = this.context.currentTime;
    const age = time - started;
    this.offset = (this.offset + age) % source.buffer!.duration;
    gain.gain.cancelScheduledValues(time);
    gain.gain.setValueAtTime((this.lastCue === 'whiteout' ? .34 : musicLevel) * Math.min(1, age / fadeSeconds), time);
    gain.gain.linearRampToValueAtTime(0, time + fadeSeconds);
    source.stop(time + fadeSeconds);
    this.voice = undefined;
  }
}
