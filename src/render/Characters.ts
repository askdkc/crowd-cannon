import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Point = [number, number, number];
export type Operator = 'mica' | 'rook';
const ink = '#182631',
  suit = '#2a3943',
  ivory = '#e6e3ce',
  skin = '#ffd1af',
  red = '#ed523d';
export const armorMaterial = new THREE.MeshLambertMaterial({
  vertexColors: true,
  side: THREE.DoubleSide,
});

// Bake the color and pose into a single indexed mesh so the same sculpture
// can appear in the close-up viewer and in a formation with one draw call.
class Sculpture {
  parts: THREE.BufferGeometry[] = [];
  strideSide = 0;
  part(g: THREE.BufferGeometry, color: string, p: Point, size: Point, angle: Point = [0, 0, 0]) {
    g.scale(...size);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...angle)));
    g.translate(...p);
    g.deleteAttribute('uv');
    if (!g.index) g.setIndex(Array.from({ length: g.getAttribute('position').count }, (_, i) => i));
    const c = new THREE.Color(color),
      a = new Float32Array(g.getAttribute('position').count * 3);
    for (let i = 0; i < a.length; i += 3) c.toArray(a, i);
    g.setAttribute('color', new THREE.BufferAttribute(a, 3));
    g.setAttribute(
      'strideSide',
      new THREE.Float32BufferAttribute(new Float32Array(a.length / 3).fill(this.strideSide), 1),
    );
    this.parts.push(g);
  }
  ball(c: string, p: Point, size: Point, angle: Point = [0, 0, 0], segments = 12) {
    this.part(new THREE.SphereGeometry(1, segments, Math.max(4, segments / 2)), c, p, size, angle);
  }
  box(c: string, p: Point, size: Point, angle: Point = [0, 0, 0]) {
    this.part(new THREE.BoxGeometry(), c, p, size, angle);
  }
  ring(c: string, p: Point, size: Point, top = 1, bottom = 1, angle: Point = [0, 0, 0], segments = 12) {
    this.part(new THREE.CylinderGeometry(top, bottom, 1, segments), c, p, size, angle);
  }
  surface(c: string, points: Point[], indices: number[]) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    this.part(g, c, [0, 0, 0], [1, 1, 1]);
  }
  link(color: string, start: Point, end: Point, width: number, depth: number, top = 1, bottom = 1) {
    const a = new THREE.Vector3(...start),
      b = new THREE.Vector3(...end);
    const d = b.clone().sub(a);
    this.ring(color, [0, 0, 0], [width, d.length(), depth], top, bottom);
    const piece = this.parts[this.parts.length - 1];
    piece.applyQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
    );
    piece.translate(...(a.lerp(b, 0.5).toArray() as Point));
  }
  finish() {
    const result = mergeGeometries(this.parts)!;
    this.parts.forEach((g) => g.dispose());
    result.computeBoundingSphere();
    return result;
  }
}

function hairLock(
  s: Sculpture,
  base: Point,
  middle: Point,
  tip: Point,
  width: number,
  color: string,
  shine: string,
) {
  const [x, y, z] = base,
    [u, v, w] = middle;
  const points: Point[] = [
    [x - width * 0.65, y, z],
    [x, y + 0.016, z + 0.022],
    [x + width * 0.65, y, z],
    [u - width, v, w],
    [u, v + 0.018, w + 0.047],
    [u + width, v, w],
    tip,
  ];
  s.surface(color, points, [0, 3, 1, 1, 3, 4, 1, 4, 2, 2, 4, 5, 3, 6, 4, 4, 6, 5]);
  s.surface(
    shine,
    [
      [x, y, z + 0.024],
      [u - width * 0.25, v + 0.024, w + 0.045],
      [u, v + 0.019, w + 0.049],
      [tip[0] * 0.55 + u * 0.45, tip[1] * 0.55 + v * 0.45, tip[2] * 0.55 + w * 0.45 + 0.022],
    ],
    [0, 1, 2, 1, 3, 2],
  );
}

function animeHead(s: Sculpture, rook: boolean) {
  const h = rook ? '#ae352d' : '#16676e',
    mid = rook ? '#e25736' : '#269ca2',
    light = rook ? '#ff9b59' : '#70d7cf';
  const profile = [
    [0.018, 1.78],
    [0.115, 1.805],
    [0.211, 1.875],
    [0.28, 1.985],
    [0.305, 2.105],
    [0.31, 2.23],
    [0.274, 2.36],
    [0.18, 2.43],
    [0.03, 2.47],
  ];
  s.part(
    new THREE.LatheGeometry(
      profile.map(([x, y]) => new THREE.Vector2(x, y)),
      32,
    ),
    skin,
    [0, 0, 0],
    [1, 1, 0.89],
  );
  for (const side of [-1, 1]) {
    s.ball(skin, [side * 0.295, 2.04, -0.004], [0.057, 0.09, 0.044]);
    s.ball('#c18a70', [side * 0.31, 2.04, 0.029], [0.028, 0.053, 0.017]);
    const at = (x: number, y: number, z: number): Point => [side * x, y, z];
    // Almond-shaped eyes wrap around the cheeks, with a separate inked lash.
    const shape = [
      at(0.038, 2.073, 0.267),
      at(0.071, 2.142, 0.268),
      at(0.147, 2.158, 0.249),
      at(0.222, 2.141, 0.206),
      at(0.199, 2.071, 0.224),
      at(0.143, 2.044, 0.252),
      at(0.076, 2.05, 0.267),
    ];
    s.surface('#fffae9', shape, [0, 1, 6, 1, 2, 5, 1, 5, 6, 2, 3, 4, 2, 4, 5]);
    const eyeAngle: Point = [0, side * 0.45, 0];
    s.ball(ink, at(0.143, 2.099, 0.258), [0.043, 0.058, 0.013], eyeAngle);
    s.ball(rook ? '#e39441' : '#298f98', at(0.144, 2.097, 0.269), [0.03, 0.047, 0.012], eyeAngle);
    s.ball(ink, at(0.144, 2.108, 0.279), [0.015, 0.03, 0.008], eyeAngle);
    s.ball('#ffffff', at(0.131, 2.127, 0.288), [0.01, 0.012, 0.006]);
    s.ball('#ecf8d6', at(0.157, 2.071, 0.275), [0.006, 0.007, 0.005]);
    s.surface(
      ink,
      [
        ...shape.slice(0, 4),
        at(0.243, 2.158, 0.197),
        at(0.217, 2.163, 0.212),
        at(0.146, 2.174, 0.253),
        at(0.067, 2.151, 0.271),
      ],
      [0, 1, 7, 1, 2, 7, 2, 6, 7, 2, 3, 6, 3, 5, 6, 3, 4, 5],
    );
    s.surface(
      h,
      [at(0.062, 2.188, 0.273), at(0.156, 2.217, 0.25), at(0.221, 2.2, 0.208), at(0.153, 2.232, 0.25)],
      [0, 1, 3, 1, 2, 3],
    );
  }
  s.surface(
    '#e7ad8e',
    [
      [-0.018, 1.99, 0.265],
      [0.002, 2.048, 0.273],
      [0.018, 1.99, 0.276],
      [0.001, 1.985, 0.295],
    ],
    [0, 1, 3, 1, 2, 3],
  );
  s.surface(
    '#8e5351',
    [
      [-0.043, 1.925, 0.223],
      [0.008, 1.922, 0.233],
      [0.054, 1.932, 0.221],
      [0.008, 1.914, 0.231],
    ],
    [0, 1, 3, 1, 2, 3],
  );
  s.part(
    new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.51),
    h,
    [0, 2.258, -0.019],
    [0.35, 0.288, 0.313],
  );
  // Back and side locks are layered around the skull. Front bangs clear the eyes.
  for (let i = 0; i < 15; i++) {
    const a = 0.93 + (i * (2 * Math.PI - 1.86)) / 14,
      sn = Math.sin(a),
      cs = Math.cos(a);
    const len = rook ? 0.14 : 0.33 + 0.055 * Math.cos(i * 2.3);
    hairLock(
      s,
      [sn * 0.21, 2.467, cs * 0.208 - 0.014],
      [sn * 0.326, 2.221, cs * 0.3 - 0.012],
      [sn * (rook ? 0.39 : 0.34) + 0.035, 2.17 - len, cs * (rook ? 0.37 : 0.315) - 0.01],
      0.097,
      i % 3 === 0 ? mid : h,
      mid,
    );
  }
  for (let i = 0; i < 8; i++) {
    const x = -0.29 + i * 0.077;
    const z = 0.31 * Math.sqrt(1 - Math.pow(x / 0.39, 2));
    const end = 2.145 + Math.abs(i - 3.4) * 0.004 + (i % 3) * 0.044;
    hairLock(
      s,
      [x * 0.58 + 0.04, 2.495, z * 0.54],
      [x, 2.355, z + 0.025],
      [x - (rook ? 0.085 : 0.065), end, z + 0.006],
      0.074,
      i % 3 === 0 ? h : mid,
      light,
    );
  }
  if (!rook) {
    for (const y of [2.26, 2.32]) s.box(red, [0.287, y, 0.191], [0.111, 0.025, 0.027], [0, 0.72, -0.35]);
  } else {
    for (let i = 0; i < 5; i++)
      hairLock(
        s,
        [-0.24 + i * 0.093, 2.41, -0.12],
        [-0.19 + i * 0.091, 2.5, -0.14],
        [-0.14 + i * 0.09, 2.63 + 0.04 * (i % 2), -0.21],
        0.081,
        mid,
        light,
      );
  }
}

function sculptOperator(kind: Operator, s: Sculpture, arms: Sculpture) {
  const rook = kind === 'rook',
    accent = rook ? '#d35036' : '#298e92';
  for (const side of [-1, 1]) {
    s.strideSide = side;
    const x = 0.16 * side,
      z = side * 0.039;
    s.ball(suit, [x, 0.65, z], [0.128, 0.32, 0.128], [0.03, 0, -side * 0.05]);
    s.ring(ink, [x, 0.48, z], [0.123, 0.063, 0.136]);
    s.ball(rook ? '#a1633c' : ivory, [x, 0.5, z + 0.086], [0.087, 0.102, 0.066]);
    s.ring(suit, [x, 0.305, z], [0.106, 0.3, 0.109], 1.08, 0.8);
    s.ring(accent, [x, 0.33, z], [0.11, 0.038, 0.114]);
    s.ball(ink, [x, 0.12, z + 0.046], [0.111, 0.12, 0.179]);
    s.box('#52616a', [x, 0.044, z + 0.048], [0.214, 0.051, 0.31]);
    s.box('#64777b', [x, 0.217, z + 0.083], [0.137, 0.145, 0.035], [0.12, 0, 0]);
    s.box('#98a7a3', [x, 0.158, z + 0.139], [0.142, 0.035, 0.02], [-0.25, 0, 0]);
    s.ring(ink, [x, 0.723, z], [0.128, 0.046, 0.126]);
    s.box('#c3b592', [x + side * 0.092, 0.735, z + 0.074], [0.044, 0.051, 0.039]);
    s.ball('#39484c', [side * 0.243, 0.932, 0.022], [0.064, 0.152, 0.126], [0, 0, -side * 0.1]);
  }
  s.strideSide = 0;
  s.ball(ink, [0, 0.92, 0], [0.28, 0.208, 0.18]);
  s.ring(rook ? suit : ivory, [0, 1.255, 0], [0.29, 0.54, 0.178], 1.13, 0.81);
  s.ring(ink, [0, 1.026, 0], [0.258, 0.082, 0.171]);
  s.box('#a8b5ab', [0, 1.03, 0.164], [0.11, 0.069, 0.034]);
  s.box(accent, [-0.204, 1.047, 0.105], [0.095, 0.135, 0.084], [0, -0.42, -0.076]);
  for (const side of [-1, 1]) {
    s.box(
      rook ? '#905747' : '#b9c6bc',
      [side * 0.19, 0.95, -0.075],
      [0.18, 0.25, 0.129],
      [0.06, 0, side * 0.17],
    );
    arms.ball(suit, [side * 0.292, 1.392, 0], [0.128, 0.165, 0.134]);
    arms.ball(
      rook ? '#dd9d4d' : ivory,
      [side * 0.339, 1.399, 0],
      [0.147, 0.139, 0.163],
      [0, 0, side * 0.17],
    );
    arms.ring(accent, [side * 0.352, 1.337, 0.006], [0.131, 0.041, 0.146], 1, 1, [0, 0, side * 0.13]);
    const shoulder: Point = [side * 0.32, 1.34, 0.015],
      elbow: Point = [side * 0.382, 1.117, 0.063];
    const hand: Point = side < 0 ? [-0.194, 1.156, 0.318] : [0.205, 1.086, 0.226];
    arms.link(suit, shoulder, elbow, 0.093, 0.1, 0.91, 1.05);
    arms.ball(ink, elbow, [0.093, 0.096, 0.102]);
    arms.link(rook ? '#99714e' : ivory, elbow, hand, 0.089, 0.084, 0.77, 1.13);
    arms.ball(ink, hand, [0.08, 0.074, 0.069]);
    for (let f = 0; f < 3; f++)
      arms.box(
        '#566369',
        [hand[0] + (f - 1) * 0.031, hand[1] + 0.009, hand[2] + 0.052],
        [0.024, 0.069, 0.023],
        [-0.22, 0, 0.09],
      );
    s.box(accent, [side * 0.159, 1.394, 0.139], [0.121, 0.049, 0.035], [0, side * 0.46, side * 0.12]);
  }
  // Folded jacket fronts, a cross-body harness, breast pockets and belt bags.
  for (const side of [-1, 1]) {
    const pt = (x: number, y: number, z: number): Point => [side * x, y, z];
    s.surface(
      rook ? '#484a47' : '#ced1bc',
      [
        pt(0.018, 1.54, 0.135),
        pt(0.21, 1.49, 0.115),
        pt(0.27, 1.31, 0.1),
        pt(0.19, 1.19, 0.156),
        pt(0.025, 1.24, 0.193),
      ],
      [0, 1, 4, 1, 2, 3, 1, 3, 4],
    );
    s.surface(
      rook ? '#716353' : '#a9b9ad',
      [pt(0.025, 1.525, 0.139), pt(0.15, 1.52, 0.151), pt(0.088, 1.33, 0.195)],
      [0, 1, 2],
    );
    s.box(suit, pt(0.163, 1.269, 0.166), [0.103, 0.055, 0.024], [0, side * 0.36, side * 0.1]);
    s.box('#b49d72', pt(0.159, 1.283, 0.181), [0.068, 0.01, 0.016], [0, side * 0.36, side * 0.1]);
    s.box(
      rook ? '#66503e' : '#8c9c93',
      pt(0.17, 1.051, 0.132),
      [0.113, 0.111, 0.073],
      [0, side * 0.38, 0],
    );
    s.box(ink, pt(0.17, 1.073, 0.169), [0.093, 0.014, 0.012], [0, side * 0.38, 0]);
    s.box('#ded3ac', pt(0.168, 1.043, 0.174), [0.032, 0.031, 0.015], [0, side * 0.38, 0]);
  }
  s.surface(
    ink,
    [
      [-0.256, 1.44, 0.108],
      [-0.209, 1.478, 0.129],
      [0.206, 1.125, 0.151],
      [0.174, 1.079, 0.161],
      [-0.027, 1.259, 0.211],
      [0.019, 1.287, 0.211],
    ],
    [0, 1, 4, 1, 5, 4, 4, 5, 3, 5, 2, 3],
  );
  s.box('#a69d80', [-0.044, 1.3, 0.215], [0.072, 0.056, 0.021], [0, 0, -0.68]);
  s.box(ink, [0, 1.289, 0.174], [0.022, 0.355, 0.014]);
  s.box('#d9ae62', [0.024, 1.35, 0.185], [0.026, 0.042, 0.013]);
  s.ring(skin, [0, 1.692, 0], [0.115, 0.216, 0.107]);
  s.ring(ink, [0, 1.567, 0], [0.19, 0.123, 0.145], 0.85, 1);
  s.ring(red, [0, 1.651, 0], [0.192, 0.126, 0.158], 0.93, 1, [-0.06, 0, 0.08]);
  s.surface(
    red,
    [
      [-0.138, 1.65, -0.095],
      [-0.11, 1.58, -0.1],
      [-0.33, 1.396, -0.2],
      [-0.403, 1.405, -0.265],
      [-0.37, 1.49, -0.25],
    ],
    [0, 1, 2, 0, 2, 4, 2, 3, 4],
  );
  // The pulse projector runs between the hands. Its raised spine and teal
  // cooling slots remain visible in the rear three-quarter gameplay camera.
  const gunStart = arms.parts.length;
  arms.box(ink, [0.13, 0, 0], [0.5, 0.124, 0.132]);
  arms.box(rook ? '#aa865e' : ivory, [-0.177, 0.036, 0], [0.44, 0.16, 0.17]);
  arms.box('#5d6c69', [-0.161, 0.113, 0], [0.28, 0.054, 0.107]);
  arms.box(ink, [-0.43, 0.014, 0], [0.142, 0.125, 0.121]);
  arms.box(rook ? '#b99863' : ivory, [-0.533, 0.013, 0], [0.107, 0.154, 0.144]);
  arms.box('#72ddd0', [-0.589, 0.016, 0], [0.012, 0.065, 0.077]);
  arms.box(suit, [0.248, 0.012, 0], [0.166, 0.092, 0.104]);
  for (let i = 0; i < 4; i++)
    arms.box(ink, [-0.306 + i * 0.048, 0.039, 0.09], [0.023, 0.065, 0.013], [0, 0, -0.25]);
  arms.box(accent, [-0.009, 0.005, 0.088], [0.047, 0.066, 0.013]);
  arms.box(ink, [0.123, -0.098, 0], [0.064, 0.131, 0.081], [0, 0, -0.31]);
  for (const g of arms.parts.slice(gunStart)) {
    g.rotateY(0.27);
    g.rotateZ(-0.115);
    g.translate(0.062, 1.138, 0.286);
  }
  const headStart = s.parts.length;
  animeHead(s, rook);
  for (const g of s.parts.slice(headStart)) {
    g.rotateY(rook ? -0.09 : 0.08);
    g.translate(0, -0.075, 0.013);
  }
}

export function makeOperator(kind: Operator) {
  const body = new Sculpture();
  sculptOperator(kind, body, body);
  return body.finish();
}

export function makeEliteParts() {
  const body = new Sculpture();
  const arms = new Sculpture();
  sculptOperator('rook', body, arms);
  return { body: body.finish(), arms: arms.finish() };
}

export function makeTrooper(enemy: boolean) {
  const s = new Sculpture(),
    blend = enemy ? '#c34637' : '#167d92',
    visor = enemy ? '#ff985d' : '#95f5e2';
  for (const side of [-1, 1]) {
    s.box(ink, [side * 0.066, 0.069, side * 0.033], [0.096, 0.126, 0.117]);
    s.box(
      blend,
      [side * 0.134, 0.249, side * 0.018],
      [0.07, 0.146, 0.086],
      [side * 0.3, 0, side * 0.17],
    );
  }
  s.ring(blend, [0, 0.233, 0], [0.119, 0.19, 0.088], 1, 0.81, [0, 0, 0], 5);
  s.box(ink, [0, 0.407, 0], [0.24, 0.18, 0.18]);
  s.box(visor, [0, 0.407, 0.093], [0.184, 0.045, 0.012]);
  s.box(ink, [0, 0.406, 0.1], [0.027, 0.05, 0.011]);
  s.box(enemy ? '#db7549' : '#eee2b9', [0, 0.331, 0.012], [0.199, 0.047, 0.152]);
  s.box(enemy ? '#73302c' : '#264851', [0.113, 0.29, -0.055], [0.043, 0.126, 0.059], [0.3, 0, 0.3]);
  s.ring(blend, [0, 0.477, -0.008], [0.16, 0.13, 0.127], 0.62, 1, [0, 0.28, 0], 6);
  return s.finish();
}

export function makeRover() {
  const s = new Sculpture();
  s.box(ink, [0, 0.21, 0], [0.59, 0.2, 0.77]);
  s.ring('#397e8d', [0, 0.36, 0], [0.36, 0.26, 0.415], 0.85, 1, [0, Math.PI / 4, 0], 8);
  for (const side of [-1, 1]) {
    for (const z of [-0.25, 0.25]) {
      s.ring(ink, [side * 0.3, 0.18, z], [0.151, 0.113, 0.151], 1, 1, [0, 0, Math.PI / 2]);
      s.ring('#8aafb0', [side * 0.36, 0.18, z], [0.078, 0.013, 0.078], 1, 1, [0, 0, Math.PI / 2]);
    }
    s.box(ivory, [side * 0.235, 0.44, -0.13], [0.15, 0.105, 0.48]);
    s.box('#6df0df', [side * 0.237, 0.419, -0.385], [0.096, 0.04, 0.012]);
  }
  s.ring(ink, [0, 0.51, -0.29], [0.079, 0.72, 0.079], 1, 1, [Math.PI / 2, 0, 0]);
  s.ring(ivory, [0, 0.51, -0.49], [0.096, 0.25, 0.096], 1, 1, [Math.PI / 2, 0, 0]);
  s.ring('#59ffe6', [0, 0.51, -0.659], [0.059, 0.01, 0.059], 1, 1, [Math.PI / 2, 0, 0]);
  return s.finish();
}

// The aces use the same geometry as the dossier. Only the leg vertices
// swing about their hips, with the left and right strides in opposition.
export function walkingArmor() {
  const material = armorMaterial.clone();
  const stride = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.legStride = stride;
    shader.vertexShader = 'attribute float strideSide; uniform float legStride;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float a = strideSide * legStride;
      vec2 leg = transformed.yz - vec2(.93,0.);
      transformed.yz = vec2(.93,0.) + mat2(cos(a),sin(a),-sin(a),cos(a))*leg;
    `,
    );
  };
  return { material, stride };
}
