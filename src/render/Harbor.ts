import * as THREE from 'three';

const concrete = new THREE.MeshLambertMaterial({ color: '#657377' });
const steel = new THREE.MeshLambertMaterial({ color: '#293b46' });
const amber = new THREE.MeshBasicMaterial({ color: '#ffb66b' });
const mint = new THREE.MeshBasicMaterial({ color: '#75d8c5' });
const fissure = new THREE.LineBasicMaterial({ color: '#19232a' });

export function buildGate(heavy: boolean) {
  const gate = new THREE.Mesh(new THREE.BoxGeometry(2.04, 2.85, 0.84).translate(0, 1.425, 0), concrete);
  const box = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
  ) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    gate.add(mesh);
    return mesh;
  };
  const lamp = heavy ? amber : mint;
  box(2.22, 0.22, 1.07, 0, 0.11, 0, steel);
  box(2.19, 0.27, 0.95, 0, 2.72, 0, steel);
  box(1.72, 0.065, 0.03, 0, 2.74, 0.49, lamp);
  box(1.75, 0.72, 0.04, 0, 1.52, 0.445, steel);
  for (const side of [-1, 1]) box(0.13, 2.57, 0.13, side * 0.91, 1.42, 0.44, steel);
  for (let i = 0; i < 5; i++)
    box(0.13, 0.27, 0.025, -0.58 + i * 0.285, 0.43, 0.443, lamp).rotation.z = -0.46;
  for (let i = 0; i < 3; i++) {
    const x = -0.71 + i * 0.58;
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(
        [
          [x, 2.55],
          [x + 0.17, 2.3],
          [x + 0.07, 2.16],
          [x + 0.21, 1.93],
        ].map(([a, b]) => new THREE.Vector3(a, b, 0.433)),
      ),
      fissure,
    );
    line.name = 'crack' + i;
    line.visible = false;
    gate.add(line);
  }
  return gate;
}

interface Block {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  color: string;
  tilt?: number;
}
function blocks(parent: THREE.Object3D, items: Block[], unlit = false) {
  const material = unlit ? new THREE.MeshBasicMaterial() : new THREE.MeshLambertMaterial();
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), material, items.length);
  const obj = new THREE.Object3D(),
    color = new THREE.Color();
  items.forEach((b, i) => {
    obj.position.set(b.x, b.y, b.z);
    obj.scale.set(b.w, b.h, b.d);
    obj.rotation.x = b.tilt ?? 0;
    obj.updateMatrix();
    mesh.setMatrixAt(i, obj.matrix);
    mesh.setColorAt(i, color.set(b.color));
  });
  parent.add(mesh);
}

export function buildHarbor(parent: THREE.Object3D) {
  const buildings: Block[] = [],
    lights: Block[] = [];
  const base = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    tilt = 0,
  ) => buildings.push({ x, y, z, w, h, d, color, tilt });
  const lamp = (x: number, y: number, z: number, w: number, h: number, d: number, color: string) =>
    lights.push({ x, y, z, w, h, d, color });
  for (const side of [-1, 1]) {
    for (let i = 0; i < 25; i++) {
      const z = 14 - i * 4.25;
      base(side * 5.64, 0.61, z, 0.12, 0.76, 0.16, '#45545b');
      lamp(side * 5.64, 0.94, z, 0.17, 0.1, 0.28, i % 4 === 0 ? '#e49162' : '#82ddcd');
      if (i % 3 === 0) {
        base(side * 5.4, -5.6, z, 0.64, 10.6, 0.77, '#364652');
        base(side * 5.4, -2.24, z - 2.15, 0.19, 6.1, 0.22, '#53606a', 0.78);
      }
    }
    base(side * 5.64, 0.8, -35, 0.085, 0.1, 108, '#718088');
    for (let i = 0; i < 34; i++) {
      const r = Math.abs(Math.sin(i * 76.3 + side * 4.9)),
        t = Math.abs(Math.cos(i * 11.7));
      const x = side * (13 + r * 18 + (i % 3) * 7),
        z = 14 - i * 3.6,
        h = 3 + t * 7,
        y = -13 + h / 2;
      const w = 2 + r * 2,
        d = 2 + t * 3;
      base(x, y, z, w, h, d, i % 2 ? '#263c46' : '#304852');
      base(x, y + h * 0.5 + 0.3, z, w * 0.55, 0.6, d * 0.6, '#314853');
      if (i % 5 === 0) base(x + 0.3, y + h * 0.5 + 1.2, z, 0.06, 2.6, 0.06, '#4c5d66');
      for (let j = 1; j < h; j += 1.1)
        for (let k = -1; k <= 1; k++)
          if ((i + j * 10 + k) % 4 > 1)
            lamp(
              x + k * w * 0.32,
              y - h * 0.5 + j,
              z + d * 0.5 + 0.02,
              0.34,
              0.13,
              0.035,
              i % 4 === 0 ? '#e2a260' : '#618784',
            );
    }
  }
  // Riveted bridge portals and under-deck triangulation identify the
  // crossing at a distance without hiding near-field combat.
  for (const z of [-32, -66]) {
    for (const side of [-1, 1]) {
      base(side * 6.1, 1.1, z, 0.5, 15, 0.63, '#495d62');
      base(side * 6.1, 1.1, z - 2.8, 0.5, 15, 0.63, '#495d62');
      for (let y = -5; y < 8; y += 2.9) {
        base(side * 6.1, y, z - 1.4, 0.21, 4.0, 0.22, '#627473', 0.79);
        base(side * 6.1, y, z - 1.4, 0.19, 4.0, 0.21, '#495c60', -0.79);
      }
      lamp(side * 6.1, 8.72, z, 0.18, 0.14, 0.18, '#ff775b');
    }
    base(0, 8.38, z, 12.6, 0.31, 0.54, '#566663');
    base(0, 7.74, z, 12.6, 0.14, 0.29, '#3a5459');
    for (let x = -5.7; x <= 5.8; x += 1.5) base(x, 8.05, z, 0.12, 0.68, 0.22, '#5b6c6b');
  }
  for (const side of [-1, 1])
    for (const z of [-9, -46]) {
      const x = side * 17.4;
      base(x, -11.81, z, 12, 2.6, 13, '#34464b');
      for (const k of [-1, 1]) base(x + k * 1.3, -4.2, z, 0.43, 13, 0.54, '#8b765e');
      base(x, 2.16, z, 3.5, 0.48, 0.87, '#847561');
      base(x - 1, -0.05, z, 10.4, 0.32, 0.44, '#998169');
      base(x + 2.9, -0.7, z, 1.9, 1.34, 1.28, '#766e60');
      base(x - 5, -2.3, z, 0.06, 4.5, 0.06, '#53686b');
      lamp(x, 2.47, z, 0.15, 0.12, 0.15, '#ffa062');
      for (let k = 0; k < 6; k++)
        base(x - 4 + k * 1.42, -9.84, z + 3, 1.29, 1.3, 2.9, k % 3 === 0 ? '#885e4c' : '#49646b');
    }
  base(0, -13.2, -30, 180, 0.2, 220, '#263f4b');
  for (let i = 0; i < 75; i++) {
    const x = Math.sin(i * 32.2) * 58,
      z = Math.cos(i * 5.7) * 72 - 15;
    lamp(x, -13.07, z, 0.035, 0.015, 0.6 + (i % 7) * 0.43, i % 5 ? '#365560' : '#806b54');
  }
  for (let z = 12; z >= -84; z -= 6.6) {
    base(0, 0.012, z, 10.6, 0.018, 0.035, '#394952');
    for (const side of [-1, 1]) {
      lamp(side * 4.95, 0.014, z, 0.1, 0.018, 1.52, '#c7a477');
      base(side * 4.67, 0.013, z, 0.03, 0.02, 5.9, '#788783');
    }
  }
  blocks(parent, buildings);
  blocks(parent, lights, true);
}
