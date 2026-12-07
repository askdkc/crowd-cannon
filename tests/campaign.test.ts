import { expect, it } from 'vitest';
import { Campaign, bosses } from '../src/campaign/Campaign';
import { advanceTargets, desertTargets, makeTarget, sweep, type Packet } from '../src/campaign/arena';

const basic = () => ({ shots: 1, power: 1, gold: false });
const packet = (units = 1): Packet => ({
  x: 0,
  z: 8,
  units,
  power: 1,
  gold: false,
  id: 0,
  passed: new Set(),
});
it('sweeps ordered gates once and multiplies surviving units only', () => {
  const gates = desertTargets()
    .filter((t) => t.kind === 'gate')
    .reverse();
  const p = packet();
  sweep(p, 0, -40, gates, basic(), []);
  expect(p.units).toBe(1200);
  p.z = 8;
  sweep(p, 0, -40, gates, basic(), []);
  expect(p.units).toBe(1200);
  const q = packet(10);
  sweep(q, 0, -10, [...gates, makeTarget('guard', 'crowd', 0, 0, 3, 7)], basic(), []);
  expect(q.units).toBe(9);
});
it('absorbs a whole packet on a pedestal and grants each pickup once', () => {
  const t = desertTargets(),
    party = basic(),
    p = packet(100);
  p.x = -4;
  sweep(p, -4, -40, t, party, []);
  expect(p.units).toBe(0);
  expect(party.shots).toBe(2);
  for (let i = 0; i < 10; i++) {
    const q = packet(100);
    q.x = -4;
    sweep(q, -4, -40, t, party, []);
  }
  expect(party.shots).toBe(10);
});
it('resolves a moving enemy crossing and gate destruction before multiplication', () => {
  const t = makeTarget('walker', 'brute', 0, -10, 3, 10, 0, 15),
    gate = makeTarget('m', 'gate', 0, -8, 3, 1, 4);
  advanceTargets([t, gate], 1);
  expect(gate.hp).toBe(0);
  const p = packet();
  p.z = 0;
  sweep(p, 0, -3, [t, gate], basic(), []);
  expect(t.hp).toBe(9);
});
function desert() {
  const s = new Campaign();
  for (let i = 0; i < 648; i++) s.step(4.9);
  expect(s.phase).toBe('flight');
  expect(s.x).toBe(4.9);
  expect(s.z).toBe(-292);
  for (let i = 0; i < 294; i++) s.step();
  expect(s.phase).toBe('desert');
  expect(s.party).toEqual(basic());
  return s;
}
it('loses the desert defense without input and retries from landing', () => {
  const s = desert();
  for (let i = 0; i < 5500 && s.phase === 'desert'; i++) s.step(0);
  expect(s.phase).toBe('lost');
  s.retry();
  expect(s.phase).toBe('desert');
  expect(s.time).toBe(0);
});
it('returns past all four landmarks with the upgraded party and wins after the death clip', () => {
  const s = desert(),
    visits: number[] = [];
  for (let i = 0; i < 60 * 500 && s.phase !== 'lost' && s.phase !== 'won'; i++) {
    let x = 0;
    if (s.phase === 'desert') x = s.time < 7 ? -4 : s.time < 10 ? 4 : 0;
    if (s.phase === 'battle') {
      if (s.tick === 0) {
        visits.push(s.index);
        expect(s.party).toEqual({ shots: 10, power: 1, gold: true });
        expect(s.boss?.hp).toBe(bosses[s.index].base + bosses[s.index].factor * 10);
      }
      x = s.index === 3 ? 3.5 : 0;
      if (s.attack && s.attack.age < bosses[s.index].warn + bosses[s.index].hold) x = s.attack.x > 0 ? -3.5 : 3.5;
    }
    s.step(x);
    s.feedback.length = 0;
  }
  expect(visits).toEqual([0, 1, 2, 3]);
  expect(s.phase).toBe('won');
});

it('keeps an attack fixed, consumes a single life, and retries the entry snapshot after defeat', () => {
  const s = desert();
  while (s.phase === 'desert') s.step(s.time < 7 ? -4 : s.time < 10 ? 4 : 0);
  while (s.phase === 'march') s.step();
  expect(s.phase).toBe('battle');
  const party = { ...s.party },
    hp = s.boss!.max;
  while (!s.attack && s.phase === 'battle') s.step(4.9);
  expect(s.attack!.x).toBe(4.9);
  while (s.attack) s.step(-4.9);
  expect(s.lives).toBe(3);
  while (s.lives === 3 && s.phase === 'battle') s.step(4.9);
  expect(s.lives).toBe(2);
  while (s.phase === 'battle') s.step(4.9);
  expect(s.phase).toBe('lost');
  s.retry();
  expect(s.phase).toBe('battle');
  expect(s.boss!.hp).toBe(hp);
  expect(s.party).toEqual(party);
  expect(s.lives).toBe(3);
  expect(s.packets).toHaveLength(0);
  expect(s.attack).toBeNull();
});
it('adds 99 to a single skeleton packet without changing subsequent volleys', () => {
  const s = new Campaign(),
    p = packet();
  p.x = -3.5;
  sweep(p, -3.5, -15, s.targets, s.party, []);
  expect(p.units).toBe(100);
  expect(s.party.shots).toBe(3);
  const q = packet();
  q.x = -3.5;
  sweep(q, -3.5, -15, s.targets, s.party, []);
  expect(q.units).toBe(1);
});
it('restarts the introduction during flight and gives death priority over the forced impact', () => {
  const s = new Campaign();
  for (let i = 0; i < 670; i++) s.step(-4.9);
  expect(s.phase).toBe('flight');
  s.retry();
  expect(s.phase).toBe('intro');
  expect(s.boss!.hp).toBe(1000);
  for (let i = 0; i < 647; i++) s.step();
  s.boss!.hp = 1;
  const p = packet();
  p.z = s.boss!.z + 0.1;
  s.packets.push(p);
  s.step();
  expect(s.phase).toBe('death');
  for (let i = 0; i < 71; i++) s.step();
  expect(s.phase).toBe('death');
  s.step();
  expect(s.phase).toBe('won');
});

it('retains the fired weapon and caps +99 collection without altering a previous packet', () => {
  const party = basic(),
    t = desertTargets();
  const old = packet();
  for (const target of ['silver', 'gold', 'gold0']) {
    const p = packet(1000);
    p.x = 4;
    const dest = t.find((o) => o.id === target)!;
    sweep(p, 4, dest.z, t, party, []);
    expect(dest.hp).toBe(0);
    expect(p.units).toBe(0);
  }
  expect(party).toEqual({ shots: 100, power: 2, gold: true });
  expect(old.gold).toBe(false);
  expect(old.power).toBe(1);
  party.shots = 9950;
  const p = packet();
  p.x = 4;
  sweep(p, 4, -60, t, party, []);
  expect(party.shots).toBe(9999);
});
it('uses the interpolated horizontal position at a crossed gate', () => {
  const t = makeTarget('cross', 'gate', 0, 0, 1, 1, 3),
    p = packet();
  p.x = -4;
  sweep(p, 4, -8, [t], basic(), []);
  expect(p.units).toBe(3);
  const miss = packet();
  miss.x = -4;
  sweep(miss, 0, -8, [t], basic(), []);
  expect(miss.units).toBe(1);
});

it('moves every surviving desert formation toward the cannon from the first second', () => {
  const s = desert();
  const ranks = s.targets.filter((t) => t.kind === 'crowd');
  const start = ranks.map((t) => t.z);
  for (let i = 0; i < 180; i++) s.step(-4);
  for (const [i, t] of ranks.entries()) expect(t.z - start[i]).toBeGreaterThan(2.5);
});

it('starts marching on the killing volley even with reinforcements due that tick', () => {
  const s = desert();
  s.tick = 6 * 60 - 1;
  for (const rank of s.targets.filter((t) => t.kind === 'crowd')) rank.hp = 0;
  const rear = s.targets.find((t) => t.id === 'rear')!;
  rear.hp = 1;
  const p = packet();
  p.z = rear.z + 0.1;
  s.packets.push(p);
  s.step();
  expect(s.phase).toBe('march');
  expect(s.index).toBe(0);
});

it('breaks through an unattended defense within twenty seconds of landing', () => {
  const s = desert();
  for (let i = 0; i < 20 * 60; i++) s.step();
  expect(s.reason).toContain('防衛線');
});

it('requires evasion against each approaching miniboss even with all three +99 upgrades', () => {
  const s = desert();
  while (s.phase === 'desert') {
    const t = s.time;
    s.step(t < 7 ? -4 : t < 10 || (t >= 15 && t < 21) ? 4 : 0);
  }
  expect(s.party).toEqual({ shots: 307, power: 2, gold: true });
  for (let index = 0; index < 3; index++) {
    while (s.phase === 'march') s.step();
    expect(s.index).toBe(index);
    expect(s.phase).toBe('battle');
    for (let tick = 0; tick < 126 && s.lives === 3; tick++) s.step(0);
    expect(s.lives).toBe(2);
    expect(s.boss!.z).toBeGreaterThan(bosses[index].local + 1);
    while (s.phase === 'battle') s.step(0);
    expect(s.phase).toBe('lost');
    s.retry();
    while (s.combat) {
      const a = s.attack;
      s.step(a && a.age <= bosses[index].warn + bosses[index].hold ? (a.x > 0 ? -3 : 3) : 0);
    }
    expect(s.phase).toBe('death');
    expect(s.lives).toBe(3);
    while (s.phase === 'death') s.step();
  }
});

it('lets a fast player clear the field before the last reinforcement is due', () => {
  const s = desert();
  let ticks = 0;
  while (s.phase === 'desert' && ticks < 20 * 60) {
    s.step(s.time < 5 ? -4 : s.party.shots < 109 ? 4 : 0);
    ticks++;
  }
  expect(s.phase).toBe('march');
  expect(ticks / 60).toBeLessThan(16);
});
