import { laneStep, moveToLane } from '../../mob-rush-fixed/assets/lane-controls.js';

export type Roll = 'front' | 'back';
export type Move = Roll | 'left' | 'right';
export const maxHealth = 360,
  maxLives = 5,
  rollTicks = 36,
  flightTicks = 15;
export const spacing = 3.35,
  playerZ = 4,
  bossZ = -10;
export const laneAt = (x: number) => Math.round(x / spacing) + 1;
export const laneX = (lane: number) => (lane - 1) * spacing;

export function swipe(dx: number, dy: number): Move | undefined {
  if (Math.max(Math.abs(dx), Math.abs(dy)) <= 20) return;
  if (Math.abs(dy) > Math.abs(dx)) return dy < 0 ? 'front' : 'back';
  return dx < 0 ? 'left' : 'right';
}

export type Attack = {
  move: Move;
  safe?: number;
  windup: number;
  delayTicks?: number;
  travel: number;
  remaining: number;
  index: number;
  count: number;
};
export type Shot = { hero: number; x: number; age: number };
type Event = 'shot' | 'hit' | 'roll' | 'delay' | 'cue' | 'dodge' | 'hurt' | 'transform' | 'won' | 'lost';

export class EclipseBattle {
  hp = maxHealth;
  lives = maxLives;
  elapsed = 0;
  form: 1 | 2 | 3;
  transform = 0;
  dodges = 0;
  x = 0;
  lane = 1;
  roll?: { direction: Roll; age: number };
  attack?: Attack;
  lastStrike?: { attack: Attack; dodged: boolean; time: number };
  result: 'won' | 'lost' | null = null;
  shots: Shot[] = [];
  events: Event[] = [];
  private held = 0;
  private rest = 40;
  private chain = 0;
  private count = 1;
  constructor(
    private random = Math.random,
    stage: 4 | 5 = 4,
  ) {
    this.form = stage === 5 ? 3 : 1;
  }

  get released() {
    return !!this.attack && this.attack.remaining <= this.attack.travel;
  }
  move(action: Move) {
    if (this.result || this.transform || this.roll) return;
    if (action === 'front' || action === 'back') {
      this.roll = { direction: action, age: 0 };
      this.events.push('roll');
    } else this.lane = Math.min(2, Math.max(0, this.lane + (action === 'left' ? -1 : 1)));
  }
  private between(min: number, max: number) {
    return min + Math.floor(this.random() * (max - min + 1));
  }
  private prepare() {
    const chained = this.form >= 2;
    if (!this.chain) this.count = chained ? this.between(2, 3) : 1;
    // Draw each strike independently, including repeats within a chain.
    const choice = this.random();
    const current = laneAt(this.x);
    const safe = choice < 0.8 ? undefined : current === 1 ? this.between(0, 1) * 2 : 1;
    const move = safe === undefined ? (choice < 0.4 ? 'front' : 'back') : safe < current ? 'left' : 'right';
    const windup = this.chain ? this.between(10, 32) : this.between(20, chained ? 55 : 70);
    const travel = chained ? this.between(28, 32) : this.between(32, 36);
    this.held = 0;
    this.attack = {
      move,
      safe,
      windup,
      travel,
      // Never round the 1.88 s limit up past the last whole 60 Hz tick.
      delayTicks: this.form === 3 && this.random() >= 0.5 ? this.between(9, Math.floor(1.88 * 60)) : 0,
      remaining: windup + travel,
      index: ++this.chain,
      count: this.count,
    };
  }
  private strike(attack: Attack) {
    const dodged =
      attack.safe !== undefined
        ? laneAt(this.x) === attack.safe
        : this.roll?.direction === attack.move && this.roll.age >= 3 && this.roll.age <= 27;
    this.lastStrike = { attack, dodged, time: this.elapsed };
    this.attack = undefined;
    if (dodged) {
      this.dodges++;
      this.events.push('dodge');
    } else {
      this.events.push('hurt');
      if (!--this.lives) {
        this.result = 'lost';
        this.events.push('lost');
      }
    }
    if (this.chain === this.count) this.chain = 0;
    this.rest = this.chain ? this.between(5, 13) : this.between(23, 48);
  }
  private advanceAttack(attack: Attack) {
    // Freeze only the cast at the end of the windup. Each strike draws its own hold.
    if (attack.remaining === attack.travel + 1 && this.held < (attack.delayTicks ?? 0)) {
      if (this.held % 12 === 0) this.events.push('delay');
      this.held++;
      return;
    }
    attack.remaining--;
    if (attack.remaining === attack.travel && this.form !== 3) this.events.push('cue');
    if (!attack.remaining) this.strike(attack);
  }
  private shoot() {
    if (!this.roll && this.elapsed % 5 === 0) {
      this.shots.push({ hero: (this.elapsed / 5) % 2, x: this.x, age: 0 });
      this.events.push('shot');
    }
    for (const shot of this.shots) shot.age++;
    if (this.shots[0]?.age === flightTicks) {
      this.shots.shift();
      this.hp--;
      this.events.push('hit');
    }
  }
  step() {
    if (this.result) return;
    this.elapsed++;
    if (this.transform) {
      this.transform--;
      return;
    }
    if (this.roll && ++this.roll.age >= rollTicks) this.roll = undefined;
    this.x = moveToLane(this.x, laneX(this.lane), laneStep(spacing, true));
    this.shoot();
    // Clear all pending damage on the lethal shot and on the form change.
    if (!this.hp || (this.form === 1 && this.hp <= maxHealth / 2)) {
      this.attack = this.roll = this.lastStrike = undefined;
      this.shots.length = this.chain = 0;
      if (!this.hp) {
        this.result = 'won';
        this.events.push('won');
      } else {
        this.form = 2;
        this.transform = 90;
        this.rest = 12;
        this.events.push('transform');
      }
      return;
    }
    if (!this.attack) {
      if (--this.rest <= 0) this.prepare();
    } else this.advanceAttack(this.attack);
  }
}
