import {
  Group,
  Mesh,
  InstancedMesh,
  MeshBasicMaterial,
  ShaderMaterial,
  Color,
  IcosahedronGeometry,
  OctahedronGeometry,
  PlaneGeometry,
} from 'three';
import { createBlast } from '../../mob-rush-fixed/assets/blast.js';

export function tankExplosion(ice = false) {
  return createBlast(
    {
      Group,
      Mesh,
      InstancedMesh,
      MeshBasicMaterial,
      ShaderMaterial,
      Color,
      IcosahedronGeometry,
      OctahedronGeometry,
      PlaneGeometry,
    },
    ice,
  );
}
