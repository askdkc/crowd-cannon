import * as THREE from 'three';
import { tankExplosion } from './TankExplosion';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { balance } from '../game/balance';
import type { EliteState } from '../game/types';
import { armorMaterial } from './Characters';
import { materials } from './Models';

type Point = [number, number, number];
const iron = '#323f44', track = '#202c32', steel = '#829294';
const enamel = '#93453c', crimson = '#bc5141', brass = '#d39b58';

// Bake the fixed armour and each recoiling barrel into separate draw calls.
class Casting {
  private pieces: THREE.BufferGeometry[] = [];

  add(geo: THREE.BufferGeometry, color: string, at: Point, rotation: Point = [0, 0, 0]) {
    const part = geo.index ? geo.toNonIndexed() : geo;
    if (part !== geo) geo.dispose();
    part.deleteAttribute('uv');
    part.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
    part.translate(...at);
    const tint = new THREE.Color(color);
    const colors = new Float32Array(part.getAttribute('position').count * 3);
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i);
    part.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    this.pieces.push(part);
  }

  box(color: string, at: Point, size: Point, rotation?: Point) {
    this.add(new THREE.BoxGeometry(...size), color, at, rotation);
  }

  drum(color: string, at: Point, radius: number, height: number, rotation?: Point) {
    this.add(new THREE.CylinderGeometry(radius, radius, height, 12), color, at, rotation);
  }

  plate(color: string, at: Point, width: number, depth: number, height: number, chamfer: number) {
    const x = width / 2, z = depth / 2, c = chamfer;
    const shape = new THREE.Shape();
    shape.moveTo(-x + c, -z);
    for (const [u, v] of [[x-c,-z],[x,-z+c],[x,z-c],[x-c,z],[-x+c,z],[-x,z-c],[-x,-z+c]]) shape.lineTo(u,v);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelSegments: 1, bevelSize: 0.08, bevelThickness: 0.07 });
    this.add(geo, color, at, [-Math.PI / 2, 0, 0]);
  }

  mesh() {
    const mesh = new THREE.Mesh(mergeGeometries(this.pieces)!, armorMaterial);
    this.pieces.forEach((part) => part.dispose());
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

function tankHull() {
  const s = new Casting();
  for (const side of [-1, 1]) {
    const x = side * 4.42;
    s.plate(track, [x, 0.14, 0], 1.47, 4.7, 1.1, 0.38);
    for (let i = 0; i < 7; i++) {
      const z = -1.85 + i * 0.62;
      s.drum(steel, [x + side * 0.72, 0.65, z], 0.34, 0.12, [0, 0, Math.PI / 2]);
      s.drum(iron, [x + side * 0.80, 0.65, z], 0.17, 0.08, [0, 0, Math.PI / 2]);
    }
    for (let i = 0; i < 13; i++) s.box(iron, [x, 1.32, -2.14 + i * 0.35], [1.4, 0.13, 0.19]);
    for (let i = 0; i < 4; i++) s.box(steel, [x, 0.31 + i * 0.24, 2.38], [1.14, 0.08, 0.10]);
    s.plate(enamel, [x, 1.35, 0.1], 1.47, 4.3, 0.29, 0.29);
    for (const z of [-1.2, 0, 1.2]) {
      s.plate(crimson, [side * 4.58, 1.70, z], 0.75, 0.96, 0.12, 0.13);
      s.box(brass, [side * 4.58, 1.91, z + 0.22], [0.57, 0.035, 0.11]);
    }
    s.box('#ffe6ae', [side * 4.56, 1.56, 2.24], [0.51, 0.19, 0.10]);
    s.drum(iron, [side * 2.31, 2.26, -1.6], 0.36, 0.85);
    s.drum(track, [side * 2.31, 2.70, -1.6], 0.23, 0.06);
  }
  s.plate(iron, [0, 0.56, 0], 8.67, 4.12, 0.72, 0.58);
  s.plate(enamel, [0, 1.27, -0.10], 9.26, 4.4, 0.54, 0.55);
  s.plate(iron, [0, 1.91, -0.42], 4.4, 2.96, 0.33, 0.55);
  s.plate(crimson, [0, 2.25, -0.40], 4.14, 2.69, 0.68, 0.59);
  s.drum(iron, [-0.55, 3.02, -0.67], 0.53, 0.18);
  s.drum(steel, [-0.55, 3.15, -0.67], 0.44, 0.07);
  s.box(track, [0.76, 3.07, -0.24], [0.87, 0.33, 0.68]);
  s.box('#7bd4ce', [0.76, 3.1, 0.11], [0.68, 0.12, 0.03]);
  for (const x of [-1.53, 1.53]) {
    for (let i = 0; i < 5; i++) s.box(track, [x, 3.02, -0.98+i*.22], [.34,.06,.11]);
    s.box(brass, [x, 2.65, .89], [.28,.4,.08], [0,0,-.27]);
  }
  s.drum(steel, [1.28, 3.55, -1.23], .027, 1.13);
  for (const x of balance.road.laneX) {
    if (x !== 0) s.plate(iron, [x, 1.86, 0.17], 1.55, 1.78, .4, .31);
    s.box(steel, [x, x === 0 ? 2.53 : 2.01, 1.04], [1.08,.65,.78]);
  }
  return s.mesh();
}

function cannon() {
  const s = new Casting();
  const forward: Point = [Math.PI / 2, 0, 0];
  s.drum(iron, [0,0,1.86], .31, 1.54, forward);
  s.drum(steel, [0,0,2.63], .21, 1.24, forward);
  for (const z of [1.48,1.81,2.16]) s.drum(enamel,[0,0,z],.34,.14,forward);
  s.box(iron, [0,0,3.32], [.68,.52,.65]);
  s.box(brass, [0,.27,3.3], [.46,.05,.49]);
  s.drum(track, [0,0,balance.boss.muzzleZ], .20,.05,forward);
  return s.mesh();
}

function signal(geo: THREE.BufferGeometry, color: number) {
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false }));
}

export class SiegeTank {
  readonly root = new THREE.Group();
  private hull = tankHull();
  private explosion?: ReturnType<typeof tankExplosion>;
  private lanes = balance.road.laneX.map((x) => {
    const barrel = cannon();
    const height = x === 0 ? 2.53 : 2.01;
    barrel.position.set(x, height, 0);
    const warning = signal(new THREE.PlaneGeometry(balance.boss.blastRadius * 2, 1), 0xff4936);
    warning.rotation.x = -Math.PI / 2;
    const shell = signal(new THREE.SphereGeometry(0.30, 12, 10), 0xffe7a6);
    shell.scale.set(1, 1, 2.2);
    const tail = signal(new THREE.ConeGeometry(.24, 1.9, 10), 0xff6337);
    tail.rotation.x = -Math.PI / 2;
    tail.position.z = -.76;
    shell.add(tail);
    const blast = signal(new THREE.RingGeometry(.77, 1, 40), 0xffc468);
    blast.rotation.x = -Math.PI / 2;
    warning.visible = shell.visible = blast.visible = false;
    this.root.add(barrel, warning, shell, blast);
    return { x, height, barrel, warning, shell, blast };
  });

  constructor() {
    this.hull.name = 'tank-hull';
    this.root.add(this.hull);
  }

  update(elite: EliteState, elapsed: number, alpha: number) {
    const volley = elite.volley;
    const distance = balance.road.playerZ - elite.z;
    for (const lane of this.lanes) {
      const active = volley?.lanes.includes(lane.x);
      const firing = !!active && volley!.firedAt !== null;
      const struck = firing && volley!.impactAt !== null;
      lane.warning.visible = !!active && !struck;
      lane.shell.visible = firing && !struck;
      lane.blast.visible = struck;
      lane.barrel.position.z = 0;
      if (!active || !volley) continue;
      const path = distance - balance.boss.muzzleZ;
      lane.warning.position.set(lane.x, .07, distance - path / 2);
      lane.warning.scale.y = path;
      lane.warning.material.opacity = firing ? .10 : .21 + .11 * Math.cos(elite.attackCooldown * 20);
      if (volley.firedAt !== null) {
        const kick = Math.max(0, 1 - (elapsed - volley.firedAt) / .24);
        lane.barrel.position.z = -.48 * kick * kick;
        const z = THREE.MathUtils.lerp(volley.prevZ, volley.z, alpha) - elite.z;
        lane.shell.position.set(lane.x, THREE.MathUtils.lerp(lane.height, .48, (z - balance.boss.muzzleZ) / path), z);
      }
      if (volley.impactAt !== null) {
        const fade = Math.min(1, (elapsed - volley.impactAt) / balance.boss.impactDuration);
        lane.blast.position.set(lane.x,.11,distance);
        lane.blast.scale.setScalar(.45 + fade * balance.boss.blastRadius);
        lane.blast.material.opacity = 1 - fade;
      }
    }
  }

  showDestruction(time: number, reduced = false) {
    if (!this.explosion) {
      this.explosion = tankExplosion();
      this.root.add(this.explosion.root);
    }
    this.explosion.update(time, reduced);
    const collapse = THREE.MathUtils.smoothstep(time, 0.54, 1.45);
    this.hull.position.y = -0.52 * collapse;
    this.hull.rotation.z = 0.085 * collapse;
    if (collapse > 0.6) this.hull.material = materials.eliteDead;
    for (const lane of this.lanes) {
      const age = Math.max(0, time - 0.54);
      lane.barrel.position.set(lane.x * (1 + age * 0.16),
        Math.max(0.42, lane.height + age * 3.6 - 4.8 * age * age), Math.min(age, 1.4) * 2);
      lane.barrel.rotation.set(Math.min(age, 1.35) * -0.62, lane.x * Math.min(age, 1.35) * 0.18, 0);
    }
  }

  defeat() {
    for (const lane of this.lanes) lane.warning.visible = lane.shell.visible = lane.blast.visible = false;
  }
}
