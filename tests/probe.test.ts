import { expect, it } from 'vitest';
import { balance } from '../src/game/balance';
import { Simulation } from '../src/game/Simulation';

it('rewards holding the left lane with reinforcements during the opening ten seconds', () => {
  const sim = new Simulation();
  sim.start();
  for (let i = 0; i < 10 * balance.simulationHz; i++) {
    sim.step(1 / balance.simulationHz, { targetX: -3.4, moveAxis: 0 });
  }
  const snapshot = sim.snapshot();
  expect(snapshot.phase).toBe('playing');
  expect(snapshot.walls[0].status).toBe('destroyed');
  expect(snapshot.lanes[0].released).toBe(true);
  expect(snapshot.stats.pickups).toBeGreaterThanOrEqual(20);
  expect(snapshot.cannonCount).toBeGreaterThan(1);
});

it('can recover from leaving the supply lane and reach the siege tank using only blue panels', () => {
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
  expect(sim.elites.find((e) => e.kind === 'boss')).toMatchObject({ alive: true });
  expect(sim.phase).toBe('defeat');
});
