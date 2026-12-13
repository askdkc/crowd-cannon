import { expect, it } from 'vitest';
import { EclipseBattle, maxLives } from '../src/eclipse/Battle';
import { createRng } from '../src/game/rng';

it('begins in the final form and holds a fully prepared attack without pausing player actions', () => {
  const game = new EclipseBattle(() => 0.999999, 5);
  expect(game.form).toBe(3);
  for (let i = 0; i < 40; i++) game.step();
  const attack = game.attack!;
  const prepared = game.elapsed;
  for (let i = 0; i < attack.windup; i++) game.step();
  expect(game.events).toContain('delay');
  expect(game.released).toBe(false);
  expect(game.lives).toBe(maxLives);
  const hp = game.hp;
  game.move('front');
  while (!game.released && game.elapsed < 300) game.step();
  const extra = game.elapsed - prepared - attack.windup;
  expect(extra / 60).toBeLessThanOrEqual(1.88);
  expect((extra + 1) / 60).toBeGreaterThan(1.88);
  expect(game.events.filter((e) => e === 'delay').length).toBeGreaterThan(1);
  expect(game.events).not.toContain('cue');
  expect(game.roll).toBeUndefined();
  expect(game.hp).toBeLessThan(hp);
  expect(attack.remaining).toBe(attack.travel);
  for (let i = 1; i < attack.travel; i++) game.step();
  expect(game.lives).toBe(maxLives);
  game.step();
  expect(game.lives).toBe(maxLives - 1);
});

it('mixes normal strikes and variable delays within chains without directional chimes or a mid-fight reset', () => {
  const holds = new Set<number>(),
    moves = new Set<string>();
  for (let seed = 1; seed <= 20; seed++) {
    const rng = createRng(seed);
    const game = new EclipseBattle(() => rng.next(), 5);
    let prepared = 0,
      sounded = false;
    for (let i = 0; i < 4800 && !game.result; i++) {
      const before = game.attack;
      game.step();
      if (game.events.includes('cue') || game.events.includes('transform')) throw Error('Stage 4 cue');
      if (game.events.includes('delay')) {
        expect(game.released).toBe(false);
        sounded = true;
      }
      game.events.length = 0;
      const a = game.attack;
      if (a && !before) {
        prepared = game.elapsed;
        sounded = false;
      }
      if (a && a.remaining === a.travel) {
        const extra = game.elapsed - prepared - a.windup;
        expect(sounded).toBe(extra > 0);
        expect(extra / 60).toBeLessThanOrEqual(1.88);
        if (a.index > 1) holds.add(extra);
        moves.add(a.move);
      }
      if (a && a.travel - a.remaining === 13) game.move(a.move);
    }
    expect(game.result).toBe('won');
    expect(game.lives).toBe(maxLives);
  }
  expect(holds.has(0)).toBe(true);
  expect(holds.size).toBeGreaterThan(12);
  expect([...moves].sort()).toEqual(['back', 'front', 'left', 'right']);
});
