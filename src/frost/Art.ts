import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bake the parts of each rigid body together, retaining facet normals and palette.
export class Sculpture {
  private solid: T.BufferGeometry[] = [];
  private light: T.BufferGeometry[] = [];
  part(
    geometry: T.BufferGeometry,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    roll = 0,
    yaw = 0,
    lit = false,
  ) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry;
    g.deleteAttribute('uv');
    g.scale(w, h, d).rotateY(yaw).rotateZ(roll).translate(x, y, z);
    g.computeVertexNormals();
    const rgb = new T.Color(color),
      colors = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    g.setAttribute('color', new T.BufferAttribute(colors, 3));
    (lit ? this.light : this.solid).push(g);
  }
  box(c: number, x: number, y: number, z: number, w: number, h: number, d: number, roll = 0, lit = false) {
    this.part(new T.BoxGeometry(), c, x, y, z, w, h, d, roll, 0, lit);
  }
  gem(c: number, x: number, y: number, z: number, w: number, h: number, d: number, roll = 0, lit = false) {
    this.part(new T.OctahedronGeometry(), c, x, y, z, w, h, d, roll, 0.28, lit);
  }
  ring(c: number, x: number, y: number, z: number, r: number, tube: number, lit = false) {
    this.part(new T.TorusGeometry(r, tube, 6, 32), c, x, y, z, 1, 1, 1, 0, 0, lit);
  }
  finish() {
    const group = new T.Group();
    if (this.solid.length)
      group.add(
        new T.Mesh(
          mergeGeometries(this.solid),
          new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.54 }),
        ),
      );
    if (this.light.length)
      group.add(new T.Mesh(mergeGeometries(this.light), new T.MeshBasicMaterial({ vertexColors: true })));
    return group;
  }
}

export function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d')!;
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, '#ffffffff');
  gradient.addColorStop(0.23, '#ffffff88');
  gradient.addColorStop(0.54, '#ffffff2c');
  gradient.addColorStop(1, '#ffffff00');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}

export function glow(map: T.Texture, color: number, size: number, x: number, y: number, z: number) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sprite.position.set(x, y, z);
  sprite.scale.setScalar(size);
  return sprite;
}
