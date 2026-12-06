import * as THREE from 'three';
import { roadFinish } from './RoadSurface';
import { balance } from '../game/balance';

export const materials = {
  // Additive billboard for the +N / +99 text on upgrade panels.
  panelText: new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }),
  panelGoldText: new THREE.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }),
  wall: new THREE.MeshLambertMaterial({ color: '#c9cbcf' }),
  curb: new THREE.MeshLambertMaterial({ color: '#34434c' }),
  line: new THREE.MeshBasicMaterial({ color: '#abb8ac' }),
  eliteDead: new THREE.MeshLambertMaterial({ color: '#9aa0a6' }),
  panelBlue: new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.88 }),
  muzzle: new THREE.MeshBasicMaterial({ color: '#7ff3ff', transparent: true, opacity: 0.9 }),
  shadowBlob: new THREE.MeshBasicMaterial({
    color: '#000000',
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  }),
};

export function buildRoad(scene: THREE.Object3D): void {
  const { width, length } = balance.road;
  const road = new THREE.Mesh(new THREE.BoxGeometry(width, 0.5, length), roadFinish());
  road.position.set(0, -0.25, -length / 2 + 20);
  road.receiveShadow = true;
  scene.add(road);

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.75, length), materials.curb);
    curb.position.set(side * (width / 2 + 0.25), 0.12, -length / 2 + 20);
    curb.receiveShadow = true;
    scene.add(curb);
  }

  // Thin dashed centre lines on two lanes.
  const dashGeo = new THREE.PlaneGeometry(0.12, 2.2);
  dashGeo.rotateX(-Math.PI / 2);
  const dashes = new THREE.InstancedMesh(dashGeo, materials.line, 60);
  const m = new THREE.Matrix4();
  let k = 0;
  for (const lx of [-1.7, 1.7]) {
    for (let z = 18; z > -length + 20 && k < 60; z -= 4.5) {
      m.makeTranslation(lx, 0.011, z);
      dashes.setMatrixAt(k++, m);
    }
  }
  dashes.count = k;
  dashes.instanceMatrix.needsUpdate = true;
  scene.add(dashes);

  const defenseLine = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.13),
    new THREE.MeshBasicMaterial({ color: '#dcc285' }));
  defenseLine.rotation.x = -Math.PI / 2;
  defenseLine.position.set(0, 0.02, balance.defense.lineZ);
  scene.add(defenseLine);
}
