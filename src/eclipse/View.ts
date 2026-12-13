import * as T from 'three';
import { glow, glowTexture, Sculpture } from '../frost/Art';
import { selectedPilot } from '../render/Pilot';
import { bossZ, playerZ, flightTicks, laneX, spacing, type EclipseBattle } from './Battle';
import { fighter, heroX, heroZ } from './Squad';
import { empress, amber, cyan } from './Empress';
import { eruptionTime } from './Rebirth';
import { observatory } from './Observatory';

function spell(scene: T.Scene) {
  const waves = new T.Group();
  const arc = new T.MeshBasicMaterial({ color: cyan, transparent: true, depthWrite: false });
  const veil = new T.MeshBasicMaterial({
    color: cyan,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  });
  const crest = new T.Mesh(new T.PlaneGeometry(10.95, 1), veil);
  crest.position.y = 0.52;
  waves.add(crest);
  const edges = [0, 1, 2].map((i) => {
    const mesh = new T.Mesh(new T.BoxGeometry(11, 0.052, 0.085), arc);
    mesh.position.y = i * 0.5 + 0.04;
    waves.add(mesh);
    return mesh;
  });
  const feathers = new Sculpture();
  for (let i = -8; i <= 8; i++) feathers.gem(0xffd1ab, i * 0.635, 0.88, 0, 0.18, 0.95, 0.14, 0.29, true);
  const spikes = feathers.finish();
  waves.add(spikes);
  const bands = [0, 1, 2].map((i) => {
    const plane = new T.Mesh(
      new T.PlaneGeometry(spacing - 0.08, 21).rotateX(-Math.PI / 2),
      new T.MeshBasicMaterial({ color: 0xff234c, transparent: true, depthWrite: false }),
    );
    plane.position.set(laneX(i), 0.055, -2);
    const bar = new T.Mesh(
      new T.BoxGeometry(spacing - 0.04, 0.12, 0.21),
      new T.MeshBasicMaterial({ color: 0xffe79e }),
    );
    bar.position.x = laneX(i);
    const group = new T.Group();
    group.add(plane, bar);
    scene.add(group);
    return { group, plane, bar };
  });
  const fall = new Sculpture();
  for (let i = -4; i <= 4; i++) {
    fall.gem(amber, i * 1.18, 1.7, 0, 0.34, 1.68, 0.32, 0, true);
    fall.gem(0xfff2ae, i * 1.18, 1.56, 0.26, 0.12, 1.45, 0.15, 0, true);
    fall.gem(0xffc54f, i * 1.18, 3.91, 0, 0.103, 0.65, 0.1, 0, true);
  }
  const rain = fall.finish();
  const secondRow = rain.clone();
  const target = new T.Mesh(new T.PlaneGeometry(11, 4.4).rotateX(-Math.PI / 2), veil);
  target.position.set(0, 0.067, playerZ - 0.98);
  scene.add(waves, rain, secondRow, target);
  return (game: EclipseBattle, scale: number) => {
    const age = game.elapsed - (game.lastStrike?.time ?? -100);
    const attack = game.released ? game.attack : age < 10 ? game.lastStrike?.attack : undefined;
    const progress = attack ? 1 - attack.remaining / attack.travel : 0;
    const fade = progress === 1 ? 1 - age / 10 : 1;
    const z = T.MathUtils.lerp(bossZ, playerZ, progress);
    const front = attack?.move === 'front';
    waves.visible = front;
    rain.visible = attack?.move === 'back';
    target.visible = rain.visible && game.form !== 3;
    secondRow.visible = rain.visible && game.form >= 2;
    target.scale.x = scale;
    rain.position.set(0, 7.4 * (1 - progress * progress), playerZ - 1.1);
    rain.scale.set(scale, fade, 1);
    secondRow.position.set(0.37 * scale, rain.position.y + 0.22, playerZ - 2.9);
    secondRow.scale.copy(rain.scale);
    waves.position.z = z;
    waves.scale.set(scale, 0.93 * fade, 1);
    spikes.visible = game.form >= 2;
    arc.color.setHex(front ? cyan : amber);
    veil.color.copy(arc.color);
    arc.opacity = 0.94 * fade;
    veil.opacity = 0.26 * fade;
    edges[1].visible = game.form >= 2;
    for (const [i, { group, plane, bar }] of bands.entries()) {
      group.visible = attack?.safe !== undefined;
      group.scale.x = scale;
      bar.position.set(laneX(i), 0.13, z);
      const safe = attack?.safe === i;
      plane.visible = game.form !== 3;
      bar.scale.y = game.form === 3 ? 5 : 1;
      bar.material.color.setHex(game.form === 3 ? 0xff2862 : 0xffe79e);
      plane.material.color.setHex(safe ? 0xffd455 : 0xff1746);
      plane.material.opacity = (safe ? 0.26 : 0.57) * fade;
      bar.visible = !safe;
    }
  };
}

export function createView(canvas: HTMLCanvasElement, low: boolean, reduced: boolean, final: boolean) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: !low });
  renderer.setPixelRatio(Math.min(devicePixelRatio, low ? 1 : 1.75));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(40, 1, 0.15, 110);
  scene.fog = new T.Fog(0xc15671, 30, 67);
  const sun = new T.DirectionalLight(0xffe5bc, 2.1),
    rim = new T.DirectionalLight(0xff7655, 3.5);
  sun.position.set(-6, 11, 10);
  rim.position.set(4, 7, -10);
  scene.add(sun, rim, new T.HemisphereLight(0xffefff, 0xa38bff, 1.75));
  const map = glowTexture(),
    world = observatory(scene, map, final),
    queen = empress(map, final),
    magic = spell(scene);
  const lead = selectedPilot();
  const party = [fighter(lead, 0, map), fighter(lead === 'mica' ? 'rook' : 'mica', 1, map)];
  scene.add(queen.root, ...party.map((h) => h.group));
  queen.root.position.z = bossZ;
  const tracers = Array.from({ length: 4 }, () => {
    const mesh = new T.Mesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial());
    mesh.scale.set(0.081, 0.081, 0.87);
    scene.add(mesh);
    return mesh;
  });
  const hit = glow(map, 0xffb52e, 2, 0, 4.38, bossZ + 1.35);
  scene.add(hit);
  const burst = new T.InstancedMesh(
    new T.OctahedronGeometry(),
    new T.MeshBasicMaterial({ color: 0xffcd78 }),
    low || reduced ? 40 : 175,
  );
  burst.frustumCulled = false;
  const spark = new T.Object3D();
  scene.add(burst);
  let width = 0,
    height = 0,
    menu = false,
    cinematic = false,
    t = 0,
    scale = 1;
  function resize(home: boolean, intro?: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h || (width === w && height === h && menu === home && !cinematic && intro === undefined))
      return;
    if (width !== w || height !== h) renderer.setSize(w, h, false);
    width = w;
    height = h;
    menu = home;
    cinematic = intro !== undefined;
    const a = w / h;
    camera.clearViewOffset();
    camera.aspect = a;
    if (intro !== undefined) {
      const approach = reduced
        ? 0
        : T.MathUtils.smoothstep(intro, 0, eruptionTime) - T.MathUtils.smoothstep(intro, eruptionTime, 3.9);
      camera.fov = 40;
      camera.position.set(
        0,
        4.65 + 1.4 * approach,
        bossZ + Math.max(16.9 - 7.8 * approach, (13.6 - 6.7 * approach) / a),
      );
      camera.rotation.x = 0;
    } else if (home) {
      const portrait = a < 0.92;
      camera.fov = 40;
      camera.position.set(
        0,
        portrait ? 4.96 : 4.57,
        bossZ + (portrait ? Math.max(20, 10.7 / a) : Math.max(13.4, 17.5 / a)),
      );
      camera.rotation.x = 0;
      camera.setViewOffset(w, h, portrait ? 0 : -0.187 * w, portrait ? h * 0.206 : 0, w, h);
    } else {
      const narrow = T.MathUtils.clamp((0.92 - a) / 0.52, 0, 1);
      camera.position.set(0, 7.95 + 1.45 * narrow, 17.5 + 1.35 * narrow);
      // Frame the higher wing tips while leaving room for a backward roll.
      camera.rotation.x = (final ? -0.276 : -0.288) - 0.067 * narrow;
      camera.fov = (final ? 45.5 : 42) + 6 * narrow;
      scale = Math.min(1, a * 1.29);
      world.bridge.scale.x = scale;
    }
    camera.updateProjectionMatrix();
  }
  return (game: EclipseBattle, home: boolean, dt: number, ending: number, intro?: number) => {
    resize(home, intro);
    if (!reduced) t += dt;
    world.animate(t, reduced ? 0 : dt, game.form >= 2);
    queen.animate(game, t, reduced, home ? 0 : intro);
    queen.root.rotation.y = home ? -0.19 + 0.055 * Math.sin(t) : 0;
    const won = game.result === 'won';
    queen.root.scale.setScalar(won ? 1 - T.MathUtils.smoothstep(ending, 0.09, 0.55) : 1);
    for (const hero of party) {
      hero.group.visible = !home && !cinematic;
      if (hero.group.visible) hero.animate(game, t, scale, reduced);
    }
    magic(game, scale);
    for (const [i, mesh] of tracers.entries()) {
      const shot = game.shots[i];
      mesh.visible = !!shot && !game.result;
      if (!shot) continue;
      const p = shot.age / flightTicks;
      const side = Math.floor((game.elapsed - shot.age + 1) / 10) % 2 ? -1 : 1;
      const size = Math.min(1, scale + 0.26);
      const start =
        (shot.x * scale + heroX(shot.hero) * Math.min(1, scale + 0.15)) * 0.89 + side * 0.36 * size;
      mesh.position.set(
        start * (1 - p),
        T.MathUtils.lerp(1.99 * size, 4.39, p),
        T.MathUtils.lerp(heroZ(shot.hero) - 1.64 * size, bossZ + 1, p),
      );
      mesh.lookAt(0, 4.39, bossZ + 1);
      mesh.material.color.setHex(shot.hero ? 0xffc846 : cyan);
    }
    const eruption = intro !== undefined && intro >= eruptionTime && intro < eruptionTime + 1.5;
    const age = eruption
      ? intro - eruptionTime
      : won
        ? ending
        : game.transform
          ? (90 - game.transform) / 60
          : -1;
    burst.visible = age >= 0;
    if (final) {
      burst.material.color.setHex(eruption ? 0xff397d : 0xffcd78);
      hit.material.color.setHex(eruption ? 0xdb2074 : 0xffb52e);
    }
    if (burst.visible) {
      for (let i = 0; i < burst.count; i++) {
        const angle = i * 2.4,
          r = ((i % 9) + 3) * age * (reduced ? 0.35 : 1);
        spark.position.set(
          Math.sin(angle) * r,
          4 + Math.cos(angle) * r + age * (3 - 4 * age),
          bossZ + Math.sin(17 * i) * r * 0.62,
        );
        spark.scale.set(0.057, 0.23, 0.08).multiplyScalar(Math.max(0, 1 - age / 1.5));
        spark.rotation.set(age * i, 0, angle);
        spark.updateMatrix();
        burst.setMatrixAt(i, spark.matrix);
      }
      burst.instanceMatrix.needsUpdate = true;
    }
    hit.visible =
      !home && !reduced && (age >= 0 || (!game.roll && !game.result && game.elapsed > flightTicks));
    hit.scale.setScalar(age >= 0 ? 14 * Math.max(0, 1 - age * 1.45) : 1.1 + 0.35 * Math.cos(t * 35));
    renderer.render(scene, camera);
  };
}
