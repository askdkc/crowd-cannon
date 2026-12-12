import { dragLanes } from '../../mob-rush-fixed/assets/lane-controls.js';
import { balance } from '../game/balance';
import type { InputFrame } from '../game/types';

// Aggregates pointer (relative drag with capture), keyboard and pause
// requests into a single sampled input frame.
export class Input {
  targetX = 0;
  private pointerId: number | null = null;
  private pointerStartScreenX = 0;
  private pointerStartTargetX = 0;
  onPauseToggle: (() => void) | null = null;

  constructor(private host: HTMLElement) {
    host.addEventListener('pointerdown', this.onPointerDown);
    host.addEventListener('pointermove', this.onPointerMove);
    host.addEventListener('pointerup', this.onPointerUp);
    host.addEventListener('pointercancel', this.onPointerUp);
    host.addEventListener('lostpointercapture', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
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
    window.removeEventListener('blur', this.onBlur);
  }

  setTarget(x: number): void {
    this.targetX = x;
  }

  reset(): void {
    if (this.pointerId !== null && this.host.hasPointerCapture(this.pointerId)) {
      this.host.releasePointerCapture(this.pointerId);
    }
    this.pointerId = null;
  }

  sample(): InputFrame {
    return { targetX: this.targetX, moveAxis: 0 };
  }

  private onPointerDown = (e: PointerEvent): void => {
    if (document.body.dataset.phase !== 'playing' || !e.isPrimary || e.button !== 0 || this.pointerId !== null) return;
    if ((e.target as HTMLElement).closest('button, .overlay')) return;
    this.pointerId = e.pointerId;
    this.host.setPointerCapture(e.pointerId);
    this.pointerStartScreenX = e.clientX;
    this.pointerStartTargetX = this.targetX;
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (this.pointerId !== e.pointerId || document.body.dataset.phase !== 'playing') return;
    this.shiftLane(this.pointerStartTargetX, dragLanes(e.clientX - this.pointerStartScreenX, this.host));
  };

  private shiftLane(from: number, direction: number) {
    const lanes = balance.road.laneX;
    const distance = (index: number) => Math.abs(lanes[index] - from);
    const nearest = lanes.reduce<number>(
      (best, _, index) => (distance(index) < distance(best) ? index : best),
      0,
    );
    this.targetX = lanes[Math.max(0, Math.min(lanes.length - 1, nearest + direction))];
  }

  private onPointerUp = (e: PointerEvent): void => {
    if (this.pointerId !== e.pointerId) return;
    if (e.type === 'pointerup') this.onPointerMove(e);
    this.pointerId = null;
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (document.querySelector('dialog[open]')) return;
    if (e.code === 'Escape' && !e.repeat) {
      this.onPauseToggle?.();
      return;
    }
    if (e.code === 'ArrowLeft' || e.code === 'ArrowRight' || e.code === 'KeyA' || e.code === 'KeyD') {
      if (document.body.dataset.phase !== 'playing') return;
      e.preventDefault();
      if (!e.repeat) this.shiftLane(this.targetX, e.code === 'ArrowLeft' || e.code === 'KeyA' ? -1 : 1);
    }
  };

  private onBlur = (): void => {
    this.reset();
  };
}
