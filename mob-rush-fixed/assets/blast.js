const bursts = [
  // X, height, Z, ignition time, maximum radius.
  [-3.4, 1.6, 1.0, 0, 1.55],
  [-2.2, 1.3, 1.8, 0.09, 1.7],
  [3.15, 1.6, 0.8, 0.23, 1.9],
  [3.9, 1.2, -0.3, 0.34, 1.65],
  [-1.1, 1.8, -0.8, 0.42, 2.1],
  [0, 2.2, 0.4, 0.54, 3.25],
  [1.6, 1.8, 1.2, 0.61, 2.5],
  [-1.9, 1.4, 0.9, 0.65, 2.2],
  [0.45, 2.65, -0.7, 0.73, 2.55],
];
// Sample noise in cloud space so the glowing pockets roll with the rising smoke.
function fireMaterial(T, seed, ice) {
  return new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { frozen: { value: ice ? 1 : 0 }, age: { value: 0 }, seed: { value: seed } },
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
      uniform float age, seed, frozen;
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
        vec3 p=cloudPos*2.85 + vec3(seed, -age*1.6, seed*.3);
        p += .58 * sin(p.zxy*1.7 + age*2.9) * (1.-exp(-age*2.));
        float cloud=.57*noise3(p)+.29*noise3(p*2.1)+.10*noise3(p*4.4)+.04*noise3(p*8.4);
        float facing=abs(dot(normalize(normalView),normalize(sight)));
        float heat=clamp(1.04 + (cloud-.5)*2.92 + .13*facing - age*1.18,0.,1.);
        vec3 ash=mix(vec3(.032,.037,.047),vec3(.18,.16,.15),cloud*facing);
        vec3 color=mix(ash, vec3(.55,.065,.009),smoothstep(.16,.45,heat));
        color=mix(color,vec3(1.,.47,.045),smoothstep(.42,.73,heat));
        color=mix(color,vec3(1.,.96,.69),smoothstep(.72,.95,heat));
        vec3 mist=mix(vec3(.064,.177,.39),vec3(.76,.94,1.),cloud*facing);
        vec3 frost=mix(mist,vec3(.035,.64,1.),smoothstep(.17,.59,heat));
        frost=mix(frost,vec3(.87,.98,1.),smoothstep(.69,.99,heat));
        color=mix(color,frost,frozen);
        float edge=smoothstep(.04,.61,facing+(cloud-.5)*1.5);
        gl_FragColor=vec4(color,edge*(1.-smoothstep(.71,1.96,age)));
        #include <colorspace_fragment>
      }`,
  });
}

// Additive light is confined to the impact site. The pressure wave is a
// ground-space annulus, so it foreshortens with the camera on all three maps.
function radiance(T, ice, ground) {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: 2,
    side: 2,
    uniforms: { strength: { value: 0 }, cold: { value: ice ? 1 : 0 } },
    vertexShader: ground
      ? 'varying vec2 p; void main(){p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
      : 'varying vec2 p; void main(){p=position.xy; vec4 v=modelViewMatrix[3]; v.xy+=p*length(modelViewMatrix[0].xyz); gl_Position=projectionMatrix*v;}',
    fragmentShader: `
      varying vec2 p;
      uniform float strength, cold;
      void main(){
        float r=length(p);
        float angle=atan(p.y,p.x);
        float rays=pow(abs(cos(17.*angle + sin(7.*angle))),6.);
        float ripple=r+.009*sin(24.*angle)+.004*sin(39.*angle);
        float glow=${
          ground
            ? 'exp(-abs(ripple-.84)*32.) + .31*exp(-abs(ripple-.81)*9.)'
            : '1.36*exp(-5.7*r) + .4*rays*exp(-4.*r) + .23*exp(-58.*abs(p.y))*(1.-r)'
        };
        vec3 tint=mix(vec3(1.,.36,.052),vec3(.12,.76,1.),cold);
        vec3 color=mix(tint,vec3(1.),exp(-4.*r));
        gl_FragColor=vec4(color,max(0.,glow)*strength*(1.-smoothstep(.88,1.,r)));
        #include <colorspace_fragment>
      }`,
  });
  const halo = new T.Mesh(new T.PlaneGeometry(2, 2), material);
  if (ground) halo.rotation.x = -Math.PI / 2;
  halo.renderOrder = 4;
  return halo;
}

export function createBlast(T, ice = false) {
  const root = new T.Group(),
    dummy = new T.Group();
  const geo = new T.IcosahedronGeometry(1, 3),
    vertices = geo.attributes.position;
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      y = vertices.getY(i),
      z = vertices.getZ(i);
    const r = 1 + 0.19 * Math.sin(x * 7 + z * 4) * Math.cos(y * 8 - z * 3);
    vertices.setXYZ(i, x * r, y * r, z * r);
  }
  const clouds = bursts.map((_, i) => new T.Mesh(geo, fireMaterial(T, i * 2.71, ice)));
  const flash = radiance(T, ice, false),
    wave = radiance(T, ice, true);
  const chunks = new T.InstancedMesh(new T.OctahedronGeometry(1), new T.MeshBasicMaterial(), 144);
  chunks.frustumCulled = false;
  root.add(...clouds, wave, flash, chunks);
  root.visible = false;
  const tint = new T.Color();
  const peak = ice ? 0.27 : 0.54;
  function update(time, reduced = false) {
    root.visible = time >= 0 && time < (ice ? 1.8 : 2.7);
    if (!root.visible) return;
    const power = reduced ? 0.68 : 1;
    const y0 = ice ? 4.3 : 2.3;
    for (const [i, cloud] of clouds.entries()) {
      const [x, y, z, at, radius] = bursts[i];
      const age = time - at * (ice ? 0.5 : 1);
      cloud.visible = age >= 0 && age < 1.96 && (!reduced || i % 2 === 1);
      if (!cloud.visible) continue;
      const size = (0.13 + radius * (1 - Math.exp(-age * 12)) * (1 + 0.19 * age)) * power;
      cloud.position.set(x * (0.78 + age * 0.36), y + y0 - 2.3 + age * 2.75, z + age * 0.58);
      cloud.rotation.set(age * 0.41, i + age * 0.61, i * 0.65);
      cloud.scale.set(size, size * (0.88 + 0.36 * age), size);
      cloud.material.uniforms.age.value = age * (ice ? 1.43 : 1);
    }

    const elapsed = time - peak;
    flash.visible = !reduced && time < peak + 0.79;
    flash.position.set(0, y0, 2.4);
    flash.scale.setScalar(8 + Math.max(0, elapsed) * 9);
    flash.material.uniforms.strength.value =
      (ice ? 0.76 : 1.24) * Math.exp(-time * 8) +
      (elapsed >= 0 ? (ice ? 1.44 : 2.9) * Math.exp(-elapsed * 5.8) : 0);
    const progress = elapsed / 0.87;
    wave.visible = progress >= 0 && progress < 1;
    wave.position.y = 0.13;
    wave.scale.setScalar(0.9 + 12 * power * (1 - Math.exp(-progress * 3.4)));
    wave.material.uniforms.strength.value = (reduced ? 0.4 : 1.22) * (1 - progress) ** 2;

    chunks.count = 0;
    for (let i = 0; i < (reduced ? 24 : 144); i++) {
      const hot = i % 4 !== 0,
        angle = i * 2.39996;
      const t = time - (i % 5 === 0 ? 0 : peak) - (i % 11) * 0.012;
      const life = hot ? 0.68 + (i % 9) * 0.081 : 1.89;
      if (t < 0 || t >= life) continue;
      const speed = (hot ? 10 + (i % 13) : 4 + (i % 8)) * power;
      const lift = (3 + ((i * 7) % 15)) * power;
      const drag = hot ? 1.9 : 0.86;
      const distance = (speed * (1 - Math.exp(-drag * t))) / drag;
      const gravity = 14;
      const impact = (lift + Math.sqrt(lift * lift + 4 * gravity * y0)) / (2 * gravity);
      const bounce = t - impact;
      let height = y0 + lift * t - gravity * t * t;
      if (bounce > 0) {
        if (hot) continue;
        height = Math.max(0.07, (2 * gravity * impact - lift) * 0.34 * bounce - gravity * bounce * bounce);
      }
      const scale = Math.min(1, (life - t) * 4);
      dummy.position.set(Math.cos(angle) * distance, height, Math.sin(angle) * distance);
      if (hot) {
        const v = speed * Math.exp(-drag * t);
        const rise = lift - 2 * gravity * t;
        dummy.rotation.set(0, -angle, Math.atan2(rise, v), 'YXZ');
        dummy.scale.set((0.07 + 0.031 * Math.hypot(v, rise)) * scale, 0.046, 0.047);
        tint.setHex(ice ? 0xe4ffff : 0xffee92).lerp(ice ? cold : ember, t / life);
      } else {
        const r = scale * (0.085 + (i % 7) * 0.033);
        dummy.rotation.set(t * 7 + i, angle, t * 5);
        dummy.scale.set(r, r * (ice ? 3.2 : 1.67), r * 0.68);
        tint.setHex(ice ? (i % 3 ? 0x42cfff : 0xe5fcff) : i % 3 ? 0x422c2e : 0xb76a37);
      }
      dummy.updateMatrix();
      chunks.setColorAt(chunks.count, tint);
      chunks.setMatrixAt(chunks.count++, dummy.matrix);
    }
    chunks.instanceMatrix.needsUpdate = true;
    if (chunks.instanceColor) chunks.instanceColor.needsUpdate = true;
  }
  const ember = new T.Color(0xff3a09),
    cold = new T.Color(0x1475ec);
  return { root, update };
}
