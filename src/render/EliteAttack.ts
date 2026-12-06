import * as THREE from 'three';
import { balance } from '../game/balance';
import type { EliteState } from '../game/types';
import { armorMaterial, makeEliteParts, walkingArmor } from './Characters';
import { materials } from './Models';

const smooth = THREE.MathUtils.smoothstep;
const shoulderHeight = 1.39;

export class EliteAttack {
  readonly root = new THREE.Group();
  readonly gait = walkingArmor();
  private readonly pose = new THREE.Group();
  private readonly shoulders = new THREE.Group();
  private readonly body: THREE.Mesh;
  private readonly arms: THREE.Mesh;
  private readonly impact = new THREE.Mesh(
    new THREE.RingGeometry(0.79, 1, 32),
    new THREE.MeshBasicMaterial({ color: 0xffb750, transparent: true, depthWrite: false }),
  );

  constructor(scale: number) {
    const parts = makeEliteParts();
    this.body = new THREE.Mesh(parts.body, this.gait.material);
    this.arms = new THREE.Mesh(parts.arms, armorMaterial);
    this.body.castShadow = this.arms.castShadow = true;
    this.shoulders.name = 'shoulders';
    this.shoulders.position.y = shoulderHeight;
    this.arms.position.y = -shoulderHeight;
    this.shoulders.add(this.arms);
    this.pose.add(this.body, this.shoulders);
    this.pose.scale.setScalar(scale);
    this.pose.rotation.order = 'YXZ';
    this.impact.name = 'impact';
    this.impact.rotation.x = -Math.PI / 2;
    this.impact.visible = false;
    this.root.add(this.pose, this.impact);
  }

  update(elite: EliteState, elapsed: number, playerX: number, stride: number) {
    const { contactZ, reachX, attackInterval } = balance.elite;
    const ready = smooth(elite.z, contactZ - 4, contactZ);
    const inReach = elite.z >= contactZ && Math.abs(playerX - elite.x) <= reachX;
    const progress = inReach ? attackInterval - elite.attackCooldown : 0;
    // Hold the weapon high, then drop it through the last eight ticks of the wind-up.
    const swing = smooth(progress, attackInterval - 0.14, attackInterval);
    const lift = smooth(progress, 0.14, 0.43) * (1 - swing);
    const age = elite.lastStrike ? elapsed - elite.lastStrike.at : Infinity;
    const follow = Math.max(swing, 1 - smooth(age, 0, 0.22));
    const targetX = age < 0.22 && elite.lastStrike ? elite.lastStrike.x : playerX;
    const heading = ready * Math.atan2(targetX - this.root.position.x, balance.road.playerZ - this.root.position.z);

    this.pose.rotation.set(-0.14 * lift + 0.47 * follow, heading + 0.38 * lift - 0.24 * follow, 0.10 * lift);
    const lunge = 0.53 * follow - 0.10 * lift;
    this.pose.position.set(Math.sin(heading) * lunge, Math.abs(stride) * 0.05 * (1 - ready) - 0.06 * follow, Math.cos(heading) * lunge);
    this.shoulders.rotation.set(-0.40 * ready - 1.80 * lift + 0.89 * follow, 0, 0.48 * lift - 0.20 * follow);
    this.gait.stride.value = stride * 0.32 * (1 - ready * 0.85);

    this.impact.visible = age < 0.26;
    if (this.impact.visible && elite.lastStrike) {
      this.impact.position.set(elite.lastStrike.x - this.root.position.x, 0.09, balance.road.playerZ - this.root.position.z);
      this.impact.scale.setScalar(0.35 + 1.25 * smooth(age, 0, 0.26));
      this.impact.material.opacity = 1 - smooth(age, 0.05, 0.26);
    }
  }

  disposeMaterials() {
    this.gait.material.dispose();
  }

  defeat() {
    this.body.material = this.arms.material = materials.eliteDead;
    this.impact.visible = false;
    this.gait.stride.value = 0;
  }
}
