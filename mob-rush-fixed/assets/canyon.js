// Static terrain and route markers share the supplied Three.js runtime.
import {
  gt as PlaneGeometry, ot as StandardMaterial, nt as Mesh, rt as BasicMaterial,
  Dt as ShaderMaterial, y as CylinderGeometry, r as mergeGeometries,
  d as Float32BufferAttribute, g as Color
} from './WorldLabels-D45QKlU7.js';

export function canyonFloor() {
  const floor = new Mesh(new PlaneGeometry(1000, 1200), new ShaderMaterial({
    uniforms: { haze: {value: new Color(0xe2b29e)} },
    vertexShader: `
      varying vec3 worldPoint;
      varying float depth;
      void main() {
        worldPoint = (modelMatrix * vec4(position, 1.)).xyz;
        vec4 view = viewMatrix * vec4(worldPoint, 1.);
        depth = -view.z;
        gl_Position = projectionMatrix * view;
      }`,
    fragmentShader: `
      varying vec3 worldPoint;
      varying float depth;
      uniform vec3 haze;
      void main() {
        vec2 p = worldPoint.xz;
        float wind = p.x * .47 + p.y * .19 + 2.8 * sin(p.y * .061) + sin(p.x * .22);
        float ridge = pow(.5 + .5 * cos(wind), 7.);
        float drift = .5 + .5 * sin(p.x * .08 - p.y * .029 + sin(p.y * .056));
        float ripple = sin(wind * 6.) * (1. - smoothstep(.15, 1.4, fwidth(wind) * 6.));
        vec3 sand = mix(vec3(.42,.199,.114), vec3(.79,.438,.208), drift * .64 + .18);
        sand += vec3(.051,.033,.014) * ridge + ripple * .008;
        float fog = 1. - exp(-.000043 * depth * depth);
        gl_FragColor = vec4(mix(sand, haze, clamp(fog, 0., 1.)), 1.);
        #include <colorspace_fragment>
      }`
  }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, -.49, -180);
  return floor;
}

export function canyonLandmarks(scene, random, rockPoses) {
  const stone = [];
  const color = new Color();
  function tint(geometry, hex) {
    color.setHex(hex);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i);
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    return geometry;
  }
  // Thin caprock over leaning spires breaks up the broad, horizontal mesa skyline.
  for (let i = 0; i < 52; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (21 + random() * 43), z = -485 + random() * 590;
    const h = 5 + random() ** 2 * 20, radius = 1.1 + random() * 2.4;
    const lean = side * (.025 + random() * .075);
    const stem = new CylinderGeometry(radius * .5, radius, h, 6).toNonIndexed();
    stem.rotateZ(lean);
    stem.translate(x, h * .5 - .5, z);
    stone.push(tint(stem, i % 3 ? 0xad685f : 0xbb7058));
    const crown = new CylinderGeometry(radius * .81, radius * .97, h * .1, 6).toNonIndexed();
    crown.rotateZ(lean);
    crown.translate(x - Math.sin(lean) * h * .5, h - .55, z);
    stone.push(tint(crown, 0xedac80));
  }
  // Paired, sun-bleached survey pennants provide a scale reference on the return flight.
  for (let z = -410; z < 60; z += 32) {
    for (const side of [-1, 1]) {
      const x = side * 7.5;
      const post = new CylinderGeometry(.07, .11, 3, 5).toNonIndexed();
      post.translate(x, 1, z);
      stone.push(tint(post, 0x604953));
      const flag = new PlaneGeometry(1.35, .65, 3, 1).toNonIndexed();
      const verts = flag.attributes.position;
      for (let v = 0; v < verts.count; v++) {
        const u = (verts.getX(v) + .675) / 1.35;
        verts.setXYZ(v, x + side * u * 1.35, 2.14 + verts.getY(v) * (1 - u * .85) - u * .24,
          z + Math.sin(u * 5) * .23);
      }
      flag.computeVertexNormals();
      stone.push(tint(flag, side < 0 ? 0x388b8a : 0xda764f));
    }
  }
  const landmarks = new Mesh(mergeGeometries(stone), new StandardMaterial({
    vertexColors: true, flatShading: true, side: 2
  }));
  scene.add(landmarks);
  const shadows = [];
  for (const [x, , z, size] of rockPoses) {
    const patch = new CylinderGeometry(1, 1, .008, 8);
    patch.scale(size * 1.3, 1, size * .78);
    patch.rotateY(-.55);
    patch.translate(x + size * .48, -.477, z + size * .25);
    shadows.push(patch);
  }
  scene.add(new Mesh(mergeGeometries(shadows), new BasicMaterial({
    color: 0x724d54, transparent: true, opacity: .23, depthWrite: false
  })));
}

export function weatherRoad(tiles) {
  const material = tiles.material.clone();
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 roadXZ;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nroadXZ = (instanceMatrix * vec4(position, 1.0)).xz;'
    );
    shader.fragmentShader = 'varying vec2 roadXZ;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float edge = abs(roadXZ.x);
       float crust = smoothstep(3.9, 5.88, edge + .18 * sin(roadXZ.y * .65));
       float track = edge - 2.25 - .07 * sin(roadXZ.y * .11);
       float wear = exp(-2.4 * track * track);
       float grain = .5 + .5 * sin(roadXZ.y * 1.17 + 2.4 * sin(roadXZ.x * 3.2));
       diffuseColor.rgb *= mix(vec3(.77,.79,.86), vec3(.94,.90,.86), wear);
       diffuseColor.rgb += crust * vec3(.105,.048,.012) * (.65 + .35 * grain);`
    );
  };
  tiles.material = material;
}

export function defenseStripe(breachZ) {
  const mesh = new Mesh(new PlaneGeometry(11.72, .25), new ShaderMaterial({
    uniforms: { ink: { value: new Color(0xffd18b) } },
    vertexShader: `
      varying vec2 at;
      void main() {
        at = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec2 at;
      uniform vec3 ink;
      void main() {
        float mark = smoothstep(.39, .47, fract(at.x * 24. + at.y * .36));
        gl_FragColor = vec4(mix(vec3(.11,.094,.09), ink, mark), .88);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false
  }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, .043, breachZ);
  return mesh;
}

// Hatch danger in world units so wide and narrow attacks have the same readable spacing.
export function hatchDanger(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 lanePoint;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nlanePoint = (modelMatrix * vec4(position, 1.)).xz;'
    );
    shader.fragmentShader = 'varying vec2 lanePoint;\n' + shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float hatch = .5 + .5 * cos(4.1 * (lanePoint.x + lanePoint.y * .55));
       float stripe = smoothstep(.79, .96, hatch);
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.,.67,.28), stripe * .55);
       diffuseColor.a *= .68 + .32 * stripe;`
    );
  };
}
