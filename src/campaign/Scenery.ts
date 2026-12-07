import * as T from 'three';
import type { Models } from './Models';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function buildScenery(scene: T.Scene, models: Models) {
  const dummy = new T.Object3D(),
    green = new T.Color();
  let seed = 905131;
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  function instances(id: string, poses: number[][]) {
    const src = models.mesh(id),
      mesh = new T.InstancedMesh(src.geometry, src.material, poses.length);
    poses.forEach(([x, y, z, s, angle], i) => {
      dummy.position.set(x, y, z);
      dummy.scale.setScalar(s ?? 1);
      dummy.rotation.set(0, angle ?? 0, 0);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    scene.add(mesh);
    return mesh;
  }
  const roads: number[][] = [],
    fences: number[][] = [],
    rocks: number[][] = [];
  for (let z = -450; z <= 90; z += 10) roads.push([0, 0, z]);
  for (let z = -450; z <= 90; z += 4.13) for (const side of [-1, 1]) fences.push([side * 6.13, 0, z]);
  for (let i = 0; i < 260; i++)
    rocks.push([
      (i % 2 ? 1 : -1) * (9 + rand() * 55),
      -0.55,
      -455 + rand() * 550,
      0.36 + rand() * 2,
      rand() * 6,
    ]);
  instances('road_tile', roads);
  instances('fence_tile', fences);
  instances('desert_rock', rocks);
  const sand = new T.Mesh(
    new T.PlaneGeometry(1000, 1200),
    new T.MeshStandardMaterial({ color: 0xf1b77d, roughness: 1 }),
  );
  sand.rotation.x = -Math.PI / 2;
  sand.position.set(0, -0.49, -180);
  scene.add(sand);
  // Layered sandstone buttes flank the route. Bake them into a single draw call.
  const strata: T.BufferGeometry[] = [];
  for (let i = 0; i < 158; i++) {
    const near = i % 3 === 0,
      radius = (near ? 2.5 : 7) + rand() * (near ? 4 : 12),
      h = radius * (0.45 + rand() * 0.85);
    const x = (i % 2 ? 1 : -1) * (near ? 17 + rand() * 15 : 47 + rand() * 100),
      z = -510 + rand() * 690;
    const tiers = [
      [1, 0.78, 0.4, 0xc87d53],
      [0.79, 0.72, 0.15, 0xa65f49],
      [0.75, 0.66, 0.23, 0xd99163],
      [0.67, 0.51, 0.22, 0xe7ad79],
    ];
    let y = -0.6;
    const rot = rand() * 3;
    for (const [bottom, top, portion, color] of tiers) {
      const g = new T.CylinderGeometry(radius * top, radius * bottom, h * portion, 7, 1).toNonIndexed();
      g.rotateY(rot);
      g.scale(1, 1, 0.81);
      g.translate(x, y + (h * portion) / 2, z);
      green.setHex(color);
      const colors = new Float32Array(g.attributes.position.count * 3);
      for (let j = 0; j < colors.length; j += 3) green.toArray(colors, j);
      g.setAttribute('color', new T.BufferAttribute(colors, 3));
      strata.push(g);
      y += h * portion;
    }
  }
  scene.add(
    new T.Mesh(
      mergeGeometries(strata),
      new T.MeshStandardMaterial({ vertexColors: true, flatShading: true }),
    ),
  );
  const specks = new T.InstancedMesh(
    new T.CircleGeometry(1, 5),
    new T.MeshBasicMaterial({ color: 0xd29c74 }),
    1300,
  );
  for (let i = 0; i < specks.count; i++) {
    dummy.position.set((i % 2 ? 1 : -1) * (6.8 + rand() * 45), -0.47, rand() * 560 - 460);
    dummy.rotation.set(-Math.PI / 2, 0, rand() * 6);
    const r = 0.05 + rand() * 0.42;
    dummy.scale.set(r * 2, r, 0.8);
    dummy.updateMatrix();
    specks.setMatrixAt(i, dummy.matrix);
  }
  scene.add(specks);
  const sky = new T.Mesh(
    new T.SphereGeometry(650, 24, 12),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec3 dir;void main(){vec3 d=normalize(dir);float h=smoothstep(-.04,.55,d.y);vec3 c=mix(vec3(.91,.62,.39),vec3(.26,.62,.76),h);float sun=dot(d,normalize(vec3(-.42,.30,-1.)));c+=vec3(.7,.45,.15)*pow(max(sun,0.),48.)+vec3(.8,.7,.45)*smoothstep(.996,.997,sun);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}',
    }),
  );
  scene.add(sky);
  return sky;
}
