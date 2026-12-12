import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeLabelTexture } from '../render/WorldLabels';
import { FrostBattle, bossZ, playerZ, lanes, type Event } from './Battle';
import { glow, glowTexture } from './Art';
import { monarch } from './Monarch';
import { pilot, selectedPilot } from '../render/Pilot';
import { tankExplosion } from '../render/TankExplosion';
import { fjord } from './Fjord';

const dummy = new T.Object3D();
class Batch extends T.InstancedMesh {
  constructor(scene: T.Scene, geometry: T.BufferGeometry, material: T.Material, capacity: number) {
    super(geometry, material, capacity);
    this.frustumCulled = false;
    this.instanceMatrix.setUsage(T.DynamicDrawUsage);
    scene.add(this);
  }
  put(x: number, y: number, z: number, w: number, h = w, d = w, yaw = 0, roll = 0) {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, yaw, roll);
    dummy.scale.set(w, h, d);
    dummy.updateMatrix();
    this.setMatrixAt(this.count++, dummy.matrix);
  }
}
function label(text: string, color: string) {
  const map = makeLabelTexture(text, { color, font: 85 });
  const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthWrite: false }));
  sprite.scale.set(3.1, 1.55, 1);
  return sprite;
}
function band(scene: T.Scene, x: number) {
  const warning = new T.Mesh(
    new T.PlaneGeometry(3.5, 26),
    new T.MeshBasicMaterial({ color: 0xff154a, transparent: true, depthWrite: false }),
  );
  warning.rotation.x = -Math.PI / 2;
  warning.position.set(x, 0.065, -5);
  const danger = label('!', '#ff5533');
  danger.position.set(x, 1.85, 2.8);
  const bonus = label('×2', '#ffe15a');
  bonus.position.set(x, 1.9, -12);
  const front = new T.Mesh(
    new T.BoxGeometry(3.49, 0.06, 0.21),
    new T.MeshBasicMaterial({ color: 0xffe4a8 }),
  );
  scene.add(warning, danger, bonus, front);
  return { warning, danger, bonus, front };
}

export async function createView(canvas: HTMLCanvasElement, low: boolean, reduced: boolean) {
  const gl = new T.WebGLRenderer({ canvas, antialias: !low });
  gl.setPixelRatio(Math.min(window.devicePixelRatio, low ? 1 : 1.75));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(49, 1, 0.2, 130);
  scene.fog = new T.Fog(0x87bdec, 31, 72);
  scene.add(new T.HemisphereLight(0xd4f1ff, 0x9a91fe, 1.65));
  const key = new T.DirectionalLight(0xfff2dc, 2.26),
    rim = new T.DirectionalLight(0x54eaff, 3.5);
  key.position.set(-8, 16, 11);
  rim.position.set(4, 6, -9);
  scene.add(key, rim);
  const map = glowTexture(),
    world = fjord(scene, map, low),
    king = monarch(map);
  const burst = tankExplosion(true);
  burst.root.position.z = bossZ;
  let burstAge = Infinity;
  scene.add(king.root, burst.root);
  const loader = new GLTFLoader();
  const [gun, upgrade, mobs] = await Promise.all(
    ['cannon_triple', 'cannon_nine', 'mob_red'].map(
      async (name) =>
        (await loader.loadAsync(import.meta.env.BASE_URL + 'assets/models/' + name + '.glb')).scene,
    ),
  );
  const carrier = new T.Group();
  const driver = pilot(selectedPilot(), true);
  driver.position.set(0, .64, .51);
  driver.scale.setScalar(.89);
  carrier.add(gun, upgrade, driver);
  carrier.scale.setScalar(1.27);
  scene.add(carrier);
  const mob = mobs.getObjectByProperty('isMesh', true) as T.Mesh;
  const red = new Batch(scene, mob.geometry, mob.material as T.Material, 240);
  const shadows = new Batch(
    scene,
    new T.PlaneGeometry().rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x0b1338, map, transparent: true, opacity: 0.9, depthWrite: false }),
    260,
  );
  const shots = new Batch(
    scene,
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({ color: 0xfff7bc }),
    70,
  );
  const streaks = new Batch(
    scene,
    new T.ConeGeometry(1, 1, 7).rotateX(Math.PI / 2),
    new T.MeshBasicMaterial({ color: 0x17ddff }),
    70,
  );
  const ice = new Batch(
    scene,
    new T.OctahedronGeometry(),
    new T.MeshStandardMaterial({
      color: 0xb8fbff,
      emissive: 0x1879ac,
      flatShading: true,
    }),
    90,
  );
  const strikes: number[] = [0, 0, 0];
  const shards = new Batch(scene, new T.OctahedronGeometry(), new T.MeshBasicMaterial(), 400);
  const batches = [red, shadows, shots, streaks, shards, ice];
  const bands = lanes.map((x) => band(scene, x));
  const crystals = lanes.map(() => {
    const group = new T.Group();
    const gem = new T.Mesh(
      new T.OctahedronGeometry(),
      new T.MeshStandardMaterial({ color: 0xffc229, emissive: 0x9d4704, flatShading: true }),
    );
    gem.scale.set(0.8, 1.24, 0.8);
    const sign = label('+1', '#ffe466');
    sign.position.y = 1.58;
    group.add(gem, sign, glow(map, 0xff9f15, 3.8, 0, 0, 0));
    scene.add(group);
    return { gem, group };
  });
  const sparks: {
    x: number;
    y: number;
    z: number;
    dx: number;
    dy: number;
    dz: number;
    life: number;
    color: T.Color;
  }[] = [];
  function effect(e: Event, won: boolean) {
    if (['fire', 'warning'].includes(e.kind)) return;
    if (e.kind === 'strike' && !reduced) strikes[lanes.indexOf(e.x)] = 1;
    const big = e.kind === 'clear' && won;
    if (big) burstAge = 0;
    const count = big ? 150 : e.kind === 'hit' ? 5 : 28;
    const color = new T.Color(
      e.kind === 'hurt' || e.kind === 'strike' ? 0xff385c : e.kind === 'power' ? 0xffcc26 : 0x97faff,
    );
    for (let i = 0; i < (reduced ? 3 : count); i++) {
      if (sparks.length >= 400) sparks.shift();
      const speed = big ? 22 : 7;
      sparks.push({
        x: e.x,
        y: big || e.z === bossZ + 1 ? 4 : 1,
        z: e.kind === 'strike' ? e.z - Math.random() * 23 : e.z,
        dx: (Math.random() - 0.5) * speed,
        dy: Math.random() * speed * 0.8,
        dz: (Math.random() - 0.4) * speed,
        color: i % 3 ? color : new T.Color(big ? 0xffc940 : 0xffffff),
        life: big ? 1.9 : 0.45,
      });
    }
  }
  let t = 0,
    width = 0,
    height = 0,
    wasMenu = false;
  function resize(menu: boolean) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w === width && h === height && menu === wasMenu) return;
    width = w;
    height = h;
    wasMenu = menu;
    gl.setSize(w, h, false);
    const a = w / h;
    world.resize(a);
    camera.clearViewOffset();
    camera.aspect = a;
    if (menu) {
      const portrait = a < 0.92;
      camera.position.set(
        0,
        portrait ? 5.6 : 4.2,
        portrait ? Math.max(19, 11 / a) : Math.max(12.8, 18.6 / a),
      );
      camera.rotation.x = 0;
      camera.fov = 46;
      camera.setViewOffset(w, h, portrait ? 0 : -w * 0.184, portrait ? h * 0.24 : 0, w, h);
    } else {
      const narrow = T.MathUtils.clamp((0.91 - a) / 0.5, 0, 1);
      camera.position.set(0, 11.8 + narrow * 4, 18 + narrow * 7);
      camera.rotation.x = -0.46 - narrow * 0.006;
      camera.fov = 49 + narrow * 14;
    }
    camera.updateProjectionMatrix();
  }
  function render(game: FrostBattle, menu: boolean, dt: number) {
    resize(menu);
    if (!reduced) t += dt;
    world.animate(reduced ? 0 : dt, t);
    for (const b of batches) b.count = 0;
    burstAge += dt;
    burst.update(burstAge, reduced);
    king.root.visible = menu || game.result !== 'won' || burstAge < .39;
    king.root.scale.setScalar(game.result === 'won' ? 1-T.MathUtils.smoothstep(burstAge,.225,.39) : 1);
    const approach = reduced ? 1 : T.MathUtils.smoothstep(game.time, 0, 36);
    king.root.position.z = menu ? 0 : game.boss ? T.MathUtils.lerp(-26, bossZ, approach) : -26;
    king.root.rotation.y = menu ? -0.32 + 0.09 * Math.sin(0.8 * t) : 0;
    const charge = game.storm ? 1 - game.storm.remaining / game.storm.duration : 0;
    king.animate(t, game.storm, reduced, game.boss);
    for (const [i, { warning, danger, bonus, front }] of bands.entries()) {
      if (strikes[i] > 0) {
        strikes[i] = Math.max(0, strikes[i] - dt / (game.boss ? 0.16 : 0.44));
        const height = Math.sin(Math.PI * strikes[i]);
        for (let n = 0; n < 30; n++) {
          const x = lanes[i] + ((n % 3) - 1) * 0.94;
          ice.put(
            x,
            0,
            6 - Math.floor(n / 3) * 2.45,
            0.47,
            height * (1.3 + 0.29 * (n % 5)),
            0.57,
            n,
            0.17 * Math.sin(n),
          );
        }
      }
      warning.visible = danger.visible = game.showBands && !!game.storm?.danger.includes(i);
      front.visible = game.boss && warning.visible && !reduced;
      front.position.set(lanes[i], 0.14, T.MathUtils.lerp(bossZ, playerZ, charge));
      warning.material.opacity = 0.29 + charge * 0.5;
      bonus.visible = game.boss && !game.result && i === game.weakLane && !warning.visible;
    }
    for (const c of crystals) c.group.visible = false;
    gun.visible = !menu && game.power < 5;
    upgrade.visible = !menu && game.power >= 5;
    carrier.visible = !menu;
    if (!menu) {
      carrier.position.set(game.x, 0.06, playerZ);
      shadows.put(game.x, 0.04, playerZ, 4.5, 1, 3.4);
      for (const g of game.groups) {
        const x = lanes[g.lane];
        if (g.crystal) {
          const c = crystals[g.lane];
          c.group.visible = true;
          c.group.position.set(x, 1.28 + Math.sin(t * 3) * 0.12, g.z);
          c.gem.rotation.y = t * 2;
          shadows.put(x, 0.04, g.z, 3, 1, 2);
        } else {
          const n = Math.ceil((g.hp / g.max) * (g.max > 70 ? 20 : 12));
          for (let i = 0; i < n; i++) {
            const px = x + ((i % 4) - 1.5) * 0.76,
              z = g.z - Math.floor(i / 4) * 0.81;
            const run = Math.sin(t * 12 + i * 3.7);
            red.put(px, 0.04 + Math.abs(run) * 0.13, z, 1.08, 1.12, 1.08, Math.PI, run * 0.1);
            shadows.put(px, 0.038, z, 1.53, 1, 1.2);
          }
        }
      }
      for (const v of game.volleys) {
        for (let i = 0; i < v.power; i++) {
          const row = Math.floor(i / 3);
          const cols = Math.min(3, v.power - row * 3);
          const x = lanes[v.lane] + ((i % 3) - (cols - 1) / 2) * 0.48;
          const rise = game.boss ? T.MathUtils.smoothstep(-v.z, 2, 16) * 2.7 : 0;
          const y = 0.95 + row * 0.42 + rise;
          shots.put(x, y, v.z, 0.135, 0.135, 0.29);
          streaks.put(x, y, v.z + 0.54, 0.11, 0.11, 0.98);
        }
      }
    }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const p = sparks[i];
      p.life -= dt;
      p.dy -= dt * 19;
      p.x += dt * p.dx;
      p.y += dt * p.dy;
      p.z += dt * p.dz;
      if (p.life <= 0 || p.y < 0) {
        sparks.splice(i, 1);
        continue;
      }
      shards.setColorAt(shards.count, p.color);
      shards.put(p.x, p.y, p.z, 0.09, 0.22, 0.08, p.life * 9, p.life * 13);
    }
    for (const b of batches) {
      b.instanceMatrix.needsUpdate = true;
      if (b.instanceColor) b.instanceColor.needsUpdate = true;
    }
    gl.render(scene, camera);
  }
  return {
    render,
    effect,
    reset() {
      burstAge = Infinity;
      sparks.length = 0;
      strikes.fill(0);
    },
  };
}
