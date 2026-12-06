import * as THREE from 'three';

// One repeating surface tile for the entire bridge. Expansion joints, bolt
// heads and recessed drain grilles share the asphalt's texture sample.
export function roadFinish(): THREE.MeshLambertMaterial {
  const w = 384,
    h = 256,
    data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let hash = Math.imul(x + Math.imul(y, 8191), 1597334677);
      hash = Math.imul(hash ^ (hash >>> 16), 2246822519);
      const grain = (hash >>> 26) / 9,
        edge = Math.min(x, w - 1 - x);
      let base = 99 + grain + 2 * Math.sin(x * 0.14);
      if (y < 2 || edge < 3) base = 52 + grain;
      else if (y === 2) base = 134;
      if (edge > 4 && edge < 18) {
        const rib = y % 34;
        base = rib < 26 && edge > 6 && edge < 16 ? (y % 5 < 2 ? 38 : 91) : 112 + grain;
      }
      if ((edge === 20 || edge === 21) && y % 92 < 42) base = 177;
      if (edge > 42 && edge < 63 && y > 15 && y < 38 && (x + y) % 12 < 5) base = 132 + grain;
      const ax = (x + 11) % 41,
        ay = y % 128;
      if ((ax === 2 || ax === 3) && (ay === 5 || ay === 6)) base = 53;
      const i = (y * w + x) * 4;
      data[i] = base;
      data[i + 1] = base + 9;
      data[i + 2] = base + 13;
      data[i + 3] = 255;
    }
  const tex = new THREE.DataTexture(data, w, h);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 17);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return new THREE.MeshLambertMaterial({ map: tex });
}
