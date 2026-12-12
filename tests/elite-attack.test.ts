import * as THREE from 'three';
import { afterEach, expect, it, vi } from 'vitest';
import { Simulation } from '../src/game/Simulation';
import { WorldView } from '../src/render/WorldView';
import type { Renderer } from '../src/render/Renderer';

afterEach(() => vi.unstubAllGlobals());

function createBattleView() {
  const context = { clearRect() {}, fillText() {}, strokeText() {} };
  vi.stubGlobal('document', { createElement: () => ({ getContext: () => context }) });
  const scene = new THREE.Scene();
  const view = new WorldView({ scene, camera: new THREE.PerspectiveCamera() } as Renderer, 100);
  return { scene, view };
}

it('changes only the active rider mesh and keeps it on the rover through a restart', () => {
  const { scene, view } = createBattleView();
  const sim = new Simulation();
  const rider = scene.getObjectByName('mica') as THREE.Mesh;
  const original = rider.geometry;
  view.setPilot('rook');
  view.resetStage();
  view.update(sim, 1, 0);
  expect(scene.getObjectByName('rook')).toBe(rider);
  expect(rider.geometry).not.toBe(original);
  expect(rider.position.x).toBe(sim.playerX);
  expect(scene.getObjectByName('mica')).toBeUndefined();
});

it('raises the ace’s arms before contact and shows the impact on the damage tick', () => {
  const { scene, view } = createBattleView();
  const sim = new Simulation();
  const elite = sim.elites[0];
  sim.units.clear();
  sim.start();
  sim.cannonCount = 3;
  elite.x = sim.playerX;
  elite.z = -1.1;
  view.syncStage(sim);
  const model = scene.getObjectByName(elite.id)!;
  const arms = model?.getObjectByName('shoulders');
  const ring = model?.getObjectByName('impact');
  expect(arms).toBeDefined();
  expect(ring).toBeDefined();
  const tick = () => {
    sim.step(1 / 60, { targetX: sim.playerX, moveAxis: 0 });
    view.update(sim, 1, 1 / 60);
  };
  for (let i = 0; i < 29; i++) tick();
  const raised = arms!.rotation.x;
  expect(raised).toBeLessThan(-1);
  expect(sim.cannonCount).toBe(3);
  expect(ring!.visible).toBe(false);
  for (let i = 0; i < 14 && sim.cannonCount === 3; i++) tick();
  expect(sim.cannonCount).toBe(2);
  expect(arms!.rotation.x).toBeGreaterThan(raised + 1);
  expect(ring!.visible).toBe(true);
  const impactPose = arms!.rotation.x;
  sim.pause();
  for (let i = 0; i < 10; i++) tick();
  expect(arms!.rotation.x).toBe(impactPose);
  elite.alive = false;
  view.update(sim, 1, 0);
  expect(ring!.visible).toBe(false);
  view.resetStage();
  expect(scene.getObjectByName(elite.id)).toBeUndefined();
});

it.each([
  { squad: 36, dodge: false, remaining: 4 },
  { squad: 216, dodge: false, remaining: 129 },
  { squad: 216, dodge: true, remaining: 216 },
])('resolves a tank shell against $squad cannons at impact (dodge: $dodge)', ({ squad, dodge, remaining }) => {
  const sim = new Simulation();
  sim.start();
  sim.units.clear();
  for (const ace of sim.elites) ace.alive = false;
  sim.elapsed = 30;
  sim.allWavesSpawned = true;
  sim.cannonCount = squad;
  sim.playerX = sim.playerTargetX = 0;
  const { scene, view } = createBattleView();
  view.syncStage(sim);
  sim.checkOutcome();
  const boss = sim.elites.find((enemy) => enemy.kind === 'boss')!;
  const spawnZ = boss.z;
  const startX = sim.playerX;
  const step = (targetX: number) => sim.step(1 / 60, { targetX, moveAxis: 0 });
  for (let i = 0; i < 180 && boss.volley?.firedAt == null; i++) step(startX);
  const volley = boss.volley!;
  expect(volley.firedAt).not.toBeNull();
  expect(volley.lanes).toEqual([startX]);
  expect(volley.z).toBeLessThan(-5);
  expect(sim.cannonCount).toBe(squad);
  view.update(sim, 1, 1 / 60);
  const hull = scene.getObjectByName('tank-hull')!;
  const size = new THREE.Box3().setFromObject(hull).getSize(new THREE.Vector3());
  expect(size.x).toBeGreaterThan(10);
  const muzzleZ = volley.z;
  for (let i = 0; i < 15; i++) step(dodge ? 3.4 : startX);
  expect(volley.z).toBeGreaterThan(muzzleZ);
  expect(sim.cannonCount).toBe(squad);
  for (let i = 0; i < 90 && volley.impactAt === null; i++) step(dodge ? 3.4 : startX);
  expect(volley.impactAt).not.toBeNull();
  expect(sim.cannonCount).toBe(remaining);
  expect(sim.stats.cannonLosses).toBe(squad - remaining);
  expect(boss.z).toBe(spawnZ);
  view.resetStage();
});

it('keeps the damage dealt by the last cannon after the tank destroys the other 32', () => {
  const sim = new Simulation();
  sim.start();
  sim.units.clear();
  for (const ace of sim.elites) ace.alive = false;
  sim.elapsed = 30;
  sim.allWavesSpawned = true;
  sim.cannonCount = 33;
  sim.playerX = sim.playerTargetX = 0;
  sim.checkOutcome();
  const boss = sim.elites.find((enemy) => enemy.kind === 'boss')!;
  const step = () => sim.step(1 / 60, { targetX: 0, moveAxis: 0 });
  for (let i = 0; i < 180 && sim.cannonCount === 33; i++) step();
  expect(sim.cannonCount).toBe(1);

  // Let all shots fired by the original squad pass the hull before sampling.
  for (let i = 0; i < 70; i++) step();
  sim.drainEvents();
  const before = boss.hp;
  for (let i = 0; i < 24; i++) step();
  const hits = sim.drainEvents().filter((e) => e.type === 'EliteHit' && e.id === boss.id);
  expect(sim.cannonCount).toBe(1);
  expect(hits.length).toBeGreaterThan(0);
  expect(sim.snapshot().elites.find((enemy) => enemy.id === boss.id)?.hp).toBe(before - hits.length);
});
