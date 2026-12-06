import * as THREE from 'three';
import { balance } from '../game/balance';
import { materials } from './Models';

// GPU-side effect pools independent of game entities: clash flashes,
// muzzle glow, debris, dust, pickup popups. Fixed particle budgets.
const POOL = 240;

interface PoolItem {
  mesh: THREE.Mesh | THREE.Sprite;
  life: number;
  maxLife: number;
  vel: THREE.Vector3;
  spin: number;
  active: boolean;
}

export class Effects {
  private flashes: PoolItem[] = [];
  private chunks: PoolItem[] = [];
  private popups: PoolItem[] = [];
  private limit: number;
  private group = new THREE.Group();

  constructor(scene: THREE.Object3D, limit: number) {
    this.limit = limit;
    scene.add(this.group);
    const flashGeo = new THREE.SphereGeometry(0.16, 6, 5);
    const debrisGeo = new THREE.BoxGeometry(0.22, 0.22, 0.22);
    for (let i = 0; i < POOL; i++) {
      const flash = new THREE.Mesh(flashGeo, materials.muzzle.clone());
      flash.visible = false;
      this.group.add(flash);
      this.flashes.push({ mesh: flash, life: 0, maxLife: 0.18, vel: new THREE.Vector3(), spin: 0, active: false });

      const chunk = new THREE.Mesh(debrisGeo, materials.wall);
      chunk.visible = false;
      this.group.add(chunk);
      this.chunks.push({ mesh: chunk, life: 0, maxLife: 1.4, vel: new THREE.Vector3(), spin: 0, active: false });
    }
    for (let i = 0; i < 24; i++) {
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: makePopupTexture('+1', '#8fe0ff'), transparent: true, depthWrite: false }),
      );
      sprite.visible = false;
      this.group.add(sprite);
      this.popups.push({ mesh: sprite, life: 0, maxLife: 0.9, vel: new THREE.Vector3(), spin: 0, active: false });
    }
  }

  setLimit(limit: number): void {
    this.limit = limit;
  }

  reset(): void {
    for (const list of [this.flashes, this.chunks, this.popups]) {
      for (const it of list) {
        it.active = false;
        it.mesh.visible = false;
      }
    }
  }

  private acquire(list: PoolItem[]): PoolItem | null {
    let used = 0;
    for (const it of list) if (it.active) used++;
    if (used >= this.limit) return null;
    for (const it of list) {
      if (!it.active) return it;
    }
    return null;
  }

  clash(x: number, z: number, count: number): void {
    const n = Math.min(3, Math.max(1, Math.round(Math.log2(count + 1))));
    for (let i = 0; i < n; i++) {
      const it = this.acquire(this.flashes);
      if (!it) return;
      it.active = true;
      it.life = it.maxLife;
      it.mesh.visible = true;
      it.mesh.position.set(x + (Math.random() - 0.5) * 0.5, 0.35, z + (Math.random() - 0.5) * 0.5);
      it.mesh.scale.setScalar(0.8 + Math.random() * 0.8);
    }
  }

  muzzle(x: number, z: number): void {
    const it = this.acquire(this.flashes);
    if (!it) return;
    it.active = true;
    it.life = it.maxLife * 0.6;
    it.mesh.visible = true;
    it.mesh.position.set(x, 0.42, z);
    it.mesh.scale.setScalar(0.6);
  }

  debris(x: number, z: number, count: number, color?: THREE.Material): void {
    const n = Math.min(18, count);
    for (let i = 0; i < n; i++) {
      const it = this.acquire(this.chunks);
      if (!it) return;
      it.active = true;
      it.life = it.maxLife * (0.7 + Math.random() * 0.5);
      it.mesh.visible = true;
      if (color) it.mesh.material = color;
      it.mesh.position.set(x + (Math.random() - 0.5) * 1.6, 0.3 + Math.random() * 1.2, z + (Math.random() - 0.5) * 1.0);
      it.vel.set((Math.random() - 0.5) * 5, 3 + Math.random() * 4, (Math.random() - 0.5) * 4);
      it.spin = (Math.random() - 0.5) * 8;
    }
  }

  popup(x: number, z: number, text: string, gold: boolean): void {
    const it = this.acquire(this.popups);
    if (!it) return;
    const sprite = it.mesh as THREE.Sprite;
    const mat = sprite.material as THREE.SpriteMaterial;
    mat.map = makePopupTexture(text, gold ? '#ffd94d' : '#8fe0ff');
    mat.opacity = 1;
    mat.needsUpdate = true;
    it.active = true;
    it.life = it.maxLife;
    sprite.visible = true;
    sprite.position.set(x, 1.4, z);
    sprite.scale.set(1.6, 0.8, 1);
    it.vel.set(0, 1.6, 0);
  }

  update(dt: number): void {
    for (const list of [this.flashes, this.chunks, this.popups]) {
      for (const it of list) {
        if (!it.active) continue;
        it.life -= dt;
        if (it.life <= 0) {
          it.active = false;
          it.mesh.visible = false;
          continue;
        }
        if (list === this.chunks) {
          it.vel.y -= 12 * dt;
          it.mesh.position.addScaledVector(it.vel, dt);
          if (it.mesh.position.y < 0.1) {
            it.mesh.position.y = 0.1;
            it.vel.y *= -0.35;
            it.vel.x *= 0.7;
            it.vel.z *= 0.7;
          }
          it.mesh.rotation.x += it.spin * dt;
          it.mesh.rotation.z += it.spin * dt;
        } else if (list === this.popups) {
          it.mesh.position.addScaledVector(it.vel, dt);
          const mat = (it.mesh as THREE.Sprite).material as THREE.SpriteMaterial;
          mat.opacity = Math.max(0, it.life / it.maxLife);
        } else {
          const mat = (it.mesh as THREE.Mesh).material as THREE.MeshBasicMaterial;
          mat.opacity = Math.max(0, it.life / it.maxLife);
          it.mesh.scale.multiplyScalar(1 + dt * 2.2);
        }
      }
    }
  }
}

const popupTexCache = new Map<string, THREE.Texture>();

function makePopupTexture(text: string, color: string): THREE.Texture {
  const key = `${text}|${color}`;
  const cached = popupTexCache.get(key);
  if (cached) return cached;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.font = '800 84px "Arial Rounded MT Bold", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#14161a';
  ctx.fillStyle = color;
  ctx.strokeText(text, 128, 64);
  ctx.fillText(text, 128, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  popupTexCache.set(key, tex);
  return tex;
}

// Contact shadow blob under instanced crowds.
export function makeShadowBlobs(): THREE.InstancedMesh {
  const geo = new THREE.CircleGeometry(0.17, 8);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(geo, materials.shadowBlob, balance.limits.redVisualHigh + balance.limits.blueVisualHigh);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.position.y = 0.012;
  return mesh;
}