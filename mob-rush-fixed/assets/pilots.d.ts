import type * as THREE from 'three';
import type { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
export type Operator = 'mica' | 'rook';
export function selectedPilot(): Operator;
export function savePilot(kind: Operator): void;
export function makePilot(
  three: Pick<
    typeof THREE,
    | 'Mesh'
    | 'MeshStandardMaterial'
    | 'BoxGeometry'
    | 'CylinderGeometry'
    | 'SphereGeometry'
    | 'BufferGeometry'
    | 'Float32BufferAttribute'
    | 'Color'
    | 'Vector3'
  >,
  merge: typeof mergeGeometries,
  kind: Operator,
  mounted?: boolean,
): THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
