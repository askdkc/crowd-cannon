import * as T from 'three';
import { Sculpture, glow } from '../frost/Art';
import { createRng } from '../game/rng';
import { bossZ, spacing } from './Battle';

function twilight(final: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1280;
  const c = canvas.getContext('2d')!;
  const bg = c.createLinearGradient(0, 0, 0, 1280);
  const sky = final
    ? ['#08021e', '#240d4d', '#741057', '#eb2750', '#ff645d', '#482350', '#180d30']
    : ['#1a123f', '#653369', '#da5577', '#ffa658', '#ffc082', '#673973', '#23153c'];
  sky.forEach((color, i) => bg.addColorStop([0, 0.19, 0.32, 0.41, 0.47, 0.67, 1][i], color));
  c.fillStyle = bg;
  c.fillRect(0, 0, 2048, 1280);
  const rng = createRng(428),
    rand = () => rng.next();
  for (let i = 0; i < 990; i++) {
    const x = rand() * 2048,
      y = rand() * 510;
    c.fillStyle = 'rgba(255,237,189,' + rand() + ')';
    c.fillRect(x, y, 2, 2);
    if (i % 24 === 0) {
      c.fillRect(x - 5, y, 11, 1);
      c.fillRect(x, y - 5, 1, 11);
    }
  }
  if (final) c.globalAlpha = 0.27;
  for (let j = 0; j < 6; j++) {
    c.fillStyle = ['#fc938697', '#ffcf978a', '#8f477f77', '#713267aa', '#4d245da8', '#361f52'][j];
    for (let i = 0; i < 75; i++) {
      const x = rand() * 2048,
        y = 310 + j * 105 + rand() * 130 + 64 * Math.sin(x * 0.006 + j);
      c.beginPath();
      c.ellipse(x, y, 24 + rand() * 190, 2 + rand() * 16, -0.045, 0, Math.PI * 2);
      c.fill();
    }
  }
  for (let i = 0; i < 4; i++) {
    c.fillStyle = ['#b45874', '#954872', '#603165', '#351d4c'][i];
    c.beginPath();
    c.moveTo(0, 1280);
    for (let x = 0; x < 2100; x += 20)
      c.lineTo(x, 670 + i * 124 + Math.sin(x * 0.012 + i) * 64 - rand() * 61);
    c.lineTo(2100, 1280);
    c.fill();
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}

export function observatory(scene: T.Scene, map: T.Texture, final: boolean) {
  scene.background = twilight(final);
  const gold = 0xf6b45b,
    stone = 0x332546,
    shade = 0x21172f,
    light = 0xffdd90;
  const floor = new Sculpture(),
    spires = new Sculpture(),
    halo = new Sculpture();
  floor.box(stone, 0, -0.34, -3, 11, 0.66, 25);
  for (let i = -1; i <= 1; i++) {
    for (let j = 0; j < 12; j++) {
      floor.box(
        (i + j) % 2 ? 0x54416a : 0x4b375e,
        i * spacing,
        -0.046,
        8 - j * 2,
        0.98 * spacing,
        0.09,
        1.962,
      );
    }
  }
  for (const s of [-1, 1]) {
    for (const x of [spacing * 0.5, spacing * 1.5, 5.39]) floor.box(gold, x * s, 0.005, -3, 0.04, 0.014, 24);
    for (let j = 0; j < 13; j++) {
      floor.gem(gold, s * spacing * 0.5, 0.02, 8 - j * 2, 0.122, 0.018, 0.28);
      floor.box(stone, s * 5.66, -0.095, 8 - j * 2, 0.54, 0.45, 1.93);
      floor.box(gold, s * 5.66, 0.14, 8 - j * 2, 0.15, 0.026, 1.93);
    }
    for (let j = 0; j < 7; j++) {
      const x = s * 5.64,
        z = 8 - j * 4;
      floor.box(shade, x, 0.48, z, 0.71, 0.96, 0.71);
      floor.box(gold, x, 0.87, z, 0.79, 0.12, 0.79);
      floor.gem(light, x, 1.39, z, 0.27, 0.55, 0.27, 0, true);
      floor.gem(gold, x, 0.63, z + 0.39, 0.17, 0.26, 0.09);
    }
    for (let j = 0; j < 23; j++) {
      const far = j >= 6;
      const x = s * (far ? 8 + (j - 6) * 2.4 : 8 + j * 1.17),
        z = far ? -32 - 6 * Math.sin(j) : -3 - j * 4.3;
      const y = far ? 9 + Math.sin(j * 3.4) * 6 : 5 + Math.sin(j * 2.84) * 3;
      const w = far ? 1.19 : 0.83;
      spires.box(stone, x, y - 14, z, w * 2, 28, w * 2);
      spires.box(shade, x, y - 0.48, z, 2.44 * w, 0.7, 2.44 * w);
      spires.box(gold, x, y - 0.14, z, 2.5 * w, 0.09, 2.5 * w);
      spires.part(new T.ConeGeometry(1, 1, 4), shade, x, y + 2 * w, z, 1.63 * w, 4 * w, 1.63 * w, 0, 0.785);
      spires.gem(light, x, y + 4 * w, z, 0.105, 0.8, 0.105, 0, true);
      for (let k = -1; k <= 1; k++) {
        spires.box(0xffae57, x + k * w * 0.59, y - 2.7, z + w + 0.014, 0.09, 2.44, 0.04, 0, true);
        spires.box(gold, x + k * w * 0.59, y - 5, z + w + 0.02, 0.057, 1.17, 0.04);
      }
    }
  }
  const wheel = new Sculpture();
  for (const r of [1.22, 1.34, 2.92, 3.04, 4.66]) wheel.ring(gold, 0, 0, 0, r, 0.019);
  for (let i = 0; i < 32; i++) {
    const a = (Math.PI * i) / 16;
    wheel.gem(gold, 3 * Math.sin(a), 3 * Math.cos(a), 0, i % 4 ? 0.054 : 0.2, i % 4 ? 0.22 : 0.66, 0.046, -a);
  }
  const seal = wheel.finish();
  seal.rotation.x = -Math.PI / 2;
  seal.position.set(0, 0.021, 3);
  const bridge = floor.finish();
  bridge.add(seal);
  scene.add(bridge, spires.finish());
  // The occulter and its graduated corona frame the queen at both camera distances.
  const sun = new T.Group();
  const disk = new T.Mesh(new T.CircleGeometry(4.13, 128), new T.MeshBasicMaterial({ color: 0x33132f }));
  sun.add(disk, glow(map, 0xff711d, 24, 0, 0, -0.25));
  for (const [radius, tube, c] of [
    [4.12, 0.118, 0xff8736],
    [4.1, 0.049, 0xfffaca],
    [4.4, 0.021, light],
    [3.82, 0.017, gold],
    [3.69, 0.01, gold],
  ])
    halo.part(new T.TorusGeometry(radius, tube, 6, 128), c, 0, 0, 0.02, 1, 1, 1, 0, 0, true);
  for (let i = 0; i < 80; i++) {
    const a = (Math.PI * i) / 40,
      long = i % 10 === 0;
    const r = long ? 4.56 : 4.33;
    halo.gem(
      light,
      r * Math.sin(a),
      r * Math.cos(a),
      0.03,
      long ? 0.086 : 0.025,
      long ? 0.61 : 0.14,
      0.045,
      -a,
      true,
    );
    if (long) halo.gem(light, r * Math.sin(a), r * Math.cos(a), 0.03, 0.25, 0.074, 0.042, -a, true);
  }
  const dial = halo.finish();
  if (final) {
    dial.traverse((mesh) => {
      if (mesh instanceof T.Mesh) mesh.material.color.setHex(0xff3981);
    });
  }
  sun.add(dial);
  sun.position.set(0, 5.42, bossZ - 3.55);
  scene.add(sun);
  const rng = createRng(615);
  const stars = new T.BufferGeometry(),
    points = new Float32Array(360 * 3);
  for (let i = 0; i < points.length; i += 3) {
    points[i] = (rng.next() - 0.5) * 30;
    points[i + 1] = rng.next() * 15 - 3;
    points[i + 2] = rng.next() * 24 - 17;
  }
  stars.setAttribute('position', new T.BufferAttribute(points, 3));
  const embers = new T.Points(
    stars,
    new T.PointsMaterial({ color: 0xffc072, size: 0.077, transparent: true, depthWrite: false }),
  );
  scene.add(embers);
  return {
    bridge,
    animate(t: number, dt: number, second: boolean) {
      dial.rotation.z = t * 0.053;
      disk.material.color.setHex(final ? 0x1a062f : second ? 0x741034 : 0x33132f);
      for (let i = 1; i < points.length; i += 3)
        points[i] = ((points[i] + dt * (0.6 + (i % 5) * 0.24) + 3) % 15) - 3;
      stars.attributes.position.needsUpdate = true;
      embers.position.x = Math.sin(t * 0.76) * 0.52;
    },
  };
}
