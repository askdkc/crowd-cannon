import * as T from 'three';
import { createRng } from '../game/rng';
import { Sculpture, glow } from './Art';

function sky(aspect: number) {
  const rng = createRng(913),
    rand = () => rng.next();
  const canvas = document.createElement('canvas');
  const h = 1080,
    w = Math.min(3200, Math.round(h * aspect));
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0a1240');
  bg.addColorStop(0.29, '#2365a2');
  bg.addColorStop(0.5, '#82e3f4');
  bg.addColorStop(1, '#241e69');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 1000; i++) {
    ctx.fillStyle = 'rgba(218,245,255,' + rand() + ')';
    const x = w * rand(),
      y = h * rand() * 0.52;
    ctx.fillRect(x, y, 2, 2);
    if (i % 27 === 0) {
      ctx.fillRect(x - 3, y, 8, 1);
      ctx.fillRect(x, y - 3, 1, 8);
    }
  }
  ctx.globalCompositeOperation = 'screen';
  for (let j = 0; j < 3; j++) {
    const ribbon = ctx.createLinearGradient(0, -310, 0, 34);
    ribbon.addColorStop(0, '#563ff500');
    ribbon.addColorStop(0.65, j === 1 ? '#9266ff4a' : '#10f9d249');
    ribbon.addColorStop(0.93, j === 1 ? '#c371ff80' : '#27ffc8ad');
    ribbon.addColorStop(1, '#30f6eb00');
    ctx.fillStyle = ribbon;
    for (let x = 0; x < w; x++) {
      const a = (x / h) * 5 + j * 1.9,
        y = 150 + j * 54 + 77 * Math.sin(a) + 19 * Math.sin(3 * a + 0.4) + 5 * Math.sin(6 * a);
      ctx.setTransform(1, 0, -0.31, 1, x, y);
      ctx.globalAlpha = 0.57 + 0.22 * rand() + 0.16 * Math.sin(x * 0.11);
      ctx.fillRect(0, -310, 1.12, 345);
    }
  }
  ctx.resetTransform();
  ctx.globalAlpha = 1;
  const moonX = w * 0.79,
    moonY = 174;
  const aura = ctx.createRadialGradient(moonX, moonY, 35, moonX, moonY, 173);
  aura.addColorStop(0, '#a9efff');
  aura.addColorStop(1, '#408afb00');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, w, h);
  ctx.beginPath();
  ctx.arc(moonX, moonY, 51, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffea';
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  for (let layer = 0; layer < 3; layer++) {
    const base = 520 + layer * 130;
    for (let x = -100; x < w + 220; x += 85 + rand() * 140) {
      const y = base - 110 - rand() * 155,
        r = 150 + rand() * 210;
      const triangle = (c: string, ...p: number[]) => {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let i = 0; i < p.length; i += 2) ctx.lineTo(x + p[i], y + p[i + 1]);
        ctx.fill();
      };
      triangle(['#517ec1', '#35578e', '#223b74'][layer], -r, base - y, 0, base - y, r, base - y);
      triangle(['#7bafdc', '#547eb1', '#395589'][layer], -r, base - y, -r * 0.31, base - y);
      triangle(
        '#b0ddfa',
        -r * 0.38,
        (base - y) * 0.38,
        -r * 0.18,
        (base - y) * 0.29,
        -r * 0.19,
        (base - y) * 0.47,
        -r * 0.04,
        (base - y) * 0.17,
        r * 0.23,
        (base - y) * 0.23,
      );
    }
    const mist = ctx.createLinearGradient(0, base - 145, 0, base + 85);
    mist.addColorStop(0, '#70cef900');
    mist.addColorStop(0.65, '#68b7ec');
    mist.addColorStop(1, '#3065ab');
    ctx.fillStyle = mist;
    ctx.fillRect(0, base - 145, w, h);
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  return tex;
}

function stone() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const rng = createRng(415);
  ctx.fillStyle = '#273f65';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4; i++)
    for (let j = -1; j < 3; j++) {
      const x = j * 256 + (i % 2) * 128,
        y = i * 128;
      const tile = ctx.createLinearGradient(x, y, x + 247, y + 127);
      tile.addColorStop(0, '#93bdd9');
      tile.addColorStop(0.15, '#7597bf');
      tile.addColorStop(1, '#435f90');
      ctx.fillStyle = tile;
      ctx.fillRect(x + 1, y + 1, 253, 125);
      ctx.fillStyle = '#ccf6ff99';
      ctx.fillRect(x + 4, y + 2, 248, 2);
      for (let k = 0; k < 65; k++) {
        ctx.fillStyle = 'rgba(205,242,255,' + rng.next() * 0.21 + ')';
        ctx.fillRect(x + 244 * rng.next(), y + 125 * rng.next(), rng.next() * 17, 1.5);
      }
    }
  ctx.translate(256, 256);
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = '#b2ecff60';
  ctx.lineWidth = 4;
  for (const size of [26, 42, 52]) ctx.strokeRect(-size, -size, size * 2, size * 2);
  const map = new T.CanvasTexture(canvas);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.repeat.set(3, 14);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

export function fjord(scene: T.Scene, map: T.Texture, low: boolean) {
  const rng = createRng(87),
    rand = () => rng.next();
  const s = new Sculpture(),
    snow = 0xb8daf7,
    slate = 0x354579,
    amber = 0xffcf76;
  const floor = new T.Mesh(
    new T.PlaneGeometry(10.8, 50.4),
    new T.MeshStandardMaterial({ map: stone(), roughness: 0.48 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.z = -5.4;
  scene.add(floor);
  s.box(slate, 0, -1.56, -9, 11.5, 3, 43.2);
  for (const side of [-1, 1]) {
    s.box(0x94eaff, side * 1.8, 0.015, -5.4, 0.04, 0.02, 50.4, 0, true);
    s.box(0xffc564, side * 5.23, 0.03, -9, 0.06, 0.02, 43.2, 0, true);
    for (let z = -30; z < 13; z += 2) {
      const x = side * 5.78;
      s.box(slate, x, 0.22, z, 0.76, 0.58, 1.96);
      s.box(snow, x, 0.56, z, 0.81, 0.13, 1.96);
      if ((z + 30) % 6 === 0) {
        s.box(slate, x, 0.89, z, 0.94, 1.78, 0.94);
        s.box(0x6b97bf, x, 1.69, z, 1.07, 0.21, 1.07);
        s.box(snow, x, 1.84, z, 1.12, 0.13, 1.12);
        s.box(amber, x, 2.23, z, 0.45, 0.71, 0.45, 0, true);
        s.part(new T.ConeGeometry(0.57, 0.57, 4), slate, x, 2.84, z, 1, 1, 1, 0, 0.78);
        scene.add(glow(map, 0xff942c, 3.2, x, 2.24, z + 0.28));
      } else {
        for (let k = 0; k < 3; k++)
          s.gem(
            k === 1 ? 0x35dbff : 0x8fbdff,
            x + side * (0.68 + k * 0.32),
            0.37,
            z + rand(),
            0.51,
            1 + rand() * 2,
            0.45,
            -side * rand() * 0.65,
          );
      }
    }
    for (let i = 0; i < 32; i++) {
      const z = rand() * 43 - 35,
        x = side * (8 + rand() * 19),
        y = -2 - rand() * 7,
        r = 1.6 + rand() * 1.8;
      s.part(new T.DodecahedronGeometry(), slate, x, y - 4, z, r, 5, r);
      s.part(new T.DodecahedronGeometry(), snow, x, y + 0.2, z, r * 0.91, 0.91, r * 0.91);
      for (let j = 0; j < 3; j++) {
        const h = r * (0.84 + j * 0.43);
        s.part(
          new T.ConeGeometry(1, 1, 7),
          0x174b65,
          x,
          y + h,
          z,
          r * (0.54 - 0.1 * j),
          r * 1.25,
          r * (0.54 - 0.1 * j),
        );
        s.part(
          new T.ConeGeometry(1, 1, 7),
          0x80a6d3,
          x,
          y + h + 0.31 * r,
          z,
          r * (0.4 - 0.08 * j),
          r * 0.92,
          r * (0.49 - 0.1 * j),
        );
      }
    }
  }
  // Distant palace across the ravine.
  for (let i = -7; i <= 7; i++) {
    const x = i * 4.15,
      z = -37 + rand() * 6,
      h = 6 + rand() * 6 + (i === 0 ? 5 : 0);
    s.box(0x334586, x, h / 2 - 2, z, 4.1, h + 4, 4);
    s.box(0xb6e5ff, x, h, z, 4.58, 0.38, 4.58);
    s.part(new T.ConeGeometry(3, 4.8, 4), 0x39477c, x, h + 2.5, z, 1, 1, 1, 0, 0.785);
    s.gem(amber, x, h + 5.1, z, 0.15, 0.56, 0.15, 0, true);
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 3; k++) {
        s.box(amber, x + (j - 1) * 0.9, h - 1.6 - k * 2.2, z + 2.04, 0.3, 1.18, 0.07, 0, true);
      }
  }
  scene.add(s.finish());
  const snowflakes = new T.BufferGeometry(),
    p = new Float32Array((low ? 260 : 950) * 3);
  for (let i = 0; i < p.length; i += 3) {
    p[i] = rand() * 46 - 23;
    p[i + 1] = rand() * 24;
    p[i + 2] = rand() * 43 - 31;
  }
  snowflakes.setAttribute('position', new T.BufferAttribute(p, 3));
  const flurry = new T.Points(
    snowflakes,
    new T.PointsMaterial({ map, size: 0.17, transparent: true, depthWrite: false, opacity: 0.88 }),
  );
  scene.add(flurry);
  let aspect = 0;
  return {
    resize(a: number) {
      if (Math.abs(aspect - a) < 0.01) return;
      aspect = a;
      if (scene.background instanceof T.Texture) scene.background.dispose();
      scene.background = sky(a);
    },
    animate(dt: number, t: number) {
      flurry.position.x = 1.5 * Math.sin(0.4 * t);
      for (let i = 1; i < p.length; i += 3) {
        p[i] -= dt * (1.1 + (i % 11) * 0.11);
        if (p[i] < -2) p[i] += 24;
      }
      snowflakes.attributes.position.needsUpdate = true;
    },
  };
}
