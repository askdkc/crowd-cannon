import type * as THREE from 'three';
export function createBlast(
  T: Pick<
    typeof THREE,
    | 'Group'
    | 'Mesh'
    | 'InstancedMesh'
    | 'MeshBasicMaterial'
    | 'ShaderMaterial'
    | 'Color'
    | 'IcosahedronGeometry'
    | 'OctahedronGeometry'
    | 'PlaneGeometry'
  >,
  ice?: boolean,
): {
  root: THREE.Group;
  update(time: number, reduced?: boolean): void;
};
