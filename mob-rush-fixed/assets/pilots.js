import { pilotHead } from './pilot-head.js';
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

const ink = 0x1e1d29,
  cloth = 0x322f4e,
  strap = 0x4b3641,
  buckle = 0xf5c779;
const teal = 0x1ec3bc,
  ivory = 0xfff0d8,
  seam = 0x997b62;
const sides = [-1, 1];

// A faceted compass rose repeats on the squad clasp and the boot cuffs.
function compass({ panel }, center, size, ruby = false) {
  const [x, y, z] = center;
  const p = (u, v, w) => [x + u * size, y + v * size, z + w * size];
  const jewel = ruby ? [0xffae64, 0xf74139, 0x8f204d, 0xff724b] : [0xbcfff6, 0x24decb, 0x125177, 0x48a6bf];
  const gold = [0xfff7c9, buckle, 0xab6231, 0xffdf8a];
  const point = (i, r, h) => p(Math.sin((i * Math.PI) / 4) * r, Math.cos((i * Math.PI) / 4) * r * 1.22, h);
  for (let i = 0; i < 8; i++) {
    const a = point(i, i % 2 ? 0.47 : 1.13, 0);
    const b = point(i + 1, i % 2 ? 1.13 : 0.47, 0);
    panel(gold[Math.floor(i / 2)], [a, b, p(0, 0, 0.28)], [0, 1, 2]);
  }
  for (let i = 0; i < 4; i++) {
    const a = point(2 * i, 0.58, 0.175),
      b = point(2 * i + 2, 0.58, 0.175);
    panel(ink, [a, b, p(0, 0, 0.35)], [0, 1, 2]);
    panel(jewel[i], [point(2 * i, 0.46, 0.24), point(2 * i + 2, 0.46, 0.24), p(0, 0, 0.5)], [0, 1, 2]);
  }
}

// Elliptical seams define a continuous silhouette through flexed joints.
function loft(panel, color, rings, turn = 0) {
  const pts = [],
    ix = [];
  const n = 24;
  for (const [x, y, z, rx, rz] of rings) {
    for (let i = 0; i <= n; i++) {
      const a = (2 * Math.PI * i) / n;
      const u = rx * Math.sin(a),
        v = rz * Math.cos(a);
      const k = pts.length;
      pts.push([x + u * Math.cos(turn) + v * Math.sin(turn), y, z + v * Math.cos(turn) - u * Math.sin(turn)]);
      if (k > n && i > 0) ix.push(k - n - 2, k - n - 1, k - 1, k - 1, k - n - 1, k);
    }
  }
  panel(color, pts, ix);
}

const soleY = -0.47;
function bootsAndLegs({ box, link, panel }, rook, skin) {
  for (const d of sides) {
    const free = !rook && d === 1;
    const hip = [d * 0.121, 1.175, 0];
    const knee = [rook ? d * 0.167 : free ? 0.143 : -0.14, 0.449, free ? 0.106 : -0.019];
    const ankle = [rook ? d * 0.21 : free ? 0.263 : -0.134, soleY + 0.184, free ? 0.067 : -0.103];
    const leg = (from, to, t, w, depth = w) => [...from.map((v, i) => v + t * (to[i] - v)), w, depth];
    const thigh = (...args) => leg(hip, knee, ...args);
    const calf = (...args) => leg(knee, ankle, ...args);
    loft(panel, rook ? cloth : skin, [
      calf(0.152, 0.082, 0.075),
      calf(0, 0.085, 0.088),
      thigh(0.92, 0.083, 0.093),
      thigh(0.77, 0.091, 0.101),
      thigh(0.49, 0.113, 0.124),
      thigh(0.27, 0.127, 0.138),
      thigh(0, 0.126, 0.144),
    ]);
    if (!rook) {
      loft(panel, cloth, [thigh(0.282, 0.133, 0.146), thigh(0.15, 0.136, 0.154), thigh(0, 0.134, 0.155)]);
      loft(panel, ink, [thigh(0.29, 0.137, 0.149), thigh(0.254, 0.138, 0.152)]);
    }
    if (rook || free) {
      loft(panel, ink, [thigh(0.48, 0.12, 0.13), thigh(0.423, 0.123, 0.134)]);
      box(
        buckle,
        [knee[0] + d * 0.055, 0.85, thigh(0.45, 0)[2] + 0.121],
        [0.049, 0.05, 0.013],
        [0, d * 0.34, 0],
      );
      box(strap, [d * 0.26, 1.02, 0.012], [0.087, 0.23, 0.18], [0, d * 0.18, -d * 0.08]);
      box(0x755343, [d * 0.294, 1.079, 0.019], [0.053, 0.076, 0.187], [0, d * 0.18, -d * 0.08]);
      box(buckle, [d * 0.288, 1.054, 0.115], [0.021, 0.047, 0.013]);
    }
    if (!rook) {
      loft(panel, buckle, [thigh(0.286, 0.138, 0.15), thigh(0.277, 0.138, 0.151)]);
      loft(panel, 0x26223e, [
        calf(0.135, 0.084, 0.081),
        calf(0, 0.087, 0.09),
        thigh(0.93, 0.085, 0.095),
        thigh(0.76, 0.095, 0.106),
      ]);
      loft(panel, teal, [thigh(0.78, 0.096, 0.107), thigh(0.75, 0.096, 0.107)]);
    }
    const turn = rook ? d * 0.16 : free ? 0.27 : -0.15;
    function foot(y, forward, w, depth) {
      return [ankle[0] + Math.sin(turn) * forward, soleY + y, ankle[2] + Math.cos(turn) * forward, w, depth];
    }
    loft(
      panel,
      0x171522,
      [
        foot(0, 0.068, 0.001, 0.001),
        foot(0, 0.068, 0.098, 0.19),
        foot(0.044, 0.068, 0.104, 0.194),
        foot(0.055, 0.068, 0.097, 0.19),
      ],
      turn,
    );
    loft(
      panel,
      cloth,
      [
        foot(0.05, 0.068, 0.098, 0.188),
        foot(0.086, 0.066, 0.097, 0.184),
        foot(0.125, 0.046, 0.09, 0.157),
        foot(0.16, 0.014, 0.081, 0.118),
        calf(0.96, 0.073, 0.085),
        calf(0.78, 0.067, 0.075),
        calf(0.62, 0.074, 0.087),
        calf(0.36, 0.098, 0.104),
        calf(0.22, 0.098, 0.103),
        calf(0.114, 0.087, 0.092),
        calf(0.099, 0.001, 0.001),
      ],
      turn,
    );
    for (const t of [0.13, 0.236, 0.84]) {
      const w = t > 0.5 ? 0.08 : 0.104;
      loft(panel, t === 0.13 ? teal : ink, [calf(t + 0.028, w, w + 0.006), calf(t - 0.029, w, w + 0.006)]);
      const [x, y, z] = calf(t, 0);
      box(buckle, [x + d * w * 0.7, y, z + w * 0.76], [0.037, 0.027, 0.018], [0, d * 0.62, 0]);
    }
    const [x, y, z] = calf(0.163, 0);
    compass({ panel }, [x, y, z + 0.114], 0.049, rook);
    loft(panel, buckle, [calf(0.084, 0.099, 0.102), calf(0.106, 0.104, 0.109)]);
    loft(panel, buckle, [calf(0.161, 0.104, 0.11), calf(0.174, 0.104, 0.11)]);
    link(
      ink,
      calf(0.26, 0)
        .slice(0, 3)
        .map((v, i) => (i === 0 ? v + d * 0.093 : v)),
      calf(0.83, 0)
        .slice(0, 3)
        .map((v, i) => (i === 0 ? v + d * 0.065 : v)),
      0.012,
    );
  }
}

function coat({ ball, box, band, link, panel }, rook, mounted) {
  const jacket = rook ? 0x37323a : ivory;
  const chest = rook ? 0.313 : 0.257;
  ball(cloth, [0, 1.187, 0], [0.258, 0.178, 0.163]);
  const fit = rook ? 1.23 : 1;
  loft(panel, jacket, [
    [0, 1.21, 0, 0.248, 0.154],
    [0, 1.337, 0, 0.207 * fit, 0.15],
    [0, 1.448, 0, 0.184 * fit, 0.142],
    [0, 1.535, 0.005, 0.197 * fit, 0.154],
    [0, 1.65, 0.022, 0.239 * fit, 0.183],
    [0, 1.702, 0.023, chest, 0.188],
    [0, 1.773, 0.009, chest, 0.169],
    [0, 1.843, 0, 0.214 * fit, 0.14],
    [0, 1.901, 0, 0.096, 0.113],
  ]);
  band(ink, [0, 1.25, 0], [0.275, 0.098, 0.178], 0.96);
  band(strap, [0, 1.253, 0], [0.282, 0.071, 0.182], 0.96, [0, 0, 0.066]);
  box(buckle, [0, 1.25, 0.181], [0.102, 0.074, 0.024]);
  box(ink, [0, 1.25, 0.197], [0.063, 0.045, 0.014]);
  // Continuous back of the stand collar, with a contrasting folded edge.
  const rim = [],
    triangles = [];
  for (let i = 0; i <= 18; i++) {
    const a = (i / 18 - 0.5) * Math.PI * 1.23;
    const top = [0.219 * Math.sin(a), 1.985 - 0.009 * Math.cos(a), -0.194 * Math.cos(a)];
    rim.push([0.158 * Math.sin(a), 1.773, -0.148 * Math.cos(a)], top);
    if (i) {
      const k = i * 2;
      triangles.push(k - 2, k - 1, k, k - 1, k + 1, k);
      link(rook ? 0xc38654 : seam, rim[k - 1], top, 0.007);
    }
  }
  panel(jacket, rim, triangles);
  // Small stitched yoke and crossed harness on the back of the jacket.
  const yoke = rook ? strap : seam;
  for (const d of sides) {
    link(yoke, [d * 0.171, 1.794, -0.114], [0, 1.699, -0.186], 0.016);
    link(strap, [d * 0.154, 1.663, -0.153], [-d * 0.134, 1.361, -0.15], 0.022);
    box(buckle, [d * 0.159, 1.575, -0.156], [0.068, 0.052, 0.022], [0, -0.34 * d, -0.14 * d]);
    box(ink, [d * 0.159, 1.575, -0.169], [0.044, 0.028, 0.014], [0, -0.34 * d, -0.14 * d]);
  }
  box(ink, [0, 1.522, -0.179], [0.093, 0.079, 0.024]);
  box(teal, [0, 1.522, -0.195], [0.058, 0.039, 0.012]);
  if (rook) {
    band(ink, [0, 1.866, 0], [0.15, 0.147, 0.152], 0.83, undefined, 28);
    band(strap, [0, 1.934, 0], [0.127, 0.012, 0.129], 1, undefined, 28);
  }
  for (const d of sides) {
    const p = (x, y, z) => [d * x, y, z];
    // High, turned-out lapels, webbing and adjustable shoulder buckles.
    const collar = [
      p(0.076, 1.814, 0.147),
      p(0.152, 1.978, 0.158),
      p(0.206, 1.988, 0.066),
      p(0.17, 1.854, -0.161),
      p(0.192, 1.762, 0.052),
    ];
    panel(jacket, collar, [0, 1, 4, 1, 2, 4, 2, 3, 4]);
    link(rook ? 0xac7150 : seam, collar[1], collar[2], 0.009);
    link(buckle, collar[0], collar[1], 0.004);
    ball(buckle, p(0.161, 1.951, 0.135), [0.016, 0.016, 0.011]);
    const rig = [
      p(0.201, 1.85, 0.03),
      p(0.182, 1.817, 0.135),
      p(0.144, 1.672, 0.19),
      p(0.117, 1.543, 0.144),
      p(0.147, 1.277, 0.14),
    ];
    // Leather webbing with rolled edges and pressed seams.
    const web = [],
      faces = [];
    for (const [x, y, z] of rig) {
      for (let j = 0; j <= 8; j++) {
        const a = (j / 8 - 0.5) * Math.PI;
        const k = web.length;
        web.push([x + 0.029 * Math.sin(a), y, z + 0.014 * Math.cos(a) - d * 0.008 * Math.sin(a)]);
        if (j && k > 8) faces.push(k - 10, k - 9, k - 1, k - 9, k, k - 1);
      }
    }
    panel(strap, web, faces);
    for (let i = 1; i < rig.length; i++) {
      for (const edge of [-1, 1]) {
        const offset = ([x, y, z]) => [x + 0.024 * edge, y, z + 0.008 - d * 0.006 * edge];
        link(0x896346, offset(rig[i - 1]), offset(rig[i]), 0.0025, 0.0025, 6);
      }
    }
    link(strap, rig[0], p(0.177, 1.849, -0.106), 0.027);
    link(strap, p(0.177, 1.849, -0.106), p(0.187, 1.75, -0.146), 0.027);
    link(strap, p(0.187, 1.75, -0.146), p(0.129, 1.287, -0.132), 0.027);
    box(buckle, p(0.156, 1.719, 0.197), [0.074, 0.087, 0.028], [0.19, d * 0.29, d * -0.18]);
    box(ink, p(0.156, 1.721, 0.21), [0.052, 0.055, 0.019], [0.19, d * 0.29, d * -0.18]);
    box(buckle, p(0.156, 1.718, 0.22), [0.059, 0.008, 0.006], [0.19, d * 0.29, d * -0.18]);
    box(strap, p(0.2, 1.222, 0.135), [0.105, 0.158, 0.084], [0, d * 0.46, 0]);
    box(seam, p(0.2, 1.261, 0.161), [0.114, 0.056, 0.057], [0, d * 0.46, 0]);
    if (!rook && !mounted) {
      // The flared tails tuck into the seat when mounted.
      const hem = [
        p(0.152, 1.54, 0.111),
        p(0.195, 1.53, -0.076),
        p(0.048, 1.515, -0.15),
        p(0.22, 1.206, 0.116),
        p(0.312, 1.193, -0.04),
        p(0.044, 1.168, -0.226),
        p(0.42, 0.987, 0.014),
        p(0.495, 0.927, -0.18),
        p(0.326, 0.844, -0.334),
        p(0.05, 0.89, -0.344),
      ];
      // The contrasting lining hangs below the outer hem.
      const lining = [hem[6], hem[7], hem[8], p(0.268, 0.795, -0.169), p(0.14, 1.174, -0.136)];
      panel(teal, lining, [0, 1, 3, 1, 2, 3, 0, 3, 4, 3, 2, 4]);
      link(ink, lining[0], lining[3], 0.006);
      link(ink, lining[3], lining[2], 0.006);
      panel(ivory, hem, [0, 1, 3, 1, 4, 3, 1, 2, 4, 2, 5, 4, 3, 4, 6, 6, 4, 7, 7, 4, 8, 4, 5, 8, 5, 9, 8]);
      for (let j = 6; j < 9; j++) {
        link(ink, hem[j], hem[j + 1], 0.014);
        const trim = (index) => hem[index].map((v, i) => (i === 1 ? v + 0.025 : v));
        link(buckle, trim(j), trim(j + 1), 0.006);
      }
      link(seam, hem[0], hem[3], 0.009);
    }
  }
  // Piped centre placket follows the fitted jacket.
  const front = [
    [1.274, 0.17, 0.118],
    [1.448, 0.152, 0.081],
    [1.535, 0.169, 0.083],
    [1.65, 0.215, 0.099],
    [1.702, 0.221, 0.1],
    [1.773, 0.19, 0.091],
    [1.845, 0.153, 0.066],
  ];
  const points = [],
    indices = [];
  for (const [y, z, w] of front) {
    const k = points.length;
    points.push([-w, y, z - 0.011], [0, y, z], [w, y, z - 0.011]);
    if (k) {
      indices.push(k - 3, k - 2, k, k - 2, k + 1, k, k - 2, k - 1, k + 1, k - 1, k + 2, k + 1);
      link(buckle, points[k - 2], points[k + 1], 0.005);
    }
  }
  panel(ink, points, indices);
  box(buckle, [0.008, 1.632, 0.218], [0.016, 0.047, 0.012], [0.39, 0, 0.26]);
  if (!rook) {
    band(ink, [0, 1.449, 0], [0.193, 0.061, 0.153]);
    box(buckle, [0.02, 1.448, 0.16], [0.094, 0.064, 0.022]);
    box(strap, [0.02, 1.448, 0.173], [0.064, 0.04, 0.014]);
  } else {
    link(strap, [-0.191, 1.768, 0.182], [0.142, 1.37, 0.185], 0.034);
    box(buckle, [-0.026, 1.57, 0.216], [0.094, 0.063, 0.017], [0, 0, 0.69]);
    box(ink, [-0.026, 1.57, 0.227], [0.073, 0.04, 0.014], [0, 0, 0.69]);
  }
}

// Follow the bend of the arm with one continuous sleeve and gathered folds.
function sleeveMesh(panel, shoulder, elbow, wrist, color, trim) {
  const at = (a, b, t) => a.map((v, i) => v + t * (b[i] - v));
  const upper = (t) => at(shoulder, elbow, t),
    lower = (t) => at(elbow, wrist, t);
  const normal = (a, b) => {
    const d = b.map((v, i) => v - a[i]);
    return d.map((v) => v / Math.hypot(...d));
  };
  const into = normal(shoulder, elbow),
    out = normal(elbow, wrist);
  function clothTube(shade, sections) {
    const pts = [],
      ix = [],
      n = 20;
    for (const [p, r, t, crease = 0] of sections) {
      const [x, y, z] = at(into, out, t);
      const l = Math.hypot(x, y);
      const u = [-y / l, x / l, 0],
        v = [(-z * x) / l, (-z * y) / l, l];
      for (let i = 0; i <= n; i++) {
        const a = (i * 2 * Math.PI) / n;
        const radius = r + crease * Math.sin(a * 5 + 4 * t);
        const k = pts.length;
        pts.push(p.map((c, j) => c + radius * (u[j] * Math.cos(a) + v[j] * Math.sin(a))));
        if (i && k > n) ix.push(k - 1, k - n - 1, k - n - 2, k, k - n - 1, k - 1);
      }
    }
    panel(shade, pts, ix);
  }
  clothTube(color, [
    [upper(0), 0.116, 0],
    [upper(0.58), 0.1, 0],
    [upper(0.74), 0.094, 0.04, 0.004],
    [upper(0.81), 0.108, 0.13, 0.006],
    [upper(0.89), 0.105, 0.27, 0.003],
    [elbow, 0.114, 0.5, 0.005],
    [lower(0.12), 0.11, 0.74, 0.007],
    [lower(0.2), 0.104, 0.9, 0.006],
    [lower(0.34), 0.084, 1],
  ]);
  clothTube(ink, [
    [upper(0.47), 0.11, 0],
    [upper(0.545), 0.107, 0],
  ]);
  clothTube(trim, [
    [lower(0.24), 0.101, 1],
    [lower(0.32), 0.098, 1],
  ]);
  clothTube(color, [
    [lower(0.3), 0.091, 1],
    [lower(0.316), 0.105, 1],
    [lower(0.416), 0.098, 1],
    [lower(0.43), 0.067, 1],
  ]);
}

function arms({ ball, box, link, band, panel, pose }, rook, skin, mounted) {
  for (const d of sides) {
    const p = (x, y, z) => [d * x, y, z];
    const shoulder = p(rook ? 0.309 : 0.269, 1.774, 0);
    const elbow = p(mounted ? 0.398 : d > 0 ? 0.474 : 0.354, 1.465, 0.064);
    const hand = mounted ? p(0.234, 1.372, 0.402) : d > 0 ? p(0.249, 1.28, 0.185) : p(0.391, 1.098, 0.185);
    const along = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
    const sleeve = rook ? cloth : ivory;
    sleeveMesh(panel, shoulder, elbow, hand, sleeve, rook ? ink : seam);
    link(rook ? cloth : skin, along(elbow, hand, 0.31), hand, 0.07, 0.045, 16);
    link(ink, along(elbow, hand, 0.72), hand, 0.062, 0.056);
    link(cloth, along(elbow, hand, 0.77), along(elbow, hand, 0.85), 0.077);
    ball(ink, hand, [0.06, 0.079, 0.061]);
    for (let f = 0; f < 4; f++) {
      const z = hand[2] + (f - 1.5) * 0.029;
      ball(skin, [hand[0] - d * 0.015, hand[1] - 0.053, z], [0.043, 0.043, 0.017]);
      ball(cloth, [hand[0] + d * 0.017, hand[1] - 0.026, z], [0.05, 0.047, 0.018]);
    }
    ball(ink, [hand[0] - d * 0.044, hand[1] + 0.011, hand[2] + 0.03], [0.043, 0.048, 0.036]);
    if (rook) {
      ball(cloth, shoulder, [0.151, 0.126, 0.14], undefined, 28);
      link(teal, along(shoulder, elbow, 0.38), along(shoulder, elbow, 0.515), 0.129, 0.12);
      for (const t of [0.381, 0.508]) {
        const r = t < 0.4 ? 0.131 : 0.122;
        link(buckle, along(shoulder, elbow, t - 0.012), along(shoulder, elbow, t + 0.012), r, r, 18);
      }
      link(ink, along(shoulder, elbow, 0.53), along(shoulder, elbow, 0.57), 0.121);
      link(strap, p(0.182, 1.817, 0.135), p(0.205, 1.834, 0.117), 0.021);
      link(strap, p(0.205, 1.834, 0.117), p(0.318, 1.898, 0.022), 0.021);
      link(strap, p(0.318, 1.898, 0.022), p(0.36, 1.845, -0.087), 0.021);
      box(buckle, p(0.307, 1.895, 0.034), [0.054, 0.018, 0.052], [0, 0, d * 0.37]);
      for (let i = 0; i < 2; i++)
        box(
          buckle,
          p(0.443 - i * 0.009, 1.755 + i * 0.033, 0.035),
          [0.009, 0.013, 0.08],
          [0.26, d * 0.34, 0.12 * d],
        );
    } else {
      pose(
        () => {
          // A domed shell with a rolled rim and inset enamel stripe.
          loft(
            panel,
            0x474364,
            Array.from({ length: 15 }, (_, i) => {
              const angle = (i * Math.PI) / 28;
              return [0, 0.139 * Math.sin(angle), 0, 0.145 * Math.cos(angle), 0.153 * Math.cos(angle)];
            }),
          );
          band(0x33324e, [0, -0.064, 0], [0.145, 0.13, 0.153], 1, undefined, 32);
          band(teal, [0, -0.064, 0], [0.147, 0.049, 0.155], 1, undefined, 32);
          band(ink, [0, -0.126, 0], [0.147, 0.02, 0.155], 1, undefined, 32);
          for (const y of [-0.099, -0.029]) band(buckle, [0, y, 0], [0.146, 0.006, 0.154], 1, undefined, 32);
          // Inlaid chevrons on the enamel round the curve of each shoulder.
          for (const a of [-0.5, 0.5, 1.5, 2.5, 3.5, 4.5]) {
            const pos = (u, y) => [0.149 * Math.sin(u), y, 0.158 * Math.cos(u)];
            panel(
              0xacf5db,
              [pos(a - 0.19, -0.049), pos(a, -0.077), pos(a + 0.19, -0.049), pos(a, -0.062)],
              [0, 1, 3, 3, 1, 2],
            );
          }
          for (const y of [-0.109, -0.014])
            for (const a of [0, d * 0.91, d * 1.94, Math.PI]) {
              ball(buckle, [0.145 * Math.sin(a), y, 0.153 * Math.cos(a)], [0.009, 0.009, 0.009]);
            }
        },
        (g) => g.rotateZ(d * 0.35).translate(d * 0.292, 1.82, 0),
      );
      const patch = along(shoulder, elbow, 0.662);
      const tilt = Math.atan2(elbow[0] - shoulder[0], shoulder[1] - elbow[1]);
      box(seam, [patch[0], patch[1], patch[2] + 0.096], [0.043, 0.069, 0.01], [-0.16, 0, tilt]);
      ball(buckle, [patch[0], patch[1], patch[2] + 0.105], [0.009, 0.009, 0.006]);
    }
  }
}

function scarf({ panel }) {
  function fabric(color, cols, rows, at) {
    const pts = [],
      ix = [];
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = pts.length;
        pts.push(at(i / cols, j / rows));
        if (i && j) ix.push(k - cols - 2, k - cols - 1, k, k - cols - 2, k, k - 1);
      }
    panel(color, pts, ix);
  }
  // A continuous inner wrap covers the gaps between the raised folds.
  fabric(0xb02215, 48, 10, (u, v) => {
    const a = u * 2 * Math.PI,
      front = (1 + Math.cos(a)) * 0.5;
    return [
      (0.145 - v * 0.012) * Math.sin(a),
      1.827 + 0.148 * v - 0.053 * front ** 3 * (1 - v),
      (0.191 - 0.037 * v) * Math.cos(a) + 0.016,
    ];
  });
  // Three overlapping rolls of cloth, gathered behind the collar.
  for (let fold = 0; fold < 3; fold++) {
    fabric([0xc4213a, 0xf22a3b, 0xff4742][fold], 56, 12, (u, v) => {
      const a = u * 2 * Math.PI;
      const front = (1 + Math.cos(a)) * 0.5;
      const b = (v - 0.5) * Math.PI * 1.36;
      const crease = 0.005 * Math.sin(a * 7 + fold + b * 2) + 0.004 * Math.sin(3 * b + a * 2);
      const radius = 0.145 + 0.029 * Math.cos(b) + crease - 0.009 * fold;
      const y =
        1.912 +
        fold * 0.038 -
        (0.116 - fold * 0.043) * front ** 3 +
        0.05 * Math.sin(b) +
        (0.036 - 0.025 * fold) * Math.sin(a - 0.28) +
        0.008 * Math.sin(3 * a + fold);
      return [radius * Math.sin(a), y, (radius + 0.053 * front) * Math.cos(a) + 0.019 - 0.016 * fold];
    });
  }
  for (let tail = 0; tail < 2; tail++) {
    const wind = (t, v) => {
      const h = v * 2 - 1;
      const spread = (1 - 0.78 * t ** 5) * (tail ? 0.053 : 0.088);
      const flutter = Math.sin(t * 7 + 0.4) * 0.052;
      return [
        0.089 + t * (tail ? 0.64 : 0.865) + spread * h * 0.31,
        1.94 + t * (tail ? 0.11 : 0.314) + flutter + spread * h,
        -0.106 -
          0.246 * t +
          0.086 * Math.sin(t * 9) -
          spread * (h * h * 0.62 + h * Math.cos(t * 8) + 0.16 * Math.cos(6 * h + 4 * t)) -
          (tail ? 0.095 : 0),
      ];
    };
    fabric(tail ? 0xb61640 : 0xfe3740, 40, 12, wind);
    fabric(buckle, 40, 1, (t, v) => {
      const [x, y, z] = wind(t, 0.096 + v * 0.043);
      return [x, y, z + 0.0025];
    });
  }
}
// Surface channels hold the longitudinal coordinate or material response,
// metal highlight strength, type (gear, skin, eye, hair) and cross coordinate.
function pilotSurfaces(skin) {
  const gold = [0.31, 0.72, 0, 0],
    leather = [0.61, 0.04, 0, 0],
    enamel = [0.29, 0.35, 0, 0];
  const materials = new Map([
    [skin, [0.57, 0, 1, 0]],
    [buckle, gold],
    [0xffcc72, gold],
    [strap, leather],
    [seam, leather],
    [ink, leather],
    [teal, [0.38, 0.43, 0, 0]],
    [0x474364, [0.41, 0.45, 0, 0]],
    [0x33324e, [0.39, 0.46, 0, 0]],
    [0xe63623, enamel],
    [0xffbb61, gold],
    [0xffef9e, gold],
  ]);
  const fabric = [0.85, 0, 0, 0];
  return (color) => materials.get(color) ?? fabric;
}

// The palette is shared by the field guide and the three renderers.
// Keep the stage's fog and a little of its light on the shadow side.
function pilotShader(shader) {
  shader.vertexShader =
    `
    attribute vec4 surface;
    varying vec4 vSurface;
  ` +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    vSurface = surface;
  `,
    );
  shader.fragmentShader =
    'varying vec4 vSurface;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 view = normalize(vViewPosition);
    vec3 key = normalize(vec3(-0.43,0.63,0.68));
    float light = dot(normal,key);
    float facing = clamp(dot(normal,view),0.0,1.0);
    float rim = smoothstep(.64, .94, dot(normal, vec3(.91,.4,-.11)));
    float lit = smoothstep(.07,.15,light);
    vec3 paint = diffuseColor.rgb;
    vec3 bounce = min(outgoingLight, paint*1.4);
    if(vSurface.z > 2.5) {
      // Hair UVs follow the arc of each lock. Break the band of light into
      // tapered facets, with a narrow second reflection inside the shadow.
      float t = vSurface.x;
      float u = vSurface.w;
      float arc = cos(6.283185*u);
      float tooth = abs(fract(u*8.0+.19)-.5)*2.;
      float peak = .38+.037*sin(6.283185*u)+.058*normal.x + .048*vSurface.y;
      float dist = abs(t-peak);
      float gloss = 1.0-smoothstep(.027,.041,dist+.027*tooth);
      float line = 1.0-smoothstep(.003,.009,abs(t-peak-.069));
      float shine = (gloss+.32*line)*smoothstep(.16,.65,arc)*smoothstep(.12,.68,light);
      vec3 hue = paint.r > paint.g ? vec3(1.,.41,.18) : vec3(.20,1.,.87);
      vec3 shade = mix(vec3(.40,.38,.60),vec3(.97,1.03,1.06),lit);
      vec3 hair = paint * shade * (.62+.55*smoothstep(.16,.62,t)) * (.88+.20*max(light,0.));
      hair += hue * (.30*shine+.26*smoothstep(.59,1.,t)*(.38+.62*lit));
      hair += rim*vec3(.26,.48,.50) * (1.0-facing);
      // Ink along the far edge of the lock and the finer painted strand.
      float split = abs(arc - (.61+.19*sin(t*6.28+vSurface.y*2.0)));
      float taper = smoothstep(.23,.43,t)*(1.0-smoothstep(.72,.99,t));
      hair *= 1.0-.39*taper*(1.0-smoothstep(.006,.05,split));
      outgoingLight = mix(hair,bounce,.09);
    } else if (vSurface.z > 1.5) {
      // Don't let the moving light wash out the iris or its painted glints.
      outgoingLight = paint*1.06;
    } else if (vSurface.z > .5) {
      float cheek = smoothstep(-.16,-.05,light);
      outgoingLight = paint * mix(vec3(.98,.65,.68),vec3(1.06,1.02,1.03),cheek);
      outgoingLight = mix(outgoingLight,bounce,.08);
    } else {
      float metal = vSurface.y;
      vec3 shade = mix(vec3(.57,.52,.72),vec3(1.03,1.,1.),lit);
      float highlight = dot(normal,normalize(view+key));
      float edge = smoothstep(.83,.94,highlight)*.15 + smoothstep(.974,.99,highlight)*.27;
      vec3 cloth = paint * shade * (.80+max(light,0.)*.27);
      cloth += metal*edge*mix(vec3(.58,.63,.84),vec3(1.,.87,.53),step(.6,metal));
      cloth += (paint+.08)*rim*(1.0-facing)*.51;
      outgoingLight = mix(cloth,bounce,.12);
    }
    #include <opaque_fragment>
  `,
    );
}

export function makePilot(T, merge, kind, mounted = false) {
  const rook = kind === 'rook';
  const skin = rook ? 0xffc59c : 0xffe0cc;
  const shape = figure(T, merge, pilotSurfaces(skin));
  if (!mounted) bootsAndLegs(shape, rook, skin);
  coat(shape, rook, mounted);
  arms(shape, rook, skin, mounted);
  loft(shape.panel, skin, [
    [0, 1.87, 0, 0.108, 0.094],
    [0, 1.919, 0, 0.108, 0.103],
    [0, 1.96, 0, 0.089, 0.091],
    [0, 2.021, 0.008, 0.083, 0.087],
    [0, 2.107, 0.01, 0.107, 0.108],
  ]);
  if (!rook) {
    scarf(shape);
    compass(shape, [0.061, 1.852, 0.231], 0.066);
    for (const d of sides) {
      const x = 0.061 + d * 0.038;
      shape.panel(
        buckle,
        [
          [x, 1.848, 0.24],
          [x + d * 0.062, 1.888, 0.211],
          [x + d * 0.022, 1.853, 0.234],
          [x + d * 0.047, 1.863, 0.226],
          [x, 1.837, 0.241],
        ],
        [0, 1, 2, 0, 2, 4, 2, 3, 4],
      );
    }
  } else {
    compass(shape, [0, 1.844, 0.176], 0.056, true);
    for (const side of sides) {
      shape.link(buckle, [0, 1.844, 0.171], [side * 0.099, 1.872, 0.146], 0.006);
      shape.link(0xb8263b, [side * 0.133, 1.98, 0.134], [side * 0.06, 1.829, 0.152], 0.012);
    }
  }
  shape.pose(
    () => pilotHead(shape, rook, skin),
    (g) => {
      if (!rook) g.translate(0, -2.21, 0).rotateZ(0.132).rotateY(0.272).translate(-0.02, 2.21, 0.026);
      else g.translate(0, -2.21, 0).rotateY(-0.14).rotateZ(-0.044).translate(0, 2.19, 0.012);
    },
  );
  const mesh = shape.finish();
  mesh.name = kind;
  mesh.material.onBeforeCompile = pilotShader;
  mesh.material.roughness = 0.89;
  mesh.material.metalness = 0;
  if (mounted) {
    mesh.geometry.translate(0, -1.16, 0);
    mesh.rotation.y = Math.PI;
  } else {
    mesh.position.y = -soleY;
    if (!rook) {
      // Settle her weight over the planted boot, with the other knee bent.
      const pos = mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        const weight = Math.max(0, 1 - Math.abs(y - 1.19) / 0.81);
        pos.setX(i, pos.getX(i) - 0.068 * weight);
        pos.setY(i, y - 0.102 * pos.getX(i) * weight);
      }
    }
  }
  return mesh;
}
