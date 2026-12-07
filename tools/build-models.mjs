// Editable source for the campaign models. Units are metres, front is -Z.
import { URL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
globalThis.FileReader = class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer();
    this.onloadend?.();
  }
};
const dest = new URL('../public/assets/models/', import.meta.url);
await mkdir(dest, { recursive: true });
const blue = 0x008dc8,
  red = 0xd02e40,
  gold = 0xf5ae26,
  pale = 0xffe9b4,
  dark = 0x272636,
  teal = 0x24dbed;
const v = (a) => new T.Vector3(...a);
function group(parent, name, pos = [0, 0, 0]) {
  const g = new T.Group();
  g.name = name;
  g.position.set(...pos);
  parent?.add(g);
  return g;
}
function part(p, geom, c, pos, scale = [1, 1, 1], rot = [0, 0, 0]) {
  const o = new T.Mesh(geom, new T.MeshStandardMaterial({ color: c, roughness: 0.71 }));
  o.position.set(...pos);
  o.scale.set(...scale);
  o.rotation.set(...rot);
  p.add(o);
  return o;
}
const ball = (p, c, pos, size) => part(p, new T.SphereGeometry(1, 12, 8), c, pos, size);
const box = (p, c, pos, size, rot) => part(p, new T.BoxGeometry(), c, pos, size, rot);
const tube = (p, c, pos, top, bottom, h, rot = [0, 0, 0], n = 12) =>
  part(p, new T.CylinderGeometry(top, bottom, h, n), c, pos, [1, 1, 1], rot);
function rod(p, c, a, b, r) {
  const end = v(b),
    start = v(a),
    delta = end.clone().sub(start);
  const o = tube(p, c, start.clone().lerp(end, 0.5).toArray(), r, r, delta.length());
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize());
  return o;
}
function eyes(p, x, y, z, r) {
  for (const side of [-1, 1]) {
    ball(p, 0xfff5d8, [side * x, y, z], [r, r * 1.15, r * 0.7]);
    ball(p, dark, [side * x, y, z - r * 0.57], [r * 0.52, r * 0.62, r * 0.38]);
  }
}
// Bake static components into one vertex-coloured mesh per moving joint.
function bake(p) {
  const geoms = [];
  for (const m of [...p.children]) {
    if (!m.isMesh) {
      bake(m);
      continue;
    }
    m.updateMatrix();
    const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
    g.applyMatrix4(m.matrix);
    g.deleteAttribute('uv');
    const colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) m.material.color.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    geoms.push(g);
    p.remove(m);
  }
  if (geoms.length)
    p.add(
      new T.Mesh(
        mergeGeometries(geoms),
        new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.73 }),
      ),
    );
}
async function save(name, make, clips = []) {
  const root = group(null, name);
  make(root);
  bake(root);
  const buffer = await new GLTFExporter().parseAsync(root, { binary: true, animations: clips });
  await writeFile(new URL(name + '.glb', dest), new Uint8Array(buffer));
}
function mob(p, c, lod) {
  if (lod) {
    // Eight triangular bands and five boxes form a 144-triangle silhouette.
    part(p, new T.SphereGeometry(1, 7, 7), c, [0, 0.78, 0], [0.26, 0.23, 0.2]);
    box(p, c, [0, 0.45, 0], [0.34, 0.35, 0.25]);
    for (const s of [-1, 1]) {
      box(p, c, [s * 0.22, 0.42, 0], [0.12, 0.3, 0.18]);
      box(p, c, [s * 0.1, 0.15, 0], [0.15, 0.29, 0.18]);
    }
    return;
  }
  ball(p, c, [0, 0.78, 0], [0.32, 0.3, 0.28]);
  ball(p, c, [0, 0.4, 0], [0.23, 0.28, 0.19]);
  eyes(p, 0.12, 0.8, -0.24, 0.082);
  tube(p, c, [0, 1.08, 0.01], 0, 0.075, 0.17);
  for (const s of [-1, 1]) {
    ball(p, c, [s * 0.25, 0.4, 0], [0.09, 0.2, 0.1]);
    ball(p, c, [s * 0.13, 0.12, -0.04], [0.105, 0.14, 0.15]);
  }
}
function champion(p, c, brute = false) {
  const skin = brute ? gold : c,
    glove = brute ? red : c;
  ball(p, skin, [0, 1.85, 0], [0.83, 1.05, 0.52]);
  ball(p, skin, [0, 2.92, 0], [0.43, 0.5, 0.4]);
  eyes(p, 0.15, 2.98, -0.34, 0.09);
  tube(p, brute ? red : gold, [0, 1.34, 0], 0.64, 0.61, 0.19);
  for (const s of [-1, 1]) {
    ball(p, skin, [s * 0.8, 2.35, 0], [0.48, 0.49, 0.47]);
    ball(p, c, [s * 0.94, 1.81, 0], [0.32, 0.56, 0.34]);
    ball(p, glove, [s * 1.03, 1.35, -0.13], [0.42, 0.43, 0.42]);
    ball(p, skin, [s * 0.38, 0.82, 0], [0.35, 0.62, 0.35]);
    ball(p, glove, [s * 0.38, 0.22, -0.14], [0.38, 0.24, 0.5]);
    ball(p, skin, [s * 0.34, 2.29, -0.31], [0.45, 0.43, 0.29]);
  }
  if (brute) tube(p, red, [0, 3.12, 0], 0.4, 0.44, 0.14);
}
function cannon(p, n, pirate) {
  const body = pirate ? 0x34354b : blue,
    trim = pirate ? gold : teal;
  box(p, body, [0, 0.4, 0.06], [1.42, 0.4, 1.22]);
  box(p, trim, [0, 0.6, 0.04], [1.2, 0.12, 0.94]);
  for (const s of [-1, 1])
    for (const z of [-0.41, 0.42]) {
      tube(p, dark, [s * 0.73, 0.32, z], 0.32, 0.32, 0.21, [0, 0, Math.PI / 2]);
      tube(p, trim, [s * 0.85, 0.32, z], 0.14, 0.14, 0.03, [0, 0, Math.PI / 2]);
    }
  const cols = n === 1 ? 1 : 3,
    r = n === 1 ? 0.38 : n === 3 ? 0.245 : 0.18;
  for (let i = 0; i < n; i++) {
    const x = ((i % cols) - (cols - 1) / 2) * r * 1.95,
      y = 0.76 + Math.floor(i / cols) * r * 1.76;
    tube(p, body, [x, y, -0.22], r, r, 1.28, [Math.PI / 2, 0, 0]);
    tube(p, trim, [x, y, -0.83], r * 1.12, r * 1.12, 0.19, [Math.PI / 2, 0, 0]);
    tube(p, dark, [x, y, -0.934], r * 0.77, r * 0.77, 0.03, [Math.PI / 2, 0, 0]);
  }
  if (pirate) {
    ball(p, dark, [0, 1.59, 0.02], [0.57, 0.22, 0.33]);
    box(p, gold, [0, 1.45, 0], [1.23, 0.08, 0.73]);
  }
}
function cleaver(p) {
  rod(p, 0x733b28, [0, -0.3, 0], [0, 0.8, 0], 0.12);
  box(p, gold, [0, 0.77, 0], [1.37, 0.2, 0.33]);
  const shape = new T.Shape();
  shape.moveTo(-0.62, 0.84);
  shape.lineTo(0.62, 0.84);
  shape.lineTo(0.68, 3.18);
  shape.lineTo(0.35, 3.65);
  shape.lineTo(-0.61, 3.49);
  shape.closePath();
  part(
    p,
    new T.ExtrudeGeometry(shape, { depth: 0.2, bevelThickness: 0.07, bevelSize: 0.07, bevelSegments: 1 }),
    gold,
    [0, 0, -0.1],
  );
  const face = part(p, new T.ShapeGeometry(shape), 0xe93126, [0, 0.21, -0.18], [0.82, 0.88, 1]);
  face.geometry.scale(-1, 1, 1);
  part(p, new T.ShapeGeometry(shape), 0xe93126, [0, 0.21, 0.18], [0.82, 0.88, 1]);
}
function skeleton(root) {
  const p = group(root, 'SkeletonRoot');
  const rig = group(p, 'SpinePivot', [0, 2.55, 0]);
  for (const s of [-1, 1]) {
    rod(p, pale, [s * 0.54, 0.24, -0.09], [s * 0.56, 1.32, 0], 0.12);
    rod(p, pale, [s * 0.56, 1.32, 0], [s * 0.46, 2.65, 0], 0.16);
    ball(p, pale, [s * 0.56, 1.32, 0], [0.2, 0.19, 0.2]);
    box(p, pale, [s * 0.54, 0.15, -0.19], [0.39, 0.26, 0.72]);
  }
  rod(rig, pale, [0, -0.13, 0.09], [0, 3.34, 0.13], 0.17);
  ball(rig, pale, [0, 0.12, 0], [0.77, 0.29, 0.39]);
  for (let i = 0; i < 7; i++) {
    const w = 0.76 + 0.38 * Math.sin(((i + 1) / 8) * Math.PI);
    part(
      rig,
      new T.TorusGeometry(1, 0.074, 6, 24),
      pale,
      [0, 0.63 + i * 0.29, 0],
      [w, 0.61, 0.8],
      [Math.PI * 0.54, 0, 0],
    );
  }
  rod(rig, pale, [-1.26, 2.53, 0], [1.26, 2.53, 0], 0.15);
  ball(rig, pale, [0, 3.74, -0.025], [0.91, 0.9, 0.72]);
  box(rig, pale, [0, 3.19, -0.17], [1.04, 0.55, 0.81]);
  for (const s of [-1, 1]) {
    ball(rig, dark, [s * 0.36, 3.76, -0.64], [0.24, 0.28, 0.115]);
    box(rig, pale, [s * 0.37, 4.0, -0.63], [0.53, 0.115, 0.19], [0, 0, s * 0.19]);
  }
  ball(rig, dark, [0, 3.41, -0.67], [0.12, 0.13, 0.09]);
  for (let i = 0; i < 6; i++) box(rig, pale, [(i - 2.5) * 0.155, 3.08, -0.61], [0.135, 0.21, 0.14]);
  const arms = group(rig, 'ArmSwing', [0, 2.52, 0]);
  for (const s of [-1, 1]) {
    const shoulder = [s * 1.26, 0, 0],
      elbow = [s * 1.55, -0.88, -0.49],
      hand = [s * 0.18, -0.97, -1.27];
    rod(arms, pale, shoulder, elbow, 0.135);
    rod(arms, pale, elbow, hand, 0.12);
    ball(arms, pale, shoulder, [0.25, 0.23, 0.23]);
    ball(arms, pale, elbow, [0.19, 0.18, 0.18]);
    ball(arms, pale, hand, [0.19, 0.17, 0.17]);
  }
  group(arms, 'WeaponAnchor', [0, -1.02, -1.3]);
}
const quat = (x) => new T.Quaternion().setFromEuler(new T.Euler(x, 0, 0)).toArray();
const clips = [
  ['idle', [0, 0.7, 1.4], [0, 0.035, 0], [0, -0.025, 0]],
  ['windup', [0, 0.8], [0, 2.12], [0, -0.18]],
  ['slam', [0, 0.22, 0.57], [2.12, -0.68, -0.61], [-0.18, 0.22, 0.22]],
  ['recover', [0, 0.7], [-0.61, 0], [0.22, 0]],
  ['death', [0, 0.35, 1.2], [0, -0.25, -0.8], [0, -0.12, -0.15]],
].map(
  ([name, t, arm, spine]) =>
    new T.AnimationClip(name, -1, [
      new T.QuaternionKeyframeTrack('ArmSwing.quaternion', t, arm.flatMap(quat)),
      new T.QuaternionKeyframeTrack('SpinePivot.quaternion', t, spine.flatMap(quat)),
      new T.QuaternionKeyframeTrack(
        'WeaponAnchor.quaternion',
        t,
        arm.flatMap((a, i) =>
          quat(-a + (name === 'slam' && i > 0 ? -2.75 : name === 'recover' && i === 0 ? -2.75 : -0.3)),
        ),
      ),
      ...(name === 'death'
        ? [new T.QuaternionKeyframeTrack('SkeletonRoot.quaternion', t, [0, -0.32, -1.35].flatMap(quat))]
        : []),
    ]),
);
for (const [name, c] of [
  ['blue', blue],
  ['red', red],
  ['ice', 0x91edf3],
])
  await save('mob_' + name, (p) => mob(p, c, false));
for (const [name, c] of [
  ['blue', blue],
  ['red', red],
])
  await save('mob_' + name + '_lod', (p) => mob(p, c, true));
for (const [name, n] of [
  ['single', 1],
  ['triple', 3],
  ['nine', 9],
  ['pirate', 6],
])
  await save('cannon_' + name, (p) => cannon(p, n, name === 'pirate'));
for (const [name, c] of [
  ['gold', gold],
  ['blue', blue],
  ['red_titan', red],
])
  await save('hero_' + name, (p) => {
    champion(p, c);
    if (name === 'red_titan') p.scale.setScalar(1.45);
  });
await save('boss_cleaver_flame', cleaver);
await save('boss_skeleton', skeleton, clips);
await save('enemy_brute', (p) => champion(p, gold, true));
await save('dragon_green', (p) => {
  const green = 0x399d5d;
  ball(p, green, [0, 1.18, 0.2], [0.68, 1.05, 0.91]);
  ball(p, 0xf5cc63, [0, 1.22, -0.49], [0.47, 0.78, 0.28]);
  ball(p, green, [0, 2.16, -0.49], [0.73, 0.75, 0.7]);
  ball(p, 0xe0bd69, [0, 1.96, -1.02], [0.63, 0.32, 0.46]);
  eyes(p, 0.29, 2.37, -1.04, 0.16);
  for (const s of [-1, 1]) {
    tube(p, gold, [s * 0.42, 2.91, -0.29], 0, 0.15, 0.49);
    ball(p, green, [s * 0.53, 0.4, -0.1], [0.32, 0.48, 0.46]);
  }
  rod(p, green, [0, 0.75, 0.85], [0, 0.43, 1.94], 0.27);
  for (let i = 0; i < 4; i++) tube(p, gold, [0, 2.22 - i * 0.31, 0.34 + i * 0.4], 0, 0.15, 0.43);
});
await save('mage_crimson', (p) => {
  tube(p, red, [0, 1.18, 0], 0.52, 1, 2.2);
  tube(p, gold, [0, 0.17, 0], 0.97, 1, 0.12);
  ball(p, pale, [0, 2.64, 0], [0.49, 0.52, 0.45]);
  eyes(p, 0.19, 2.67, -0.42, 0.089);
  tube(p, red, [0, 2.99, 0], 0.98, 1.04, 0.14);
  tube(p, red, [0, 3.48, 0], 0.02, 0.67, 1);
  tube(p, gold, [0, 3.15, 0], 0.55, 0.59, 0.13);
  for (const s of [-1, 1]) ball(p, red, [s * 0.61, 1.89, 0], [0.36, 0.42, 0.39]);
  rod(p, 0x6c3923, [1.05, 0, -0.14], [1.05, 3.04, -0.14], 0.09);
  ball(p, 0xbb57ff, [1.05, 3.28, -0.14], [0.27, 0.34, 0.27]);
});
await save('road_tile', (p) => {
  box(p, 0x9e8c88, [0, -0.16, 0], [12, 0.31, 10]);
  for (const s of [-1, 1]) box(p, 0xefc17e, [s * 5.89, 0.014, 0], [0.17, 0.04, 10]);
  box(p, 0xe8d5ad, [0, 0.012, 0], [0.082, 0.025, 2.4]);
});
await save('fence_tile', (p) => {
  for (const z of [-2, 0, 2]) box(p, 0x84513a, [0, 0.53, z], [0.16, 1.06, 0.17]);
  for (const y of [0.37, 0.82]) box(p, 0x654538, [0, y, 0], [0.13, 0.15, 4.18]);
});
await save('gate_frame', (p) => {
  for (const s of [-1, 1]) tube(p, 0x56317a, [s * 1.71, 1, 0], 0.11, 0.13, 2);
  box(p, 0xaa3be2, [0, 1.53, 0], [3.52, 0.87, 0.22]);
  box(p, gold, [0, 2, 0], [3.58, 0.1, 0.29]);
});
await save('pickup_panel', (p) => {
  box(p, blue, [0, 0.85, 0], [1.54, 1.57, 0.19]);
  box(p, teal, [0, 1.63, 0], [1.62, 0.13, 0.24]);
});
await save('upgrade_pedestal', (p) => {
  box(p, 0x654939, [0, 0.24, 0], [2.6, 0.46, 2.25]);
  box(p, gold, [0, 0.52, 0], [2.63, 0.12, 2.29]);
  box(p, 0x7f858e, [0, 0.65, 0], [2.42, 0.18, 2.12]);
});
await save('desert_rock', (p) => {
  part(p, new T.IcosahedronGeometry(1, 0), 0xb96e44, [0, 0.68, 0], [2, 1.45, 1.67]);
  part(p, new T.IcosahedronGeometry(1, 0), 0xe4a164, [0.78, 1.41, 0.12], [1.1, 1.42, 1.12]);
});
await save('projectile_gold', (p) => ball(p, gold, [0, 0, 0], [0.14, 0.14, 0.43]));
await save('vfx_ring', (p) =>
  part(p, new T.TorusGeometry(1, 0.045, 6, 32), gold, [0, 0, 0], [1, 1, 1], [Math.PI / 2, 0, 0]),
);
