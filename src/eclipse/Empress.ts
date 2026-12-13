import * as T from 'three';
import { Sculpture, glow } from '../frost/Art';
import { rebirth } from './Rebirth';
import type { EclipseBattle } from './Battle';

const gold = 0xffbb50,
  pearl = 0xfff0ae,
  ink = 0x281441,
  silk = 0x8d164e,
  ruby = 0xff285d;
export const cyan = 0x45fff2,
  amber = 0xffab33;
const sides = [-1, 1];

// Paint the eyes on the curved face so they follow the head in profile.
function portrait(fallen = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffdac3';
  ctx.fillRect(0, 0, 1024, 512);
  ctx.translate(256, 256);
  function oval(color: string, x: number, y: number, w: number, h: number) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of sides) {
    ctx.save();
    ctx.scale(s, 1);
    const blush = ctx.createRadialGradient(101, 50, 1, 101, 50, 60);
    blush.addColorStop(0, '#ff716f99');
    blush.addColorStop(1, '#ff716f00');
    ctx.fillStyle = blush;
    ctx.fillRect(40, -10, 122, 122);
    ctx.fillStyle = '#57213f';
    ctx.fill(new Path2D('M21 -24 Q91 -68 127 -42 Q91 -56 40 -21 Z'));
    ctx.fillStyle = '#fff6e9';
    ctx.fill(new Path2D('M24 13 Q57 -17 111 -1 Q99 41 47 32Z'));
    oval('#4b1835', 67, 13, 22, 23);
    oval('#ca2850', 67, 14, 18, 20);
    oval('#ffad43', 67, 23, 15, 9);
    oval('#301328', 67, 11, 11, 16);
    oval('#fffef8', 59, 6, 6, 6);
    oval('#fff5b1', 76, 22, 3, 3);
    ctx.fillStyle = '#2d1533';
    ctx.fill(
      new Path2D('M17 18 Q49 -17 97 -12 L129 -22 L112 -6 L134 -10 Q115 6 100 17 L104 3 Q58 -10 17 18'),
    );
    ctx.fillStyle = '#ae4755';
    ctx.fill(new Path2D('M32 22 Q56 42 97 27 Q57 47 32 22'));
    ctx.restore();
  }
  oval('#d78877', 0, 57, 6, 3);
  ctx.fillStyle = '#b2254a';
  ctx.fill(new Path2D('M-28 82 Q-6 85 0 81 Q9 85 28 79 Q0 102 -28 82'));
  oval('#ffaf9d', 0, 89, 9, 2);
  if (fallen) {
    ctx.fillStyle = '#57266270';
    ctx.fillRect(-256, -256, 1024, 512);
    for (const s of sides) {
      ctx.save();
      ctx.scale(s, 1);
      ctx.fillStyle = '#1a061e';
      ctx.fill(new Path2D('M13 5 Q65 -10 141 -42 L106 7 L85 60 L81 29 Q45 43 13 5'));
      ctx.fillStyle = '#ff1252';
      ctx.fill(new Path2D('M21 9 Q66 7 109 -13 Q73 52 21 9'));
      oval('#fff9a6', 66, 12, 5, 11);
      ctx.restore();
    }
    ctx.fillStyle = '#49052b';
    ctx.fill(new Path2D('M-39 73 Q0 93 39 73 Q0 114 -39 73'));
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

function face(map: T.Texture) {
  const geo = new T.SphereGeometry(1, 64, 40);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i);
    const nose = z > 0 ? 0.075 * Math.exp(-80 * x * x - 45 * (y + 0.27) ** 2) : 0;
    p.setXYZ(i, x * (0.82 + 0.32 * Math.min(y, 0)), y, z * 0.77 + nose + 0.13 * Math.max(-y, 0));
  }
  geo.computeVertexNormals();
  return new T.Mesh(geo, new T.MeshStandardMaterial({ map, roughness: 0.88 }));
}

// Cross sections from hem to collar, or from the loose end of a lock to its root.
type Section = [number, number, number, number, number];
function drape(body: Sculpture, color: number, rows: Section[], pleat = 0) {
  const points: number[] = [],
    indices: number[] = [];
  const n = 40;
  for (const [x, y, z, w, d] of rows) {
    for (let i = 0; i <= n; i++) {
      const k = points.length / 3;
      const a = (i * Math.PI * 2) / n,
        r = 1 + pleat * Math.cos(10 * a);
      points.push(x + w * Math.sin(a) * r, y, z + d * Math.cos(a) * r);
      if (i && k > n) indices.push(k - n - 2, k - n - 1, k, k - n - 2, k, k - 1);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  body.part(geo, color, 0, 0, 0, 1, 1, 1);
}

function crown() {
  const head = new Sculpture();
  head.part(new T.SphereGeometry(1, 30, 18), 0xf7b9b1, 0, 0.16, -0.24, 0.99, 1.08, 0.98);
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const offset = i * 0.17;
      drape(head, [0xffdbbd, 0xffc0ae, 0xffe4ca, 0xce6a86, 0x963a6f][i], [
        [s * (1.65 + offset), -3.6 + 0.32 * i, -1.5 - offset, 0.005, 0.005],
        [s * (1.4 + offset), -2.9 + 0.28 * i, -1.3 - offset, 0.32, 0.24],
        [s * (1.05 + offset), -2 + 0.22 * i, -0.77 - offset, 0.42, 0.4],
        [s * (0.69 + 0.7 * offset), -0.58, -0.48 - offset, 0.42, 0.38],
        [s * 0.68, 0.5, -0.29 - offset, 0.32, 0.37],
        [s * 0.28, 1.09, -0.26 - offset, 0.09, 0.1],
      ]);
    }
    drape(head, 0xffdebc, [
      [s * 1.18, -1.8, 0.63, 0.01, 0.01],
      [s * 0.88, -1.16, 0.44, 0.13, 0.16],
      [s * 0.82, -0.25, 0.36, 0.2, 0.26],
      [s * 0.66, 0.54, 0.32, 0.24, 0.32],
      [s * 0.39, 0.87, 0.3, 0.2, 0.23],
    ]);
    for (let i = 0; i < 3; i++) {
      const j = i * 0.16;
      drape(head, i === 0 ? 0xffebcb : 0xffc5a3, [
        [s * (0.76 + j), 0.04 - 0.21 * i, 0.47 - j, 0.006, 0.012],
        [s * (0.59 + j), 0.33, 0.63 - j, 0.2, 0.15],
        [s * (0.3 + j), 0.61, 0.57 - j, 0.28, 0.21],
        [s * (0.17 + j), 0.88, 0.33 - j, 0.28, 0.27],
        [s * 0.18, 1.12, 0.08, 0.15, 0.13],
      ]);
    }
    head.gem(ink, s * 0.88, 0.46, 0.13, 0.26, 0.85, 0.23, -s * 0.63);
    head.gem(gold, s * 0.94, 0.56, 0.25, 0.19, 0.82, 0.15, -s * 0.63);
    head.gem(ruby, s * 0.89, 0.45, 0.38, 0.095, 0.39, 0.13, -s * 0.63, true);
    head.ring(gold, s * 0.96, -0.49, 0.54, 0.19, 0.035);
    head.gem(gold, s * 0.96, -0.91, 0.53, 0.13, 0.32, 0.1);
    head.gem(ruby, s * 0.96, -0.91, 0.6, 0.073, 0.22, 0.08, 0, true);
    head.box(gold, s * 0.41, 0.59, 0.738, 0.92, 0.064, 0.07, s * 0.43);
    head.gem(gold, s * 0.49, 1.01, 0.56, 0.13, 0.72, 0.11, -s * 0.4);
  }
  head.gem(ink, 0, 0.95, 0.68, 0.39, 0.92, 0.17);
  head.gem(gold, 0, 0.95, 0.77, 0.29, 0.84, 0.14);
  head.gem(ruby, 0, 0.92, 0.9, 0.15, 0.5, 0.08, 0, true);
  head.gem(gold, 0, 0.35, 0.85, 0.1, 0.21, 0.09);
  const group = head.finish();
  group.position.y = 6.65;
  return group;
}

function gown() {
  const body = new Sculpture();
  drape(
    body,
    ink,
    [
      [0, 0.14, -0.36, 2.47, 1.36],
      [0, 0.43, -0.3, 2.33, 1.3],
      [0, 2, 0, 1.34, 0.86],
      [0, 3.34, 0, 0.87, 0.69],
      [0, 4.1, 0, 0.63, 0.49],
    ],
    0.055,
  );
  drape(
    body,
    gold,
    [
      [0, 0.19, -0.37, 2.47, 1.39],
      [0, 0.29, -0.34, 2.43, 1.37],
    ],
    0.055,
  );
  drape(
    body,
    silk,
    [
      [0, 0.56, -0.31, 2.29, 1.29],
      [0, 2.28, 0, 1.27, 0.85],
      [0, 3.51, 0, 0.92, 0.72],
      [0, 4.07, 0, 0.64, 0.53],
    ],
    0.085,
  );
  drape(body, ink, [
    [0, 3.7, 0, 0.81, 0.61],
    [0, 4.14, 0, 0.65, 0.53],
    [0, 4.94, 0.05, 1.07, 0.71],
    [0, 5.34, 0, 1.21, 0.53],
    [0, 5.57, 0, 0.48, 0.4],
  ]);
  drape(body, gold, [
    [0, 3.83, 0, 0.81, 0.67],
    [0, 4.06, 0, 0.73, 0.59],
  ]);
  drape(body, 0xffc9a8, [
    [0, 5.53, 0, 0.34, 0.35],
    [0, 6.05, 0, 0.35, 0.38],
  ]);
  drape(body, ink, [
    [0, 5.42, 0, 0.54, 0.47],
    [0, 5.72, 0, 0.44, 0.42],
  ]);
  drape(body, gold, [
    [0, 5.63, 0, 0.49, 0.46],
    [0, 5.71, 0, 0.46, 0.45],
  ]);
  for (const s of sides) {
    body.gem(silk, s * 0.89, 5.33, 0, 0.45, 0.96, 0.43, -s * 1.03);
    body.gem(gold, s * 0.68, 5.14, 0.5, 0.12, 1, 0.16, -s * 0.99);
    body.gem(gold, s * 0.46, 4.41, 0.54, 0.08, 0.72, 0.12, -s * 0.38);
    body.gem(ink, s * 0.55, 2.18, 0.82, 0.46, 1.99, 0.25, s * 0.22);
    body.gem(gold, s * 0.5, 2.19, 1, 0.046, 1.77, 0.073, s * 0.22);
    for (let i = 0; i < 4; i++) {
      body.gem(
        i % 2 ? pearl : gold,
        s * (1.13 + i * 0.22),
        1.46 - i * 0.21,
        0.89 - i * 0.16,
        0.076,
        0.25,
        0.08,
        s * 0.38,
      );
    }
  }
  body.gem(gold, 0, 3.95, 0.7, 0.42, 0.59, 0.18);
  body.gem(ruby, 0, 3.95, 0.85, 0.25, 0.39, 0.1, 0, true);
  body.gem(gold, 0, 5.01, 0.77, 0.39, 0.58, 0.14);
  body.gem(ruby, 0, 5.01, 0.9, 0.23, 0.36, 0.1, 0, true);
  return body.finish();
}

function arm(s: number) {
  const a = new Sculpture();
  a.part(new T.SphereGeometry(1, 16, 10), ink, 0, 0, 0, 0.49, 0.51, 0.5);
  a.gem(gold, s * 0.1, 0.14, 0.08, 0.8, 0.29, 0.49, s * 0.27);
  a.gem(silk, s * 0.08, 0.25, 0.04, 0.85, 0.34, 0.47, s * 0.27);
  drape(a, ink, [
    [s * 0.62, -1.16, 0.18, 0.29, 0.28],
    [0, 0, 0, 0.39, 0.4],
  ]);
  drape(a, 0xbc285e, [
    [s * 0.61, -1.21, 0.18, 0.35, 0.33],
    [s * 0.48, -0.88, 0.14, 0.39, 0.36],
  ]);
  drape(a, gold, [
    [s * 0.61, -1.18, 0.18, 0.363, 0.35],
    [s * 0.56, -1.08, 0.18, 0.37, 0.36],
  ]);
  a.part(new T.SphereGeometry(1, 12, 8), ink, s * 1.13, -1.06, 0.41, 0.79, 0.25, 0.28, s * 0.12);
  a.gem(gold, s * 1.28, -0.92, 0.5, 0.61, 0.14, 0.26, s * 0.16);
  a.part(new T.SphereGeometry(1, 12, 8), 0xffc09f, s * 1.96, -0.91, 0.57, 0.35, 0.14, 0.23, s * 0.18);
  for (let i = 0; i < 4; i++)
    a.box(0xffcfb7, s * (2.23 - i * 0.03), -0.79, 0.41 + i * 0.101, 0.32, 0.079, 0.09, s * (0.49 - 0.07 * i));
  const joint = a.finish();
  joint.position.set(s * 1.19, 5.17, 0);
  return joint;
}

function wings() {
  const wings = new Sculpture();
  for (const s of sides)
    for (let i = 0; i < 9; i++) {
      const a = 1 - i * 0.205,
        length = 2.74 - i * 0.092;
      const x = s * (1.25 + Math.cos(a) * length),
        y = Math.sin(a) * length;
      const tilt = s * (a - Math.PI / 2);
      wings.gem(i % 2 ? 0xe72767 : 0x80174d, x, y, 0, 0.54, length, 0.25, tilt);
      wings.gem(gold, x, y, 0.21, 0.115, length, 0.13, tilt);
      wings.gem(0xffceb0, x, y, 0.325, 0.047, length * 0.89, 0.066, tilt, true);
    }
  const group = wings.finish();
  group.position.set(0, 4.69, -1.2);
  return group;
}

export function empress(map: T.Texture, final: boolean) {
  const root = new T.Group(),
    head = crown(),
    plume = wings();
  const original = portrait();
  const fallen = final ? portrait(true) : null;
  const faceMesh = face(original);
  head.add(faceMesh);
  root.add(gown(), head, plume);
  const white = new T.Color(0xffffff);
  const arms = sides.map((s) => {
    const joint = arm(s);
    const orb = new T.Group();
    const stone = new T.Mesh(new T.OctahedronGeometry(0.31), new T.MeshBasicMaterial({ color: pearl }));
    stone.scale.y = 1.5;
    const flare = glow(map, ruby, 2.7, 0, 0, 0);
    const ring = new T.Mesh(
      new T.TorusGeometry(0.6, 0.037, 6, 36),
      new T.MeshBasicMaterial({ color: pearl }),
    );
    orb.position.set(s * 2.14, -0.02, 0.63);
    orb.add(stone, flare, ring);
    joint.add(orb);
    root.add(joint);
    return { s, joint, orb, stone, flare };
  });
  const transform = final ? rebirth(root, head, map) : undefined;
  return {
    root,
    animate(game: EclipseBattle, t: number, reduced: boolean, intro?: number) {
      const dark = transform?.(t, intro, reduced);
      if (dark) faceMesh.material.map = dark.change > 0.5 ? fallen : original;
      const attack = game.attack;
      const charge = attack
        ? T.MathUtils.smoothstep(
            attack.windup + attack.travel - attack.remaining,
            0,
            final ? Math.min(14, attack.windup - 1) : 14,
          )
        : 0;
      const cast = attack ? T.MathUtils.smoothstep(attack.travel - attack.remaining, 0, 14) : 0;
      const reach = charge * (1 - cast);
      const flash =
        game.released && attack && !reduced && !final
          ? 1 - T.MathUtils.smoothstep(attack.travel - attack.remaining, 0, 13)
          : 0;
      const spread = dark
        ? 1 - dark.change
        : game.form === 2
          ? T.MathUtils.smoothstep(90 - game.transform, 0, reduced ? 1 : 69)
          : 0;
      plume.visible = spread > 0;
      plume.scale.set(spread, spread * (1 + 0.046 * Math.sin(t * 3)), 1);
      root.position.y = 0.19 + 0.11 * Math.sin(t * 2.2) + (spread + (dark?.spread ?? 0)) * 0.25;
      head.rotation.set(
        0.09 + reach * 0.13 + (dark?.veil ?? 0) * 0.51,
        0.08 * Math.sin(t * 1.42),
        0.055 * Math.cos(t * 2.3),
      );
      for (const { s, joint, orb, stone, flare } of arms) {
        const vertical = attack?.move === 'front' ? 1 : attack?.move === 'back' ? -1 : 0;
        const active = !!attack && (vertical !== 0 || (attack.move === 'left' ? -1 : 1) === s);
        joint.rotation.z =
          s *
          (0.05 * Math.sin(t * 2.2 + s) -
            (dark?.veil ?? 0) * 0.63 +
            (active ? (vertical || 1) * reach * 0.34 - 0.22 * cast : 0));
        joint.rotation.x = active ? -0.32 * cast : 0;
        const color = final ? ruby : active ? (vertical > 0 ? cyan : vertical < 0 ? amber : pearl) : ruby;
        stone.material.color.setHex(color).lerp(white, active ? flash : 0);
        flare.material.color.setHex(color);
        flare.scale.setScalar(2.7 + (active ? flash * 4 : 0));
        orb.rotation.z = t * 0.83 * s;
        orb.scale.setScalar(active && !final ? 1 + reach * 0.34 + cast * 0.5 : 0.78);
      }
    },
  };
}
