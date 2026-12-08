// Stage 1 TankExplosion, adapted to the standalone Three.js bundle.
import { A as Group, M as IcosahedronGeometry, pt as OctahedronGeometry, nt as Mesh, rt as MeshBasicMaterial, wt as RingGeometry, Dt as ShaderMaterial } from './WorldLabels-D45QKlU7.js';
const bursts = [
    // X, height, Z, ignition time, maximum radius.
    [-3.4, 1.6, 1.0, 0, 1.55], [-2.2, 1.3, 1.8, 0.09, 1.7],
    [3.15, 1.6, 0.8, 0.23, 1.9], [3.9, 1.2, -0.3, 0.34, 1.65],
    [-1.1, 1.8, -0.8, 0.42, 2.1], [0, 2.2, 0.4, 0.54, 3.25],
    [1.6, 1.8, 1.2, 0.61, 2.5], [-1.9, 1.4, 0.9, 0.65, 2.2],
    [0.45, 2.65, -0.7, 0.73, 2.55],
];
// Sample noise in cloud space so the glowing pockets roll with the rising smoke.
function fireMaterial(seed) {
    return new ShaderMaterial({
        transparent: true, depthWrite: false,
        uniforms: { age: { value: 0 }, seed: { value: seed } },
        vertexShader: `
      varying vec3 cloudPos;
      varying vec3 normalView;
      varying vec3 sight;
      void main() {
        cloudPos = position;
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        normalView = normalMatrix * normal;
        sight = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }`,
        fragmentShader: `
      uniform float age, seed;
      varying vec3 cloudPos, normalView, sight;
      float hash(vec3 p) {
        p = fract(p * .3183099 + vec3(.11,.27,.39));
        p *= 17.;
        return fract(p.x*p.y*p.z*(p.x+p.y+p.z));
      }
      float noise3(vec3 p) {
        vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
        vec2 k=vec2(0.,1.);
        return mix(mix(mix(hash(i),hash(i+k.yxx),f.x),mix(hash(i+k.xyx),hash(i+k.yyx),f.x),f.y),
                   mix(mix(hash(i+k.xxy),hash(i+k.yxy),f.x),mix(hash(i+k.xyy),hash(i+k.yyy),f.x),f.y),f.z);
      }
      void main() {
        vec3 p=cloudPos*2.4 + vec3(seed, -age*.89, seed*.3);
        float cloud=.57*noise3(p)+.29*noise3(p*2.1)+.14*noise3(p*4.4);
        float facing=abs(dot(normalize(normalView),normalize(sight)));
        float heat=clamp(1.05 + (cloud-.5)*2.8 + .18*facing - age*.86,0.,1.);
        vec3 ash=mix(vec3(.032,.037,.047),vec3(.18,.16,.15),cloud*facing);
        vec3 color=mix(ash, vec3(.55,.065,.009),smoothstep(.16,.45,heat));
        color=mix(color,vec3(1.,.47,.045),smoothstep(.42,.73,heat));
        color=mix(color,vec3(1.,.96,.69),smoothstep(.72,.95,heat));
        float edge=smoothstep(.02,.45,facing+(cloud-.5)*.85);
        gl_FragColor=vec4(color,edge*(1.-smoothstep(.97,1.96,age)));
        #include <colorspace_fragment>
      }`,
    });
}
// Local to the tank so the blast scales in perspective with the battlefield.
export class TankExplosion {
    root = new Group();
    clouds;
    sparks;
    ring = new Mesh(new RingGeometry(0.89, 1, 48), new MeshBasicMaterial({ color: '#ffd48b', transparent: true, depthWrite: false }));
    constructor() {
        const geo = new IcosahedronGeometry(1, 3);
        const vertices = geo.getAttribute('position');
        for (let i = 0; i < vertices.count; i++) {
            const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
            const r = 1 + 0.13 * Math.sin(x * 7 + z * 4) * Math.cos(y * 8 - z * 3);
            vertices.setXYZ(i, x * r, y * r, z * r);
        }
        this.clouds = bursts.map((_, i) => new Mesh(geo, fireMaterial(i * 2.71)));
        const sparkGeo = new OctahedronGeometry(1);
        const glow = new MeshBasicMaterial({ color: '#ffbe54' });
        this.sparks = Array.from({ length: 26 }, () => new Mesh(sparkGeo, glow));
        this.ring.rotation.x = -Math.PI / 2;
        this.ring.position.y = 0.12;
        this.root.add(this.ring, ...this.clouds, ...this.sparks);
        this.root.visible = false;
    }
    update(time) {
        this.root.visible = true;
        for (const [i, cloud] of this.clouds.entries()) {
            const [x, y, z, ignition, radius] = bursts[i];
            const age = time - ignition;
            cloud.visible = age >= 0 && age < 1.96;
            if (!cloud.visible)
                continue;
            const growth = (1 - Math.exp(-age * 10)) * radius + 0.15;
            cloud.position.set(x * (1 + age * 0.22), y + age * 2.25, z + age * 0.28);
            cloud.scale.set(growth, growth * (0.87 + age * 0.11), growth);
            cloud.rotation.set(age * 0.36, i + age * 0.54, i * 0.65);
            cloud.material.uniforms.age.value = age;
        }
        for (const [i, spark] of this.sparks.entries()) {
            const age = time - 0.52 - (i % 4) * 0.04;
            const angle = i * 2.4, speed = 2.3 + (i % 5) * 1.1, lift = 3.5 + i % 7;
            const height = 2.1 + lift * age - 5.6 * age * age;
            spark.visible = age >= 0 && height > 0 && age < 1.55;
            if (!spark.visible)
                continue;
            spark.position.set(Math.cos(angle) * speed * age, height, Math.sin(angle) * speed * age);
            spark.rotation.set(age * 4 + i, angle, age * 3);
            spark.scale.set(0.055, 0.18 + (i % 3) * 0.07, 0.07);
        }
        const wave = (time - 0.54) / 0.76;
        this.ring.visible = wave >= 0 && wave < 1;
        if (this.ring.visible) {
            this.ring.scale.setScalar(0.8 + 7.3 * wave);
            this.ring.material.opacity = 0.8 * (1 - wave);
        }
    }
}
