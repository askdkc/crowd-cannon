import * as T from 'three';
import { makeLabelTexture, updateLabelTexture } from '../render/WorldLabels';
import { bosses, type Campaign } from './Campaign';
import { desertTargets, type Target, type Feedback } from './arena';
import { Models } from './Models';
import { buildScenery } from './Scenery';

type Marker = {
  root: T.Group;
  sign: T.Sprite;
  texture: T.CanvasTexture;
  text: string;
  hero?: T.Group;
  paleHero?: T.Group;
};
export class View {
  readonly gl: T.WebGLRenderer;
  private scene = new T.Scene();
  private camera = new T.PerspectiveCamera(41, 1, 0.12, 800);
  private sky: T.Mesh;
  private carrier = new T.Group();
  private guns: T.Group[] = [];
  private landmarks: T.Group[] = [];
  private brutePreview: T.Group;
  private secondBrute: T.Group;
  private sparks: { sprite: T.Sprite; age: number; size: number }[] = [];
  private footShadows: T.Mesh[] = [];
  private mixer: T.AnimationMixer;
  private actions = new Map<string, T.AnimationAction>();
  private skullMaterials: T.MeshStandardMaterial[] = [];
  private lastClip = '';
  private signs = new Map<string, Marker>();
  private landingTargets = desertTargets();
  private targetList: Target[] | null = null;
  private pool = new Map<string, T.InstancedMesh>();
  private counts = new Map<string, number>();
  private dummy = new T.Object3D();
  private band: T.Mesh;
  private rim: T.LineSegments;
  private spells: T.Mesh[][] = [];
  private rings: { mesh: T.Mesh; age: number; size: number }[] = [];
  private ringCursor = 0;
  private shadow: T.Mesh;
  private marchBanner: T.Group;
  private quality = true;
  private lastW = 0;
  private lastH = 0;
  constructor(
    private canvas: HTMLCanvasElement,
    private models: Models,
  ) {
    this.gl = new T.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.scene.fog = new T.FogExp2(0xf4c49a, 0.0058);
    this.scene.add(new T.HemisphereLight(0xfff6df, 0xbd8472, 1.48));
    const light = new T.DirectionalLight(0xffefe0, 2.15);
    light.position.set(-12, 26, 17);
    this.scene.add(light);
    this.sky = buildScenery(this.scene, models);
    this.scene.add(this.carrier);
    for (const name of ['single', 'triple', 'nine', 'pirate']) {
      const g = models.object('cannon_' + name);
      this.carrier.add(g);
      this.guns.push(g);
    }
    for (const b of bosses) {
      const root = models.object(b.model);
      root.scale.setScalar(b.scale);
      root.rotation.y = Math.PI;
      root.position.z = b.anchor + b.local;
      this.scene.add(root);
      this.landmarks.push(root);
    }
    const skel = this.landmarks[3],
      anchor = skel.getObjectByName('WeaponAnchor');
    if (!anchor) throw new Error('Missing skeleton weapon anchor');
    const blade = models.object('boss_cleaver_flame');
    blade.rotation.z = -0.29;
    anchor.add(blade);
    this.mixer = new T.AnimationMixer(skel);
    for (const clip of models.clips('boss_skeleton')) {
      const a = this.mixer.clipAction(clip);
      a.clampWhenFinished = true;
      a.setLoop(T.LoopOnce, 1);
      this.actions.set(clip.name, a);
    }
    skel.traverse((o) => {
      if (o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial) {
        o.material = o.material.clone();
        this.skullMaterials.push(o.material);
      }
    });
    this.brutePreview = models.object('enemy_brute');
    this.brutePreview.rotation.y = Math.PI;
    this.brutePreview.position.z = -41;
    this.brutePreview.scale.setScalar(1.65);
    this.scene.add(this.brutePreview);
    this.secondBrute = this.brutePreview.clone();
    this.secondBrute.position.set(2, 0, -54);
    this.scene.add(this.secondBrute);
    for (const [brute, hp] of [
      [this.brutePreview, '500'],
      [this.secondBrute, '3000'],
    ] as const) {
      const label = new T.Sprite(new T.SpriteMaterial({ map: makeLabelTexture(hp), depthWrite: false }));
      label.scale.set(3, 1.5, 1);
      label.position.y = 4;
      brute.add(label);
    }
    const shadowGeo = new T.CircleGeometry(1, 24),
      shadowMat = new T.MeshBasicMaterial({
        color: 0x663c32,
        transparent: true,
        opacity: 0.25,
        depthWrite: false,
      });
    for (const b of bosses) {
      const sh = new T.Mesh(shadowGeo, shadowMat);
      sh.rotation.x = -Math.PI / 2;
      sh.scale.set(b.width * 0.51, b.width * 0.28, 1);
      sh.position.set(0, 0.036, b.anchor + b.local);
      this.scene.add(sh);
      this.footShadows.push(sh);
    }
    const sparkCanvas = document.createElement('canvas');
    sparkCanvas.width = sparkCanvas.height = 128;
    const ctx = sparkCanvas.getContext('2d')!;
    ctx.fillStyle = 'white';
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        rad = i % 2 ? 15 : i % 4 ? 43 : 62;
      ctx.lineTo(64 + rad * Math.cos(a), 64 + rad * Math.sin(a));
    }
    ctx.closePath();
    ctx.fill();
    const sparkMap = new T.CanvasTexture(sparkCanvas);
    for (let i = 0; i < 8; i++) {
      const sprite = new T.Sprite(
        new T.SpriteMaterial({ map: sparkMap, transparent: true, depthWrite: false }),
      );
      sprite.visible = false;
      this.scene.add(sprite);
      this.sparks.push({ sprite, age: 1, size: 1 });
    }
    for (const [id, cap] of [
      ['mob_red_lod', 3600],
      ['mob_blue_lod', 1200],
      ['projectile_gold', 1200],
      ['mob_blue', 48],
      ['mob_red', 32],
    ] as const) {
      const m = models.mesh(id),
        batch = new T.InstancedMesh(m.geometry, m.material, cap);
      batch.frustumCulled = false;
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.scene.add(batch);
      this.pool.set(id, batch);
    }
    this.band = new T.Mesh(
      new T.PlaneGeometry(1, 1),
      new T.MeshBasicMaterial({
        color: 0xff492a,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    this.band.rotation.x = -Math.PI / 2;
    this.scene.add(this.band);
    this.rim = new T.LineSegments(
      new T.EdgesGeometry(this.band.geometry),
      new T.LineBasicMaterial({ color: 0xfff8b4 }),
    );
    this.band.add(this.rim);
    // Each row is a reusable attack: a magic bolt, a stream of flame, or an advancing rock crest.
    const spellShapes = [new T.OctahedronGeometry(1), new T.IcosahedronGeometry(1), new T.ConeGeometry(1, 2, 5)];
    for (const [i, geometry] of spellShapes.entries()) {
      const material = new T.MeshStandardMaterial({
        color: [0xb5ffff, 0xffb03c, 0xe67736][i],
        emissive: [0x20bce0, 0xff4c11, 0x9a381d][i],
        emissiveIntensity: 0.9,
        flatShading: true,
      });
      const parts = Array.from({ length: [3, 8, 7][i] }, () => {
        const part = new T.Mesh(geometry, material);
        part.visible = false;
        this.scene.add(part);
        return part;
      });
      this.spells.push(parts);
    }
    this.shadow = new T.Mesh(
      new T.CircleGeometry(1, 26),
      new T.MeshBasicMaterial({ color: 0x4e3227, transparent: true, opacity: 0.32, depthWrite: false }),
    );
    this.shadow.rotation.x = -Math.PI / 2;
    this.scene.add(this.shadow);
    for (let i = 0; i < 48; i++) {
      const mesh = new T.Mesh(
        new T.RingGeometry(0.78, 1, 24),
        new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide }),
      );
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.scene.add(mesh);
      this.rings.push({ mesh, age: 1, size: 1 });
    }
    this.marchBanner = new T.Group();
    this.scene.add(this.marchBanner);
    for (let i = 0; i < 3; i++) {
      const v = new T.Shape();
      v.moveTo(-1, 0.2);
      v.lineTo(0, 1);
      v.lineTo(1, 0.2);
      v.lineTo(1, -0.2);
      v.lineTo(0, 0.5);
      v.lineTo(-1, -0.2);
      v.closePath();
      const arrow = new T.Mesh(new T.ShapeGeometry(v), new T.MeshBasicMaterial({ color: 0xffed87 }));
      arrow.rotation.x = -Math.PI / 2;
      arrow.position.z = -i * 2;
      this.marchBanner.add(arrow);
    }
  }
  setQuality(high: boolean) {
    this.quality = high;
    this.lastW = 0;
  }
  clearEffects() {
    for (const r of this.rings) {
      r.age = 1;
      r.mesh.visible = false;
    }
    for (const p of this.sparks) p.age = 1;
    this.lastClip = '';
  }
  effect(e: Feedback, s: Campaign) {
    if (e.cue === 'shot' || e.cue === 'victory') return;
    const r = this.rings[this.ringCursor++ % this.rings.length];
    r.age = 0;
    r.size = e.cue === 'impact' ? 6 : e.cue === 'upgrade' ? 2.7 : e.cue === 'gate' ? 0.85 : 0.55;
    const height = s.phase === 'flight' && e.cue === 'impact' ? s.y : 0;
    r.mesh.position.set(e.x, height + (e.cue === 'impact' ? 1 : 0.22), e.z);
    if (e.cue === 'impact' || e.cue === 'upgrade') {
      const p = this.sparks[this.ringCursor % this.sparks.length];
      p.age = 0;
      p.size = e.cue === 'upgrade' ? 2.5 : 6;
      p.sprite.position.set(e.x, height + 1.7, e.z);
      p.sprite.material.color.setHex(e.color);
    }
    (r.mesh.material as T.MeshBasicMaterial).color.setHex(e.color);
  }
  private resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (w === this.lastW && h === this.lastH) return;
    this.lastW = w;
    this.lastH = h;
    this.gl.setPixelRatio(Math.min(devicePixelRatio, this.quality ? 1.6 : 1));
    this.gl.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
  private instance(id: string, x: number, y: number, z: number, scale: number, angle = 0, lean = 0) {
    const batch = this.pool.get(id)!,
      i = this.counts.get(id) ?? 0;
    if (i >= batch.instanceMatrix.count) return;
    this.dummy.position.set(x, y, z);
    this.dummy.scale.setScalar(scale);
    this.dummy.rotation.set(lean, angle, 0);
    this.dummy.updateMatrix();
    batch.setMatrixAt(i, this.dummy.matrix);
    this.counts.set(id, i + 1);
  }
  private crowds(s: Campaign, title: boolean) {
    this.counts.clear();
    let budget = this.quality ? 1200 : 600;
    for (const p of s.packets) {
      const count = Math.min(budget, p.units, 24);
      budget -= count;
      for (let i = 0; i < count; i++) {
        const stride = s.elapsed * 16 + p.id * 2.3 + i * 1.8;
        const columns = Math.min(4, count);
        const x = p.x + (i % columns - (columns - 1) / 2) * 0.4 + 0.12 * Math.sin(i * 7 + p.id);
        const z = s.anchor + p.z + Math.floor(i / columns) * 0.48 + 0.18 * Math.sin(i * 3 + p.id);
        this.instance(
          p.gold ? 'projectile_gold' : i < 4 && p.z > -4 ? 'mob_blue' : 'mob_blue_lod',
          x,
          p.gold ? 0.42 : 0.06 + Math.abs(Math.sin(stride)) * 0.16,
          z,
          p.gold ? 1.4 : 0.79,
          0,
          p.gold ? 0 : -0.16 + 0.08 * Math.cos(stride),
        );
      }
    }
    // Marching ranks stay tied to the surviving logical front, including the distant reserve.
    for (const t of s.targets) {
      if (t.kind !== 'crowd' || !t.hp) continue;
      const far = t.id === 'rear',
        cap = far ? (this.quality ? 2400 : 1200) : (this.quality ? 420 : 210);
      const count = Math.min(t.hp, Math.ceil((cap * t.hp) / t.max));
      this.ranks(count, t.width, s.anchor + t.z, s.elapsed, t.id === 'front');
    }
    if (s.phase === 'flight' || s.phase === 'landing')
      this.ranks(this.quality ? 1400 : 700, 11, -43, s.elapsed, false);
    if (title) this.ranks(240, 10, -350, 0, false);
    for (const [id, mesh] of this.pool) {
      mesh.count = this.counts.get(id) ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  private ranks(n: number, width: number, front: number, time: number, near: boolean) {
    const columns = Math.max(3, Math.floor(width / 0.49));
    for (let i = 0; i < n; i++) {
      const col = i % columns,
        row = Math.floor(i / columns);
      const x = ((col + 0.5) / columns - 0.5) * width + 0.12 * Math.sin(i * 27.2),
        z = front - row * 0.49 + 0.11 * Math.sin(i * 7.3);
      this.instance(
        near && i < 24 ? 'mob_red' : 'mob_red_lod',
        x,
        0.12 * Math.abs(Math.sin(time * 10 + i)),
        z,
        0.68 + 0.075 * Math.sin(i * 43.1),
        Math.PI + 0.13 * Math.sin(i),
        0.14 + 0.08 * Math.cos(time * 10 + i),
      );
    }
  }
  private marker(t: Target): Marker {
    const root = new T.Group();
    this.scene.add(root);
    const tex = makeLabelTexture('', { width: 256, height: 96, font: 67 }),
      sign = new T.Sprite(new T.SpriteMaterial({ map: tex, depthWrite: false }));
    root.add(sign);
    sign.scale.set(3.05, 1.14, 1);
    const marker: Marker = { root, sign, texture: tex, text: '' };
    let id = '';
    if (t.kind === 'gate' || t.kind === 'add') id = 'gate_frame';
    if (t.kind === 'pickup') id = 'pickup_panel';
    if (['wood', 'gold', 'silver'].includes(t.kind)) id = 'upgrade_pedestal';
    if (t.kind === 'brute') id = 'enemy_brute';
    if (id) {
      const obj = this.models.object(id);
      root.add(obj);
      if (t.kind === 'gate' || t.kind === 'add') {
        obj.scale.x = t.width / 3.5;
        if (t.value === 100 || t.kind === 'add')
          obj.traverse((o) => {
            if (o instanceof T.Mesh) {
              o.material = new T.MeshStandardMaterial({ color: t.value === 100 ? 0xffa21e : 0x16bada });
              o.userData.ownedMaterial = true;
            }
          });
      }
      if (t.kind === 'pickup' && t.value === 99)
        obj.traverse((o) => {
          if (o instanceof T.Mesh) {
            o.material = new T.MeshStandardMaterial({ color: 0xffb41e });
            o.userData.ownedMaterial = true;
          }
        });
      if (t.kind === 'brute') obj.rotation.y = Math.PI;
      if (t.kind === 'gold') {
        marker.hero = this.models.object('hero_gold');
        marker.paleHero = this.models.object('hero_blue');
        for (const h of [marker.hero, marker.paleHero]) {
          h.position.y = 0.75;
          h.scale.setScalar(0.8);
          h.rotation.y = Math.PI;
          root.add(h);
        }
      }
      if (t.kind === 'silver' || t.kind === 'wood') {
        const reward = this.models.object(t.kind === 'silver' ? 'cannon_pirate' : 'cannon_triple');
        reward.scale.setScalar(0.85);
        reward.position.y = 0.75;
        root.add(reward);
      }
    }
    return marker;
  }
  private syncTargets(targets: Target[], anchor: number) {
    if (this.targetList !== targets) {
      for (const m of this.signs.values()) {
        this.scene.remove(m.root);
        m.texture.dispose();
        m.sign.material.dispose();
        m.root.traverse((o) => {
          if (o instanceof T.Mesh && o.userData.ownedMaterial) o.material.dispose();
        });
      }
      this.signs.clear();
      this.targetList = targets;
    }
    for (const t of targets) {
      if (t.kind === 'boss' || t.kind === 'crowd') continue;
      let m = this.signs.get(t.id);
      if (!m) {
        m = this.marker(t);
        this.signs.set(t.id, m);
      }
      m.root.visible = !!t.hp;
      if (!t.hp) continue;
      m.root.position.set(t.x, 0, anchor + t.z);
      if (m.hero && m.paleHero) {
        m.hero.visible = t.hp / t.max > 0.6;
        m.paleHero.visible = !m.hero.visible;
      }
      const gate = t.kind === 'gate' || t.kind === 'add',
        pickup = t.kind === 'pickup';
      const text = gate || pickup ? (t.kind === 'gate' ? '×' : '+') + t.value : String(t.hp);
      if (m.text !== text) {
        updateLabelTexture(m.texture, text, { font: 67 });
        m.text = text;
      }
      m.sign.position.set(
        0,
        gate ? 1.6 : pickup ? 1.12 : t.kind === 'brute' ? 3.9 : t.kind === 'gold' ? 3.9 : 1.9,
        0.35,
      );
      const pulse = 1 + t.flash * 0.9;
      m.sign.scale.set(3.05 * pulse, 1.14 * pulse, 1);
    }
  }
  private animateSkeleton(s: Campaign, title: boolean) {
    let clip = 'idle',
      time = s.elapsed % 1.4;
    if (!title) {
      if (s.phase === 'intro' && s.time >= 8.8) {
        clip = s.time >= 10.58 ? 'slam' : 'windup';
        time = clip === 'slam' ? s.time - 10.58 : ((s.time - 8.8) * 0.8) / 1.78;
      } else if (s.phase === 'flight' && s.time < 1.05) {
        clip = s.time < 0.35 ? 'slam' : 'recover';
        time = s.time < 0.35 ? s.time + 0.22 : s.time - 0.35;
      } else if (s.phase === 'death' && s.index === 3) {
        clip = 'death';
        time = s.time;
      } else if (s.attack && s.index === 3) {
        const t = s.attack.age;
        if (t < 0.98) {
          clip = 'windup';
          time = (t * 0.8) / 0.98;
        } else if (t < 1.55) {
          clip = 'slam';
          time = t - 0.98;
        } else {
          clip = 'recover';
          time = t - 1.55;
        }
      }
    }
    const action = this.actions.get(clip)!;
    if (clip !== this.lastClip) {
      this.mixer.stopAllAction();
      action.reset().play();
      action.paused = true;
      this.lastClip = clip;
    }
    action.time = Math.min(action.getClip().duration, time);
    this.mixer.update(0);
  }
  private drawSpells(s: Campaign) {
    for (const [i, parts] of this.spells.entries()) {
      const a = s.phase === 'battle' && s.index === i ? s.attack : null;
      const cfg = bosses[i];
      for (const [j, part] of parts.entries()) {
        // The leading edge reaches the locked cannon position exactly when damage becomes active.
        const lag = i === 1 ? cfg.hold * j / (parts.length - 1) : i === 0 ? j * 0.06 : 0;
        const travel = cfg.warn * 0.68;
        const progress = a ? (a.age - cfg.warn + travel - lag) / travel : -1;
        part.visible = !!a && progress >= 0 && a.age <= cfg.warn + cfg.hold && progress < 1.14;
        if (!part.visible || !a) continue;
        const r = Math.min(1, progress);
        const span = i === 2 ? (j / (parts.length - 1) * 2 - 1) * cfg.band : 0;
        const y = i === 2 ? 0.3 : T.MathUtils.lerp(i === 1 ? 3.7 : 4.5, 0.9, r);
        part.position.set(r * a.x + span, y, s.anchor + T.MathUtils.lerp(a.originZ, 8, progress));
        if (i === 2) {
          part.scale.set(0.44, 0.35 + 0.65 * Math.sin(Math.PI * (j + 1) / 8), 0.8);
        } else {
          const size = i === 0 ? 0.84 - j * 0.19 : 0.45 + r * 1.1;
          part.scale.set(size, size, size * 1.5);
          part.rotation.y = s.time * 4 + j;
        }
      }
    }
  }
  draw(s: Campaign, title: boolean, reduced: boolean, delta: number) {
    this.resize();
    this.animateSkeleton(s, title);
    for (let i = 0; i < 4; i++) {
      const b = this.landmarks[i],
        cfg = bosses[i];
      b.visible =
        title ||
        s.phase === 'intro' ||
        s.phase === 'flight' ||
        s.phase === 'landing' ||
        s.phase === 'desert' ||
        i >= s.index;
      b.visible &&= Math.abs(s.z - (cfg.anchor + cfg.local)) < 155;
      if (s.phase === 'won' && i === 3) b.visible = false;
      const dying = s.phase === 'death' && i === s.index && i !== 3;
      const reacting =
        s.phase === 'flight' ? Math.max(0, 1 - Math.abs(s.time - [2.55, 1.7, 0.7, -9][i]) / 0.32) : 0;
      b.rotation.x =
        i !== 3
          ? dying
            ? Math.min(1, s.time) * -1.25
            : s.attack && i === s.index
              ? Math.sin(Math.min(1, s.attack.age / cfg.warn) * Math.PI) * -0.16
              : reacting * -0.22
          : 0;
      b.position.y = dying ? -s.time * 1.4 : 0;
      const activeBoss = s.index === i && s.boss;
      b.position.z = cfg.anchor + (activeBoss ? activeBoss.z : cfg.local);
      if (i < 3 && activeBoss && s.phase === 'battle' && activeBoss.z < cfg.stop) {
        b.position.y += 0.17 * Math.abs(Math.sin(s.time * 6));
        b.rotation.z = 0.045 * Math.sin(s.time * 6);
      } else b.rotation.z = 0;
      this.footShadows[i].position.z = b.position.z;
      this.footShadows[i].visible = b.visible;
    }
    const enraged = s.index === 3 && !!s.boss && s.boss.hp / s.boss.max <= 0.35 && s.boss.hp > 0;
    for (const mat of this.skullMaterials) {
      mat.emissive.setHex(enraged ? 0xbe3019 : 0);
      mat.emissiveIntensity = reduced ? 0.25 : 0.33 + 0.17 * Math.sin(s.elapsed * 5);
    }
    this.brutePreview.visible = s.phase === 'flight' && s.z > -150;
    this.secondBrute.visible = this.brutePreview.visible;
    this.carrier.position.set(
      s.x,
      s.y + 0.04 + (s.invincible > 0 ? 0.16 * Math.sin(s.invincible * 16) : 0),
      s.z + (s.invincible > 0.85 ? 0.65 * Math.sin((Math.PI * (1.2 - s.invincible)) / 0.35) : 0),
    );
    this.carrier.rotation.set(
      s.phase === 'flight' ? 0.31 * Math.sin(s.time * 2) : 0,
      0,
      s.phase === 'flight' ? 0.08 * Math.sin(s.time * 3) : 0,
    );
    const gun = s.party.gold ? 3 : s.party.shots > 3 ? 2 : s.party.shots > 1 ? 1 : 0;
    for (let i = 0; i < this.guns.length; i++) this.guns[i].visible = i === gun;
    this.carrier.scale.setScalar(1.65);
    if (s.phase === 'landing') this.carrier.scale.y *= 1 - 0.18 * Math.sin((Math.PI * s.time) / 0.2);
    this.guns[gun].position.z = s.combat ? Math.max(0, 1 - (s.tick % 12) / 4) * 0.11 : 0;
    this.shadow.position.set(s.x, 0.035, s.z);
    this.shadow.scale.set(1.55 + s.y * 0.05, 1.16 + s.y * 0.03, 1);
    const approachingDesert = s.phase === 'landing' || (s.phase === 'flight' && s.z > -135);
    this.syncTargets(approachingDesert ? this.landingTargets : s.targets, approachingDesert ? 0 : s.anchor);
    this.crowds(s, title);
    this.drawSpells(s);
    this.band.visible =
      (!!s.attack && s.attack.age <= bosses[s.index].warn + bosses[s.index].hold) || (s.phase === 'intro' && s.time >= 8.8);
    if (this.band.visible) {
      const intro = s.phase === 'intro';
      this.band.position.set(s.attack?.x ?? 0, 0.06, s.z - 18);
      this.band.scale.set(intro ? 12 : bosses[s.index].band * 2, 40, 1);
      const mat = this.band.material as T.MeshBasicMaterial;
      mat.color.setHex(intro ? 0xff6728 : bosses[s.index].color);
      mat.opacity =
        s.attack && s.attack.age >= bosses[s.index].warn
          ? 0.58
          : reduced
            ? 0.28
            : 0.22 + 0.16 * Math.abs(Math.sin(s.time * 10));
    }
    this.marchBanner.visible = s.phase === 'march';
    this.marchBanner.position.set(0, 0.11, s.z - 4);
    for (const r of this.rings) {
      r.age += delta;
      r.mesh.visible = r.age < 0.6;
      if (!r.mesh.visible) continue;
      r.mesh.scale.setScalar(r.size * (0.15 + r.age * 2));
      (r.mesh.material as T.MeshBasicMaterial).opacity = (1 - r.age / 0.6) * (reduced ? 0.46 : 0.9);
    }
    for (const p of this.sparks) {
      p.age += delta;
      p.sprite.visible = p.age < 0.45;
      if (p.sprite.visible) {
        p.sprite.scale.setScalar(p.size * (0.55 + p.age * 1.8));
        p.sprite.material.opacity = (1 - p.age / 0.45) * (reduced ? 0.4 : 0.95);
      }
    }
    const aspect = this.camera.aspect;
    if (title) {
      const portrait = aspect < 0.85;
      this.camera.fov = portrait ? 47 : 43;
      this.camera.position.set(portrait ? 10 : 18, portrait ? 10 : 12, -294);
      this.camera.lookAt(portrait ? 0 : -8, portrait ? 7 : 8.4, -328);
    } else {
      const air = Math.min(1, s.y / 8),
        a = s.z - 8;
      this.camera.fov = Math.max(49, (2 * Math.atan(0.24 / aspect) * 180) / Math.PI) + air * 9;
      const desert = 1 - T.MathUtils.smoothstep(Math.abs(a), 0, 65);
      const horizontal = aspect < 0.67 ? 1.65 : 4;
      this.camera.position.set(
        3.1 + (horizontal - 3.1) * desert + s.x * 0.11,
        24 - 6 * desert + air * 7,
        a + 37 - 8 * desert + air * 4,
      );
      this.camera.lookAt(0.15, 5 - 4 * desert + air * 5, a - 11 + 3 * desert);
    }
    this.camera.updateProjectionMatrix();
    this.sky.position.copy(this.camera.position);
    this.gl.render(this.scene, this.camera);
  }
}
