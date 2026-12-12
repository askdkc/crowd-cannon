import { figure } from './figure.js';

const key = 'crowd-cannon-pilot';
export function selectedPilot() {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(key) === 'rook' ? 'rook' : 'mica';
  } catch {
    return 'mica';
  }
}
export function savePilot(kind) {
  try {
    window.localStorage.setItem(key, kind);
  } catch {
    /* The current rover still updates. */
  }
}

// The cockpit conceals the legs. The helmet, rig, gauntlets and backplate
// are shared with the full-length, rotatable Field Guide model.
export function makePilot(T, merge, kind, mounted = false) {
  const { ball, box, band, link, panel, finish } = figure(T, merge);
  const rook = kind === 'rook',
    ink = 0x101923,
    fabric = 0x273648,
    steel = 0x8698a2;
  const paint = rook ? 0xd63223 : 0x07969b,
    shell = rook ? 0x702329 : 0xe7ede1;
  const trim = rook ? 0xffb04b : 0x5cfff1,
    glass = rook ? 0xf17d22 : 0x139eae;
  const chest = rook ? 0.37 : 0.305;
  const sides = [-1, 1];
  if (!mounted)
    for (const d of sides) {
      const hip = [d * 0.155, 1.17, 0],
        knee = [d * 0.19, 0.655, d * 0.065],
        ankle = [d * 0.215, 0.18, d * 0.1];
      link(fabric, hip, knee, 0.149, 0.118);
      link(ink, knee, ankle, 0.131, 0.097);
      ball(fabric, [d * 0.203, 0.465, d * 0.077], [0.132, 0.19, 0.13]);
      ball(ink, knee, [0.147, 0.154, 0.15]);
      ball(shell, [d * 0.19, 0.66, d * 0.065 + 0.09], [0.116, 0.125, 0.081]);
      band(paint, [d * 0.2, 0.52, d * 0.081], [0.142, 0.047, 0.139]);
      for (let j = 0; j < 3; j++)
        box(steel, [d * 0.207, 0.31 + j * 0.056, d * 0.09 + 0.116], [0.147, 0.044, 0.037], [-0.08, 0, 0]);
      box(ink, [d * 0.275, 0.947, d * 0.033], [0.118, 0.24, 0.235], [0, d * 0.13, -d * 0.09]);
      box(shell, [d * 0.3, 0.975, d * 0.033], [0.1, 0.16, 0.25], [0, d * 0.13, -d * 0.09]);
      for (const y of [0.84, 1.04]) band(ink, [d * 0.175, y, d * 0.03], [0.16, 0.043, 0.149]);
      ball(ink, [ankle[0], 0.135, ankle[2] + 0.05], [0.137, 0.14, 0.225], [0, d * 0.13, 0]);
      box(0x121821, [ankle[0], 0.049, ankle[2] + 0.05], [0.265, 0.088, 0.414], [0, d * 0.13, 0]);
      ball(steel, [d * 0.234, 0.122, ankle[2] + 0.184], [0.126, 0.071, 0.109]);
      for (let j = 0; j < 5; j++)
        box(fabric, [d * 0.215, 0.024, ankle[2] + j * 0.079 - 0.108], [0.28, 0.047, 0.048]);
    }
  ball(fabric, [0, 1.198, 0], [0.288, 0.212, 0.186]);
  band(ink, [0, 1.51, 0], [0.23, 0.56, 0.152], 1.31);
  for (let j = 0; j < 3; j++)
    band(fabric, [0, 1.354 + j * 0.076, 0], [0.25 + j * 0.016, 0.081, 0.175 + j * 0.01], 1.04);
  band(ink, [0, 1.243, 0], [0.288, 0.117, 0.197]);
  box(steel, [0, 1.244, 0.199], [0.126, 0.088, 0.033]);
  box(ink, [0, 1.244, 0.218], [0.074, 0.05, 0.012]);
  // Curved breastplate over a ribbed pressure suit and a compact radio pack.
  ball(shell, [0, 1.703, 0], [chest, 0.216, 0.212]);
  box(ink, [0, 1.626, -0.19], [0.402, 0.47, 0.182]);
  box(paint, [0, 1.631, -0.252], [0.34, 0.416, 0.112]);
  for (let j = 0; j < 4; j++) box(j === 3 ? trim : ink, [0, 1.51 + j * 0.067, -0.315], [0.222, 0.031, 0.017]);
  for (const d of sides) {
    const pt = (x, y, z) => [d * x, y, z];
    const shoulder = pt(chest + 0.019, 1.754, 0),
      elbow = pt(chest + 0.09, 1.428, 0.04);
    const hand = mounted ? pt(0.27, 1.357, 0.37) : pt(chest + 0.074, 1.08, 0.158);
    link(fabric, shoulder, elbow, 0.127, 0.096);
    ball(ink, elbow, [0.115, 0.12, 0.118]);
    link(ink, elbow, hand, 0.104, 0.075);
    const wrist = hand.map((v, i) => v * 0.74 + elbow[i] * 0.26);
    link(shell, elbow, wrist, 0.119, 0.098);
    link(paint, wrist, hand, 0.104, 0.078);
    ball(ink, hand, [0.093, 0.111, 0.088]);
    for (let f = 0; f < 4; f++)
      ball(fabric, [hand[0] + d * 0.04, hand[1] - 0.04, hand[2] + (f - 1.5) * 0.038], [0.048, 0.056, 0.021]);
    ball(ink, shoulder, [0.174, 0.161, 0.18]);
    ball(paint, pt(chest + 0.038, 1.786, 0), [rook ? 0.215 : 0.177, 0.163, 0.199], [0, 0, -d * 0.32]);
    band(shell, pt(chest + 0.054, 1.734, 0), [rook ? 0.205 : 0.169, 0.109, 0.2], 0.94, [0, 0, -d * 0.23]);
    band(ink, pt(chest + 0.059, 1.676, 0), [rook ? 0.195 : 0.16, 0.032, 0.197], 1, [0, 0, -d * 0.23]);
    for (let j = 0; j < 2; j++)
      box(trim, pt(chest + 0.062 + j * 0.041, 1.807, 0.19), [0.018, 0.076, 0.012], [0, d * 0.11, -d * 0.33]);
    box(ink, pt(0.205, 1.223, 0.141), [0.124, 0.18, 0.103], [0, d * 0.43, 0]);
    box(steel, pt(0.21, 1.252, 0.195), [0.094, 0.026, 0.011], [0, d * 0.43, 0]);
    const chestPlate = [
      pt(0.012, 1.834, 0.17),
      pt(0.225, 1.82, 0.146),
      pt(chest - 0.03, 1.66, 0.116),
      pt(0.17, 1.557, 0.185),
      pt(0.013, 1.603, 0.217),
      pt(0.124, 1.719, 0.247),
    ];
    panel(shell, chestPlate, [0, 1, 5, 1, 2, 5, 2, 3, 5, 3, 4, 5, 4, 0, 5]);
    link(ink, pt(0.209, 1.869, 0.096), pt(0.167, 1.522, 0.194), 0.036);
    for (let j = 0; j < 3; j++) {
      box(steel, pt(0.105, 1.347 + j * 0.073, 0.164 + j * 0.009), [0.147, 0.017, 0.021], [0, d * 0.23, 0]);
      box(ink, pt(0.331 + j * 0.032, 1.79, 0.195), [0.012, 0.038, 0.011], [0, d * 0.21, -d * 0.25]);
    }
    box(steel, pt(0.18, 1.62, 0.21), [0.078, 0.056, 0.048], [0, d * 0.3, -d * 0.12]);
    box(paint, pt(0.088, 1.719, 0.245), [0.106, 0.046, 0.021], [0, d * 0.2, d * 0.22]);
    if (rook) {
      ball(0x9e392d, pt(0.416, 1.87, 0), [0.19, 0.131, 0.202]);
      for (let j = 0; j < 3; j++) ball(0xfab44e, pt(0.332 + j * 0.062, 1.86, 0.184), [0.016, 0.016, 0.016]);
    }
  }
  band(ink, [0, 1.956, 0], [0.146, 0.228, 0.141]);
  for (let j = 0; j < 3; j++)
    band(j === 1 ? 0x962727 : 0xd34230, [0, 1.905 + 0.043 * j, 0], [0.235, 0.071, 0.199], 0.94, [
      0.04,
      0,
      0.12 - j * 0.09,
    ]);
  panel(
    0xc92b1d,
    [
      [-0.121, 1.98, -0.14],
      [-0.178, 1.89, -0.17],
      [-0.44, 1.65, -0.39],
      [-0.57, 1.74, -0.432],
      [-0.37, 1.804, -0.36],
    ],
    [0, 1, 4, 1, 2, 4, 2, 3, 4],
  );

  // Laminated visor with a dark gasket, reflected sky and a metal chin guard.
  ball(ink, [0, 2.193, 0], [0.229, 0.256, 0.229], undefined, 32);
  ball(paint, [0, 2.237, -0.024], [0.247, 0.257, 0.245], undefined, 32);
  ball(ink, [0, 2.202, 0.081], [0.242, 0.19, 0.202], undefined, 32);
  ball(glass, [0, 2.214, 0.099], [0.233, 0.155, 0.195], undefined, 48);
  for (let j = 0; j < 20; j++) {
    const a = (j - 10) * 0.105,
      b = a + 0.105;
    const point = (u, dy) => {
      const y = 0.017 + dy + 0.012 * Math.cos(u * 3);
      const r = Math.sqrt(1 - (y / 0.155) ** 2) + 0.012;
      return [0.233 * r * Math.sin(u), 2.214 + y, 0.099 + 0.195 * r * Math.cos(u)];
    };
    panel(trim, [point(a, 0), point(b, 0), point(a, 0.009), point(b, 0.009)], [0, 1, 2, 1, 2, 3]);
  }
  ball(shell, [0, 2.365, -0.014], [0.252, 0.139, 0.26], [0.12, 0, 0], 32);
  ball(paint, [0, 2.38, -0.015], [0.057, 0.136, 0.265], [0.12, 0, 0], 24);
  for (const d of sides) {
    const ear = d * 0.242;
    for (const [offset, r, c] of [
      [0, 0.117, ink],
      [0.024, 0.092, steel],
      [0.035, 0.068, paint],
      [0.049, 0.038, trim],
    ])
      band(c, [ear + d * offset, 2.183, -0.01], [r, 0.037, r], 1, [0, 0, Math.PI / 2]);
    link(shell, [ear * 0.91, 2.198, 0.093], [d * 0.096, 2.042, 0.222], 0.042, 0.063);
    link(ink, [d * 0.211, 2.321, 0.14], [d * 0.009, 2.302, 0.284], 0.022, 0.024);
  }
  ball(ink, [0, 2.049, 0.181], [0.151, 0.092, 0.108]);
  for (let j = -2; j <= 2; j++)
    box(steel, [j * 0.034, 2.042, 0.285 - 0.004 * j * j], [0.013, 0.061, 0.016], [0, j * 0.14, 0]);
  if (rook) {
    for (let j = 0; j < 8; j++)
      link(
        0xbf3323,
        [0, 2.462 - j * j * 0.002, -j * 0.024],
        [0, 2.573 - j * j * 0.003, -j * 0.048],
        0.04,
        0.025,
      );
  } else {
    ball(0x0b505e, [0, 2.23, -0.301], [0.105, 0.105, 0.129]);
    link(0x176575, [0, 2.27, -0.351], [0.069, 1.876, -0.381], 0.104, 0.071);
    link(0x218897, [0.069, 1.876, -0.381], [0.179, 1.612, -0.394], 0.072, 0.008);
    band(0xe3bb6e, [0, 2.174, -0.354], [0.107, 0.046, 0.116]);
  }
  const mesh = finish();
  mesh.name = kind;
  if (mounted) {
    mesh.geometry.translate(0, -1.16, 0);
    mesh.rotation.y = Math.PI;
  }
  return mesh;
}
