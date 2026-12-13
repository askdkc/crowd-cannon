import { afterEach, expect, it, vi } from 'vitest';
import { Audio } from '../src/audio/Audio';

afterEach(() => vi.unstubAllGlobals());

function captureTones() {
  const tones: number[] = [];
  const pans: number[] = [];
  class Context {
    state = 'running';
    currentTime = 0;
    destination = {};
    createGain() {
      return {
        gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect(node: unknown) {
          return node;
        },
      };
    }
    createOscillator() {
      return {
        type: '',
        frequency: { value: 0 },
        connect(node: unknown) {
          return node;
        },
        start() {
          tones.push(this.frequency.value);
        },
        stop() {},
      };
    }
    createStereoPanner() {
      return {
        pan: { value: 0 },
        connect() {
          pans.push(this.pan.value);
        },
      };
    }
  }
  vi.stubGlobal('window', { AudioContext: Context });
  vi.stubGlobal('fetch', async () => new Response(null, { status: 404 }));
  const audio = new Audio();
  audio.unlock();
  return { audio, tones, pans };
}

it('plays a centered dissonant pulse during a Stage 5 hold', () => {
  const { audio, tones, pans } = captureTones();
  audio.eclipseDelay();
  expect(tones).toEqual([147, 156, 622]);
  expect(pans).toEqual([]);
});

it('pairs every threatened lane with its own pitch and stereo position', () => {
  const { audio, tones, pans } = captureTones();
  audio.frostWarning([0, 1]);
  expect(tones).toEqual([392, 784, 587.33, 1174.66]);
  expect(pans).toEqual([-0.86, -0.86]);
  tones.length = pans.length = 0;
  audio.frostWarning([1, 2]);
  expect(tones).toEqual([587.33, 1174.66, 880, 1760]);
  expect(pans).toEqual([0.86, 0.86]);
  tones.length = pans.length = 0;
  audio.frostWarning([0, 2]);
  expect(tones).toEqual([392, 784, 880, 1760]);
  expect(pans).toEqual([-0.86, -0.86, 0.86, 0.86]);
});
