// Frequency sweeps and short transients keep volleys distinct from the drums.
const cues = {
  shot: [[260, 68, .105, 'triangle', .32], [1240, 320, .032, 'sawtooth', .08]],
  hit: [[760, 135, .064, 'square', .09], [165, 58, .13, 'sine', .23]],
  gate: [[520, 790, .12, 'sine', .24]],
  upgrade: [[590, 885, .18, 'triangle', .27], [885, 1180, .23, 'sine', .17, .11]],
  impact: [[125, 34, .45, 'triangle', .5], [390, 48, .18, 'sawtooth', .16]],
  bossDefeat: [
    [152, 35, .52, 'sawtooth', .32], [88, 37, .7, 'sine', .45],
    ...[[62,.12,.18],[66,.32,.16],[69,.52,.18],[74,.74,.38],[73,1.15,.18],[74,1.37,.84]]
      .flatMap(([note, delay, duration]) => [0, -12].map(octave => {
        const hz = 440 * 2 ** ((note + octave - 69) / 12);
        return [hz * .985, hz, duration, octave ? 'triangle' : 'sawtooth', octave ? .24 : .19, delay];
      })),
  ],
  victory: [
    // A rising brass call resolves into a sustained D-major chord.
    ...[[69, 0, .16], [74, .17, .18], [78, .37, .22], [81, .61, .36],
      [78, 1.02, .17], [81, 1.22, .18], [86, 1.43, 1.12]]
      .map(([note, delay, duration]) => {
        const hz = 440 * 2 ** ((note - 69) / 12);
        return [hz * .995, hz, duration, 'sawtooth', .16, delay];
      }),
    [294, 294, 1.2, 'triangle', .23, 1.43],
    [370, 370, 1.2, 'triangle', .18, 1.43],
    [440, 440, 1.2, 'triangle', .16, 1.43],
  ],
  defeat: [[220, 98, .55, 'triangle', .3]],
};

export class DesertAudio {
  ctx;
  buffer;
  loading;
  source;
  startedAt = 0;
  offset = 0;
  wanted = false;
  muted = false;
  voices = new Set();
  last = new Map();

  unlock() {
    try {
      this.ctx ??= new AudioContext();
      if (this.ctx.state !== 'running') this.ctx.resume().then(() => this.syncMusic()).catch(() => {});
      else this.syncMusic();
    } catch { /* The battle can run without an audio device. */ }
  }

  startMusic(restart = false) {
    this.wanted = !this.muted;
    if (restart) this.offset = 0;
    this.unlock();
  }

  syncMusic() {
    const ctx = this.ctx;
    if (!this.wanted || this.muted || this.source || ctx?.state !== 'running') return;
    if (!this.buffer) {
      if (!this.loading) {
        this.loading = fetch(new URL('./desert-charge.mp3', import.meta.url))
          .then(response => {
            if (!response.ok) throw Error('Score unavailable');
            return response.arrayBuffer();
          })
          .then(bytes => ctx.decodeAudioData(bytes))
          .then(buffer => { this.buffer = buffer; this.syncMusic(); })
          .catch(() => {}).finally(() => { this.loading = null; });
      }
      return;
    }
    const source = ctx.createBufferSource();
    const gain = ctx.createGain();
    gain.gain.value = .62;
    source.buffer = this.buffer;
    source.loop = true;
    source.connect(gain).connect(ctx.destination);
    source.onended = () => { source.disconnect(); gain.disconnect(); };
    this.startedAt = ctx.currentTime - this.offset;
    source.start(0, this.offset);
    this.source = source;
  }

  stopMusic() {
    this.wanted = false;
    if (this.source) {
      this.offset = (this.ctx.currentTime - this.startedAt) % this.buffer.duration;
      this.source.stop();
      this.source = null;
    }
  }

  clear() {
    this.stopMusic();
    for (const voice of this.voices) voice.stop();
    this.voices.clear();
    this.last.clear();
  }

  play(cue) {
    const ctx = this.ctx;
    if (ctx?.state !== 'running' || this.muted || (cue !== 'bossDefeat' && this.voices.size >= 24)) return;
    const now = ctx.currentTime;
    if (now - (this.last.get(cue) ?? -1) < .085) return;
    this.last.set(cue, now);
    for (const [from, to, duration, type, level, delay = 0] of cues[cue] ?? []) {
      const at = now + delay;
      const voice = ctx.createOscillator();
      const gain = ctx.createGain();
      voice.type = type;
      voice.frequency.setValueAtTime(from, at);
      voice.frequency.exponentialRampToValueAtTime(to, at + duration);
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.linearRampToValueAtTime(level, at + .004);
      gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
      voice.connect(gain).connect(ctx.destination);
      this.voices.add(voice);
      voice.onended = () => { this.voices.delete(voice); voice.disconnect(); gain.disconnect(); };
      voice.start(at);
      voice.stop(at + duration);
    }
  }
}
