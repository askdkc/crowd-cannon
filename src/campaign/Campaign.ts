import flightPath from './data/knockback.json';
import bosses from './data/campaign.json';
import {
  advanceTargets,
  desertTargets,
  hostile,
  makeTarget,
  skeletonGates,
  sweep,
  type Party,
  type Packet,
  type Target,
  type Feedback,
} from './arena';

export { bosses };
export const dt = 1 / 60;
export type Phase =
  'intro' | 'flight' | 'landing' | 'desert' | 'march' | 'battle' | 'death' | 'won' | 'lost';
const smooth = (r: number) => r * r * (3 - 2 * r);

const reinforcementTimes = [6, 12, 20];
const newParty = (): Party => ({ shots: 1, power: 1, gold: false });
export class Campaign {
  phase: Phase = 'intro';
  tick = 0;
  elapsed = 0;
  x = 0;
  y = 0;
  z = -292;
  anchor = -300;
  party: Party = { ...newParty(), shots: 3 };
  index = 3;
  lives = 3;
  reason = '';
  targets: Target[] = [];
  packets: Packet[] = [];
  feedback: Feedback[] = [];
  private nextSpawn = 0;
  attack: { x: number; originZ: number; age: number; hit: boolean } | null = null;
  invincible = 0;
  private nextAttack = 0;
  private shotId = 0;
  private entryX = 0;
  private marchZ = 0;
  private checkpoint?: { phase: 'desert' | 'battle'; index: number; party: Party; elapsed: number };
  constructor() {
    this.enterCombat('intro');
  }
  get time() {
    return this.tick * dt;
  }
  get combat() {
    return this.phase === 'intro' || this.phase === 'battle' || this.phase === 'desert';
  }
  get boss() {
    return this.targets.find((t) => t.kind === 'boss');
  }
  private change(phase: Phase) {
    this.phase = phase;
    this.tick = 0;
    this.packets = [];
    this.attack = null;
  }
  private enterCombat(phase: 'intro' | 'desert' | 'battle') {
    this.change(phase);
    this.lives = 3;
    this.invincible = 0;
    this.nextAttack = bosses[this.index].first;
    this.x = this.y = 0;
    this.nextSpawn = 0;
    const b = bosses[this.index];
    this.anchor = phase === 'desert' ? 0 : b.anchor;
    this.z = this.anchor + 8;
    this.targets =
      phase === 'desert'
        ? desertTargets()
        : [
            ...(this.index === 3 ? skeletonGates() : []),
            makeTarget(
              'boss',
              'boss',
              0,
              b.local,
              b.width,
              phase === 'intro' ? 1000 : b.base + b.factor * this.party.shots,
            ),
          ];
    if (phase === 'battle') this.boss!.speed = b.approach;
    if (phase !== 'intro')
      this.checkpoint = { phase, index: this.index, party: { ...this.party }, elapsed: this.elapsed };
  }
  retry() {
    const cp = this.checkpoint;
    this.feedback = [];
    this.reason = '';
    this.shotId = 0;
    this.elapsed = cp?.elapsed ?? 0;
    this.index = cp?.index ?? 3;
    this.party = cp ? { ...cp.party } : { ...newParty(), shots: 3 };
    this.enterCombat(cp?.phase ?? 'intro');
  }
  private march(index: number) {
    this.entryX = this.x;
    this.marchZ = this.z;
    this.index = index;
    this.targets = [];
    this.change('march');
  }
  private fly() {
    const i = flightPath.findIndex((k) => k[0] >= this.time);
    const [ta, xa, ya, za] = flightPath[Math.max(0, i - 1)];
    const [tb, xb, yb, zb] = flightPath[i < 0 ? flightPath.length - 1 : i];
    const r = Math.min(1, (this.time - ta) / (tb - ta || 1));
    this.x = xa + (xb - xa) * r + this.entryX * (1 - smooth(Math.min(1, this.time / 0.7)));
    this.y = ya + (yb - ya) * r;
    this.z = za + (zb - za) * r;
    const landmark = [42, 102, 153, 222, 282].indexOf(this.tick);
    if (landmark >= 0)
      this.feedback.push({
        cue: 'impact',
        x: this.x,
        z: this.z,
        color: [0xffd34a, 0xd052ff, 0x52e9ff, 0xffab4c, 0xffdc42][landmark],
      });
    if (this.tick >= 282) this.change('landing');
  }
  step(targetX = this.x) {
    if (this.phase === 'won' || this.phase === 'lost') return;
    this.tick++;
    this.elapsed += dt;
    if (this.phase === 'flight') {
      this.fly();
      return;
    }
    if (this.phase === 'landing') {
      if (this.tick >= 12) {
        this.party = newParty();
        this.enterCombat('desert');
      }
      return;
    }
    if (this.phase === 'march') {
      const r = smooth(Math.min(1, this.time / 3));
      this.x = this.entryX * (1 - r);
      this.z = this.marchZ + (bosses[this.index].anchor + 8 - this.marchZ) * r;
      if (this.tick >= 180) this.enterCombat('battle');
      return;
    }
    if (this.phase === 'death') {
      if (this.tick >= 72) {
        if (this.index === 3) {
          this.change('won');
          this.feedback.push({ cue: 'victory', x: 0, z: this.z, color: 0xffdf56 });
        } else this.march(this.index + 1);
      }
      return;
    }
    this.x += Math.max(-18 * dt, Math.min(18 * dt, Math.max(-4.9, Math.min(4.9, targetX)) - this.x));
    if ((this.tick - 1) % 12 === 0) {
      if (this.packets.length >= 1024) throw new Error('Packet budget exceeded');
      this.packets.push({
        id: ++this.shotId,
        x: this.x,
        z: 7,
        units: this.party.shots,
        power: this.party.power,
        gold: this.party.gold,
        passed: new Set(),
      });
      this.feedback.push({ cue: 'shot', x: this.x, z: this.z - 1, color: 0x80efff });
    }
    advanceTargets(this.targets, dt);
    const boss = this.boss;
    if (boss && this.phase === 'battle') boss.z = Math.min(boss.z, bosses[this.index].stop);
    for (const p of this.packets) {
      const before = this.feedback.length;
      sweep(p, p.x, p.z - (p.gold ? 24 : 16) * dt, this.targets, this.party, this.feedback);
      for (let i = before; i < this.feedback.length; i++) this.feedback[i].z += this.anchor;
    }
    this.packets = this.packets.filter((p) => p.units && p.z > -68);
    if (this.phase === 'desert') {
      const alive = this.targets.filter((t) => hostile(t) && t.hp);
      if (!alive.length) this.march(0);
      else if (alive.some((t) => t.z >= 6.8)) this.lose('敵が防衛線を突破しました');
      else if (this.time >= 90) this.lose('防衛時間が終了しました');
      else if (this.time >= reinforcementTimes[this.nextSpawn]) {
        const i = this.nextSpawn++;
        this.targets.push(makeTarget('brute' + i, 'brute', 0, -48, 4, i === 2 ? 3000 : 500, 0, 2.2));
      }
    } else if (this.boss?.hp === 0) this.change('death');
    else if (this.phase === 'intro' && this.tick >= 648) {
      this.entryX = this.x;
      this.change('flight');
      this.targets = [];
      this.feedback.push({ cue: 'impact', x: 0, z: -321, color: 0xffac35 });
    } else if (this.phase === 'battle') this.bossAttack();
  }
  private lose(reason: string) {
    this.reason = reason;
    this.change('lost');
  }
  private bossAttack() {
    const b = bosses[this.index];
    this.invincible = Math.max(0, this.invincible - dt);
    if (this.time >= this.nextAttack) {
      this.attack = { x: this.x, originZ: this.boss!.z, age: 0, hit: false };
      this.nextAttack += b.period;
    }
    const a = this.attack;
    if (a) {
      const previousAge = a.age;
      a.age += dt;
      if (previousAge < b.warn && a.age >= b.warn) {
        this.feedback.push({ cue: 'impact', x: a.x, z: this.z - 1, color: b.color });
      }
      if (
        a.age >= b.warn &&
        a.age < b.warn + b.hold &&
        !a.hit &&
        !this.invincible &&
        Math.abs(a.x - this.x) <= b.band
      ) {
        a.hit = true;
        this.lives--;
        this.invincible = 1.2;
      }
      if (a.age > b.warn + b.hold + 0.45) this.attack = null;
    }
    if (!this.lives) this.lose('砲台の耐久が尽きました');
    else if (this.time >= 120) this.lose('戦闘時間が終了しました');
  }
}
