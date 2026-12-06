import { balance } from '../game/balance';
import type { InputFrame } from '../game/types';

// Aggregates pointer (relative drag with capture), keyboard and pause
// requests into a single sampled input frame.
export class Input {
  targetX = 0;
  private keys = new Set<string>();
  private pointerId: number | null = null;
  private pointerStartScreenX = 0;
  private pointerStartScreenY = 0;
  private swipeConsumed = false;
  private pointerStartTargetX = 0;
  // screen px -> world X sensitivity; calibrated by GameApp on resize.
  worldPerPixel = 0.02;
  onPauseToggle: (() => void) | null = null;

  constructor(private host: HTMLElement) {
    host.addEventListener('pointerdown', this.onPointerDown);
    host.addEventListener('pointermove', this.onPointerMove);
    host.addEventListener('pointerup', this.onPointerUp);
    host.addEventListener('pointercancel', this.onPointerUp);
    host.addEventListener('lostpointercapture', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  dispose(): void {
    const host = this.host;
    host.removeEventListener('pointerdown', this.onPointerDown);
    host.removeEventListener('pointermove', this.onPointerMove);
    host.removeEventListener('pointerup', this.onPointerUp);
    host.removeEventListener('pointercancel', this.onPointerUp);
    host.removeEventListener('lostpointercapture', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }

  setTarget(x: number): void {
    this.targetX = x;
  }

  reset(): void {
    this.pointerId = null;
    this.keys.clear();
  }

  sample(): InputFrame {
    let axis: -1 | 0 | 1 = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) axis = -1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) axis = 1;
    return { targetX: this.targetX, moveAxis: axis };
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (this.pointerId !== null || e.button !== 0) return; // first pointer wins
    if ((e.target as HTMLElement).closest('button, .overlay')) return;
    this.pointerId = e.pointerId;
    this.host.setPointerCapture(e.pointerId);
    this.pointerStartScreenX = e.clientX;
    this.pointerStartScreenY = e.clientY;
    this.swipeConsumed = false;
    this.pointerStartTargetX = this.targetX;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.pointerId !== e.pointerId) return;
    const dx = e.clientX - this.pointerStartScreenX;
    if (e.pointerType !== 'touch') {
      this.targetX = this.pointerStartTargetX + dx * this.worldPerPixel;
      return;
    }
    if (this.swipeConsumed) return;
    const dy = e.clientY - this.pointerStartScreenY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < balance.input.swipeThresholdPx) return;
    this.swipeConsumed = true;
    if (Math.abs(dx) <= Math.abs(dy)) return;
    const lanes = balance.road.laneX;
    const distance = (index: number) => Math.abs(lanes[index] - this.pointerStartTargetX);
    const nearest = lanes.reduce<number>(
      (best, _, index) => (distance(index) < distance(best) ? index : best),
      0,
    );
    this.targetX = lanes[Math.max(0, Math.min(lanes.length - 1, nearest + Math.sign(dx)))];
  };

  private onPointerUp = (e: PointerEvent): void => {
    if (this.pointerId !== e.pointerId) return;
    if (e.type === 'pointerup' && e.pointerType === 'touch') this.onPointerMove(e);
    this.pointerId = null;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (document.querySelector('dialog[open]')) return;
    if (e.code === 'Escape' && !e.repeat) {
      this.onPauseToggle?.();
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD') {
      this.keys.add(e.code);
      e.preventDefault();
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private onBlur = (): void => {
    this.keys.clear();
    this.pointerId = null;
  };
}
