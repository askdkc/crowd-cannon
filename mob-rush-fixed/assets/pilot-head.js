// The face, eyes and locks share one indexed mesh with the uniform. Coordinates
// face +Z in the guide; the entire rider turns around when seated.
function grid(panel, color, cols, rows, at, finish) {
  const surface = finish ? [] : undefined;
  const vertices = [],
    indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const k = vertices.length;
      vertices.push(at(i / cols, j / rows));
      if (surface) surface.push(finish[2] === 3 ? j / rows : finish[0], finish[1], finish[2], i / cols);
      if (i < cols && j < rows) indices.push(k, k + 1, k + cols + 1, k + 1, k + cols + 2, k + cols + 1);
    }
  }
  panel(color, vertices, indices, surface);
}

const ink = 0x211821;
const lerp = (a, b, t) => a + (b - a) * t;

// Each ring follows the jaw, cheekbones and temples. Use the same surface
// equation to lay the painted details over the sculpt, including in profile.
const profile = [
  [2.026, 0.001, 0.002, 0.145],
  [2.03, 0.025, 0.033, 0.118],
  [2.042, 0.055, 0.067, 0.094],
  [2.06, 0.087, 0.1, 0.074],
  [2.085, 0.12, 0.13, 0.055],
  [2.115, 0.153, 0.151, 0.041],
  [2.145, 0.18, 0.173, 0.024],
  [2.176, 0.195, 0.19, 0.011],
  [2.207, 0.205, 0.198, 0.003],
  [2.24, 0.21, 0.203, 0],
  [2.31, 0.217, 0.209, -0.004],
  [2.38, 0.208, 0.205, -0.008],
  [2.455, 0.17, 0.175, -0.012],
  [2.51, 0.086, 0.095, -0.014],
  [2.526, 0.001, 0.001, -0.014],
];

function mixColor(a, b, t) {
  const channel = (shift) => Math.round(lerp((a >> shift) & 255, (b >> shift) & 255, t));
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}

function face({ panel, ball }, rook, skin) {
  const width = rook ? 1.075 : 1;
  const eyeHeight = rook ? 2.222 : 2.215;
  const mound = (x, y, w, h) => Math.exp(-((x / w) ** 2 + (y / h) ** 2));
  function surface(x, y, z) {
    const a = Math.abs(x);
    const front = Math.min(1, Math.max(0, (z - 0.044) / 0.076));
    const arch = mound(a - 0.092, y - 2.274, 0.068, 0.032);
    const socket = mound(a - 0.095, y - eyeHeight, 0.064, 0.047);
    const cheek = mound(a - 0.102, y - 2.155, 0.064, 0.042);
    const bridge = mound(x, y - 2.189, 0.024, 0.061);
    const nose = mound(x, y - 2.157, 0.021, 0.019);
    const wing = mound(a - 0.019, y - 2.151, 0.011, 0.009);
    const mouth = mound(x, y - 2.103, 0.054, 0.027);
    const chin = mound(x, y - 2.058, 0.04, 0.02);
    const form =
      0.012 * arch -
      0.008 * socket +
      0.012 * cheek +
      (rook ? 0.024 : 0.014) * bridge +
      0.014 * nose +
      0.008 * wing +
      0.009 * mouth +
      0.004 * chin;
    return [x * width, y, z + front * form];
  }
  const complexion = (x, y, z) => {
    if (z < 0.04) return skin;
    const a = Math.abs(x);
    const blush = mound(a - 0.116, y - 2.156, 0.057, 0.034);
    const lid = mound(a - 0.095, y - (eyeHeight + 0.024), 0.069, 0.029);
    const cheeks = mixColor(rook ? skin : 0xffe5d5, rook ? 0xdb856c : 0xff939b, blush * (rook ? 0.21 : 0.46));
    const shade = mound(a - 0.152, y - 2.32, 0.062, 0.126) + 0.62 * mound(a - 0.04, y - 2.346, 0.082, 0.072);
    const shaded = mixColor(cheeks, rook ? 0xc96550 : 0xff9e91, 0.34 * shade);
    return mixColor(shaded, rook ? 0x823e30 : 0xb26059, 0.31 * lid);
  };
  const rings = (profile.length - 1) * 5;
  // Cubic interpolation keeps the cheek normal smooth across cross sections.
  function ring(index, t) {
    const a = profile[index],
      b = profile[index + 1];
    const p = profile[Math.max(0, index - 1)],
      q = profile[Math.min(profile.length - 1, index + 2)];
    return a.map((value, i) => {
      const start = (b[i] - p[i]) / (b[0] - p[0]);
      const end = (q[i] - value) / (q[0] - a[0]);
      return (
        lerp(value, b[i], t * t * (3 - 2 * t)) + (b[0] - a[0]) * t * (1 - t) * ((1 - t) * start - t * end)
      );
    });
  }
  grid(
    panel,
    complexion,
    112,
    rings,
    (u, v) => {
      const k = Math.min(profile.length - 2, Math.floor(v * (profile.length - 1)));
      const [y, rx, rz, z] = ring(k, v * (profile.length - 1) - k);
      return surface(rx * Math.sin(u * 2 * Math.PI), y, z + rz * Math.cos(u * 2 * Math.PI));
    },
    [0.56, 0, 1],
  );
  function point(x, y, lift = 0) {
    const k = profile.findIndex((row) => row[0] >= y) - 1;
    const [, rx, rz, z] = ring(k, (y - profile[k][0]) / (profile[k + 1][0] - profile[k][0]));
    const p = surface(x, y, z + rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)));
    // Give the globe volume beneath the eyelids, including at oblique angles.
    const globe = mound(Math.abs(x) - 0.096, y - eyeHeight, 0.05, 0.034);
    p[2] += 0.0014 + lift + (y > 2.168 ? 0.018 * globe : 0);
    return p;
  }
  function stroke(color, path, lift = 0.003) {
    const verts = [],
      triangles = [];
    for (const [x, y, r] of path) {
      const i = verts.length;
      if (i) triangles.push(i - 2, i - 1, i, i - 1, i + 1, i);
      verts.push(point(x, y - r, lift), point(x, y + r, lift));
    }
    panel(color, verts, triangles);
  }
  function spot(color, x, y, rx, ry, lift) {
    grid(panel, color, 16, 1, (u, v) =>
      point(x + rx * v * Math.cos(2 * Math.PI * u), y + ry * v * Math.sin(2 * Math.PI * u), lift),
    );
  }
  for (const side of [-1, 1]) {
    ball(skin, [side * 0.208, 2.18, 0.006], [0.04, 0.057, 0.033], [0, 0, -side * 0.22]);
    ball(0xc57559, [side * 0.224, 2.184, 0.035], [0.018, 0.035, 0.01]);
    ball(skin, [side * 0.218, 2.175, 0.044], [0.014, 0.021, 0.009]);
    ball(0xffcc72, [side * 0.222, 2.134, 0.034], [0.009, 0.009, 0.009]);
    const edge = (t) => 2.205 + t * (rook ? 0.034 : 0.014);
    const lid = (t) => edge(t) + Math.sin(t * Math.PI) ** 0.88 * (rook ? 0.014 : 0.042);
    const lower = (t) => edge(t) - Math.sin(t * Math.PI) * (rook ? 0.023 : 0.034);
    const eyeX = (t) => side * (0.038 + 0.13 * t);
    const eye = (t, v, lift) => point(eyeX(t), lerp(lower(t), lid(t), v), lift);
    grid(panel, 0xfffaf1, 28, 10, (u, v) => eye(u, v, 0.001), [0.31, 0, 2]);
    for (const top of [true, false]) {
      grid(
        panel,
        top ? (rook ? 0xad6348 : 0xe19a81) : rook ? 0xbf805b : 0xf0b495,
        28,
        6,
        (t, v) => {
          const margin = Math.sin(Math.PI * t);
          const y = top ? lid(t) : lower(t);
          const depth = (1 - v) * 0.006 + 0.004 * Math.sin(v * Math.PI);
          return point(eyeX(t), y + margin * v * (top ? 0.015 : -0.006), depth);
        },
        [0.58, 0, 1],
      );
    }
    grid(panel, 0xc2a6af, 24, 1, (u, v) => eye(u, 0.83 + 0.17 * v, 0.002));
    const cy = eyeHeight;
    const cx = eyeX(0.45);
    function iris(color, rx, y, ry, lift) {
      grid(
        panel,
        color,
        28,
        7,
        (u, v) => {
          const h = ry * Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
          const t = 0.45 + (rx * (2 * u - 1)) / 0.13;
          return point(eyeX(t), Math.max(lower(t), Math.min(lid(t), y + (2 * v - 1) * h)), lift);
        },
        [0.26, 0, 2],
      );
    }
    iris(0x1f1726, rook ? 0.029 : 0.037, cy, 0.04, 0.003);
    iris(
      (x, y) =>
        mixColor(
          rook ? 0xffd059 : 0x6effd9,
          rook ? 0x822239 : 0x10315d,
          Math.min(1, Math.max(0, (y - cy + 0.027) / 0.041)),
        ),
      rook ? 0.025 : 0.033,
      cy,
      0.036,
      0.004,
    );
    iris(0x171731, rook ? 0.012 : 0.014, cy + 0.006, 0.023, 0.005);
    spot(0xffffff, cx - 0.012, cy + 0.012, 0.0085, 0.0085, 0.008);
    // A small four-point reflection and a broken crescent in the lower iris.
    const spark = (x, y, r) =>
      grid(
        panel,
        0xfffeed,
        20,
        1,
        (u, v) => {
          const a = u * 2 * Math.PI;
          return point(x + r * v * Math.cos(a) ** 3, y + 1.42 * r * v * Math.sin(a) ** 3, 0.009);
        },
        [0, 0, 2],
      );
    spark(cx + 0.013, cy - 0.011, rook ? 0.005 : 0.008);
    grid(
      panel,
      rook ? 0xffdc7e : 0xb7ffe6,
      18,
      1,
      (u, v) => {
        const angle = (u - 0.5) * 1.62;
        return point(
          cx + 0.024 * Math.sin(angle),
          cy - (rook ? 0.015 : 0.025) * Math.cos(angle) + 0.004 * v * Math.sin(u * Math.PI),
          0.0065,
        );
      },
      [0, 0, 2],
    );
    if (!rook) {
      spot(0xbafff3, cx - 0.009, cy - 0.022, 0.006, 0.0025, 0.007);
      spot(0x79c3d0, cx + 0.019, cy + 0.009, 0.004, 0.003, 0.007);
    }
    grid(panel, ink, 26, 1, (t, v) =>
      point(eyeX(t), lid(t) + (v - 0.34) * (0.0016 + 0.011 * Math.sin(2.2 * t)), 0.009),
    );
    grid(panel, 0x61353b, 16, 1, (t, v) => eye(0.45 + 0.55 * t, v * 0.061, 0.007));
    const line = (color, path, lift) =>
      stroke(
        color,
        path.map(([x, y, r]) => [x * side, y, r]),
        lift,
      );
    for (let i = 0; i < (rook ? 1 : 3); i++) {
      const t = 0.72 + i * 0.099;
      line(
        ink,
        [
          [0.038 + 0.13 * t, lid(t), 0.006],
          [0.038 + 0.13 * t + 0.012, lid(t) + 0.004, 0.004],
          [0.038 + 0.13 * t + 0.024, lid(t) + 0.016 - i * 0.004, 0],
        ],
        0.011,
      );
    }
    if (rook) {
      line(0x5d2331, [
        [0.033, 2.248, 0.003],
        [0.06, 2.264, 0.009],
        [0.114, 2.283, 0.008],
        [0.15, 2.288, 0.005],
        [0.177, 2.28, 0],
      ]);
    } else {
      line(0x3a2830, [
        [0.034, 2.272, 0],
        [0.051, 2.275, 0.004],
        [0.085, 2.287, 0.005],
        [0.115, 2.294, 0.004],
        [0.134, 2.294, 0.003],
        [0.164, 2.285, 0],
      ]);
      line(0xbd775e, [
        [0.052, 2.245, 0],
        [0.071, 2.257, 0.0015],
        [0.101, 2.265, 0.0016],
        [0.135, 2.26, 0],
      ]);
    }
  }
  stroke(
    rook ? 0xcf7055 : 0xe79586,
    [
      [-0.007, 2.15, 0],
      [-0.001, 2.147, 0.002],
      [0.006, 2.148, 0],
    ],
    0.003,
  );
  const smile = (t) => 2.099 + (rook ? -0.002 : 0.012) * t * t + (rook ? 0 : 0.003) * t;
  for (const upper of [true, false]) {
    const color = upper ? (rook ? 0xe69277 : 0xfca497) : rook ? 0xfcb190 : 0xffc6b3;
    grid(
      panel,
      color,
      36,
      6,
      (u, v) => {
        const t = u * 2 - 1;
        const falloff = 1 - t * t;
        const bow = 1 - 0.34 * Math.exp(-((t / 0.19) ** 2));
        const size = upper ? 0.006 * bow : -0.007;
        const depth = falloff * ((1 - v) * 0.003 + 0.004 * Math.sin(Math.PI * v));
        return point(0.053 * t, smile(t) + size * falloff * v, depth);
      },
      [upper ? 0.53 : 0.42, 0, 1],
    );
  }
  grid(panel, rook ? 0x662f29 : 0x833739, 36, 1, (u, v) => {
    const t = 2 * u - 1;
    return point(0.054 * t, smile(t) + (v - 0.5) * 0.0036 * (1 - t * t), 0.004 * (1 - t * t) + 0.0007);
  });
}

// Hair follows a cubic centreline with a tapered elliptical cross section.
function lock(panel, color, shine, a, b, c, d, radius, normal) {
  const curve = (t) =>
    a.map(
      (x, i) => x * (1 - t) ** 3 + 3 * b[i] * (1 - t) ** 2 * t + 3 * c[i] * (1 - t) * t * t + d[i] * t ** 3,
    );
  const cross = ([x, y, z], [u, v, w]) => [y * w - z * v, z * u - x * w, x * v - y * u];
  const unit = (v) => {
    const length = Math.max(0.00001, Math.hypot(...v));
    return v.map((n) => n / length);
  };
  function sample(t, angle) {
    const center = curve(t),
      next = curve(t + 0.001);
    const tangent = unit(next.map((v, i) => v - center[i]));
    const across = unit(cross(tangent, normal));
    const out = cross(across, tangent);
    const r = radius * (0.42 + 1.12 * Math.sin(Math.PI * t * 0.93)) * (1 - t) ** 0.72;
    return center.map((v, i) => v + r * (Math.sin(angle) * across[i] + 0.55 * Math.cos(angle) * out[i]));
  }
  // Tint the exposed crown. A phase derived from the curve offsets the
  // painted highlight so adjacent locks do not share a single straight line.
  const tint = mixColor(color, shine || color, 0.085);
  grid(
    panel,
    (x, y) => mixColor(color, tint, Math.min(1, Math.max(0, (y - 2.08) * 2.4))),
    16,
    18,
    (u, v) => sample(v, 2 * Math.PI * u),
    [0, Math.sin(31 * b[0] + 17 * d[1] + 13 * c[2]), 3],
  );
}

function hair({ panel, ball, box }, rook) {
  const dark = rook ? 0x831a40 : 0x103457;
  const mid = rook ? 0xd42d46 : 0x087684;
  const light = rook ? 0xff493c : 0x13aa9f;
  const gleam = rook ? 0xffad66 : 0x92ffe4;
  // A continuous nape under the outer locks hides the scalp in rear views.
  ball(dark, [0, 2.292, -0.102], [0.248, 0.261, 0.195], undefined, 32);
  ball(mid, [0, 2.426, -0.022], [0.251, 0.161, 0.229], undefined, 32);
  if (!rook) ball(dark, [-0.025, 2.176, -0.145], [0.263, 0.23, 0.17], undefined, 32);
  if (rook) {
    // Close-cut temples expose the ear, longer layers sweep over the nape.
    ball(dark, [0, 2.245, -0.121], [0.194, 0.194, 0.151], undefined, 24);
    for (let i = 0; i < 12; i++) {
      const a = 1.67 + i * 0.267,
        x = Math.sin(a),
        z = Math.cos(a);
      lock(
        panel,
        i % 2 ? dark : 0x962025,
        mid,
        [x * 0.149, 2.365, z * 0.186],
        [x * 0.225, 2.287, z * 0.287],
        [x * 0.242, 2.163, z * 0.304 - 0.062],
        [x * 0.208 - 0.017, 2.059 + 0.053 * Math.sin(i * 2.73), z * 0.256 - 0.125],
        0.057,
        [x, 0, z],
      );
    }
    for (let i = 0; i < 19; i++) {
      const a = 0.91 + (i * (2 * Math.PI - 1.82)) / 18,
        x = Math.sin(a),
        z = Math.cos(a);
      const back = Math.max(0, -z);
      const wave = 0.044 * Math.sin(i * 2.54);
      lock(
        panel,
        i % 3 ? mid : dark,
        i % 2 ? light : mid,
        [x * 0.089, 2.496, z * 0.092],
        [x * 0.24, 2.464, z * 0.259],
        [x * 0.303, 2.304 - 0.1 * back, z * 0.24 - 0.064],
        [x * (0.257 + wave), 2.277 - 0.202 * back + wave, z * 0.175 - 0.211],
        0.067,
        [x, 0.17, z],
      );
    }
    for (const d of [-1, 1]) {
      lock(
        panel,
        dark,
        mid,
        [d * 0.153, 2.381, 0.091],
        [d * 0.249, 2.339, 0.058],
        [d * 0.209, 2.234, 0.1],
        [d * 0.2, 2.185, 0.101],
        0.042,
        [d, 0, 0.6],
      );
    }
  } else
    for (let i = 0; i < 21; i++) {
      const a = 1.04 + (i * (2 * Math.PI - 2.08)) / 20,
        x = Math.sin(a),
        z = Math.cos(a);
      const wind = -0.09 - 0.145 * Math.max(0, -x);
      const end = 2.003 + 0.069 * Math.cos(i * 2.48);
      const length = 0.288 + 0.032 * Math.sin(i * 1.9);
      lock(
        panel,
        i % 3 ? mid : dark,
        i % 3 ? light : mid,
        [x * 0.074, 2.53, z * 0.08],
        [x * 0.34, 2.43, z * 0.32],
        [x * 0.373 + wind * 0.32, 2.115, z * 0.409],
        [x * length + wind, end, z * length - 0.014],
        0.099,
        [x, 0, z],
      );
    }
  if (rook) {
    lock(
      panel,
      light,
      gleam,
      [0.068, 2.539, 0.08],
      [0.182, 2.565, 0.282],
      [0.141, 2.368, 0.31],
      [0.028, 2.278, 0.241],
      0.044,
      [0, 0.2, 1],
    );
    lock(
      panel,
      mid,
      light,
      [0.074, 2.545, 0.14],
      [0.098, 2.631, 0.253],
      [-0.122, 2.437, 0.279],
      [-0.099, 2.267, 0.204],
      0.042,
      [0, 0.2, 1],
    );
    lock(
      panel,
      light,
      gleam,
      [0.037, 2.498, 0.174],
      [-0.164, 2.625, 0.25],
      [-0.245, 2.306, 0.235],
      [-0.297, 2.364, 0.159],
      0.031,
      [0, 0.2, 1],
    );
    lock(
      panel,
      mid,
      light,
      [0.076, 2.505, 0.08],
      [0.182, 2.567, 0.259],
      [0.287, 2.342, 0.139],
      [0.219, 2.19, 0.11],
      0.029,
      [0, 0.2, 1],
    );
    // Short swept spikes radiate from a part above the right eyebrow.
    for (let i = 0; i < 10; i++) {
      const x = (i - 5) * 0.048,
        height = 0.044 * Math.cos(i * 2.24);
      lock(
        panel,
        i % 2 ? mid : light,
        i % 2 ? light : gleam,
        [0.057, 2.451, 0.128],
        [x * 0.41, 2.535, 0.181],
        [x - 0.009, 2.588 + height, 0.042],
        [x - 0.08, 2.654 + height - 0.48 * Math.abs(x), -0.17 + height * 2],
        0.064,
        [x, 0.4, 1],
      );
    }
    for (let i = 0; i < 20; i++) {
      const a = (i * 2 * Math.PI) / 20,
        x = Math.sin(a),
        z = Math.cos(a);
      const length = 0.31 + 0.053 * Math.cos(i * 2.37);
      lock(
        panel,
        i % 3 ? light : mid,
        i % 3 === 0 ? light : gleam,
        [0.062, 2.458, 0.098],
        [x * 0.154, 2.584, z * 0.13 + 0.075],
        [x * 0.275, 2.49 + 0.054 * Math.sin(i * 3), z * 0.256],
        [x * length - 0.055, 2.418 + 0.083 * Math.cos(i * 1.57), z * length - 0.126],
        0.076,
        [x, 0.88, z],
      );
    }
    for (let i = 0; i < 7; i++) {
      const x = -0.23 + i * 0.071;
      lock(
        panel,
        i % 2 ? mid : light,
        i % 2 ? light : gleam,
        [0.065, 2.49, 0.129],
        [x * 0.79, 2.512, 0.26],
        [x + 0.033, 2.403, 0.285 - 1.2 * x * x],
        [x + 0.028, 2.294 + Math.abs(x) * 0.19 + 0.038 * Math.cos(i * 2), 0.225 - 1.14 * x * x],
        0.06,
        [0, 0.3, 1],
      );
    }
  } else {
    // Asymmetrical part, with long arcs that separate in the wind.
    const strand = (color, shine, a, b, c, d, r) => lock(panel, color, shine, a, b, c, d, r, [0, 0.25, 1]);
    for (let i = 0; i < 7; i++) {
      const v = i / 6,
        z = 0.113 - v * 0.35;
      lock(
        panel,
        i % 2 ? mid : light,
        i % 3 ? light : gleam,
        [0.07, 2.51, z * 0.4],
        [-0.27, 2.76 - 0.27 * v, z],
        [-0.31, 2.16 + 0.19 * v, z + 0.03],
        [-0.485 - 0.127 * Math.sin(i * 1.34), 2.18 + 0.143 * Math.cos(i * 2.22), z - 0.09],
        0.096,
        [-0.5, 0.22, z * 4],
      );
    }
    strand(
      mid,
      light,
      [-0.104, 2.462, 0.091],
      [-0.28, 2.155, 0.18],
      [-0.541, 2.34, 0.086],
      [-0.597, 2.042, 0.048],
      0.095,
    );
    strand(
      light,
      gleam,
      [-0.17, 2.413, 0.112],
      [-0.374, 2.208, 0.182],
      [-0.59, 2.423, 0.058],
      [-0.596, 2.167, 0.028],
      0.044,
    );
    strand(
      mid,
      light,
      [-0.162, 2.382, 0.088],
      [-0.278, 2.193, 0.14],
      [-0.51, 2.29, 0.16],
      [-0.451, 2.001, 0.118],
      0.078,
    );
    strand(
      light,
      gleam,
      [-0.004, 2.492, 0.129],
      [-0.293, 2.675, 0.234],
      [-0.27, 2.247, 0.262],
      [-0.466, 2.289, 0.214],
      0.069,
    );
    strand(
      mid,
      light,
      [0.077, 2.53, 0.124],
      [-0.158, 2.646, 0.262],
      [-0.332, 2.298, 0.201],
      [-0.17, 2.178, 0.166],
      0.08,
    );
    strand(
      light,
      gleam,
      [0.041, 2.512, 0.119],
      [-0.195, 2.707, 0.214],
      [-0.264, 2.37, 0.288],
      [-0.127, 2.27, 0.194],
      0.069,
    );
    strand(
      mid,
      light,
      [0.045, 2.517, 0.112],
      [-0.164, 2.687, 0.238],
      [-0.213, 2.329, 0.297],
      [-0.061, 2.257, 0.24],
      0.082,
    );
    strand(
      light,
      gleam,
      [0.04, 2.503, 0.145],
      [-0.078, 2.678, 0.269],
      [-0.172, 2.346, 0.312],
      [-0.017, 2.21, 0.213],
      0.067,
    );
    strand(
      mid,
      light,
      [0.055, 2.509, 0.158],
      [-0.035, 2.687, 0.269],
      [-0.077, 2.338, 0.333],
      [0.014, 2.262, 0.235],
      0.05,
    );
    strand(
      light,
      gleam,
      [0.042, 2.496, 0.15],
      [0.015, 2.59, 0.269],
      [0.006, 2.404, 0.283],
      [0.053, 2.327, 0.224],
      0.031,
    );
    strand(
      mid,
      light,
      [0.022, 2.51, 0.119],
      [0.143, 2.452, 0.239],
      [0.093, 2.361, 0.226],
      [0.056, 2.318, 0.212],
      0.018,
    );
    strand(
      light,
      gleam,
      [0.056, 2.526, 0.122],
      [0.012, 2.634, 0.172],
      [-0.131, 2.669, 0.171],
      [-0.258, 2.482, 0.135],
      0.026,
    );
    strand(
      light,
      light,
      [0.032, 2.502, 0.12],
      [-0.084, 2.672, 0.229],
      [-0.151, 2.315, 0.325],
      [-0.037, 2.244, 0.248],
      0.011,
    );
    strand(
      mid,
      light,
      [0.063, 2.492, 0.15],
      [0.097, 2.354, 0.292],
      [0.199, 2.323, 0.216],
      [0.278, 2.315, 0.119],
      0.072,
    );
    for (let i = 0; i < 5; i++) {
      const z = 0.205 - i * 0.061;
      const bend = 0.055 * Math.sin(i * 1.84);
      lock(
        panel,
        i % 2 ? mid : light,
        i % 2 ? light : gleam,
        [0.06, 2.52, 0.09 - i * 0.026],
        [0.23 + bend, 2.575, z + 0.012],
        [0.392 + i * 0.015, 2.243 + bend, z - 0.046],
        [0.219 + i * 0.026 + bend, 2.098 - 0.021 * i + bend, z - 0.159],
        0.088,
        [0.86, 0.12, 0.66],
      );
    }
    // Fine loose locks break the silhouette and catch the light at the temples.
    strand(
      light,
      gleam,
      [0.091, 2.489, 0.118],
      [0.336, 2.448, 0.189],
      [0.285, 2.242, 0.172],
      [0.413, 2.242, 0.034],
      0.036,
    );
    strand(
      mid,
      light,
      [0.154, 2.462, 0.137],
      [0.331, 2.349, 0.228],
      [0.374, 2.247, 0.151],
      [0.316, 2.133, 0.078],
      0.029,
    );
    strand(
      mid,
      gleam,
      [0.058, 2.528, 0.089],
      [0.189, 2.617, 0.202],
      [0.349, 2.393, 0.148],
      [0.357, 2.275, 0.095],
      0.016,
    );
    strand(
      dark,
      mid,
      [-0.032, 2.538, 0.174],
      [-0.194, 2.663, 0.233],
      [-0.21, 2.351, 0.332],
      [-0.086, 2.251, 0.204],
      0.012,
    );
    strand(
      mid,
      gleam,
      [-0.09, 2.516, 0.173],
      [-0.243, 2.655, 0.231],
      [-0.303, 2.293, 0.271],
      [-0.343, 2.329, 0.204],
      0.016,
    );
    strand(
      light,
      gleam,
      [-0.19, 2.34, 0.169],
      [-0.372, 2.207, 0.222],
      [-0.512, 2.315, 0.118],
      [-0.592, 2.163, 0.068],
      0.013,
    );
    strand(
      light,
      gleam,
      [-0.265, 2.436, 0.178],
      [-0.442, 2.249, 0.204],
      [-0.46, 2.471, 0.157],
      [-0.601, 2.386, 0.047],
      0.012,
    );
    strand(
      light,
      gleam,
      [0.094, 2.451, 0.167],
      [0.093, 2.367, 0.278],
      [0.198, 2.323, 0.232],
      [0.286, 2.306, 0.115],
      0.013,
    );
    strand(
      mid,
      light,
      [0.197, 2.397, 0.123],
      [0.248, 2.237, 0.176],
      [0.193, 2.152, 0.166],
      [0.13, 2.133, 0.169],
      0.034,
    );
    strand(
      light,
      gleam,
      [0.225, 2.38, 0.103],
      [0.292, 2.263, 0.159],
      [0.195, 2.08, 0.155],
      [0.158, 2.056, 0.126],
      0.018,
    );
    strand(
      mid,
      light,
      [-0.193, 2.366, 0.108],
      [-0.274, 2.233, 0.12],
      [-0.202, 2.129, 0.136],
      [-0.156, 2.115, 0.134],
      0.031,
    );
    strand(
      mid,
      gleam,
      [0.058, 2.51, 0.13],
      [-0.023, 2.61, 0.293],
      [-0.109, 2.355, 0.337],
      [0.013, 2.201, 0.229],
      0.018,
    );
    strand(
      light,
      gleam,
      [-0.025, 2.501, 0.17],
      [-0.114, 2.547, 0.39],
      [-0.237, 2.344, 0.25],
      [-0.127, 2.235, 0.185],
      0.016,
    );
    strand(
      light,
      gleam,
      [0.164, 2.475, 0.139],
      [0.332, 2.444, 0.196],
      [0.225, 2.105, 0.211],
      [0.101, 2.11, 0.178],
      0.02,
    );
    strand(
      mid,
      gleam,
      [0.123, 2.439, 0.141],
      [0.251, 2.342, 0.192],
      [0.337, 2.112, 0.113],
      [0.214, 2.01, 0.099],
      0.033,
    );
    strand(
      light,
      gleam,
      [-0.076, 2.488, 0.19],
      [-0.24, 2.557, 0.16],
      [-0.363, 2.363, 0.19],
      [-0.511, 2.43, 0.134],
      0.012,
    );
    for (let j = 0; j < 2; j++) {
      const x = 0.144 + j * 0.056,
        y = 2.431 - j * 0.036,
        z = 0.265 - j * 0.022;
      const rot = [-0.34, 0.49, -0.54];
      box(ink, [x, y, z], [0.05, 0.139, 0.02], rot);
      box(0xe63623, [x + 0.003, y + 0.003, z + 0.009], [0.042, 0.13, 0.019], rot);
      box(0xffbb61, [x + 0.01, y + 0.027, z + 0.018], [0.046, 0.009, 0.019], rot);
      box(0xffef9e, [x + 0.008, y + 0.026, z + 0.021], [0.02, 0.022, 0.02], [-0.34, 0.49, 0.245]);
      ball(0xf5c779, [x - 0.008, y - 0.033, z + 0.026], [0.009, 0.009, 0.009]);
    }
  }
}

export function pilotHead(shape, rook, skin) {
  face(shape, rook, skin);
  hair(shape, rook);
}
