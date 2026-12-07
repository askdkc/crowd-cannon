import { afterAll, expect, it, vi } from 'vitest';
import * as THREE from 'three';
import { Simulation } from '../src/game/Simulation';
import { WorldView } from '../src/render/WorldView';
import type { Renderer } from '../src/render/Renderer';

const dt = 1 / 60;

it('follows a dragged target and holds the new lane after release', () => {
  const sim = new Simulation();
  sim.start();
  for (let i = 0; i < 90; i++) sim.step(dt, { targetX: 3.4, moveAxis: 0 });
  expect(sim.playerX).toBeCloseTo(3.4, 2);
});

it('draws a stable number of live character instances on consecutive frames', () => {
  const context = { clearRect() {}, strokeText() {}, fillText() {} };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) });
  const scene = new THREE.Scene();
  const view = new WorldView({ scene, camera: new THREE.PerspectiveCamera() } as Renderer, 6000);
  const sim = new Simulation();
  const instanceCount = () =>
    scene.children.reduce((n, o) => n + (o instanceof THREE.InstancedMesh ? o.count : 0), 0);
  view.update(sim, 1, 0);
  const first = instanceCount();
  expect(first).toBeGreaterThan(0);
  view.update(sim, 1, 0);
  expect(instanceCount()).toBe(first);
});

afterAll(() => vi.unstubAllGlobals());

it.each([1, 2])('balances the full siege route with %i gold upgrades', (goldGoal) => {
  const sim = new Simulation();
  sim.start();
  let gold = 0;
  let firingLane = 0;
  let bossTicks = 0;
  const fireTimes: number[] = [];
  for (let i = 0; i < 60 * 115 && (sim.phase === 'playing' || sim.phase === 'destroying'); i++) {
    const boss = sim.elites.find((e) => e.kind === 'boss');
    if (boss) {
      bossTicks++;
      if (boss.volley?.lanes.includes(firingLane)) firingLane = firingLane === 0 ? -3.4 : 0;
      if (boss.volley?.lanes.includes(firingLane)) firingLane = 3.4;
    }
    const targetX = sim.elapsed < 8 ? -3.4 : sim.elapsed < 15 ? 0 : gold < goldGoal ? 3.4 : firingLane;
    sim.step(dt, { targetX, moveAxis: 0 });
    for (const event of sim.drainEvents()) {
      if (event.type === 'UpgradeCollected' && event.value === 99) gold++;
      if (event.type === 'TankFired') fireTimes.push(sim.elapsed);
    }
    if (bossTicks >= 60 * 35) break;
  }
  expect(gold).toBe(goldGoal);
  const gaps = fireTimes.slice(1).map((time, i) => time - fireTimes[i]);
  expect(gaps.length).toBeGreaterThan(2);
  expect(Math.max(...gaps)).toBeLessThan(1.74);
  const boss = sim.elites.find((e) => e.kind === 'boss')!;
  if (goldGoal === 2) {
    expect(sim.phase).toBe('victory');
    expect(boss.hp).toBe(0);
    expect(Math.min(...gaps)).toBeLessThan(1.42);
  } else {
    expect(boss.hp).toBeGreaterThan(0);
    expect(boss.hp).toBeLessThan(boss.maxHp * 0.5);
    expect(sim.phase).toBe('playing');
  }
});

it('removes a defeated soldier exactly once and reuses its slot only once', () => {
  const pool = new Simulation().units;
  pool.clear();
  const enemy = pool.spawn(0, -4, 1, 1);
  pool.kill(enemy);
  pool.kill(enemy);
  expect(pool.get(enemy)).toBe(false);
  expect(pool.aliveRed).toBe(0);
  const first = pool.spawn(0, -4, 0, 1);
  const second = pool.spawn(0, -5, 0, 1);
  expect(first).not.toBe(second);
  expect(pool.aliveBlue).toBe(2);
});
