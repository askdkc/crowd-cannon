import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Input } from '../src/app/Input';
import { balance } from '../src/game/balance';

class Surface extends EventTarget {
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
    Object.assign(new Event(type), { pointerId, pointerType, clientX: x, clientY: y, button: 0 }),
  );
}

it('moves one lane per swipe, even if a finger travels across the screen or reverses', () => {
  pointer('pointerdown', 30);
  pointer('pointermove', 80);
  expect(input.sample().targetX).toBe(center);
  pointer('pointermove', 350);
  pointer('pointerup', 10);
  expect(input.sample().targetX).toBe(center);
  pointer('pointerdown', 100);
  pointer('pointerup', 155);
  expect(input.sample().targetX).toBe(right);
  pointer('pointerdown', 100);
  pointer('pointerup', 340);
  expect(input.sample().targetX).toBe(right);
  pointer('pointerdown', 320);
  pointer('pointerup', 20);
  expect(input.sample().targetX).toBe(center);
});

it('ignores taps, vertical drags, another finger and cancelled incomplete swipes', () => {
  pointer('pointerdown', 100);
  pointer('pointermove', 108);
  pointer('pointerup', 111);
  pointer('pointerdown', 100);
  pointer('pointermove', 130, 190);
  pointer('pointerup', 149, 220);
  pointer('pointerdown', 100);
  pointer('pointerdown', 60, 100, 'touch', 2);
  pointer('pointermove', 350, 100, 'touch', 2);
  pointer('pointercancel', 330);
  pointer('pointerup', 330);
  expect(input.sample().targetX).toBe(left);
});

it('keeps mouse dragging proportional to distance', () => {
  pointer('pointerdown', 50, 100, 'mouse');
  pointer('pointermove', 82, 100, 'mouse');
  pointer('pointerup', 82, 100, 'mouse');
  expect(input.sample().targetX).toBeCloseTo(left + 32 * input.worldPerPixel);
});
