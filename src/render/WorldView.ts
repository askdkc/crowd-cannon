import * as THREE from 'three';
import { balance } from '../game/balance';
import type { EliteState } from '../game/types';
import type { Simulation } from '../game/Simulation';
import { buildRoad, materials } from './Models';
import { armorMaterial, makeRover, makeTrooper } from './Characters';
import { pilot, selectedPilot, type Operator } from './Pilot';
import { SiegeTank } from './SiegeTank';
import { EliteAttack } from './EliteAttack';
import { buildHarbor, buildGate } from './Harbor';
import { Effects, makeShadowBlobs } from './Effects';
import { makeLabelTexture, updateLabelTexture } from './WorldLabels';
import type { Renderer } from './Renderer';

const MAX_VISUAL = 8000;
const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpE = new THREE.Euler();
const tmpV = new THREE.Vector3();
const tmpS = new THREE.Vector3();

// Owns all scene content: road, instanced soldiers, cannon formation, walls,
// elites, upgrade panels. Reads the simulation each frame with interpolation.
export class WorldView {
  private units: THREE.InstancedMesh;
  private allies: THREE.InstancedMesh;
  private pilot = pilot(selectedPilot(), true);
  private blobs: THREE.InstancedMesh;
  private cannons: THREE.InstancedMesh;
  private panels: THREE.InstancedMesh;
  private panelText1: THREE.InstancedMesh;
  private panelText99: THREE.InstancedMesh;
  private panelTexPlus1: THREE.CanvasTexture;
  private panelTexPlus99: THREE.CanvasTexture;
  private wallMeshes = new Map<
    string,
    { mesh: THREE.Mesh; label: THREE.Sprite; tex: THREE.CanvasTexture; lastHp: number }
  >();
  private eliteMeshes = new Map<
    string,
    {
      group: THREE.Group;
      bar: THREE.Mesh;
      barTex: THREE.CanvasTexture;
      lastHp: number;
      dead: boolean;
      deathT: number;
      attack: EliteAttack | SiegeTank;
    }
  >();
  readonly effects: Effects;
  private road: THREE.Group;
  private lastVisual = 0;
  private reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  private locator = new THREE.Mesh(
    new THREE.RingGeometry(.73, .79, 48),
    new THREE.MeshBasicMaterial({color: 0x5ffff5, transparent: true, opacity: .88, depthWrite: false})
  );

  constructor(
    private renderer: Renderer,
    visualLimit: number,
  ) {
    const scene = renderer.scene;
    this.road = new THREE.Group();
    scene.add(this.road);
    buildRoad(this.road);
    buildHarbor(this.road);
    this.locator.rotation.x = -Math.PI / 2;
    scene.add(this.locator);

    this.units = new THREE.InstancedMesh(makeTrooper(true), armorMaterial, MAX_VISUAL);
    this.units.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.units.count = 0;
    this.units.frustumCulled = false;
    scene.add(this.units);
    this.allies = new THREE.InstancedMesh(makeTrooper(false), armorMaterial, 2500);
    this.allies.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.allies.count = 0;
    this.allies.frustumCulled = false;
    this.pilot.scale.setScalar(0.92);
    this.pilot.rotation.y = Math.PI;
    this.pilot.castShadow = true;
    scene.add(this.allies, this.pilot);

    this.blobs = makeShadowBlobs();
    scene.add(this.blobs);

    this.cannons = new THREE.InstancedMesh(makeRover(), armorMaterial, 64);
    this.cannons.count = 0;
    this.cannons.frustumCulled = false;
    this.cannons.castShadow = true;
    scene.add(this.cannons);

    this.panels = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.6, 1.0), materials.panelBlue, 24);
    this.panels.count = 0;
    this.panels.frustumCulled = false;
    const panelColors = new Float32Array(24 * 3).fill(1);
    this.panels.instanceColor = new THREE.InstancedBufferAttribute(panelColors, 3);
    scene.add(this.panels);
    // Shared label textures: "+1" and "+99" with black outline.
    this.panelTexPlus1 = makeLabelTexture('+1', { width: 256, height: 160 });
    this.panelTexPlus99 = makeLabelTexture('+99', { width: 256, height: 160 });
    materials.panelText.map = this.panelTexPlus1;
    materials.panelGoldText.map = this.panelTexPlus99;
    // Text quads riding on the panels; one instanced draw per variant so the
    // correct texture applies without per-instance texture switching.
    this.panelText1 = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1.6, 1.0),
      materials.panelText,
      24,
    );
    this.panelText1.count = 0;
    this.panelText1.frustumCulled = false;
    this.panelText99 = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1.6, 1.0),
      materials.panelGoldText,
      24,
    );
    this.panelText99.count = 0;
    this.panelText99.frustumCulled = false;
    scene.add(this.panelText1, this.panelText99);

    this.effects = new Effects(scene, balance.limits.effectParticlesHigh);
    this.lastVisual = visualLimit;
  }

  setVisualLimit(limit: number): void {
    this.lastVisual = limit;
  }

  // ---- walls & elites (created once per stage) -------------------------

  syncStage(sim: Simulation): void {
    const scene = this.renderer.scene;
    for (const wall of sim.walls) {
      const mesh = buildGate(wall.maxHp > 10);
      mesh.position.set(wall.x, 0, wall.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      scene.add(mesh);
      const tex = makeLabelTexture(String(wall.hp), { height: 128 });
      const label = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }),
      );
      label.scale.set(1.7, 0.85, 1);
      label.position.set(wall.x, 1.52, wall.z + 0.72);
      scene.add(label);
      this.wallMeshes.set(wall.id, { mesh, label, tex, lastHp: wall.hp });
    }
    for (const elite of sim.elites) this.addElite(elite);
  }

  private addElite(elite: EliteState) {
    const boss = elite.kind === 'boss';
    const attack = boss ? new SiegeTank() : new EliteAttack(elite.maxHp > 150 ? 1.32 : 1.04);
    const group = attack.root;
    group.name = elite.id;
    const barTex = makeLabelTexture(String(elite.hp), { height: 128 });
    const bar = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 0.62),
      new THREE.MeshBasicMaterial({
        map: barTex,
        transparent: true,
        depthWrite: false,
        depthTest: false,
      }),
    );
    bar.position.y = boss ? 4.5 : elite.maxHp > 150 ? 3.95 : 3.15;
    const hp = new THREE.Mesh(
      new THREE.PlaneGeometry(1.75, 0.1),
      new THREE.MeshBasicMaterial({ color: '#ff7158' }),
    );
    hp.geometry.translate(0.875, 0, 0);
    hp.position.set(-0.875, -0.28, 0.008);
    bar.add(hp);
    group.add(bar);
    group.position.set(elite.x, 0, elite.z);
    this.renderer.scene.add(group);
    const entry = {
      group,
      bar,
      barTex,
      lastHp: elite.hp,
      dead: false,
      deathT: 0,
      attack,
    };
    this.eliteMeshes.set(elite.id, entry);
    return entry;
  }

  resetStage(): void {
    for (const { mesh, label, tex } of this.wallMeshes.values()) {
      this.renderer.scene.remove(mesh, label);
      mesh.traverse((o) => {
        if (o instanceof THREE.InstancedMesh) o.dispose();
        if (o instanceof THREE.Mesh || o instanceof THREE.Line) o.geometry.dispose();
      });
      (label.material as THREE.SpriteMaterial).dispose();
      tex.dispose();
    }
    this.wallMeshes.clear();
    for (const { group, barTex, attack } of this.eliteMeshes.values()) {
      if (attack instanceof EliteAttack) attack.disposeMaterials();
      this.renderer.scene.remove(group);
      group.traverse((o) => {
        if (o instanceof THREE.InstancedMesh) o.dispose();
        if (o instanceof THREE.Mesh || o instanceof THREE.Line) o.geometry.dispose();
      });
      group.traverse((o) => {
        if (o instanceof THREE.Mesh && (o.material instanceof THREE.MeshBasicMaterial || o.material instanceof THREE.ShaderMaterial))
          o.material.dispose();
      });
      barTex.dispose();
    }
    this.eliteMeshes.clear();
    this.effects.reset();
  }

  // ---- per-frame -------------------------------------------------------

  update(sim: Simulation, alpha: number, dt: number, x = sim.playerX, lean = 0): void {
    this.updateUnits(sim, alpha);
    this.updateCannons(sim, alpha, x, this.reduced ? 0 : lean);
    this.updateWalls(sim);
    this.updateElites(sim, alpha, dt);
    this.updatePanels(sim);
    this.effects.update(dt);
  }

  private updateUnits(sim: Simulation, alpha: number): void {
    const pool = sim.units;
    this.units.count = 0;
    this.allies.count = 0;
    let blobIdx = 0;
    for (let i = 0; i < pool.size; i++) {
      if (pool.alive[i] === 0) continue;
      const blue = pool.team[i] === 0;
      const batch = blue ? this.allies : this.units;
      const limit = blue ? this.allies.instanceMatrix.count : this.lastVisual;
      if (batch.count >= Math.min(limit, batch.instanceMatrix.count)) continue;
      if (!blue && pool.aliveRed > 1300 && i % 3 === 1) continue;
      const x = THREE.MathUtils.lerp(pool.prevX[i], pool.px[i], alpha);
      const z = THREE.MathUtils.lerp(pool.prevZ[i], pool.pz[i], alpha);
      const stride = Math.sin(pool.age[i] * 15 + i);
      tmpE.set(0.07, blue ? Math.PI : 0, stride * 0.08);
      tmpQ.setFromEuler(tmpE);
      tmpV.set(x, Math.abs(stride) * 0.035, z);
      tmpS.setScalar(0.92 + (i % 5) * 0.025);
      tmpM.compose(tmpV, tmpQ, tmpS);
      batch.setMatrixAt(batch.count++, tmpM);
      if (blobIdx < this.blobs.instanceMatrix.count) {
        tmpM.makeTranslation(x, 0, z);
        this.blobs.setMatrixAt(blobIdx++, tmpM);
      }
    }
    this.units.instanceMatrix.needsUpdate = true;
    this.allies.instanceMatrix.needsUpdate = true;
    this.blobs.count = blobIdx;
    this.blobs.instanceMatrix.needsUpdate = true;
  }

  setPilot(kind: Operator) {
    if (this.pilot.name === kind) return;
    const replacement = pilot(kind, true);
    this.pilot.geometry.dispose();
    this.pilot.geometry = replacement.geometry;
    this.pilot.name = kind;
    replacement.material.dispose();
  }

  private updateCannons(sim: Simulation, alpha: number, playerX: number, lean: number): void {
    const recoil = sim.phase === 'playing' ? Math.sin((sim.tick + alpha) * 0.8) * 0.018 : 0;
    this.pilot.rotation.set(0, Math.PI - lean * .22, lean * .15);
    this.locator.position.set(playerX, .04, .42);
    this.locator.visible = sim.cannonCount > 0;
    this.pilot.visible = sim.cannonCount > 0;
    const n = Math.min(sim.cannonCount, 48);
    this.cannons.count = n;
    const columns = n > 16 ? 6 : 4;
    const compact = n > 16 ? 0.72 : 1;
    const { rowSpacing, columnSpacing } = balance.cannon;
    for (let i = 0; i < n; i++) {
      const col = i % columns;
      const row = Math.floor(i / columns);
      const width = Math.min(columns, n - row * columns);
      const ox = (col - (width - 1) / 2) * columnSpacing * compact;
      const oz = row * rowSpacing * compact;
      // Clamp the formation inside the road.
      const x = Math.max(-5.0, Math.min(5.0, playerX + ox));
      if (i === Math.floor(width / 2)) {
        this.pilot.position.set(x, .46 * compact + recoil, balance.road.playerZ + .5);
      }
      tmpE.set(0, -lean * .12, -lean * .055);
      tmpQ.setFromEuler(tmpE);
      tmpV.set(x, 0, balance.road.playerZ + 0.4 + oz);
      tmpS.setScalar(compact);
      tmpM.compose(tmpV, tmpQ, tmpS);
      this.cannons.setMatrixAt(i, tmpM);
    }
    this.cannons.instanceMatrix.needsUpdate = true;
  }

  private updateWalls(sim: Simulation): void {
    for (const wall of sim.walls) {
      const entry = this.wallMeshes.get(wall.id);
      if (!entry) continue;
      if (wall.status === 'destroyed') {
        if (entry.mesh.visible) {
          entry.mesh.visible = false;
          entry.label.visible = false;
          this.effects.debris(wall.x, wall.z, 16);
        }
        continue;
      }
      if (wall.hp !== entry.lastHp) {
        entry.lastHp = wall.hp;
        updateLabelTexture(entry.tex, String(Math.max(0, Math.ceil(wall.hp))));
        // Cracks appear as HP drops.
        const frac = wall.hp / wall.maxHp;
        const s = frac <= 0.25 ? 1.03 : frac <= 0.5 ? 1.02 : frac <= 0.75 ? 1.01 : 1;
        entry.mesh.scale.set(s, 1, s);
        entry.mesh.children
          .filter((o) => o.name.startsWith('crack'))
          .forEach((o, i) => {
            o.visible = frac <= 0.75 - i * 0.25;
          });
        if (frac <= 0.75) this.effects.debris(wall.x, wall.z + 0.6, 3);
      }
    }
  }

  private updateElites(sim: Simulation, alpha: number, dt: number): void {
    for (const elite of sim.elites) {
      const entry = this.eliteMeshes.get(elite.id) ?? this.addElite(elite);
      const z = elite.prevZ + (elite.z - elite.prevZ) * alpha;
      entry.group.position.z = z;
      entry.group.position.x = THREE.MathUtils.lerp(elite.prevX, elite.x, alpha);
      const stride = Math.sin(sim.elapsed * 7.5 + (elite.maxHp > 150 ? 1.3 : 0));
      if (elite.alive) {
        if (entry.attack instanceof SiegeTank) entry.attack.update(elite, sim.elapsed, alpha);
        else entry.attack.update(elite, sim.elapsed, sim.playerX, stride);
      }
      entry.bar.quaternion.copy(this.renderer.camera.quaternion);
      entry.bar.children[0].scale.x = elite.hp / elite.maxHp;
      const hpText = String(Math.max(0, Math.ceil(elite.hp)));
      if (!entry.dead && hpText !== String(entry.lastHp)) {
        entry.lastHp = elite.hp;
        updateLabelTexture(entry.barTex, hpText);
      }
      if (!elite.alive && !entry.dead) {
        entry.dead = true;
        entry.deathT = 0;
        entry.attack.defeat();
        entry.bar.visible = false;
        if (elite.kind !== 'boss') this.effects.debris(elite.x, z, 14);
      }
      if (entry.dead && entry.attack instanceof SiegeTank) {
        entry.attack.showDestruction(sim.destructionTime, this.reduced);
      } else if (entry.dead) {
        // Short fall-over animation; the corpse is removed afterwards.
        entry.deathT += dt;
        if (elite.kind === 'ace') entry.group.rotation.x = Math.min(Math.PI / 2, entry.deathT * 2.5);
        if (entry.deathT > 2.5) entry.group.visible = false;
      }
    }
  }

  private updatePanels(sim: Simulation): void {
    let idx = 0;
    let idx1 = 0;
    let idx99 = 0;
    for (const up of sim.upgrades) {
      if (up.collected || idx >= 24 || up.z > 14) continue;
      tmpE.set(-0.12, 0, 0);
      tmpQ.setFromEuler(tmpE);
      tmpV.set(up.x, 0.48, up.z);
      tmpS.setScalar(1);
      tmpM.compose(tmpV, tmpQ, tmpS);
      this.panels.setMatrixAt(idx, tmpM);
      // Gold tint for +99 panels.
      if (up.value === 99) this.panels.instanceColor?.setXYZ(idx, 1.0, 0.43, 0.035);
      else this.panels.instanceColor?.setXYZ(idx, 0.035, 0.46, 0.59);
      // Text quad rides slightly above the panel face.
      tmpV.y += 0.02;
      tmpV.z += 0.02;
      tmpM.compose(tmpV, tmpQ, tmpS);
      if (up.value === 99) {
        if (idx99 < 24) this.panelText99.setMatrixAt(idx99++, tmpM);
      } else if (idx1 < 24) {
        this.panelText1.setMatrixAt(idx1++, tmpM);
      }
      idx++;
    }
    this.panelText1.count = idx1;
    this.panelText1.instanceMatrix.needsUpdate = true;
    this.panelText99.count = idx99;
    this.panelText99.instanceMatrix.needsUpdate = true;
    this.panels.count = idx;
    this.panels.instanceMatrix.needsUpdate = true;
    if (this.panels.instanceColor) this.panels.instanceColor.needsUpdate = true;
  }
}
