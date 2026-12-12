import { expect, it } from 'vitest';
import {
  EclipseBattle,
  flightTicks,
  maxHealth,
  maxLives,
  rollTicks,
  swipe,
  type Move,
} from '../src/eclipse/Battle';
import { createRng } from '../src/game/rng';

it('reads vertical swipes in screen coordinates and ignores small drags', () => {
  expect(swipe(7, -26)).toBe('front');
  expect(swipe(0, 21)).toBe('back');
  expect(swipe(-34, 17)).toBe('left');
  expect(swipe(55, -33)).toBe('right');
  expect(swipe(-18, -11)).toBeUndefined();
});

function runUntilCue(game: EclipseBattle) {
  for (let i = 0; i < 200 && !game.released; i++) game.step();
  expect(game.events).toContain('cue');
  return game.attack!;
}
it.each(['front', 'back'] as const)('requires a timed %s roll even when changing lanes', (direction) => {
  function respond(move: Move, ticksLeft: number) {
    const game = new EclipseBattle(() => (direction === 'front' ? 0.1 : 0.62));
    const attack = runUntilCue(game);
    expect(attack.move).toBe(direction);
    while (attack.remaining > ticksLeft) game.step();
    game.move(move);
    if (game.roll) game.move(direction);
    while (game.attack) game.step();
    return game.lives;
  }
  expect(respond(direction, 17)).toBe(maxLives);
  expect(respond(direction === 'front' ? 'back' : 'front', 17)).toBe(maxLives - 1);
  expect(respond('left', 17)).toBe(maxLives - 1);
  expect(respond(direction, 29)).toBe(maxLives - 1);
  expect(respond(direction, 2)).toBe(maxLives - 1);
});
it('delays otherwise identical moves and allows repeated attacks', () => {
  const a = new EclipseBattle(() => 0.01),
    b = new EclipseBattle(() => 0.39);
  const first = runUntilCue(a),
    other = runUntilCue(b);
  expect(first.move).toBe(other.move);
  expect(first.windup).not.toBe(other.windup);
  expect(first.travel).not.toBe(other.travel);
  while (a.attack) a.step();
  expect(runUntilCue(a).move).toBe(first.move);
});
it('loses unattended, locks the outcome and suppresses fire during a roll', () => {
  const game = new EclipseBattle(() => 0.99);
  game.move('front');
  for (let i = 0; i < rollTicks - 1; i++) game.step();
  expect(game.shots).toHaveLength(0);
  for (let i = 0; i < 3000; i++) game.step();
  expect(game.result).toBe('lost');
  const elapsed = game.elapsed;
  game.step();
  expect(game.elapsed).toBe(elapsed);
});
it('survives random combinations and delayed chains with normal reaction times', () => {
  const seen = new Set<string>();
  for (let seed = 0; seed < 100; seed++) {
    const rng = createRng(seed);
    const game = new EclipseBattle(() => rng.next());
    for (let t = 0; t < 4800 && !game.result; t++) {
      const a = game.attack;
      if (a && a.travel - a.remaining === 13) {
        seen.add(a.move);
        seen.add(String(a.count));
        game.move(a.move);
      }
      game.step();
      game.events.length = 0;
    }
    expect(game.result).toBe('won');
    expect(game.form).toBe(2);
    expect(game.lives).toBe(maxLives);
    expect(game.dodges).toBeGreaterThan(10);
  }
  expect([...seen].sort()).toEqual(['1', '2', '3', 'back', 'front', 'left', 'right']);
});
it.each([1, maxHealth / 2 + 1])('cancels a simultaneous hit at HP %i', (hp) => {
  const game = new EclipseBattle();
  game.attack = { move: 'back', windup: 28, travel: 33, remaining: 1, index: 1, count: 1 };
  game.hp = hp;
  game.lives = 1;
  game.shots.push({ hero: 0, x: 0, age: flightTicks - 1 });
  game.step();
  expect(game.lives).toBe(1);
  expect(game.attack).toBeUndefined();
  if (hp === 1) expect(game.result).toBe('won');
  else expect(game.transform).toBeGreaterThan(0);
});
