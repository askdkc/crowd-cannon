import { expect, it } from 'vitest';
import { balance } from '../src/game/balance';
import { Simulation } from '../src/game/Simulation';

it('rewards holding the left lane with reinforcements before the opening rush reaches the bridge', () => {
  const sim = new Simulation();
  sim.start();
  for (let i = 0; i < 7 * balance.simulationHz; i++) {
    sim.step(1 / balance.simulationHz, { targetX: -3.4, moveAxis: 0 });
  }
  const snapshot = sim.snapshot();
  expect(snapshot.phase).toBe('playing');
  expect(snapshot.walls[0].status).toBe('destroyed');
  expect(snapshot.lanes[0].released).toBe(true);
  expect(snapshot.stats.pickups).toBeGreaterThanOrEqual(12);
  expect(snapshot.cannonCount).toBeGreaterThan(1);
});

it('loses to an infantry breakthrough after returning to the supply lane for too long', () => {
  const sim = new Simulation();
  sim.start();
  let openingPickups = 0;
  let goldPickups = 0;
  for (let tick = 0; tick < 110 * balance.simulationHz && sim.phase === 'playing'; tick++) {
    const seconds = tick / balance.simulationHz;
    // Lose four seconds of supply while exploring, return to rebuild,
    // then fight in the center without ever visiting the gold lane.
    const collecting = seconds < 4 || (seconds >= 8 && seconds < 20);
    sim.step(1 / balance.simulationHz, { targetX: collecting ? -3.4 : 0, moveAxis: 0 });
    if (tick + 1 === 10 * balance.simulationHz) openingPickups = sim.stats.pickups;
    goldPickups += sim
      .drainEvents()
      .filter((e) => e.type === 'UpgradeCollected' && e.value === 99).length;
  }
  expect(goldPickups).toBe(0);
  expect(openingPickups).toBeGreaterThanOrEqual(8);
  expect(sim.bridgeHealth).toBe(0);
  expect(sim.elites.some((e) => e.kind === 'boss')).toBe(false);
  expect(sim.phase).toBe('defeat');
});

it.each([-3.4, 3.4])('loses by ten seconds if the cannon camps at x=%s, with a warning before the first breach', x => {
  const sim = new Simulation();
  sim.start();
  let warningAt = Infinity;
  let firstBreach = Infinity;
  for (let i = 0; i < 60 * 10 && sim.phase === 'playing'; i++) {
    sim.step(1 / 60, { targetX: x, moveAxis: 0 });
    if (sim.snapshot().infantryAtBridge) warningAt = Math.min(warningAt, sim.elapsed);
    if (sim.bridgeHealth < balance.defense.capacity) firstBreach = Math.min(firstBreach, sim.elapsed);
    sim.drainEvents();
  }
  expect(sim.bridgeHealth).toBe(0);
  expect(warningAt + 2).toBeLessThan(firstBreach);
  expect(sim.cannonCount).toBeGreaterThan(0);
  expect(sim.phase).toBe('defeat');
});

it('counts each soldier crossing the rear line once, across every lane, and restores defense on retry', () => {
  const sim = new Simulation();
  sim.start();
  sim.units.clear();
  sim.cannonCount = 200;
  for (const x of balance.road.laneX) sim.units.spawn(x, balance.defense.lineZ - 0.01, 1, 3);
  sim.step(1 / 60, { targetX: -3.4, moveAxis: 0 });
  expect(sim.bridgeHealth).toBe(balance.defense.capacity - 9);
  sim.step(1 / 60, { targetX: -3.4, moveAxis: 0 });
  expect(sim.bridgeHealth).toBe(balance.defense.capacity - 9);

  sim.units.spawn(3.4, balance.defense.lineZ, 1, sim.bridgeHealth);
  sim.step(1 / 60, { targetX: -3.4, moveAxis: 0 });
  expect(sim.phase).toBe('defeat');
  expect(sim.cannonCount).toBe(200);
  expect(sim.stats.redDefeated).toBe(0);
  sim.start();
  expect(sim.snapshot().bridgeHealth).toBe(balance.defense.capacity);
});
