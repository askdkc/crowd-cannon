import { A as Group, pt as Octahedron, nt as Mesh, rt as Material } from './WorldLabels-D45QKlU7.js';
import { TankExplosion } from './tank-explosion.js';

export const CELEBRATION_SECONDS = 2.6;
const shells = [
  { x: -4, top: 8, delay: .12, color: 0xffb32a },
  { x: 4, top: 10, delay: .38, color: 0x42efff },
  { x: .2, top: 12, delay: .65, color: 0xff528e },
];

export class BossCelebration {
  blast = new TankExplosion();
  fireworks = new Group();
  age = CELEBRATION_SECONDS;

  constructor(scene) {
    const shape = new Octahedron(1);
    this.shells = shells.map(({ color }) => {
      const group = new Group();
      const ink = new Material({ color, transparent: true, depthWrite: false });
      const rocket = new Mesh(shape, ink);
      const sparks = Array.from({ length: 24 }, () => new Mesh(shape, ink));
      group.add(rocket, ...sparks);
      this.fireworks.add(group);
      return { group, rocket, sparks, ink };
    });
    scene.add(this.blast.root, this.fireworks);
    this.clear();
  }

  clear() {
    this.age = CELEBRATION_SECONDS;
    this.blast.root.visible = this.fireworks.visible = false;
  }

  launch(x, z, playerZ) {
    this.age = 0;
    this.blast.root.position.set(x, 0, z);
    this.fireworks.position.x = x;
    this.depth = z - playerZ;
  }

  draw(dt, reduced, playerZ) {
    this.age += dt;
    if (this.age >= CELEBRATION_SECONDS) {
      this.clear();
      return;
    }
    this.blast.update(this.age);
    this.blast.root.scale.setScalar(reduced ? .65 : 1);
    // Carry the aerial display into the march as the camera passes the fallen boss.
    this.fireworks.position.z = playerZ + this.depth;
    this.fireworks.visible = true;
    this.shells.forEach(({ group, rocket, sparks, ink }, i) => {
      const { x, top, delay } = shells[i];
      const t = this.age - delay;
      const burst = t - .42;
      group.visible = t >= 0 && burst < 1.42 && (!reduced || i === 0);
      if (!group.visible) return;
      ink.opacity = Math.min(1, (1.42 - burst) * 1.6) * (reduced ? .65 : 1);
      rocket.visible = burst < 0;
      const rise = Math.min(1, t / .42);
      group.position.set(x * rise, 1.7 + top * rise * (2 - rise), 0);
      rocket.scale.set(.15, .65, .15);
      sparks.forEach((spark, j) => {
        spark.visible = burst >= 0;
        if (!spark.visible) return;
        const angle = 2 * Math.PI * j / sparks.length;
        const speed = j % 2 ? 4.8 : 3.4;
        const radius = speed * (1 - Math.exp(-2.8 * burst));
        spark.position.set(Math.cos(angle) * radius, Math.sin(angle) * radius - 2.3 * burst * burst, Math.sin(j * 1.8) * radius * .4);
        spark.scale.set(.11, .37 * (1 - burst / 1.6), .11);
        spark.rotation.z = angle - Math.PI / 2;
      });
    });
  }
}
