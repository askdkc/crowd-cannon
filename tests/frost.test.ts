import { expect, it } from 'vitest';
import { FrostBattle, laneOf } from '../src/frost/Battle';

function play(game: FrostBattle, dodge = true) {
  let lane = 1;
  const log = new Set<string>();
  for (let i = 0; i < 60 * 140 && !game.result; i++) {
    if (i % 18 === 0) {
      lane = game.boss ? game.weakLane : (game.groups[0]?.lane ?? lane);
      if (dodge && game.storm?.danger.includes(lane))
        lane = [1, 0, 2].find((l) => !game.storm!.danger.includes(l))!;
      if (!dodge && game.boss) lane = 1;
    }
    game.step(lane);
    for (const e of game.events) log.add(e.kind);
    game.events.length = 0;
  }
  return log;
}
it('can win all three encounters with ordinary lane inputs', () => {
  const game = new FrostBattle();
  const log = play(game);
  expect(game.result).toBe('won');
  expect(game.hp).toBe(0);
  expect(game.power).toBe(7);
  expect(log.has('strike')).toBe(true);
  expect(game.elapsed / 60).toBeGreaterThan(45);
  const frozen = game.elapsed;
  game.step(0);
  expect(game.elapsed).toBe(frozen);
});
it('loses without movement and retries from a clean checkpoint', () => {
  const game = new FrostBattle();
  for (let i = 0; i < 60 * 60; i++) game.step(1);
  expect(game.result).toBe('lost');
  expect(game.retry()).toEqual(new FrostBattle());
});
it('requires dodging even when fully upgraded and keeps the boss checkpoint on repeated retries', () => {
  const game = new FrostBattle();
  play(game, false);
  expect(game.boss).toBe(true);
  expect(game.power).toBe(7);
  expect(game.result).toBe('lost');
  const retry = game.retry();
  expect(retry.lives).toBeGreaterThan(0);
  expect(retry.power).toBe(7);
  expect(retry.storm).toBeUndefined();
  retry.step(laneOf(retry.x));
  expect(retry.retry()).toEqual(game.retry());
  play(retry);
  expect(retry.result).toBe('won');
});

it('uses the displayed lanes at impact and cancels a simultaneous lethal strike on victory', () => {
  const game = new FrostBattle();
  game.section = 2;
  game.lives = 1;
  game.storm = { danger: [0, 1], remaining: 30, duration: 30 };
  for (let i = 0; i < 30; i++) game.step(2);
  expect(game.lives).toBe(1);
  expect(game.events.filter((e) => e.kind === 'strike').map((e) => e.x)).toEqual([-3.6, 0]);
  game.storm = { danger: [2], remaining: 1, duration: 30 };
  game.hp = 1;
  game.volleys.push({ lane: 2, power: 3, z: -16 });
  game.step(2);
  expect(game.result).toBe('won');
  expect(game.lives).toBe(1);
  expect(game.storm).toBeUndefined();
});

it('locks double damage to the marked lane at launch even when it changes before impact', () => {
  const game = new FrostBattle();
  game.section = 2;
  const initial = game.hp;
  game.step(1);
  game.weakLane = 0;
  for (let i = 0; i < 8; i++) game.step(1);
  game.weakLane = 1;
  for (let i = 0; i < 37; i++) game.step(1);
  expect(initial - game.hp).toBe(9);
});

function rhythmRun(delay: number, power = 7) {
  const game = new FrostBattle();
  game.section = 2;
  game.power = power;
  let lane = 1;
  const strikes: number[] = [];
  let previous = 1;
  for (let i = 0; i < 60 * 100 && !game.result; i++) {
    const cue = game.storm;
    if (cue && cue.duration - cue.remaining === delay) lane = game.weakLane;
    game.step(lane);
    if (game.events.some((e) => e.kind === 'warning')) {
      expect(game.showBands).toBe(false);
      expect(Math.abs(previous - game.weakLane)).toBe(1);
      expect(game.storm!.danger).toEqual([0, 1, 2].filter((n) => n !== game.weakLane));
      previous = game.weakLane;
    }
    if (game.events.some((e) => e.kind === 'strike')) {
      expect(game.events.filter((e) => e.kind === 'strike')).toHaveLength(2);
      strikes.push(game.time);
    }
    game.events.length = 0;
  }
  return { game, strikes };
}

it('requires one adjacent dodge per cue, even when the boss changes tempo', () => {
  const { game, strikes } = rhythmRun(18);
  expect(game.result).toBe('won');
  expect(game.lives).toBe(5);
  expect(strikes.length).toBeGreaterThan(30);
  const gaps = strikes.slice(1).map((tick, i) => tick - strikes[i]);
  expect(gaps.slice(0, 10).every((n) => n === 41 || n === 42)).toBe(true);
  expect(gaps.every((n) => [31, 32, 41, 42, 62, 63].includes(n))).toBe(true);
  expect(gaps.filter((n) => n < 39).length).toBeGreaterThan(10);
  expect(rhythmRun(18, 3).game.result).toBe('won');
});

it('punishes late reactions and camping in any lane at full power', () => {
  expect(rhythmRun(25).game.result).toBe('lost');
  for (const lane of [0, 1, 2]) {
    const game = new FrostBattle();
    game.section = 2;
    game.power = 7;
    for (let i = 0; i < 60 * 8; i++) game.step(lane);
    expect(game.result).toBe('lost');
  }
});

it('groups the fast attacks in threes with a rest before the next group', () => {
  const game = new FrostBattle();
  game.section = 2;
  game.hp = 899;
  const strikes: number[] = [];
  const cues: number[] = [];
  for (let tick = 0; tick < 600 && strikes.length < 9; tick++) {
    game.step(game.weakLane);
    if (game.events.some((e) => e.kind === 'warning')) {
      cues.push(game.storm!.combo!);
      expect(game.storm!.duration).toBeGreaterThanOrEqual(29);
      expect(game.storm!.duration).toBeLessThanOrEqual(32);
    }
    if (game.events.some((e) => e.kind === 'strike')) strikes.push(game.time);
    game.events.length = 0;
  }
  expect(cues).toEqual([1, 2, 3, 1, 2, 3, 1, 2, 3]);
  expect(strikes).toHaveLength(9);
  const gaps = strikes.slice(1).map((tick, i) => tick - strikes[i]);
  for (const [i, gap] of gaps.entries()) {
    expect(i % 3 === 2 ? [62, 63] : [31, 32]).toContain(gap);
  }
});

it.each([0, 2])('never demands crossing two lanes from edge %i, even after missed cues', (lane) => {
  const game = new FrostBattle();
  game.section = 2;
  for (let tick = 0; tick < 360; tick++) {
    game.step(lane);
    if (game.storm) expect(Math.abs(game.weakLane - lane)).toBeLessThanOrEqual(1);
  }
});
