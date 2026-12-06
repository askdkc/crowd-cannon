import { describe, expect, it } from 'vitest';
import { balance } from '../src/game/balance';
import { Simulation } from '../src/game/Simulation';

const STEP = 1 / balance.simulationHz;
const idle = { targetX: -3.4, moveAxis: 0 } as const;

function run(sim: Simulation, ticks: number): void {
  for (let i = 0; i < ticks; i++) {
    if (sim.phase !== 'playing') break;
    sim.step(STEP, { targetX: sim.playerTargetX, moveAxis: 0 });
  }
}

describe('initial state', () => {
  it('matches the stage: 1 cannon, wall HP 3/1000, elites 150/500, lanes locked', () => {
    const sim = new Simulation();
    const s = sim.snapshot();
    expect(s.phase).toBe('ready');
    expect(s.cannonCount).toBe(1);
    expect(s.walls[0]).toMatchObject({ id: 'left-wall', hp: 3, maxHp: 3, status: 'intact' });
    expect(s.walls[1]).toMatchObject({ id: 'right-wall', hp: 1000, maxHp: 1000, status: 'intact' });
    expect(s.elites[0].maxHp).toBe(150);
    expect(s.elites[1].maxHp).toBe(500);
    expect(s.lanes.every((l) => !l.released)).toBe(true);
    expect(s.redAlive).toBeGreaterThan(2000);
  });

  it('produces no simulation while in ready/paused', () => {
    const sim = new Simulation();
    sim.step(STEP, idle);
    expect(sim.tick).toBe(0);
    expect(sim.snapshot().blueAlive).toBe(0);
    sim.start();
    sim.pause();
    const before = sim.snapshot();
    run(sim, 30);
    expect(sim.snapshot().tick).toBe(before.tick);
  });
});

describe('shooting cadence', () => {
  it('average shot count matches N * shotsPerSecond regardless of tick phase', () => {
    const sim = new Simulation();
    sim.start();
    // Keep the initial cannon alive: teleport reds far away is complex; just
    // measure over 3 seconds before the front line arrives.
    run(sim, Math.round(3 * 60));
    const blue = sim.snapshot().blueAlive + sim.stats.blueConsumed;
    // 3s * 8/s = 24 spawns expected (some already clashed/consumed).
    expect(blue).toBeGreaterThan(20);
    expect(blue).toBeLessThan(28);
  });
});

describe('player movement', () => {
  it('respects road bounds even far beyond the target', () => {
    const sim = new Simulation();
    sim.start();
    for (let i = 0; i < 300; i++) {
      sim.step(STEP, { targetX: 99, moveAxis: 1 });
    }
    expect(sim.playerX).toBeLessThanOrEqual(balance.road.width / 2 - 0.9 + 1e-6);
    for (let i = 0; i < 300; i++) {
      sim.step(STEP, { targetX: -99, moveAxis: -1 });
    }
    expect(sim.playerX).toBeGreaterThanOrEqual(-(balance.road.width / 2 - 0.9) - 1e-6);
  });
});

describe('determinism', () => {
  it('same seed and same inputs reproduce the same state', () => {
    const a = new Simulation();
    const b = new Simulation();
    a.start();
    b.start();
    for (let i = 0; i < 600; i++) {
      const input = { targetX: Math.sin(i / 30) * 2, moveAxis: 0 } as const;
      a.step(STEP, input);
      b.step(STEP, input);
    }
    const sa = a.snapshot();
    const sb = b.snapshot();
    expect(sa.redAlive).toBe(sb.redAlive);
    expect(sa.blueAlive).toBe(sb.blueAlive);
    expect(sa.stats).toEqual(sb.stats);
    expect(sa.tick).toBe(sb.tick);
  });
});

describe('lifecycle', () => {
  it('reset re-initialises world, rng and stats', () => {
    const sim = new Simulation();
    sim.start();
    run(sim, 240);
    sim.reset();
    const s = sim.snapshot();
    expect(s.tick).toBe(0);
    expect(s.elapsed).toBe(0);
    expect(s.phase).toBe('ready');
    expect(s.cannonCount).toBe(1);
    expect(s.stats).toEqual({ redDefeated: 0, blueConsumed: 0, cannonLosses: 0, pickups: 0 });
    expect(s.walls[0].hp).toBe(3);
    expect(s.lanes.every((l) => !l.released)).toBe(true);
  });

  it('defeat at zero cannons; the last wave and both aces must fall before the one final boss', () => {
    const sim = new Simulation();
    sim.start();
    sim['cannonCount'] = 0;
    sim.step(STEP, idle);
    expect(sim.phase).toBe('defeat');
    expect(sim.drainEvents().some((e) => e.type === 'GameEnded' && e.result === 'defeat')).toBe(true);

    const sim2 = new Simulation();
    sim2.start();
    const pool = sim2.units;
    for (let i = 0; i < pool.size; i++) if (pool.get(i)) pool.kill(i);
    sim2.checkOutcome();
    expect(sim2.elites).toHaveLength(2);
    for (const e of sim2.elites) e.alive = false;
    sim2.checkOutcome();
    expect(sim2.elites).toHaveLength(2);
    sim2.allWavesSpawned = true;
    sim2.checkOutcome();
    expect(sim2.phase).toBe('playing');
    const boss = sim2.elites[2];
    expect(boss).toMatchObject({ kind: 'boss', alive: true });
    sim2.checkOutcome();
    expect(sim2.elites).toHaveLength(3);
    boss.alive = false;
    sim2.checkOutcome();
    expect(sim2.phase).toBe('destroying');
    for (let i = 0; i < 120; i++) sim2.step(STEP, idle);
    expect(sim2.phase).toBe('destroying');
    expect(sim2.drainEvents().some((e) => e.type === 'GameEnded')).toBe(false);
    for (let i = 0; i < 90; i++) sim2.step(STEP, idle);
    expect(sim2.drainEvents().filter((e) => e.type === 'GameEnded')).toEqual([{ type: 'GameEnded', result: 'victory' }]);
    expect(sim2.phase).toBe('victory');
    sim2.reset();
    expect(sim2.elites).toHaveLength(2);
  });

  it('defeat takes priority on the same tick as victory', () => {
    const sim = new Simulation();
    sim.start();
    const pool = sim.units;
    for (let i = 0; i < pool.size; i++) if (pool.get(i)) pool.kill(i);
    for (const e of sim.elites) e.alive = false;
    sim.allWavesSpawned = true;
    sim['cannonCount'] = 0;
    sim.checkOutcome();
    expect(sim.phase).toBe('defeat');
  });
});