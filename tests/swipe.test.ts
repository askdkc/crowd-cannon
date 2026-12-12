import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Input } from '../src/app/Input';
import { balance } from '../src/game/balance';

class Surface extends EventTarget {
  clientWidth = 400;
  clientHeight = 800;
  closest() {
    return null;
  }
  setPointerCapture() {}
}

const [left, center, right] = balance.road.laneX;
let surface: Surface;
let input: Input;
beforeEach(() => {
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', { querySelector: () => null, body: { dataset: { phase: 'playing' } } });
  surface = new Surface();
  input = new Input(surface as unknown as HTMLElement);
  input.setTarget(left);
});
afterEach(() => {
  input.dispose();
  vi.unstubAllGlobals();
});

function pointer(type: string, x: number, y = 100, pointerType = 'touch', pointerId = 1) {
  surface.dispatchEvent(
    Object.assign(new Event(type), { pointerId, pointerType, isPrimary: pointerId === 1, clientX: x, clientY: y, button: 0 }),
  );
}

it.each(['touch', 'mouse', 'pen'])('follows Stage 3 drag distance and reversal with %s', (kind) => {
  const drag = (type: string, x: number) => pointer(type, x, 200, kind);
  drag('pointerdown', 30);
  drag('pointermove', 50);
  expect(input.sample().targetX).toBe(left);
  drag('pointermove', 51);
  expect(input.sample().targetX).toBe(center);
  drag('pointermove', 202);
  expect(input.sample().targetX).toBe(center);
  drag('pointermove', 203);
  expect(input.sample().targetX).toBe(right);
  drag('pointermove', 30);
  expect(input.sample().targetX).toBe(left);
  drag('pointerup', 350);
  expect(input.sample().targetX).toBe(right);
  drag('pointerdown', 300);
  drag('pointerup', 10);
  expect(input.sample().targetX).toBe(left);
});

it('uses the shorter screen dimension and starts from the queued lane', () => {
  surface.clientWidth = 800;
  surface.clientHeight = 400;
  pointer('pointerdown', 100);
  pointer('pointerup', 241, 360);
  expect(input.sample().targetX).toBe(right);
  pointer('pointerdown', 300);
  pointer('pointermove', 260);
  expect(input.sample().targetX).toBe(center);
  pointer('pointerup', 350);
  expect(input.sample().targetX).toBe(right);
});

it('ignores taps, vertical drags, another finger and cancelled drags', () => {
  pointer('pointerdown', 100);
  pointer('pointermove', 108);
  pointer('pointerup', 111);
  pointer('pointerdown', 100);
  pointer('pointermove', 110, 190);
  pointer('pointerup', 100, 220);
  pointer('pointerdown', 100);
  pointer('pointerdown', 60, 100, 'touch', 2);
  pointer('pointermove', 350, 100, 'touch', 2);
  pointer('pointercancel', 330);
  pointer('pointerup', 330);
  expect(input.sample().targetX).toBe(left);
});

it('queues one adjacent lane per press, independent of hold duration and release timing', () => {
  function key(code: string, repeat = false) {
    window.dispatchEvent(Object.assign(new Event('keydown'), { code, repeat }));
    window.dispatchEvent(Object.assign(new Event('keyup'), { code }));
  }
  key('ArrowRight');
  expect(input.sample()).toEqual({ targetX: center, moveAxis: 0 });
  key('ArrowRight', true);
  expect(input.sample().targetX).toBe(center);
  key('KeyD');
  key('KeyD');
  expect(input.sample().targetX).toBe(right);
  key('KeyA');
  key('ArrowLeft');
  expect(input.sample().targetX).toBe(left);
  document.body.dataset.phase = 'paused';
  key('ArrowRight');
  expect(input.sample().targetX).toBe(left);
});
