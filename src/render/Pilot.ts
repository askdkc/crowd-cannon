import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makePilot } from '../../mob-rush-fixed/assets/pilots.js';
import type { Operator } from '../../mob-rush-fixed/assets/pilots.js';
export { selectedPilot, savePilot, type Operator } from '../../mob-rush-fixed/assets/pilots.js';

export function pilot(kind: Operator, mounted = false) {
  const {
    Mesh,
    MeshStandardMaterial,
    BoxGeometry,
    CylinderGeometry,
    SphereGeometry,
    BufferGeometry,
    Float32BufferAttribute,
    Color,
    Vector3,
  } = THREE;
  return makePilot(
    {
      Mesh,
      MeshStandardMaterial,
      BoxGeometry,
      CylinderGeometry,
      SphereGeometry,
      BufferGeometry,
      Float32BufferAttribute,
      Color,
      Vector3,
    },
    mergeGeometries,
    kind,
    mounted,
  );
}
