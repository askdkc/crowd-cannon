import { laneStep, moveToLane } from '../../mob-rush-fixed/assets/lane-controls.js';

export const lanes = [-3.6, 0, 3.6];
export const bossHealth = 1800;
export const bossZ = -17;
export const playerZ = 6;
export const stepSeconds = 1 / 60;
export const laneOf = (x: number) => (x < -1.8 ? 0 : x > 1.8 ? 2 : 1);

// The boss loop has 64 beats in 22.069 seconds. Round absolute beats so
// the half-tick fractions never accumulate across a long fight.
const beatTick = (eighths: number) => Math.round((eighths * 60 * 60) / (174 * 2));
// Every visit to an edge is followed by a return to the center.
const edgePattern = [0, 2, 0, 2, 2, 0, 0, 2];

// Time in seconds, lane, formation strength (zero denotes an optional power crystal).
const waves: [number, number, number][][] = [
  [
    [0, 1, 24],
    [0, 0, 0],
    [1, 2, 32],
    [3, 0, 38],
    [5, 1, 44],
    [6, 2, 0],
    [8, 2, 46],
    [10, 0, 54],
    [11, 1, 58],
    [13, 2, 64],
  ],
  [
    [0, 2, 54],
    [0, 1, 0],
    [1, 0, 65],
    [2, 1, 62],
    [4, 2, 74],
    [5, 0, 0],
    [6, 1, 80],
    [8, 0, 86],
    [9, 2, 90],
    [10, 1, 96],
    [13, 0, 102],
    [14, 2, 112],
    [16, 1, 120],
  ],
];
export type Formation = { lane: number; z: number; hp: number; max: number; crystal: boolean };
export type Volley = { lane: number; z: number; power: number; bonus?: boolean };
export type Event = {
  kind: 'hit' | 'power' | 'hurt' | 'smash' | 'clear' | 'fire' | 'strike' | 'warning';
  x: number;
  z: number;
};
export type Storm = { danger: number[]; remaining: number; duration: number; combo?: number };

export class FrostBattle {
  section = 0;
  lives = 5;
  power = 3;
  x = 0;
  elapsed = 0;
  time = 0;
  result: 'won' | 'lost' | null = null;
  groups: Formation[] = [];
  volleys: Volley[] = [];
  events: Event[] = [];
  storm?: Storm;
  hp = bossHealth;
  weakLane = 1;
  private nextSpawn = 0;
  private nextStorm?: number;
  private beat = 4;
  private attack = 0;
  private edge = 0;
  private combo = 0;
  private checkpoint = this.save();

  get boss() {
    return this.section === waves.length;
  }
  get bossIntro() {
    return this.boss && this.attack === 0;
  }
  // Give the directional sound and gesture a short lead over the floor markings.
  get showBands() {
    return !!this.storm && (!this.boss || this.storm.duration - this.storm.remaining >= 6);
  }
  get remaining() {
    if (this.boss) return this.hp;
    const wave = waves[this.section];
    return (
      this.groups.filter((g) => !g.crystal).length +
      wave.slice(this.nextSpawn).filter(([, , n]) => n > 0).length
    );
  }
  private save() {
    return {
      section: this.section,
      lives: this.lives,
      power: this.power,
      elapsed: this.elapsed,
      x: this.x,
    };
  }
  retry() {
    const restored = new FrostBattle();
    Object.assign(restored, this.checkpoint);
    restored.checkpoint = this.checkpoint;
    return restored;
  }
  private emit(kind: Event['kind'], x = this.x, z = playerZ) {
    this.events.push({ kind, x, z });
  }
  private hurt() {
    this.emit('hurt');
    if (--this.lives === 0) this.result = 'lost';
  }
  private advance() {
    this.groups.length = this.volleys.length = 0;
    this.storm = undefined;
    this.emit('clear', 0, bossZ);
    if (this.boss) {
      this.result = 'won';
      return;
    }
    this.section++;
    this.time = this.nextSpawn = this.attack = 0;
    this.nextStorm = undefined;
    this.checkpoint = this.save();
  }
  private spawn() {
    const wave = waves[this.section];
    while (this.nextSpawn < wave.length && wave[this.nextSpawn][0] * 60 <= this.time) {
      const [, lane, strength] = wave[this.nextSpawn++];
      const hp = strength || 12;
      this.groups.push({ lane, hp, max: hp, z: -18, crystal: !strength });
    }
  }
  private shoot() {
    if (this.time % 8 === 0) {
      const lane = laneOf(this.x);
      // A volley can still be in flight when the next cue changes lanes.
      this.volleys.push({
        lane,
        z: playerZ - 1,
        power: this.power,
        bonus: this.boss && lane === this.weakLane,
      });
      this.emit('fire');
    }
    this.volleys = this.volleys.filter((v) => {
      v.z -= 34 * stepSeconds;
      const x = lanes[v.lane];
      if (this.boss) {
        if (v.z > bossZ + 1) return true;
        this.hp = Math.max(0, this.hp - v.power * (v.bonus ? 2 : 1));
        this.emit('hit', x, bossZ + 1);
        return false;
      }
      const target = this.groups.find((g) => g.lane === v.lane && g.z >= v.z && g.hp > 0);
      if (!target) return v.z > -19;
      target.hp -= v.power;
      if (target.hp <= 0 && target.crystal) {
        this.power++;
        this.emit('power', x, target.z);
      } else this.emit(target.hp <= 0 ? 'smash' : 'hit', x, target.z);
      return false;
    });
  }
  private bossStorm(): Storm {
    const current = laneOf(this.x);
    // If a cue was missed, never ask the player to cross the whole road.
    let safe = 1;
    if (this.weakLane === 1 && current === 1) safe = edgePattern[this.edge++ % edgePattern.length];
    else if (this.weakLane === 1 && this.attack > 0) safe = current;
    this.attack++;
    this.weakLane = safe;
    if (this.hp < bossHealth / 2) this.combo = (this.combo % 3) + 1;
    this.beat += this.combo ? 3 : 4;
    const duration = beatTick(this.beat) - this.time;
    return {
      danger: [0, 1, 2].filter((i) => i !== safe),
      remaining: duration,
      duration,
      combo: this.combo || undefined,
    };
  }
  private lightning() {
    if (!this.storm) {
      if (this.time < (this.nextStorm ?? (this.boss ? beatTick(this.beat) : 120))) return;
      this.storm = this.boss ? this.bossStorm() : { danger: [laneOf(this.x)], remaining: 84, duration: 84 };
      this.emit('warning');
      return;
    }
    if (--this.storm.remaining > 0) return;
    for (const lane of this.storm.danger) this.emit('strike', lanes[lane]);
    if (this.storm.danger.includes(laneOf(this.x))) this.hurt();
    // Leave one fast beat of breathing room after each three-hit phrase.
    if (this.storm.combo === 3) this.beat += 3;
    this.storm = undefined;
    this.nextStorm = this.boss ? beatTick(this.beat) + 2 : this.time + 222;
  }
  step(lane: number) {
    if (this.result) return;
    this.x = moveToLane(this.x, lanes[lane], laneStep(lanes[2], this.boss));
    this.elapsed++;
    if (!this.boss) this.spawn();
    this.shoot();
    this.time++;
    if (this.boss) {
      if (!this.hp) return this.advance();
    } else {
      for (const g of this.groups) {
        g.z += stepSeconds * (this.section === 0 ? 2.15 : 2.55);
        if (g.hp > 0 && g.z >= playerZ - 0.8 && !g.crystal) {
          this.hurt();
          if (this.result) return;
        }
      }
      this.groups = this.groups.filter((g) => g.hp > 0 && g.z < playerZ - 0.8);
      if (!this.remaining) return this.advance();
    }
    if (this.section > 0) this.lightning();
  }
}
