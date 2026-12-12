import {
  nt as Mesh,
  u as BoxGeometry,
  Nt as SphereGeometry,
  y as CylinderGeometry,
  Vt as Vector3,
  d as Float32BufferAttribute,
  g as Color,
  r as mergeGeometries,
  ot as MeshStandardMaterial,
  f as BufferGeometry,
} from './WorldLabels-D45QKlU7.js';
import { figure } from './figure.js';
import { makePilot, selectedPilot } from './pilots.js';

const three = {
  Mesh,
  BoxGeometry,
  SphereGeometry,
  CylinderGeometry,
  Vector3,
  Float32BufferAttribute,
  Color,
  MeshStandardMaterial,
  BufferGeometry,
};

export function desertPilot() {
  const model = makePilot(three, mergeGeometries, selectedPilot(), true);
  model.position.set(0, 0.64, 0.51);
  model.scale.setScalar(0.89);
  return model;
}

const sides = [-1, 1];
const ink = 0x221921,
  bronze = 0x985026,
  gold = 0xffc058,
  bone = 0xe9cc98,
  ivory = 0xffebbf;
const teal = 0x08757b,
  fire = 0xff440c,
  red = 0xb51e24,
  ruby = 0x611426;
const sculpt = () => figure(three, mergeGeometries);

function skeletonBody() {
  const { ball, band, link, panel, finish } = sculpt();
  for (let j = 0; j < 16; j++) {
    const y = j * 0.194;
    band(j % 2 ? bone : ivory, [0, y, 0.19], [0.196, 0.163, 0.174], 0.85);
    link(bone, [0, y, 0.18], [0, y + 0.1, 0.45], 0.099, 0.025);
  }
  for (const d of sides) {
    ball(bone, [d * 0.449, 0.08, 0], [0.406, 0.321, 0.362], [0, 0, d * 0.36]);
    // Each rib curves from the spine around the lung to the sternum.
    for (let i = 0; i < 8; i++) {
      const w = 0.59 + 0.54 * Math.sin((i + 1) * 0.34);
      let prev = [0, 0.78 + i * 0.251, 0.24];
      for (let j = 1; j <= 10; j++) {
        const u = j * (i < 2 ? 0.245 : 0.303);
        const next = [
          d * w * Math.sin(u),
          0.78 + i * 0.251 - 0.214 * Math.sin(u) + 0.066 * Math.cos(u),
          0.568 * Math.cos(u) - 0.035,
        ];
        link(i % 3 ? ivory : bone, prev, next, 0.087, 0.084, 7);
        prev = next;
      }
    }
    link(bone, [0, 2.55, -0.36], [d * 1.27, 2.53, 0], 0.126, 0.167);
    panel(
      ruby,
      [
        [d * 0.7, 0.197, 0.18],
        [d * 0.381, 0.193, -0.238],
        [d * 0.224, -0.958, -0.441],
        [d * 0.823, -1.412, 0.022],
        [d * 1.05, -1.134, 0.259],
      ],
      [0, 1, 2, 0, 2, 3, 0, 3, 4],
    );
  }
  link(bone, [0, 1.12, -0.594], [0, 2.57, -0.548], 0.084, 0.156);
  for (let j = 0; j < 3; j++) band(j === 1 ? teal : gold, [0, 0.027 + j * 0.122, 0], [0.842, 0.135, 0.458]);
  ball(bronze, [0, 0.15, -0.469], [0.262, 0.25, 0.104]);
  ball(0x1cdbcb, [0, 0.15, -0.541], [0.156, 0.167, 0.071]);
  ball(bone, [0, 3.848, 0.025], [0.879, 0.857, 0.705], undefined, 32);
  ball(ink, [0, 3.169, -0.304], [0.532, 0.327, 0.412]);
  ball(bone, [0, 3.433, -0.328], [0.539, 0.346, 0.476]);
  ball(bone, [0, 2.948, -0.414], [0.533, 0.185, 0.385]);
  for (const d of sides) {
    ball(bronze, [d * 0.364, 3.779, -0.604], [0.356, 0.345, 0.182], [0, d * -0.28, 0]);
    ball(ink, [d * 0.364, 3.767, -0.658], [0.315, 0.291, 0.173], [0, d * -0.28, 0]);
    ball(fire, [d * 0.347, 3.737, -0.831], [0.106, 0.111, 0.046]);
    ball(0xffeb64, [d * 0.347, 3.742, -0.872], [0.05, 0.061, 0.013]);
    ball(ivory, [d * 0.396, 4.029, -0.645], [0.46, 0.135, 0.195], [0, d * 0.19, d * 0.309]);
    link(bone, [d * 0.681, 3.512, -0.455], [d * 0.452, 3.379, -0.667], 0.149, 0.109);
    link(bone, [d * 0.662, 3.503, -0.311], [d * 0.414, 2.947, -0.422], 0.088, 0.109);
    link(ink, [d * 0.073, 3.367, -0.798], [d * 0.022, 3.597, -0.784], 0.082, 0.026);
    for (let j = 0; j < 4; j++) {
      const x = d * (0.06 + j * 0.118),
        z = -0.786 + 0.008 * j * j;
      ball(ivory, [x, 3.229, z], [0.059, 0.115, 0.069]);
      ball(bone, [x, 3.072, z], [0.057, 0.075, 0.06]);
    }
    // Fluted side plates frame the cheekbones and read from the high camera.
    for (let j = 0; j < 5; j++) {
      const x = 0.731 + 0.099 * j;
      link(
        j % 2 ? gold : teal,
        [d * x, 4.295 - j * 0.08, -0.084],
        [d * (x + 0.13), 2.672 + j * 0.084, -0.243],
        0.094,
        0.126,
      );
    }
  }
  for (let j = 0; j < 3; j++)
    band(j === 1 ? teal : gold, [0, 4.251 + j * 0.122, 0], [0.933, 0.134, 0.752], 0.98);
  for (let j = -3; j <= 3; j++) {
    const x = j * 0.239,
      z = -0.717 + j * j * 0.03;
    link(gold, [x, 4.474, z], [x * 1.2, 4.949 - Math.abs(j) * 0.078, z + 0.147], 0.138, 0.016);
  }
  ball(bronze, [0, 4.417, -0.788], [0.241, 0.272, 0.105]);
  ball(0x27e0c2, [0, 4.421, -0.862], [0.146, 0.189, 0.063]);
  return finish();
}

function skeletonLimbs(arms) {
  const { ball, band, link, finish } = sculpt();
  for (const d of sides) {
    if (arms) {
      const shoulder = [d * 1.26, 0, 0],
        elbow = [d * 1.57, -0.88, -0.49],
        hand = [d * 0.17, -0.97, -1.27];
      link(bone, shoulder, elbow, 0.157, 0.106);
      ball(bone, elbow, [0.198, 0.183, 0.178]);
      for (const offset of [-0.087, 0.087])
        link(ivory, [d * 1.56, -0.88 + offset, -0.49], [d * 0.19, -0.97 + offset, -1.27], 0.074, 0.061);
      link(bronze, [d * 0.904, -0.93, -0.863], [d * 0.412, -0.943, -1.131], 0.229, 0.177);
      for (let j = 0; j < 4; j++) {
        const x = 0.447 + j * 0.133;
        link(
          j % 2 ? gold : teal,
          [d * x, -0.94, -1.365 + x * 0.55],
          [d * (x + 0.061), -0.94, -1.332 + x * 0.55],
          0.19 + j * 0.017,
        );
        ball(ivory, [d * (0.034 + j * 0.076), -0.953, -1.397], [0.057, 0.133, 0.096]);
      }
      ball(bone, hand, [0.197, 0.192, 0.197]);
      ball(bronze, shoulder, [0.54, 0.38, 0.481]);
      for (let j = 0; j < 3; j++)
        band(
          j === 1 ? teal : gold,
          [d * 1.3, j * 0.122 - 0.15, 0],
          [0.595 - 0.051 * j, 0.145, 0.551 - 0.044 * j],
          0.93,
          [0, 0, -d * 0.17],
        );
      link(ivory, [d * 1.411, 0.118, 0], [d * 1.969, 0.731, 0.09], 0.164, 0.009);
    } else {
      const knee = [d * 0.577, 1.32, 0];
      link(bone, knee, [d * 0.47, 2.65, 0.06], 0.139, 0.184);
      for (const off of [-0.086, 0.086])
        link(ivory, [d * 0.56 + off, 0.23, -0.089], [d * 0.577 + off, 1.32, 0], 0.067, 0.083);
      ball(bone, knee, [0.228, 0.223, 0.227]);
      ball(gold, [knee[0], 1.345, -0.18], [0.208, 0.235, 0.109]);
      for (const y of [0.255, 0.372, 1.091])
        band(y === 0.372 ? teal : bronze, [d * 0.56, y, -0.067], [0.212, 0.123, 0.213]);
      for (let j = 0; j < 5; j++)
        link(bone, [d * 0.56, 0.2, -0.09], [d * (0.33 + j * 0.117), 0.085, -0.61 + j * 0.051], 0.074, 0.053);
    }
  }
  return finish();
}

function dragon() {
  const { ball, link, panel, finish } = sculpt();
  const jade = 0x12654e,
    green = 0x27915a,
    scale = 0x5eae56;
  ball(jade, [0, 1.149, 0.26], [0.73, 0.935, 0.948]);
  link(jade, [0, 1.347, 0], [0, 2.284, -0.564], 0.594, 0.371);
  for (let j = 0; j < 7; j++)
    ball(
      j % 2 ? 0xd6a148 : 0xe4b557,
      [0, 0.634 + j * 0.197, -0.457 - j * 0.039],
      [0.453 - j * 0.021, 0.166, 0.188],
    );
  for (const d of sides) {
    ball(green, [d * 0.598, 0.606, 0.174], [0.362, 0.539, 0.552]);
    ball(jade, [d * 0.643, 0.197, -0.12], [0.354, 0.179, 0.546]);
    for (let j = -1; j < 2; j++)
      link(
        ivory,
        [d * (0.637 + j * 0.177), 0.197, -0.434],
        [d * (0.637 + j * 0.206), 0.065, -0.846 + j * j * 0.069],
        0.115,
        0.008,
      );
    link(green, [d * 0.44, 1.536, -0.269], [d * 0.885, 1.011, -0.42], 0.21, 0.162);
    link(jade, [d * 0.885, 1.011, -0.42], [d * 0.749, 0.635, -0.893], 0.162, 0.107);
    for (let j = -1; j <= 1; j++)
      link(
        bone,
        [d * (0.749 + j * 0.079), 0.643, -0.893],
        [d * (0.749 + j * 0.117), 0.421, -1.089],
        0.071,
        0.009,
      );
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 3; k++)
        ball(
          k % 2 ? jade : green,
          [d * (0.404 + k * 0.065), 0.871 + j * 0.16, -0.445 + k * 0.131 - j * 0.027],
          [0.141, 0.139, 0.101],
          [0, d * -0.5, d * 0.22],
          10,
        );
    const root = [d * 0.411, 1.55, 0.401],
      wrist = [d * 1.573, 2.992, 0.515];
    link(jade, root, wrist, 0.201, 0.091);
    link(bone, wrist, [d * 1.729, 3.323, 0.512], 0.101, 0.008);
    const tips = [
      root,
      [d * 1.355, 0.777, 0.793],
      [d * 2.304, 1.091, 0.83],
      [d * 2.927, 1.642, 0.569],
      [d * 3.091, 2.443, 0.112],
    ];
    for (let j = 1; j < tips.length; j++) {
      const prev = tips[j - 1],
        tip = tips[j];
      const mid = prev.map((v, k) => (v + tip[k]) / 2);
      mid[1] += 0.24;
      const fold = mid.map((v, k) => (v + wrist[k]) / 2);
      fold[2] += 0.184;
      panel(j % 2 ? 0x197568 : 0x238777, [prev, mid, tip, fold, wrist], [0, 1, 3, 1, 2, 3, 2, 4, 3, 4, 0, 3]);
      link(jade, wrist, tip, 0.095, 0.034);
      link(scale, wrist, fold, 0.016, 0.009);
    }
  }
  link(jade, [0, 0.871, 0.448], [0.435, 0.344, 1.854], 0.49, 0.236);
  link(jade, [0.435, 0.344, 1.854], [1.497, 0.607, 2.51], 0.236, 0.013);
  ball(green, [0, 2.298, -0.546], [0.639, 0.606, 0.715]);
  ball(jade, [0, 1.949, -1.136], [0.408, 0.153, 0.612]);
  ball(ink, [0, 2.052, -1.191], [0.427, 0.115, 0.601]);
  ball(green, [0, 2.198, -1.189], [0.457, 0.218, 0.68]);
  for (const d of sides) {
    const pt = (x, y, z) => [d * x, y, z];
    link(bone, pt(0.389, 2.644, -0.432), pt(0.644, 3.034, 0.044), 0.18, 0.106);
    link(ivory, pt(0.644, 3.034, 0.044), pt(0.72, 3.289, 0.512), 0.106, 0.003);
    for (let j = 0; j < 4; j++)
      link(scale, pt(0.434, 2.574 - j * 0.13, -0.493), pt(0.936, 2.803 - j * 0.22, 0.049), 0.145, 0.006);
    ball(ink, pt(0.336, 2.452, -1.066), [0.201, 0.135, 0.103], [0, -0.36 * d, 0.27 * d]);
    ball(0xffb322, pt(0.34, 2.438, -1.127), [0.138, 0.081, 0.073], [0, -0.36 * d, 0.29 * d]);
    ball(ink, pt(0.326, 2.438, -1.198), [0.022, 0.077, 0.012]);
    link(jade, pt(0.127, 2.502, -1.201), pt(0.577, 2.721, -0.851), 0.103, 0.152);
    ball(ink, pt(0.187, 2.309, -1.701), [0.067, 0.03, 0.081], [0.49, 0, 0]);
    for (let j = 0; j < 5; j++)
      link(
        ivory,
        pt(0.147 + j * 0.064, 2.114, -1.705 + j * 0.123),
        pt(0.151 + j * 0.064, 1.924 + j * 0.019, -1.723 + j * 0.123),
        0.048,
        0.003,
      );
  }
  for (let j = 0; j < 5; j++)
    link(
      scale,
      [0, 2.411 + j * 0.093, -1.19 + j * 0.189],
      [0, 2.555 + j * 0.123, -1.093 + j * 0.207],
      0.105,
      0.008,
    );
  return finish();
}

function mage() {
  const { ball, band, link, panel, finish } = sculpt();
  // Layered robe folds splay towards the hem, leaving the staff hand free.
  band(ruby, [0, 1.094, 0], [0.951, 2.114, 0.827], 0.496);
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    link(
      i % 2 ? 0x9e1829 : 0xcd2729,
      [Math.sin(a) * 0.89, 0.136, Math.cos(a) * 0.758],
      [Math.sin(a) * 0.401, 1.677, Math.cos(a) * 0.408],
      0.14,
      0.084,
    );
  }
  for (const y of [0.109, 0.232, 1.494])
    band(gold, [0, y, 0], [y > 1 ? 0.693 : 1.046, 0.07, y > 1 ? 0.651 : 0.902], 0.977);
  for (const d of sides) {
    const hand = [d * 1.18, d === 1 ? 1.947 : 1.521, -0.479];
    link(ruby, [d * 0.421, 2.007, 0], hand, 0.331, 0.427);
    link(gold, hand, [d * 1.133, hand[1] + 0.02, -0.438], 0.433, 0.424);
    ball(ink, hand, [0.184, 0.198, 0.189]);
    for (let j = 0; j < 3; j++)
      ball(bronze, [d * 1.18, hand[1] + j * 0.071 - 0.078, -0.627], [0.141, 0.038, 0.086]);
    for (let j = 0; j < 3; j++)
      ball(
        j === 1 ? gold : red,
        [d * 0.551, 2.067 + j * 0.097, 0],
        [0.548 - j * 0.061, 0.177, 0.497],
        [0, 0, -d * 0.29],
      );
    link(gold, [d * 0.498, 2.299, -0.31], [d * 0.035, 1.879, -0.588], 0.046);
    panel(
      0x431d3b,
      [
        [0, 1.68, -0.684],
        [d * 0.221, 1.68, -0.689],
        [d * 0.338, 0.163, -0.919],
        [0, 0.057, -0.944],
      ],
      [0, 1, 2, 0, 2, 3],
    );
    link(gold, [d * 0.205, 1.68, -0.701], [d * 0.338, 0.163, -0.939], 0.021);
  }
  ball(red, [0, 2.61, 0], [0.543, 0.587, 0.489]);
  ball(ink, [0, 2.624, -0.174], [0.437, 0.504, 0.44]);
  for (const d of sides) {
    ball(0xff9c18, [d * 0.167, 2.691, -0.591], [0.113, 0.031, 0.039], [0, d * -0.289, d * 0.241]);
    link(bronze, [d * 0.236, 2.541, -0.53], [0, 2.28, -0.662], 0.059, 0.089);
  }
  for (let j = 0; j < 4; j++)
    band(
      j % 2 ? bronze : gold,
      [0, 2.997 + j * 0.04, 0.022],
      [1.125 - j * 0.076, 0.056, 0.876 - j * 0.038],
      0.973,
      [0, 0, 0.066],
    );
  link(ruby, [0, 3.077, 0], [-0.103, 3.722, 0.025], 0.728, 0.277, 24);
  link(red, [-0.103, 3.722, 0.025], [-0.587, 4.084, 0.177], 0.278, 0.009);
  band(gold, [0, 3.274, 0], [0.657, 0.115, 0.657], 0.893);
  link(bronze, [1.18, 0.018, -0.513], [1.18, 3.137, -0.513], 0.063, 0.098);
  for (const d of sides) {
    link(gold, [1.18, 2.91, -0.513], [1.18 + d * 0.337, 3.262, -0.518], 0.091, 0.062);
    link(gold, [1.18 + d * 0.337, 3.262, -0.518], [1.18 + d * 0.227, 3.684, -0.518], 0.062, 0.004);
  }
  for (const [x, y, z, r] of [
    [1.18, 3.334, -0.538, 0.235],
    [0, 3.241, -0.68, 0.146],
    [0, 1.926, -0.615, 0.149],
  ]) {
    ball(0x9632fa, [x, y, z], [r, r * 1.33, r]);
    ball(0xffc8ff, [x - r * 0.28, y + r * 0.483, z - r * 0.875], [r * 0.26, r * 0.354, r * 0.196]);
  }
  return finish();
}

function guardian(titan) {
  const { ball, band, box, link, finish } = sculpt(),
    armor = titan ? red : 0xd89627;
  for (const d of sides) {
    const x = d * 0.394;
    link(ink, [x, 0.17, 0], [d * 0.3, 1.484, 0.059], 0.222, 0.294);
    ball(ink, [x, 0.16, -0.116], [0.309, 0.184, 0.447]);
    band(armor, [x, 0.488, 0], [0.243, 0.542, 0.273], 1.14);
    ball(bronze, [x, 0.769, -0.19], [0.26, 0.241, 0.199]);
    link(ruby, [d * 0.714, 2.301, 0], [d * 1.097, 1.658, -0.16], 0.338, 0.275);
    link(armor, [d * 1.097, 1.658, -0.16], [d * 0.976, 1.193, -0.55], 0.336, 0.24);
    link(gold, [d * 1.066, 1.539, -0.264], [d * 1.047, 1.45, -0.344], 0.331);
    ball(ink, [d * 0.974, 1.114, -0.578], [0.275, 0.286, 0.298]);
    for (let j = 0; j < 4; j++) ball(bronze, [d * (0.777 + j * 0.126), 1.149, -0.804], [0.073, 0.113, 0.087]);
    ball(armor, [d * 0.801, 2.337, 0], [0.563, 0.454, 0.556]);
    band(bronze, [d * 0.812, 2.26, 0], [0.574, 0.096, 0.573], 1, [0, 0, -d * 0.203]);
    for (let j = 0; j < 3; j++)
      link(
        bone,
        [d * (0.653 + j * 0.211), 2.616, 0],
        [d * (0.724 + j * 0.292), 2.958 - j * 0.066, 0.059],
        0.101,
        0.003,
      );
  }
  band(ink, [0, 1.863, 0], [0.571, 1.186, 0.372], 1.39);
  for (let j = 0; j < 4; j++)
    band(
      j === 0 ? gold : armor,
      [0, 1.4 + j * 0.205, 0],
      [0.633 + j * 0.039, 0.171, 0.411 + j * 0.037],
      1.035,
    );
  for (const d of sides) {
    ball(armor, [d * 0.331, 2.305, -0.391], [0.46, 0.29, 0.231], [0, d * 0.21, d * 0.248]);
    link(gold, [0, 2.112, -0.628], [d * 0.627, 2.44, -0.518], 0.047);
    link(bone, [d * 0.337, 3.094, 0], [d * 0.61, 3.165, 0.027], 0.125, 0.093);
    link(ivory, [d * 0.61, 3.165, 0.027], [d * 0.683, 3.521, 0.076], 0.093, 0.005);
  }
  ball(ink, [0, 2.895, 0], [0.426, 0.486, 0.414]);
  ball(armor, [0, 3.121, 0.007], [0.442, 0.392, 0.452]);
  for (const d of sides) {
    box(fire, [d * 0.165, 2.958, -0.39], [0.219, 0.048, 0.039], [0, d * -0.355, d * 0.203]);
    link(gold, [d * 0.391, 3.151, -0.226], [0, 3.018, -0.48], 0.063);
    link(bronze, [d * 0.343, 2.967, -0.153], [d * 0.231, 2.568, -0.29], 0.117, 0.076);
  }
  link(gold, [0, 3.394, -0.22], [0, 2.65, -0.478], 0.061, 0.048);
  return finish();
}

export function infantry(distant) {
  const { box, band, ball, finish } = sculpt();
  for (const d of sides) {
    box(ink, [d * 0.102, 0.154, 0], [0.152, 0.29, 0.167]);
    box(ruby, [d * 0.227, 0.47, -0.016], [0.139, 0.341, 0.19], [0.22, 0, d * 0.121]);
    if (!distant) ball(red, [d * 0.231, 0.572, 0], [0.151, 0.132, 0.166], undefined, 8);
  }
  band(red, [0, 0.457, 0], [0.184, 0.361, 0.147], 1.247, undefined, 6);
  band(ink, [0, 0.789, 0], [0.21, 0.264, 0.198], 1, undefined, 7);
  band(red, [0, 0.944, 0], [0.257, 0.168, 0.243], 0.579, undefined, 7);
  box(0xffb23b, [0, 0.795, -0.183], [0.297, 0.044, 0.039]);
  if (!distant) {
    box(gold, [0, 0.752, -0.198], [0.035, 0.176, 0.032]);
    band(bronze, [0, 0.348, 0], [0.209, 0.064, 0.184]);
    box(ruby, [0, 1.035, 0.031], [0.067, 0.136, 0.297], [0.27, 0, 0]);
  }
  return finish();
}

// Keep the supplied node hierarchy, animation bindings and weapon attachment intact.
const sections = new Map();
function mount(root, name, build) {
  const parent = root.getObjectByName(name);
  if (!parent) return;
  if (!sections.has(name)) sections.set(name, build());
  for (const part of [...parent.children]) if (part.isMesh) parent.remove(part);
  const model = sections.get(name).clone();
  model.name = name + '-detail';
  parent.add(model);
}

export function dressEnemy(root, name) {
  if (name === 'boss_skeleton') {
    mount(root, 'SkeletonRoot', () => skeletonLimbs(false));
    mount(root, 'SpinePivot', skeletonBody);
    mount(root, 'ArmSwing', () => skeletonLimbs(true));
  } else if (name === 'dragon_green') mount(root, name, dragon);
  else if (name === 'mage_crimson') mount(root, name, mage);
  else if (name === 'hero_red_titan' || name === 'enemy_brute')
    mount(root, name, () => guardian(name === 'hero_red_titan'));
  return root;
}
