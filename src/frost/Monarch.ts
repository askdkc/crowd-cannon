import * as T from 'three';
import { Sculpture, glow } from './Art';
import type { Storm } from './Battle';

function warningRune(map: T.Texture) {
  const rune = new T.Group();
  const red = new T.MeshBasicMaterial({ color: 0xff1744 });
  const ring = new T.Mesh(new T.TorusGeometry(0.79, 0.102, 6, 28), red);
  const crystal = new T.Mesh(new T.OctahedronGeometry(0.48), new T.MeshBasicMaterial({ color: 0xffebae }));
  crystal.scale.y = 1.33;
  const flare = glow(map, 0xff1133, 4.7, 0, 0, -0.18);
  flare.material.blending = T.NormalBlending;
  rune.add(ring, crystal, flare, glow(map, 0xff4512, 2.4, 0, 0, 0.48));
  return rune;
}

const midnight = 0x132044,
  cobalt = 0x3453ac,
  steel = 0x7eaffe,
  ice = 0x67edff,
  gold = 0xffb742,
  light = 0xe1ffff;

export function monarch(map: T.Texture) {
  const body = new Sculpture(),
    halo = new Sculpture(),
    root = new T.Group();
  // Floating cuirass, helmet, and a pendant of suspended ice.
  body.part(new T.DodecahedronGeometry(), midnight, 0, 3.95, 0, 2.25, 2.05, 1.1);
  body.part(new T.CylinderGeometry(1.24, 0.74, 1.85, 8), midnight, 0, 6.03, 0.08, 1, 1, 1);
  body.part(new T.CylinderGeometry(1.32, 1.23, 0.23, 8), gold, 0, 6.77, 0.1, 1, 1, 1);
  body.part(new T.CylinderGeometry(1.07, 0.93, 0.14, 8), steel, 0, 6.52, 0.12, 1.23, 1, 1.2);
  body.gem(steel, 0, 6.09, 1.19, 0.22, 0.84, 0.24);
  body.gem(gold, 0, 6.99, 1.43, 0.45, 1, 0.32);
  body.gem(ice, 0, 7.05, 1.75, 0.21, 0.55, 0.16, 0, true);
  body.gem(cobalt, 0, 2, 0, 1.36, 1.95, 0.87);
  body.gem(ice, 0, 1.66, 0.78, 0.32, 1.35, 0.22);
  const arms: T.Group[] = [];
  const runes = [warningRune(map), warningRune(map), warningRune(map)];
  runes[1].position.set(0, 4, 2.43);
  root.add(runes[1]);
  for (const s of [-1, 1]) {
    body.gem(cobalt, s * 0.89, 5.93, 0.79, 0.43, 1.24, 0.43, -s * 0.23);
    body.gem(steel, s * 0.83, 5.6, 1.06, 0.24, 0.84, 0.23, -s * 0.3);
    body.box(ice, s * 0.49, 6.14, 1.17, 0.65, 0.14, 0.09, s * 0.32, true);
    body.box(light, s * 0.48, 6.14, 1.23, 0.37, 0.08, 0.07, s * 0.32, true);
    body.gem(cobalt, s * 0.49, 6.47, 1.24, 0.79, 0.21, 0.24, s * 0.3);
    body.gem(gold, s * 1.05, 7.04, 0.34, 0.31, 0.87, 0.31, -s * 0.46);
    body.gem(steel, s * 1.54, 6.6, -0.25, 0.58, 1.05, 0.53, -s * 1.18);
    body.gem(ice, s * 2.16, 7.36, -0.3, 0.39, 1.3, 0.38, -s * 0.32);
    body.gem(light, s * 2.31, 7.95, -0.19, 0.17, 0.78, 0.16, -s * 0.33);
    for (let i = 0; i < 3; i++) {
      body.gem(
        i === 0 ? steel : cobalt,
        s * (1.15 - 0.13 * i),
        4.85 - 0.53 * i,
        0.83,
        1.42 - 0.16 * i,
        0.58,
        0.58,
        s * 0.4,
      );
      body.box(
        i === 0 ? gold : ice,
        s * (1.34 - 0.12 * i),
        4.67 - 0.49 * i,
        1.29,
        1.51 - 0.3 * i,
        0.095,
        0.1,
        s * 0.41,
      );
      body.gem(
        i === 2 ? ice : cobalt,
        s * (0.8 + 0.54 * i),
        2.5 + 0.45 * i,
        -0.28,
        0.65,
        1.78,
        0.45,
        s * 0.24,
      );
    }
    const arm = new Sculpture();
    arm.part(new T.DodecahedronGeometry(), cobalt, 0, 0, 0, 1.28, 1.06, 1.23);
    arm.gem(steel, 0, 0.23, 0.3, 1.6, 0.88, 1.14, -s * 0.25);
    arm.gem(gold, 0, -0.23, 1.02, 1.21, 0.29, 0.33, -s * 0.24);
    for (let i = 0; i < 3; i++)
      arm.gem(
        i === 1 ? light : ice,
        s * (0.1 + i * 0.54),
        0.94 - i * 0.21,
        -0.15,
        0.35,
        1.24,
        0.46,
        -s * (0.31 + 0.29 * i),
      );
    arm.part(new T.DodecahedronGeometry(), midnight, s * 0.44, -1.61, 0.17, 0.84, 1.14, 0.81);
    arm.part(new T.CylinderGeometry(0.98, 0.84, 0.37, 8), gold, s * 0.44, -1.44, 0.18, 1, 1, 1);
    arm.part(new T.CylinderGeometry(0.89, 0.8, 0.17, 8), ice, s * 0.44, -1.82, 0.18, 1, 1, 1, 0, 0, true);
    for (let i = -1; i <= 1; i++)
      arm.gem(steel, s * 0.42 + i * 0.48, -2.53, 0.59, 0.32, 0.87, 0.43, i * 0.18);
    arm.gem(cobalt, s * 0.44, -1.37, 1.07, 0.47, 0.68, 0.33);
    arm.gem(ice, s * 0.44, -1.37, 1.34, 0.24, 0.39, 0.13, 0, true);
    const joint = arm.finish();
    joint.position.set(s * 2.84, 4.68, 0);
    const hand = runes[s + 1];
    hand.position.set(s * 0.44, -3.45, 0.82);
    joint.add(hand);
    root.add(joint);
    arms.push(joint);
    root.add(glow(map, 0x12cfff, 1.6, s * 0.49, 6.17, 1.4));
  }
  body.ring(gold, 0, 4.02, 1.47, 0.79, 0.14);
  body.ring(ice, 0, 4.02, 1.6, 0.62, 0.04, true);
  body.gem(ice, 0, 4, 1.71, 0.43, 0.83, 0.31);
  body.gem(light, 0, 4, 1.96, 0.25, 0.52, 0.18, 0, true);
  const core = glow(map, 0x21ddff, 3.6, 0, 4, 2.1);
  halo.ring(0x79ceff, 0, 0, 0, 4, 0.027, true);
  halo.ring(gold, 0, 0, 0, 4.19, 0.052);
  for (let i = 0; i < 32; i++) {
    const a = (i * Math.PI) / 16;
    halo.gem(
      i % 4 ? ice : gold,
      4.21 * Math.sin(a),
      4.21 * Math.cos(a),
      0,
      i % 4 ? 0.046 : 0.18,
      i % 4 ? 0.16 : 0.49,
      0.1,
      -a,
      i % 4 !== 0,
    );
  }
  const wheel = halo.finish();
  wheel.position.set(0, 4.65, -1.69);
  root.add(body.finish(), core, wheel);
  return {
    root,
    animate(t: number, storm: Storm | undefined, reduced: boolean, boss: boolean) {
      const charge = storm ? 1 - storm.remaining / storm.duration : 0;
      // Lift only the threatened sides, then bring the fists down on impact.
      const lift = reduced
        ? 0.65
        : T.MathUtils.smoothstep(charge, 0, 0.27) * (1 - T.MathUtils.smoothstep(charge, 0.76, 1));
      for (const [lane, rune] of runes.entries()) {
        rune.visible = boss && !!storm?.danger.includes(lane);
        rune.scale.setScalar(reduced ? 1 : 1 + charge * 0.32);
      }
      core.visible = !runes[1].visible;
      root.position.y = 0.19 * Math.sin(2 * t);
      wheel.rotation.z = t * 0.09;
      core.scale.setScalar(3.5 + 0.45 * Math.sin(4 * t) + charge * 2);
      for (const [i, arm] of arms.entries()) {
        const hand = runes[i * 2];
        const reach = hand.visible ? lift : !boss && !reduced ? charge * 0.7 : 0;
        arm.rotation.x = -0.19 - reach * 2.12 + 0.09 * Math.cos(2 * t + i);
        arm.rotation.z = (i ? 1 : -1) * (0.13 + 0.35 * reach + 0.07 * Math.sin(2 * t + i));
        hand.quaternion.copy(arm.quaternion).invert();
      }
    },
  };
}
