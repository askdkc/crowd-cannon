// Existing Three.js renderer and supplied GLB assets.
import { $ as e, A as t, At as n, B as r, Bt as i, C as a, Ct as o, Dt as s, E as c, Et as l, F as u, Ft as d, G as f, H as p, Ht as m, I as h, It as g, J as ee, K as te, L as ne, Lt as re, M as ie, Mt as ae, N as oe, Nt as se, Ot as ce, P as le, Pt as ue, Q as de, R as fe, Rt as pe, S as me, St as he, Tt as _, U as ge, Vt as v, W as _e, X as ve, Y as y, Z as b, _ as ye, _t as be, a as xe, at as x, bt as Se, c as Ce, ct as we, d as Te, dt as Ee, et as De, f as Oe, ft as ke, g as S, gt as Ae, h as je, ht as Me, i as Ne, j as Pe, jt as Fe, k as Ie, kt as Le, l as Re, lt as ze, m as Be, mt as Ve, n as He, nt as C, o as Ue, ot as w, p as We, pt as Ge, q as Ke, r as qe, rt as T, s as Je, st as Ye, t as Xe, tt as Ze, ut as Qe, v as $e, vt as et, wt as tt, x as nt, xt as rt, y as it, yt as at, z as ot } from "./WorldLabels-D45QKlU7.js";
import { canyonFloor, canyonLandmarks, weatherRoad, defenseStripe, hatchDanger } from "./canyon.js";
import { desertPilot, dressEnemy, infantry } from "./desert-characters.js";
import { BossCelebration } from "./boss-celebration.js";
import { E, ct, RULES } from "./stage2-simulation.js";

// Rendering reads the same locked attack geometry as the simulation. No VFX clock.
function attackGroundLayout(sim) {
  const intro = sim.phase === "intro" && sim.time >= 8.8;
  const attack = sim.phase === "battle" ? sim.attack : null;
  if (!intro && !attack) return null;
  const config = E[sim.index];
  const warn = attack?.warn ?? (intro ? 2 : config.warn);
  const hold = attack?.hold ?? config.hold;
  const age = attack?.age ?? sim.time - 8.8;
  if (!intro && age >= warn + hold - 1e-8) return null;
  const range = (minX, maxX) => ({
    minX: Math.max(-6, minX), maxX: Math.min(6, maxX),
    get width() { return Math.max(0, this.maxX - this.minX); },
    get x() { return (this.minX + this.maxX) / 2; }
  });
  let danger, safe = null;
  if (intro) danger = [range(-6, 6)];
  else if (attack.kind === "split") {
    const half = attack.safeHalfWidth ?? 1.6;
    safe = range(attack.safeX - half, attack.safeX + half);
    danger = [range(-6, safe.minX), range(safe.maxX, 6)].filter(band => band.width > 0);
  } else {
    const half = attack.band ?? config.band;
    danger = [range(attack.x - half, attack.x + half)];
  }
  const nearZ = sim.z + .65;
  const farZ = Math.min(nearZ - 1, sim.anchor + (attack?.originZ ?? sim.boss?.z ?? -30));
  return {
    danger, safe, farZ, nearZ, z: (farZ + nearZ) / 2, depth: nearZ - farZ,
    active: !intro && age + 1e-8 >= warn, progress: Math.min(1, Math.max(0, age / warn)),
    age, warn, hold, color: intro ? 0xff6728 : attack.color ?? config.color
  };
}

// Supplied miniboss GLBs are rigid meshes, not articulated proxy skeletons.
function rigidBossPose(attack, reduced = false) {
  if (!attack) return { pitch: 0, roll: 0, lift: 0, scaleY: 1, glow: 0 };
  const warn = attack.warn, hold = attack.hold, age = attack.age;
  const strength = reduced ? .65 : 1;
  let pitch, scaleY, lift = 0, glow;
  if (age < warn) {
    const u = Math.max(0, age / warn);
    const load = Math.min(1, u / .72);
    const release = Math.max(0, (u - .72) / .28);
    pitch = .12 * load - .37 * release;
    scaleY = 1 - .075 * load;
    glow = .08 + .18 * u;
  } else if (age < warn + hold) {
    const u = Math.min(1, (age - warn) / hold);
    pitch = -.25 + .10 * u;
    scaleY = .925 + .04 * u;
    lift = reduced ? 0 : .10 * Math.sin(Math.PI * u);
    glow = .38;
  } else {
    const u = Math.min(1, (age - warn - hold) / .35);
    pitch = -.15 * (1 - u);
    scaleY = .965 + .035 * u;
    glow = .15 * (1 - u);
  }
  return { pitch: pitch * strength, roll: 0, lift, scaleY: 1 + (scaleY - 1) * strength, glow };
}

function skeletonPoseFrame(sim, menu = false, durations = {}, victoryTail = 0) {
  const duration = name => durations[name] ?? ({ idle: 1.4, windup: .8, slam: .57, recover: .7, death: 1.2 })[name];
  let clip = "idle", time = sim.elapsed % duration("idle");
  if (menu) return { clip, time };
  const defeated = sim.defeatedBosses?.[3];
  if (defeated) return { clip: "death", time: Math.min(duration("death"), Math.max(0, sim.elapsed - defeated.at + (sim.phase === "won" ? victoryTail : 0))) };
  if (sim.phase === "intro" && sim.time >= 8.8) {
    clip = sim.time >= 10.58 ? "slam" : "windup";
    time = clip === "slam" ? sim.time - 10.58 : (sim.time - 8.8) * duration("windup") / 1.78;
  } else if (sim.phase === "flight" && sim.time < 1.05) {
    clip = sim.time < .35 ? "slam" : "recover";
    time = sim.time < .35 ? sim.time + .22 : sim.time - .35;
  } else if (sim.attack && sim.index === 3 && sim.phase === "battle") {
    const { age, warn, hold } = sim.attack;
    // The supplied slam clip contacts at 0.22 sec. Its contact equals damage start.
    const releaseAt = Math.max(0, warn - .22);
    if (age < releaseAt) {
      clip = "windup"; time = age * duration("windup") / releaseAt;
    } else if (age < warn + hold) {
      clip = "slam"; time = age - releaseAt;
    } else {
      clip = "recover"; time = (age - warn - hold) * duration("recover") / .35;
    }
  }
  return { clip, time: Math.max(0, Math.min(duration(clip), time)) };
}

function _n(e, t) {
  let n = new ke(),
    r = new S(),
    i = 905131,
    a = () => (i = Math.imul(1664525, i) + 0x3c6ef35f >>> 0, i / 4294967296);
  function o(r, i) {
    let a = t.mesh(r),
      o = new u(a.geometry, a.material, i.length);
    return i.forEach(([e, t, r, i, a], s) => {
      n.position.set(e, t, r), n.scale.setScalar(i ?? 1), n.rotation.set(0, a ?? 0, 0), n.updateMatrix(), o.setMatrixAt(s, n.matrix);
    }), e.add(o), o;
  }
  let c = [],
    l = [],
    d = [];
  for (let e = -450; e <= 90; e += 10) c.push([0, 0, e]);
  for (let e = -450; e <= 90; e += 4.13) for (let t of [-1, 1]) l.push([t * 6.13, 0, e]);
  for (let e = 0; e < 260; e++) d.push([(e % 2 ? 1 : -1) * (9 + a() * 55), -.55, -455 + a() * 550, .36 + a() * 2, a() * 6]);
  weatherRoad(o(`road_tile`, c));
  o(`fence_tile`, l);
  o(`desert_rock`, d);
  e.add(canyonFloor());
  let p = [];
  for (let e = 0; e < 158; e++) {
    let t = e % 3 == 0,
      n = (t ? 2.5 : 7) + a() * (t ? 4 : 12),
      i = n * (.45 + a() * .85),
      o = (e % 2 ? 1 : -1) * (t ? 17 + a() * 15 : 47 + a() * 100),
      s = -510 + a() * 690,
      c = [[1, .78, .4, 0xad6960], [.79, .72, .15, 0x875267], [.75, .66, .23, 0xc27d64], [.67, .51, .22, 0xe5a17a]],
      l = -.6,
      u = a() * 3;
    for (let [e, t, a, d] of c) {
      let c = new it(n * t, n * e, i * a, 7, 1).toNonIndexed();
      c.rotateY(u), c.scale(1, 1, .81), c.translate(o, l + i * a / 2, s), r.setHex(d);
      let f = new Float32Array(c.attributes.position.count * 3);
      for (let e = 0; e < f.length; e += 3) r.toArray(f, e);
      c.setAttribute(`color`, new Te(f, 3)), p.push(c), l += i * a;
    }
  }
  e.add(new C(qe(p), new w({
    vertexColors: !0,
    flatShading: !0
  })));
  let m = new u(new Be(1, 5), new T({
    color: 0xd29c74
  }), 1300);
  for (let e = 0; e < m.count; e++) {
    n.position.set((e % 2 ? 1 : -1) * (6.8 + a() * 45), -.47, a() * 560 - 460), n.rotation.set(-Math.PI / 2, 0, a() * 6);
    let t = .05 + a() * .42;
    n.scale.set(t * 2, t, .8), n.updateMatrix(), m.setMatrixAt(e, n.matrix);
  }
  e.add(m);
  canyonLandmarks(e, a, d);
  let h = new C(new se(650, 24, 12), new s({
    side: 1,
    depthWrite: !1,
    vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 dir;void main(){vec3 d=normalize(dir);float h=smoothstep(-.04,.46,d.y);vec3 c=mix(vec3(.76,.47,.37),vec3(.11,.36,.48),h);float sun=dot(d,normalize(vec3(-.42,.30,-1.)));c+=vec3(.7,.45,.15)*pow(max(sun,0.),48.)+vec3(.62,.43,.22)*smoothstep(.998,.9986,sun);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`
  }));
  return e.add(h), h;
}
var vn = class {
    canvas;
    models;
    gl;
    scene = new l();
    celebration = new BossCelebration(this.scene);
    camera = new Me(41, 1, .12, 800);
    sky;
    carrier = new t();
    guns = [];
    landmarks = [];
    bossVisuals = [];
    bossRest = [];
    bossMaterials = [];
    brutePreview;
    secondBrute;
    sparks = [];
    footShadows = [];
    mixer;
    actions = new Map();
    skullMaterials = [];
    lastClip = ``;
    signs = new Map();
    landingTargets = ct();
    targetList = null;
    pool = new Map();
    counts = new Map();
    dummy = new ke();
    band;
    rim;
    dangerBands = [];
    safeBand;
    safeLabel;
    packetVisuals = [];
    enemyVisuals = [];
    victoryTail = 0;
    spells = [];
    rings = [];
    ringCursor = 0;
    shadow;
    marchBanner;
    quality = !0;
    lastW = 0;
    lastH = 0;
    constructor(e, n, rendererFactory = options => new xe(options)) {
      this.canvas = e, this.models = n, this.gl = rendererFactory({
        canvas: e,
        antialias: !0,
        powerPreference: `high-performance`,
        preserveDrawingBuffer: !1
      }), this.scene.fog = new Ie(0xe2b29e, .00655), this.scene.add(new Pe(0xfff1e1, 0x787c99, 1.64));
      let r = new nt(0xffdbb3, 2.25);
      r.position.set(-22, 17, 8), this.scene.add(r), this.sky = _n(this.scene, n), this.scene.add(this.carrier);
      this.defenseStripe = defenseStripe(RULES.breachZ);
      this.scene.add(this.defenseStripe);
      for (let e of [`single`, `triple`, `nine`, `pirate`]) {
        let t = n.object(`cannon_` + e);
        this.carrier.add(t), this.guns.push(t);
      }
      this.carrier.add(desertPilot());
      for (const spec of E) {
        const root = new t(), visual = dressEnemy(n.object(spec.model), spec.model), materials = [];
        root.scale.setScalar(spec.scale);
        root.rotation.y = Math.PI;
        root.position.z = spec.anchor + spec.local;
        root.add(visual);
        this.scene.add(root);
        this.landmarks.push(root);
        this.bossVisuals.push(visual);
        this.bossRest.push({ position: visual.position.clone(), scale: visual.scale.clone(), quaternion: visual.quaternion.clone() });
        if (spec.model !== "boss_skeleton") visual.traverse(part => {
          if (!part.isMesh) return;
          const cloneMaterial = material => {
            const cloned = material.clone();
            if (cloned.emissive) materials.push({
              material: cloned, emissive: cloned.emissive.clone(), intensity: cloned.emissiveIntensity ?? 0
            });
            return cloned;
          };
          part.material = Array.isArray(part.material) ? part.material.map(cloneMaterial) : cloneMaterial(part.material);
        });
        this.bossMaterials.push(materials);
      }
      let i = this.landmarks[3],
        o = i.getObjectByName(`WeaponAnchor`);
      if (!o) throw Error(`Missing skeleton weapon anchor`);
      let s = n.object(`boss_cleaver_flame`);
      s.rotation.z = -.29, o.add(s), this.mixer = new Je(i);
      for (let e of n.clips(`boss_skeleton`)) {
        let t = this.mixer.clipAction(e);
        t.clampWhenFinished = !0, t.setLoop(de, 1), this.actions.set(e.name, t);
      }
      i.traverse(e => {
        e instanceof C && e.material instanceof w && (e.material = e.material.clone(), this.skullMaterials.push(e.material));
      }), this.brutePreview = dressEnemy(n.object("enemy_brute"), "enemy_brute"), this.brutePreview.rotation.y = Math.PI, this.brutePreview.position.z = -41, this.brutePreview.scale.setScalar(1.65), this.scene.add(this.brutePreview), this.secondBrute = this.brutePreview.clone(), this.secondBrute.position.set(2, 0, -54), this.scene.add(this.secondBrute);
      for (let [e, t] of [[this.brutePreview, `500`], [this.secondBrute, `3000`]]) {
        let n = new d(new g({
          map: Xe(t),
          depthWrite: !1
        }));
        n.scale.set(3, 1.5, 1), n.position.y = 4, e.add(n);
      }
      let c = new Be(1, 24),
        l = new T({
          color: 6700082,
          transparent: !0,
          opacity: .25,
          depthWrite: !1
        });
      for (let e of E) {
        let t = new C(c, l);
        t.rotation.x = -Math.PI / 2, t.scale.set(e.width * .51, e.width * .28, 1), t.position.set(0, .036, e.anchor + e.local), this.scene.add(t), this.footShadows.push(t);
      }
      let p = document.createElement(`canvas`);
      p.width = p.height = 128;
      let m = p.getContext(`2d`);
      m.fillStyle = `white`, m.beginPath();
      for (let e = 0; e < 16; e++) {
        let t = e * Math.PI / 8,
          n = e % 2 ? 15 : e % 4 ? 43 : 62;
        m.lineTo(64 + n * Math.cos(t), 64 + n * Math.sin(t));
      }
      m.closePath(), m.fill();
      let h = new We(p);
      for (let e = 0; e < 8; e++) {
        let e = new d(new g({
          map: h,
          transparent: !0,
          depthWrite: !1
        }));
        e.visible = !1, this.scene.add(e), this.sparks.push({
          sprite: e,
          age: 1,
          size: 1
        });
      }
      for (let [e, t] of [[`mob_red_lod`, 3600], [`mob_blue_lod`, 1200], [`projectile_gold`, 1200], [`mob_blue`, 48], [`mob_red`, 32]]) {
        let r = e.startsWith("mob_red") ? infantry(e === "mob_red_lod") : n.mesh(e),
          i = new u(r.geometry, r.material, t);
        i.frustumCulled = !1, i.instanceMatrix.setUsage(me), this.scene.add(i), this.pool.set(e, i);
      }
      this.band = new C(new Ae(1, 1), new T({
        color: 0xff492a,
        transparent: !0,
        opacity: .36,
        depthWrite: !1,
        side: 2
      })), this.band.rotation.x = -Math.PI / 2, this.scene.add(this.band), this.rim = new f(new a(this.band.geometry), new ge({
        color: 0xfff8b4
      })), this.band.add(this.rim);
      this.band.renderOrder = 5;
      const extraBand = this.band.clone();
      extraBand.material = this.band.material.clone();
      this.scene.add(extraBand);
      this.dangerBands = [this.band, extraBand];
      this.safeBand = this.band.clone();
      this.safeBand.material = this.band.material.clone();
      this.safeBand.material.color.setHex(0x21f3aa);
      for (const band of this.dangerBands) hatchDanger(band.material);
      this.safeBand.renderOrder = 5;
      this.scene.add(this.safeBand);
      this.safeLabel = new d(new g({ map: Xe("SAFE"), depthWrite: false, depthTest: false }));
      this.safeLabel.scale.set(2.8, 1.1, 1);
      this.safeLabel.renderOrder = 8;
      this.scene.add(this.safeLabel);
      let ee = [new Ge(1), new ie(1), new $e(1, 2, 5), new $e(1, 2, 5)];
      for (let [e, t] of ee.entries()) {
        let n = new w({
            color: [0xb5ffff, 0xffb03c, 0xe67736, 0xffb03c][e],
            emissive: [2145504, 0xff4c11, 0x9a381d, 0xff4c11][e],
            emissiveIntensity: .9,
            flatShading: !0
          }),
          r = Array.from({
            length: [8, 12, 12, 12][e]
          }, () => {
            let e = new C(t, n);
            return e.visible = !1, this.scene.add(e), e;
          });
        this.spells.push(r);
      }
      this.shadow = new C(new Be(1, 26), new T({
        color: 5124647,
        transparent: !0,
        opacity: .32,
        depthWrite: !1
      })), this.shadow.rotation.x = -Math.PI / 2, this.scene.add(this.shadow);
      for (let e = 0; e < 48; e++) {
        let e = new C(new tt(.78, 1, 24), new T({
          transparent: !0,
          depthWrite: !1,
          side: 2
        }));
        e.rotation.x = -Math.PI / 2, e.visible = !1, this.scene.add(e), this.rings.push({
          mesh: e,
          age: 1,
          size: 1
        });
      }
      this.marchBanner = new t(), this.scene.add(this.marchBanner);
      for (let e = 0; e < 3; e++) {
        let t = new ce();
        t.moveTo(-1, .2), t.lineTo(0, 1), t.lineTo(1, .2), t.lineTo(1, -.2), t.lineTo(0, .5), t.lineTo(-1, -.2), t.closePath();
        let n = new C(new Le(t), new T({
          color: 0xffed87
        }));
        n.rotation.x = -Math.PI / 2, n.position.z = -e * 2, this.marchBanner.add(n);
      }
    }
    setQuality(e) {
      this.quality = e, this.lastW = 0;
    }
    clearEffects() {
      this.celebration.clear();
      for (let e of this.rings) e.age = 1, e.mesh.visible = !1;
      for (let e of this.sparks) e.age = 1;
      this.lastClip = ``;
      this.victoryTail = 0;
    }
    effect(e, t) {
      if (e.cue === "bossDefeat") {
        this.celebration.launch(e.x, e.z, t.z);
        return;
      }
      if (e.cue === `shot` || e.cue === `victory`) return;
      let n = this.rings[this.ringCursor++ % this.rings.length];
      n.age = 0, n.size = e.cue === `impact` ? 6 : e.cue === `upgrade` ? 2.7 : e.cue === `gate` ? .85 : .55;
      let r = t.phase === `flight` && e.cue === `impact` ? t.y : 0;
      if (n.mesh.position.set(e.x, r + (e.cue === `impact` ? 1 : .22), e.z), e.cue === `impact` || e.cue === `upgrade`) {
        let t = this.sparks[this.ringCursor % this.sparks.length];
        t.age = 0, t.size = e.cue === `upgrade` ? 2.5 : 6, t.sprite.position.set(e.x, r + 1.7, e.z), t.sprite.material.color.setHex(e.color);
      }
      n.mesh.material.color.setHex(e.color);
      if (e.cue === "impact" && t.phase === "flight" && t.time < 1e-8) {
        // Same scripted contact as the cleaver: show the impulse reaching the cannon.
        // This is cosmetic; it never changes flight start, trajectory, or collision.
        const contact = this.rings[this.ringCursor++ % this.rings.length];
        contact.age = 0; contact.size = 3.2;
        contact.mesh.position.set(t.x, .22, t.z);
        contact.mesh.material.color.setHex(e.color);
        const flash = this.sparks[this.ringCursor % this.sparks.length];
        flash.age = 0; flash.size = 3.2;
        flash.sprite.position.set(t.x, t.y + 1.2, t.z);
        flash.sprite.material.color.setHex(e.color);
      }
    }
    resize() {
      let e = this.canvas.clientWidth,
        t = this.canvas.clientHeight;
      (e !== this.lastW || t !== this.lastH) && (this.lastW = e, this.lastH = t, this.gl.setPixelRatio(Math.min(devicePixelRatio, this.quality ? 1.6 : 1)), this.gl.setSize(e, t, !1), this.camera.aspect = e / t, this.camera.updateProjectionMatrix());
    }
    instance(e, t, n, r, i, a = 0, o = 0) {
      let s = this.pool.get(e),
        c = this.counts.get(e) ?? 0;
      c >= s.instanceMatrix.count || (this.dummy.position.set(t, n, r), this.dummy.scale.setScalar(i), this.dummy.rotation.set(o, a, 0), this.dummy.updateMatrix(), s.setMatrixAt(c, this.dummy.matrix), this.counts.set(e, c + 1));
    }
    crowds(e, t, reduced = false) {
      this.counts.clear();
      this.packetVisuals = [];
      this.enemyVisuals = [];
      let n = this.quality ? 1200 : 600;
      for (let t of e.packets) {
        let r = Math.min(n, t.units, 24);
        n -= r;
        for (let n = 0; n < r; n++) {
          let i = e.elapsed * 16 + t.id * 2.3 + n * 1.8,
            a = Math.min(4, r),
            o = n === 0 ? t.x : t.x + (n % a - (a - 1) / 2) * .34 + .08 * Math.sin(n * 7 + t.id),
            s = e.anchor + t.z + (n === 0 ? 0 : Math.floor(n / a) * .18 + .04 * Math.sin(n * 3 + t.id)),
            model = t.gold ? `projectile_gold` : n < 4 && t.z > -4 ? `mob_blue` : `mob_blue_lod`;
          if (n === 0) this.packetVisuals.push({ id: t.id, model, instanceIndex: this.counts.get(model) ?? 0, x: o, worldZ: s, localZ: t.z });
          this.instance(model, o, t.gold ? .42 : .06 + Math.abs(Math.sin(i)) * (reduced ? .04 : .16), s, t.gold ? 1.4 : .79, 0, t.gold ? 0 : -.16 + (reduced ? .02 : .08) * Math.cos(i));
        }
      }
      for (let t of e.targets) {
        if (t.kind !== `crowd` || !t.hp) continue;
        let n = t.id === `rear` ? this.quality ? 2400 : 1200 : this.quality ? 420 : 210,
          r = Math.min(t.hp, Math.ceil(n * t.hp / t.max));
        const maxDepth = t.id === "rear" ? 32 : t.id.includes("escort") ? 4 : 8;
        const visible = this.ranks(r, t.width, e.anchor + t.z, e.elapsed, t.id === `front`, t.x ?? 0, maxDepth, reduced);
        this.enemyVisuals.push({ id: t.id, x: t.x ?? 0, worldZ: e.anchor + t.z, localZ: t.z, visible, maxDepth });
      }
      (e.phase === `flight` || e.phase === `landing`) && this.ranks(this.quality ? 1400 : 700, 11, -43, e.elapsed, !1, 0, 32, reduced), t && this.ranks(240, 10, -350, 0, !1, 0, 12, reduced);
      for (let [e, t] of this.pool) t.count = this.counts.get(e) ?? 0, t.instanceMatrix.needsUpdate = !0;
    }
    ranks(e, t, n, r, i, centerX = 0, maxDepth = 12, reduced = false) {
      let a = Math.max(3, Math.floor(t / .49));
      e = Math.min(e, a * (Math.floor(maxDepth / .49) + 1));
      for (let o = 0; o < e; o++) {
        let e = o % a,
          s = Math.floor(o / a),
          c = centerX + ((e + .5) / a - .5) * t + .08 * Math.sin(o * 27.2),
          l = n - s * .49 + .04 * Math.sin(o * 7.3);
        this.instance(i && o < 24 ? `mob_red` : `mob_red_lod`, c, (reduced ? .035 : .12) * Math.abs(Math.sin(r * 10 + o)), l, .68 + .075 * Math.sin(o * 43.1), Math.PI + .13 * Math.sin(o), .14 + (reduced ? .02 : .08) * Math.cos(r * 10 + o));
      }
      return e;
    }
    marker(e) {
      let n = new t();
      this.scene.add(n);
      let r = Xe(``, {
          width: 256,
          height: 96,
          font: 67
        }),
        i = new d(new g({
          map: r,
          depthWrite: !1
        }));
      n.add(i), i.scale.set(3.05, 1.14, 1);
      let a = {
          root: n,
          sign: i,
          texture: r,
          text: ``
        },
        o = ``;
      if ((e.kind === `gate` || e.kind === `add`) && (o = `gate_frame`), e.kind === `pickup` && (o = `pickup_panel`), [`wood`, `gold`, `silver`].includes(e.kind) && (o = `upgrade_pedestal`), e.kind === `brute` && (o = `enemy_brute`), o) {
        let t = dressEnemy(this.models.object(o), o);
        a.model = t;
        if (n.add(t), (e.kind === `gate` || e.kind === `add`) && (t.scale.x = e.width / 3.5, (e.value === 100 || e.kind === `add`) && t.traverse(t => {
          t instanceof C && (t.material = new w({
            color: e.value === 100 ? 0xffa21e : 1489626
          }), t.userData.ownedMaterial = !0);
        })), e.kind === `pickup` && e.value === 99 && t.traverse(e => {
          e instanceof C && (e.material = new w({
            color: 0xffb41e
          }), e.userData.ownedMaterial = !0);
        }), e.kind === `brute` && (t.rotation.y = Math.PI), e.kind === `gold`) {
          a.hero = this.models.object(`hero_gold`), a.paleHero = this.models.object(`hero_blue`);
          for (let e of [a.hero, a.paleHero]) e.position.y = .75, e.scale.setScalar(.8), e.rotation.y = Math.PI, n.add(e);
        }
        if (e.kind === `silver` || e.kind === `wood`) {
          let t = this.models.object(e.kind === `silver` ? `cannon_pirate` : `cannon_triple`);
          t.scale.setScalar(.85), t.position.y = .75, n.add(t);
        }
      }
      return a;
    }
    syncTargets(e, t, elapsed = 0, reduced = false) {
      if (this.targetList !== e) {
        for (let e of this.signs.values()) this.scene.remove(e.root), e.texture.dispose(), e.sign.material.dispose(), e.root.traverse(e => {
          e instanceof C && e.userData.ownedMaterial && e.material.dispose();
        });
        this.signs.clear(), this.targetList = e;
      }
      for (let n of e) {
        if (n.kind === `boss` || n.kind === `crowd`) continue;
        let e = this.signs.get(n.id);
        if (e || (e = this.marker(n), this.signs.set(n.id, e)), e.root.visible = !!n.hp, !n.hp) continue;
        e.root.position.set(n.x, 0, t + n.z), e.hero && e.paleHero && (e.hero.visible = n.hp / n.max > .6, e.paleHero.visible = !e.hero.visible);
        if (n.kind === "brute" && e.model) {
          const step = elapsed * 6 + n.z * .08;
          e.model.position.y = Math.abs(Math.sin(step)) * (reduced ? .035 : .14);
          e.model.rotation.z = Math.sin(step) * (reduced ? .012 : .045);
        }
        let r = n.kind === `gate` || n.kind === `add`,
          i = n.kind === `pickup`,
          a = r || i ? (n.kind === `gate` ? `×` : `+`) + n.value : String(n.hp);
        e.text !== a && (He(e.texture, a, {
          font: 67
        }), e.text = a), e.sign.position.set(0, r ? 1.6 : i ? 1.12 : n.kind === `brute` || n.kind === `gold` ? 3.9 : 1.9, .35);
        let o = 1 + n.flash * .9;
        e.sign.scale.set(3.05 * o, 1.14 * o, 1);
      }
    }
    animateSkeleton(e, t) {
      const durations = Object.fromEntries([...this.actions].map(([name, action]) => [name, action.getClip().duration]));
      const { clip, time } = skeletonPoseFrame(e, t, durations, this.victoryTail);
      const action = this.actions.get(clip);
      if (!action) throw Error("Missing skeleton animation: " + clip);
      if (clip !== this.lastClip) {
        this.mixer.stopAllAction();
        action.reset().play();
        action.paused = true;
        this.lastClip = clip;
      }
      action.time = time;
      this.mixer.update(0);
    }
    drawTelegraphs(sim, reduced = false) {
      const layout = attackGroundLayout(sim);
      for (const band of this.dangerBands) band.visible = false;
      this.safeBand.visible = this.safeLabel.visible = false;
      if (!layout) return;
      layout.danger.forEach((range, index) => {
        const band = this.dangerBands[index];
        band.visible = true;
        band.position.set(range.x, .065, layout.z);
        band.scale.set(range.width, layout.depth, 1);
        band.material.color.setHex(layout.safe ? 0xf75a44 : layout.color);
        band.material.opacity = layout.active ? .72 : reduced ? .48 : .44 + .16 * layout.progress;
      });
      if (layout.safe) {
        this.safeBand.visible = this.safeLabel.visible = true;
        this.safeBand.position.set(layout.safe.x, .07, layout.z);
        this.safeBand.scale.set(layout.safe.width, layout.depth, 1);
        this.safeBand.material.opacity = layout.active ? .50 : .42;
        this.safeLabel.position.set(layout.safe.x, .9, sim.z - 2.4);
      }
    }
    drawSpells(sim, reduced = false) {
      const layout = attackGroundLayout(sim);
      for (const [index, spells] of this.spells.entries()) {
        const attack = sim.phase === "battle" && sim.index === index ? sim.attack : null;
        for (const [number, effect] of spells.entries()) {
          effect.visible = !!attack && !!layout;
          if (!effect.visible) continue;
          const band = layout.danger[number % layout.danger.length];
          const row = Math.floor(number / layout.danger.length);
          const rows = Math.ceil(spells.length / layout.danger.length);
          const fraction = (row % 3 + .5) / 3;
          const x = band.minX + band.width * fraction;
          const radius = Math.min(.62, band.width / 10);
          const progress = layout.progress;
          if (layout.active) {
            // Contact is already at the player row on the first active tick.
            const depth = row < 3 ? 0 : (row - 2) / Math.max(1, rows - 3);
            effect.position.set(x, index === 2 ? .38 : .9, sim.z - (sim.z - layout.farZ) * depth);
            effect.scale.set(radius, index === 0 ? 1.25 : index === 2 ? .65 : .9, radius * 1.4);
          } else {
            // Charge stays by the caster. The full ground range supplies advance warning.
            const originX = sim.boss?.x ?? 0;
            effect.position.set(originX + Math.sin(number * 2.4) * (1.4 - progress * .6),
              index === 2 ? .25 : 2 + progress * .7, layout.farZ + Math.cos(number * 2.4));
            effect.scale.setScalar(.18 + progress * .24);
          }
          effect.rotation.set(0, reduced ? number : sim.elapsed * 3 + number, 0);
        }
      }
    }
    draw(e, t, n, r, displayX = e.x, steering = 0) {
      this.victoryTail = e.phase === "won" ? Math.min(1.2, this.victoryTail + r) : 0;
      this.celebration.draw(r, n, e.z);
      this.resize(), this.animateSkeleton(e, t);
      for (let index = 0; index < 4; index++) {
        const root = this.landmarks[index], visual = this.bossVisuals[index], rest = this.bossRest[index], spec = E[index];
        const boss = e.index === index ? e.boss : null, defeated = e.defeatedBosses?.[index];
        const deathAge = defeated ? e.elapsed - defeated.at + (index === 3 ? this.victoryTail : 0) : null;
        const cosmeticDeath = defeated && (deathAge < 1.2 || index === 3 && e.phase === "won");
        root.position.set(defeated ? defeated.x : boss?.x ?? 0, 0, defeated ? defeated.worldZ : spec.anchor + (boss ? boss.z : spec.local));
        root.rotation.set(0, Math.PI, 0);
        root.visible = t || ["intro", "flight", "landing", "desert"].includes(e.phase) || index >= e.index || !!cosmeticDeath;
        if (defeated) root.visible = !!cosmeticDeath;
        root.visible &&= Math.abs(e.z - root.position.z) < 155;
        visual.position.copy(rest.position);
        visual.scale.copy(rest.scale);
        visual.quaternion.copy(rest.quaternion);
        const attack = e.phase === "battle" && index === e.index ? e.attack : null;
        const pose = rigidBossPose(attack, n);
        if (index < 3) {
          const walking = boss && e.phase === "battle" && !boss.movementPaused && !defeated;
          const walk = walking ? Math.sin(e.elapsed * 6) : 0;
          const impact = e.phase === "flight" ? Math.max(0, 1 - Math.abs(e.time - [2.55, 1.7, .7][index]) / .32) : 0;
          visual.rotateX(pose.pitch - impact * (n ? .08 : .22));
          visual.rotateZ(walk * (n ? .012 : .045));
          visual.position.y += pose.lift + Math.abs(walk) * (n ? .04 : .17);
          visual.scale.y *= pose.scaleY;
          if (defeated) {
            visual.rotateX(Math.min(1, deathAge / .7) * -1.25);
            visual.position.y -= Math.min(1.2, deathAge) * 1.4;
          }
        }
        for (const entry of this.bossMaterials[index]) {
          entry.material.emissive.copy(entry.emissive);
          if (pose.glow > 0) entry.material.emissive.lerp(new S(spec.color), .65);
          entry.material.emissiveIntensity = entry.intensity + pose.glow;
        }
        this.footShadows[index].position.set(root.position.x, .036, root.position.z);
        this.footShadows[index].visible = root.visible;
      }
      let i = e.index === 3 && !!e.boss && e.boss.hp / e.boss.max <= .35 && e.boss.hp > 0;
      for (let t of this.skullMaterials) t.emissive.setHex(i ? 0xbe3019 : 0), t.emissiveIntensity = n ? .25 : .33 + .17 * Math.sin(e.elapsed * 5);
      // The landing target list already contains all three brutes; never draw duplicates.
      this.brutePreview.visible = this.secondBrute.visible = false;
      this.carrier.position.set(displayX, e.y + .04 + (e.invincible > 0 ? (n ? .04 : .16) * Math.sin(e.invincible * 16) : 0), e.z);
      this.carrier.rotation.set(e.phase === `flight` ? (n ? .08 : .31) * Math.sin(e.time * 2) : 0, 0, e.phase === `flight` ? (n ? .02 : .08) * Math.sin(e.time * 3) : 0);
      if (!n && e.controllable) {
        this.carrier.rotation.y = -.14 * steering;
        this.carrier.rotation.z = -.085 * steering;
      }
      let a = e.party.gold ? 3 : e.party.shots > 3 ? 2 : +(e.party.shots > 1);
      for (let e = 0; e < this.guns.length; e++) this.guns[e].visible = e === a;
      this.carrier.scale.setScalar(1.65), e.phase === `landing` && (this.carrier.scale.y *= 1 - .18 * Math.sin(Math.PI * e.time / .2)), this.guns[a].position.z = e.combat ? Math.max(0, 1 - e.tick % 12 / 4) * .11 : 0, this.shadow.position.set(displayX, .035, e.z), this.shadow.scale.set(1.55 + e.y * .05, 1.16 + e.y * .03, 1);
      let o = e.phase === `landing` || e.phase === `flight` && e.z > -135;
      this.syncTargets(o ? this.landingTargets : e.targets, o ? 0 : e.anchor, e.elapsed, n);
      this.crowds(e, t, n);
      this.defenseStripe.visible = e.phase === "desert" || e.phase === "landing";
      if (this.defenseStripe.visible) {
        const close = e.targets.some(target => target.hp > 0 && ["brute", "crowd"].includes(target.kind)
          && RULES.breachZ - target.z < 7);
        this.defenseStripe.material.uniforms.ink.value.setHex(close ? 0xff7657 : 0xffd18b);
      }
      this.drawSpells(e, n);
      this.drawTelegraphs(e, n);
      this.marchBanner.visible = e.phase === `march`, this.marchBanner.position.set(0, .11, e.z - 4);
      for (let e of this.rings) e.age += r, e.mesh.visible = e.age < .6, e.mesh.visible && (e.mesh.scale.setScalar(e.size * (.15 + e.age * 2)), e.mesh.material.opacity = (1 - e.age / .6) * (n ? .46 : .9));
      for (let e of this.sparks) e.age += r, e.sprite.visible = e.age < .45, e.sprite.visible && (e.sprite.scale.setScalar(e.size * (.55 + e.age * 1.8)), e.sprite.material.opacity = (1 - e.age / .45) * (n ? .4 : .95));
      let s = this.camera.aspect;
      if (t) {
        let e = s < .85;
        this.camera.fov = e ? 47 : 43, this.camera.position.set(e ? 10 : 18, e ? 10 : 12, -294), this.camera.lookAt(e ? 0 : -8, e ? 7 : 8.4, -328);
      } else {
        let t = Math.min(1, e.y / 8),
          n = e.z - 8;
        this.camera.fov = Math.max(49, 2 * Math.atan(.24 / s) * 180 / Math.PI) + t * 9;
        let r = 1 - De.smoothstep(Math.abs(n), 0, 65),
          i = s < .67 ? 1.65 : 4;
        this.camera.position.set(3.1 + (i - 3.1) * r + displayX * .11, 24 - 6 * r + t * 7, n + 37 - 8 * r + t * 4), this.camera.lookAt(.15, 5 - 4 * r + t * 5, n - 7.1 + 2.8 * r);
      }
      this.camera.updateProjectionMatrix(), this.sky.position.copy(this.camera.position), this.gl.render(this.scene, this.camera);
    }
    debugSnapshot(sim) {
      return {
        phase: sim.phase, anchor: sim.anchor, player: { x: sim.x, z: sim.z },
        packets: this.packetVisuals, crowds: this.enemyVisuals,
        bosses: this.landmarks.map((root, index) => ({
          model: E[index].model, visible: root.visible, x: root.position.x, z: root.position.z,
          visualPitch: this.bossVisuals[index].rotation.x
        })),
        attack: attackGroundLayout(sim), victoryTail: this.victoryTail,
        instances: Object.fromEntries([...this.pool].map(([name, mesh]) => [name, { count: mesh.count, frustumCulled: mesh.frustumCulled }]))
      };
    }
  };

export { vn, attackGroundLayout, rigidBossPose, skeletonPoseFrame };
