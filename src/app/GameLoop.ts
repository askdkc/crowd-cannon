import { balance } from '../game/balance';
import type { GamePhase } from '../game/types';
import type { Simulation } from '../game/Simulation';
import type { Input } from './Input';

const STEP = 1 / balance.simulationHz;
const MAX_STEPS_PER_FRAME = 5;

export interface LoopHooks {
  onRender: (alpha: number, playerX: number, lean: number) => void;
  onPhaseChanged: () => void;
}

// Fixed-timestep simulation with interpolated rendering. Background tabs
// cannot fast-forward: dt is clamped and the accumulator is bounded.
export class GameLoop {
  private accumulator = 0;
  private last = 0;
  private lean = 0;
  private raf = 0;
  private running = false;
  private phaseBeforeHidden: string | null = null;

  constructor(
    private simulation: Simulation,
    private input: Input,
    private hooks: LoopHooks,
  ) {}

  start(): void {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    document.addEventListener('visibilitychange', this.onVisibility);
    const frame = (now: number): void => {
      if (!this.running) return;
      const dt = Math.min((now - this.last) / 1000, 0.1);
      this.last = now;
      if (!document.hidden && (this.simulation.phase === 'playing' || this.simulation.phase === 'destroying')) {
        this.accumulator += dt;
        let steps = 0;
        while (this.accumulator >= STEP && steps < MAX_STEPS_PER_FRAME) {
          const before: GamePhase = this.simulation.phase;
          const frameInput = this.input.sample();
          const previousX = this.simulation.playerX;
          this.simulation.step(STEP, frameInput);
          const speed = (this.simulation.playerX - previousX) / (STEP * balance.input.maxSpeed);
          this.lean += (Math.max(-1, Math.min(1, speed)) - this.lean) * 0.26;
          this.input.setTarget(this.simulation.playerTargetX);
          this.accumulator -= STEP;
          steps++;
          if (before !== this.simulation.phase) {
            this.accumulator = 0;
            this.hooks.onPhaseChanged();
            break;
          }
        }
        if (steps === MAX_STEPS_PER_FRAME && this.accumulator >= STEP) {
          // Overload: slow game time instead of unbounded backlog.
          this.accumulator %= STEP;
        }
      } else {
        this.accumulator = 0;
      }
      // Troops interpolate, but player input is visible on the current tick.
      this.hooks.onRender(this.accumulator / STEP, this.simulation.playerX, this.lean);
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  resetClock(): void {
    this.lean = 0;
    this.last = performance.now();
    this.accumulator = 0;
  }

  private onVisibility = (): void => {
    if (document.hidden) {
      this.phaseBeforeHidden = this.simulation.phase;
      if (this.simulation.phase === 'playing') {
        this.simulation.pause();
        this.hooks.onPhaseChanged();
      }
    } else if (this.phaseBeforeHidden === 'playing') {
      this.phaseBeforeHidden = null;
      this.resetClock(); // do not advance time while hidden
    }
  };
}
