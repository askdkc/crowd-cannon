import * as T from 'three';
import { glow, Sculpture } from '../frost/Art';

export const eruptionTime = 2.6,
  introDuration = 5.4;

// Taper a curved blade to a point, with a raised central ridge and a luminous edge.
type Rib = [x: number, y: number, width: number];
function blade(body: Sculpture, side: number, ribs: Rib[], z: number) {
  const points: number[] = [],
    indices: number[] = [];
  for (const [x, y, w] of ribs) {
    const n = points.length / 3;
    points.push(side * (x - w), y, z, side * x, y, z + w * 0.88, side * (x + w), y, z);
    if (!n) continue;
    for (const i of [n, n + 1]) indices.push(i - 3, i - 2, i, i, i - 2, i + 1);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  body.part(geo, 0x240e3d, 0, 0, 0, 1, 1, 1);
  const edge = new T.CatmullRomCurve3(ribs.map(([x, y, w]) => new T.Vector3(side * (x - w), y, z + 0.02)));
  body.part(new T.TubeGeometry(edge, 24, 0.032, 5), 0xff286a, 0, 0, 0, 1, 1, 1, 0, 0, true);
}

function horns() {
  const body = new Sculpture();
  for (const s of [-1, 1]) {
    blade(
      body,
      s,
      [
        [0.8, 0.46, 0.27],
        [1.22, 0.94, 0.31],
        [1.52, 1.38, 0.22],
        [1.58, 1.88, 0.1],
        [1.4, 2.42, 0],
      ],
      0.25,
    );
    body.gem(0xff9b70, s * 1.18, 0.9, 0.47, 0.38, 0.068, 0.16, -s * 0.65);
    body.gem(0xf52055, s * 0.98, 0.7, 0.53, 0.12, 0.35, 0.09, -s * 0.64, true);
  }
  return body.finish();
}

function pinions() {
  const body = new Sculpture();
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const y = 4.45 - i * 1.18,
        x = 6.8 - i * 0.29;
      blade(
        body,
        s,
        [
          [1.1, -1.75 - i * 0.25, 0.12],
          [2.65, -0.24 - i * 0.54, 1.06],
          [4.55 - i * 0.32, y - 1.35, 0.88],
          [x - 0.64, y - 0.72, 0.47],
          [x, y + 0.69, 0],
        ],
        -i * 0.16,
      );
      body.gem(0xff4486, s * (4.6 - i * 0.28), y - 1.08, 0.74 - i * 0.16, 0.12, 0.76, 0.12, -s * 1.05, true);
    }
  }
  const group = body.finish();
  group.position.set(0, 4.67, -1.47);
  return group;
}

// Two turbulent layers share an eclipse centre. The nearer layer closes over
// Selene for the transformation and opens again so her hands stay visible.
function miasma(front: boolean) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 }, strength: { value: 0 }, radius: { value: 0 } },
    vertexShader: `
      varying vec2 p;
      void main() {
        p = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 p;
      uniform float time, strength, radius;
      float hash(vec2 v) {
        vec3 q = fract(v.xyx * vec3(.1031,.1030,.0973));
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float noise(vec2 v) {
        vec2 a = floor(v), f = fract(v);
        f = f*f*(3.-2.*f);
        return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),
                   mix(hash(a+vec2(0,1)),hash(a+1.),f.x),f.y);
      }
      void main() {
        float d = length(p);
        if (d > .99) discard;
        float a = 2.8*d - time*.32;
        vec2 q = mat2(cos(a),sin(a),-sin(a),cos(a)) * p;
        float field = noise(q*5.-vec2(0.,time))*.55 + noise(q*11.+time*.6)*.31 + noise(q*25.)*.14;
        float r = d - radius + .52*(field-.5);
        float rim = exp(-35.*abs(r));
        vec3 color = mix(vec3(.021,.002,.049),vec3(.49,.021,.81),smoothstep(-.23,.02,r));
        color = mix(color,vec3(1.,.027,.25),smoothstep(.005,.11,r));
        color += rim * vec3(.88,.17,.23);
        float alpha = (1.-smoothstep(.02,.24,r))*(1.-smoothstep(.78,.98,d));
        gl_FragColor = vec4(color, strength * alpha);
      }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(19, 19), material);
  mesh.position.set(0, 4.95, front ? 1.87 : -2.84);
  mesh.renderOrder = front ? 3 : 0;
  return mesh;
}

export function rebirth(root: T.Group, head: T.Group, map: T.Texture) {
  const crown = horns(),
    wings = pinions();
  for (const part of [crown, wings]) {
    part.traverse((mesh) => {
      if (mesh instanceof T.Mesh) mesh.material.side = T.DoubleSide;
    });
  }
  head.add(crown);
  const haze = miasma(false),
    shroud = miasma(true);
  const eyes = [-1, 1].map((s) => glow(map, 0xff0044, 0.59, s * 0.32, -0.045, 0.75));
  head.add(...eyes);
  root.add(wings, haze, shroud);
  const tinted: T.MeshStandardMaterial[] = [];
  root.traverse((mesh) => {
    if (mesh instanceof T.Mesh && mesh.material instanceof T.MeshStandardMaterial) tinted.push(mesh.material);
  });
  const white = new T.Color(0xffffff),
    violet = new T.Color(0x9964dc);
  return (t: number, intro: number | undefined, reduced: boolean) => {
    const smooth = T.MathUtils.smoothstep;
    const at = intro ?? 6;
    const veil = smooth(at, 0.35, 2.45) * (1 - smooth(at, eruptionTime, 3.25));
    const change = smooth(at, 2.3, 2.72);
    const spread = smooth(at, 2.56, reduced ? 2.85 : 3.54);
    for (const mat of tinted) mat.color.copy(white).lerp(violet, change);
    crown.scale.setScalar(change);
    wings.scale.set(spread, spread * (1 + 0.045 * Math.sin(t * 2.6)), 1);
    wings.visible = spread > 0;
    crown.visible = change > 0;
    for (const eye of eyes) eye.material.opacity = change;
    for (const layer of [haze, shroud]) {
      const u = layer.material.uniforms;
      u.time.value = t * (layer === haze ? 0.72 : -1.28);
      u.radius.value = layer === haze ? 0.49 + 0.11 * spread : 0.57 * veil;
      u.strength.value = layer === haze ? 0.92 * smooth(at, 0.1, 2) : veil;
      layer.visible = u.strength.value > 0;
    }
    return { change, spread, veil };
  };
}
