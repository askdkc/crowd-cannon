import * as T from 'three';
import { pilot, type Operator } from '../render/Pilot';
import { Sculpture, glow } from '../frost/Art';
import { playerZ, rollTicks, spacing, type EclipseBattle } from './Battle';

export const heroX = (i: number) => (i ? 0.91 : -0.91);
export const heroZ = (i: number) => playerZ + (i ? 0.49 : -0.35);

function leg(s: number) {
  const thigh = new Sculpture(),
    boot = new Sculpture();
  thigh.part(new T.CylinderGeometry(0.157, 0.111, 0.66, 10), 0x373048, 0, -0.31, 0, 1, 1, 1);
  thigh.part(new T.CylinderGeometry(0.161, 0.152, 0.096, 10), 0x17152a, 0, -0.27, 0, 1, 1, 1);
  thigh.box(0xffc062, s * 0.15, -0.27, 0, 0.033, 0.064, 0.09);
  boot.part(new T.SphereGeometry(1, 10, 8), 0x292636, 0, 0, 0, 0.139, 0.16, 0.155);
  boot.part(new T.CylinderGeometry(0.132, 0.094, 0.61, 10), 0x251c35, 0, -0.3, 0, 1, 1, 1);
  boot.part(new T.CylinderGeometry(0.146, 0.14, 0.054, 10), 0x15d5cf, 0, -0.11, 0, 1, 1, 1);
  boot.box(0x17162b, 0, -0.61, 0.058, 0.218, 0.17, 0.38);
  boot.box(0xbd8151, 0, -0.68, 0.058, 0.228, 0.043, 0.39);
  const hip = thigh.finish(),
    knee = boot.finish();
  knee.position.y = -0.62;
  hip.add(knee);
  hip.position.x = s * 0.148;
  return { hip, knee, s };
}

export function fighter(kind: Operator, i: number, map: T.Texture) {
  const root = new T.Group(),
    pivot = new T.Group(),
    upper = new T.Group();
  // The rider mesh ends at the belt, with the hands already extended.
  const torso = pilot(kind, true);
  torso.rotation.y = 0;
  upper.add(torso);
  const legs = [leg(-1), leg(1)];
  const armor = kind === 'mica' ? 0xe8cda5 : 0x565572;
  const blasters = new Sculpture();
  for (const s of [-1, 1]) {
    blasters.box(0x242037, 0.341 * s, 0.27, 0.63, 0.24, 0.2, 0.86);
    blasters.box(armor, 0.36 * s, 0.36, 0.65, 0.235, 0.14, 0.68);
    blasters.box(0x242037, 0.36 * s, 0.35, 1.11, 0.16, 0.14, 0.29);
    blasters.box(0x3effee, 0.36 * s, 0.39, 1.2, 0.17, 0.045, 0.09, 0, true);
    blasters.box(0x42edde, 0.36 * s, 0.44, 0.73, 0.071, 0.03, 0.37, 0, true);
  }
  const guns = blasters.finish();
  const flashes = [-1, 1].map((s) => glow(map, 0xffc353, 1.6, s * 0.36, 0.35, 1.36));
  guns.add(...flashes);
  upper.add(guns);
  const body = new T.Group();
  body.add(upper, ...legs.map((l) => l.hip));
  pivot.add(body);
  // Precompute a small silhouette of each rigid part in the plane of the roll.
  // Only these extreme points need to be checked against the floor each tick.
  const contacts: [T.Mesh, T.Vector3][] = [];
  body.traverse((part) => {
    if (!(part instanceof T.Mesh)) return;
    const pos = part.geometry.attributes.position;
    const indices = new Set<number>();
    for (let k = 0; k < 32; k++) {
      const y = Math.cos((k * Math.PI) / 16),
        z = Math.sin((k * Math.PI) / 16);
      let best = -Infinity,
        index = 0;
      for (let j = 0; j < pos.count; j++) {
        const distance = y * pos.getY(j) + z * pos.getZ(j);
        if (distance > best) {
          best = distance;
          index = j;
        }
      }
      indices.add(index);
    }
    for (const index of indices) contacts.push([part, new T.Vector3().fromBufferAttribute(pos, index)]);
  });
  const point = new T.Vector3();
  root.add(pivot);
  const shadow = new T.Mesh(
    new T.PlaneGeometry(2.75, 2.1).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({
      color: 0x0a0820,
      map,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
  const group = new T.Group();
  group.add(root, shadow);
  return {
    group,
    animate(game: EclipseBattle, t: number, scale: number, reduced: boolean) {
      const p = (game.roll?.age ?? 0) / rollTicks;
      const direction = game.roll?.direction === 'front' ? 1 : -1;
      const turn = T.MathUtils.smoothstep(p, 0, 0.76);
      const curl = T.MathUtils.smoothstep(p, 0, 0.19) * (1 - T.MathUtils.smoothstep(p, 0.58, 0.84));
      const step = game.lane - 1 - game.x / spacing;
      const shot = game.shots.find((b) => b.hero === i && b.age <= 4);
      const recoil = shot ? (5 - shot.age) / 4 : 0;
      const reach = turn * (1 - T.MathUtils.smoothstep(p, 0.68, 1));
      const z = heroZ(i) - direction * reach * (reduced ? 1.45 : 2.18);
      group.position.set(game.x * scale + heroX(i) * Math.min(1, scale + 0.15), 0, z);
      root.scale.setScalar(Math.min(1, scale + 0.26));
      root.rotation.y = Math.PI + Math.atan2(group.position.x, 14);
      shadow.position.y = 0.045;
      body.position.z = -0.62 * curl;
      pivot.position.y = 0;
      pivot.rotation.x = 2 * Math.PI * turn * direction;
      upper.rotation.x = 0.038 + 1.08 * curl - recoil * 0.065 + Math.sin(t * 4 + i) * 0.011;
      upper.rotation.z = step * 0.14;
      // Fold the pair against the chest in the tuck, then level both on landing.
      guns.rotation.x = -0.3 + 0.87 * curl;
      guns.position.set(0, -0.13 + 0.43 * curl, 0.11 - 0.081 * recoil - 0.32 * curl);
      guns.scale.z = 1.19 - 0.61 * curl;
      flashes.forEach((f, j) => {
        f.visible =
          !reduced && !!shot && shot.age <= 2 && Math.floor((game.elapsed - shot.age + 1) / 10) % 2 === j;
      });
      for (const { hip, knee, s } of legs) {
        hip.rotation.z = s * (0.22 + 0.12 * curl);
        hip.rotation.x = -0.34 + s * 0.13 - 1.53 * curl + s * 0.35 * Math.sin(20 * t) * Math.abs(step);
        knee.rotation.x = 0.58 + 1.73 * curl;
      }
      root.updateMatrixWorld(true);
      let bottom = 0;
      for (const [part, local] of contacts)
        bottom = Math.min(bottom, point.copy(local).applyMatrix4(part.matrixWorld).y);
      pivot.position.y = 0.04 - bottom / root.scale.y;
    },
  };
}
