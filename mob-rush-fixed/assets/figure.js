// The standalone desert build and the Vite stages supply their own Three constructors.
// Merge all parts of one rigid section, so detail does not add per-frame draw calls.
export function figure(T, merge, surfaceFor) {
  const parts = [];
  function add(geometry, color, [x, y, z], [rx, ry, rz] = [0, 0, 0]) {
    geometry.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z);
    geometry.deleteAttribute('uv');
    const { position, normal } = geometry.attributes;
    if (!geometry.index) geometry.setIndex(Array.from({ length: position.count }, (_, i) => i));
    const paint = typeof color === 'function' ? color : null;
    const rgb = new T.Color(paint ? 0 : color),
      colors = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      if (paint) rgb.setHex(paint(position.getX(i), position.getY(i), position.getZ(i)));
      const shade = surfaceFor
        ? 1
        : 0.84 + 0.16 * normal.getY(i) + 0.04 * Math.sin(position.getX(i) * 81 + position.getY(i) * 57);
      colors.set([rgb.r * shade, rgb.g * shade, rgb.b * shade], i * 3);
    }
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    if (surfaceFor && !geometry.hasAttribute('surface')) {
      const params = surfaceFor(color);
      const surface = new Float32Array(position.count * 4);
      for (let i = 0; i < position.count; i++) surface.set(params, i * 4);
      geometry.setAttribute('surface', new T.Float32BufferAttribute(surface, 4));
    }
    parts.push(geometry);
  }
  function ball(c, p, size, rot, segments = 16) {
    add(new T.SphereGeometry(1, segments, Math.max(4, segments / 2)).scale(...size), c, p, rot);
  }
  function box(c, p, size, rot) {
    if (!surfaceFor) return add(new T.BoxGeometry(...size), c, p, rot);
    // Bevel the hard edges so buckles, hair clips and tabs catch the rim light.
    const g = new T.BoxGeometry(...size, 3, 3, 3);
    const { position, normal } = g.attributes;
    const radius = Math.min(0.006, Math.min(...size) * 0.32);
    const half = size.map((length) => length * 0.5 - radius);
    for (let i = 0; i < position.count; i++) {
      const sample = [position.getX(i), position.getY(i), position.getZ(i)];
      const center = sample.map((value, j) => Math.sign(value) * half[j]);
      const delta = sample.map((value, j) => (Math.abs(value) > size[j] * 0.4 ? Math.sign(value) : 0));
      const length = Math.hypot(...delta);
      const n = delta.map((v) => v / length);
      normal.setXYZ(i, ...n);
      position.setXYZ(i, ...center.map((v, j) => v + n[j] * radius));
    }
    add(g, c, p, rot);
  }
  function band(c, p, size, top = 1, rot, segments = 16) {
    add(new T.CylinderGeometry(top, 1, 1, segments).scale(...size), c, p, rot);
  }
  function link(c, a, b, start, end = start, segments = 10) {
    const delta = new T.Vector3(...b).sub(new T.Vector3(...a));
    const tube = new T.CylinderGeometry(end, start, delta.length(), segments);
    tube.rotateX(Math.PI / 2).lookAt(delta);
    add(
      tube,
      c,
      a.map((v, i) => (v + b[i]) / 2),
    );
  }
  function panel(c, vertices, indices, surface) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(vertices.flat()), 3));
    if (surface) g.setAttribute('surface', new T.Float32BufferAttribute(new Float32Array(surface), 4));
    g.setIndex(indices);
    g.computeVertexNormals();
    add(g, c, [0, 0, 0]);
  }
  // Bake a local pose into the parts before merging the rigid figure.
  function pose(draw, transform) {
    const start = parts.length;
    draw();
    for (let i = start; i < parts.length; i++) transform(parts[i]);
  }
  function finish() {
    const geometry = merge(parts);
    const mesh = new T.Mesh(
      geometry,
      new T.MeshStandardMaterial({
        vertexColors: true,
        side: 2,
        roughness: 0.56,
        metalness: 0.18,
      }),
    );
    mesh.castShadow = true;
    return mesh;
  }
  return { ball, box, band, link, panel, pose, finish };
}
