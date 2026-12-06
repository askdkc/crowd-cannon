import { afterEach, expect, it, vi } from 'vitest';
import { Audio as GameAudio } from '../src/audio/Audio';

afterEach(() => vi.unstubAllGlobals());

it('plays one loop, switches at the boss, and resumes a paused cue at its offset', async () => {
  const sources: { buffer: AudioBuffer | null; loop: boolean; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[] = [];
  class Context {
    state = 'running';
    currentTime = 0;
    destination = {};
    createGain() {
      return { gain: { value: 1, setTargetAtTime: vi.fn(), setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() }, connect: vi.fn(), disconnect: vi.fn() };
    }
    createBufferSource() {
      const source = { buffer: null, loop: false, connect: vi.fn(), disconnect: vi.fn(), start: vi.fn(), stop: vi.fn() };
      sources.push(source);
      return source;
    }
    async decodeAudioData(data: ArrayBuffer) { return { duration: data.byteLength }; }
  }
  const context = new Context();
  vi.stubGlobal('window', { AudioContext: class { constructor() { return context; } } });
  vi.stubGlobal('fetch', async (url: string) => new Response(new Uint8Array(String(url).includes('sortie') ? 32 : String(url).includes('regent') ? 24 : 28)));
  const audio = new GameAudio();
  audio.unlock();
  audio.setMusic('title');
  await vi.waitFor(() => expect(sources).toHaveLength(1));
  expect(sources[0].buffer?.duration).toBe(32);
  const title = sources.shift()!;
  audio.setMusic('battle');
  audio.setMusic('battle');
  await vi.waitFor(() => expect(sources).toHaveLength(1));
  expect(title.stop).toHaveBeenCalledOnce();
  expect(sources[0].loop).toBe(true);
  expect(sources[0].buffer?.duration).toBe(28);
  context.currentTime = 4;
  audio.setMusic('boss');
  await vi.waitFor(() => expect(sources).toHaveLength(2));
  expect(sources[0].stop).toHaveBeenCalledOnce();
  expect(sources[1].buffer?.duration).toBe(24);
  context.currentTime = 6;
  audio.setMusic(null);
  expect(sources[1].stop).toHaveBeenCalledOnce();
  context.currentTime = 20;
  audio.setMusic('boss');
  await vi.waitFor(() => expect(sources).toHaveLength(3));
  expect(sources[2].start).toHaveBeenCalledWith(20, 2);
  audio.resetMusic();
  audio.setMusic('battle');
  await vi.waitFor(() => expect(sources).toHaveLength(4));
  expect(sources[3].start).toHaveBeenCalledWith(20, 0);
});
