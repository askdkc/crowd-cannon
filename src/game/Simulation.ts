import { laneStep, moveToLane } from '../../mob-rush-fixed/assets/lane-controls.js';
import { balance } from './balance';
import type { Stage, StageElites } from './stages/bridge-01';
import { bridge01 } from './stages/bridge-01';
import { createRng, rngRange, type Rng } from './rng';
import type {
  EliteState,
  GameEvent,
  GamePhase,
  GameSnapshot,
  GameStats,
  InputFrame,
  UpgradeLaneState,
  UpgradeState,
  WallState,
} from './types';

const STEP = 1 / balance.simulationHz;
const ROAD_HALF = balance.road.width / 2;
const WALL_WIDTH = 2.2;
const WALL_DEPTH = 1.0;
const MAX_UNITS = 20000;

// A slot is either live or on the free list, never both.
class UnitPool {
  readonly px = new Float32Array(MAX_UNITS);
  readonly pz = new Float32Array(MAX_UNITS);
  readonly shotTargetX = new Float32Array(MAX_UNITS);
  readonly prevX = new Float32Array(MAX_UNITS);
  readonly prevZ = new Float32Array(MAX_UNITS);
  readonly count = new Uint32Array(MAX_UNITS);
  readonly age = new Float32Array(MAX_UNITS);
  readonly alive = new Uint8Array(MAX_UNITS);
  readonly team = new Uint8Array(MAX_UNITS); // 0 = blue, 1 = red
  size = 0;
  aliveBlue = 0;
  aliveRed = 0;
  private readonly free: number[] = [];

  constructor() {
    this.clear();
  }

  clear(): void {
    this.size = 0;
    this.aliveBlue = 0;
    this.aliveRed = 0;
    this.free.length = 0;
    this.alive.fill(0);
  }

  spawn(x: number, z: number, team: 0 | 1, count: number): number {
    let i: number;
    if (this.free.length > 0) {
      i = this.free.pop() as number;
    } else if (this.size < MAX_UNITS) {
      i = this.size++;
    } else {
      return -1;
    }
    this.px[i] = x;
    this.pz[i] = z;
    this.shotTargetX[i] = x;
    this.prevX[i] = x;
    this.prevZ[i] = z;
    this.count[i] = count;
    this.age[i] = 0;
    this.team[i] = team;
    this.alive[i] = 1;
    if (team === 0) this.aliveBlue += this.count[i];
    else this.aliveRed += this.count[i];
    return i;
  }

  kill(i: number): void {
    if (this.alive[i] === 0) return;
    if (this.team[i] === 0) this.aliveBlue -= this.count[i];
    else this.aliveRed -= this.count[i];
    this.alive[i] = 0;
    this.free.push(i);
  }

  get(i: number): boolean {
    return this.alive[i] > 0;
  }
}

// Uniform grid over the road plane. Rebuilt each tick for red units; blue
// units query swept cells.
class SpatialGrid {
  readonly cell = 0.8;
  private readonly cols: number;
  private readonly rows: number;
  private readonly head: Int32Array;
  private readonly next = new Int32Array(MAX_UNITS);

  constructor() {
    this.cols = Math.ceil((balance.road.width + 8) / this.cell);
    this.rows = Math.ceil((balance.road.length + 20) / this.cell);
    this.head = new Int32Array(this.cols * this.rows);
  }

  col(x: number): number {
    return Math.min(this.cols - 1, Math.max(0, Math.floor((x + ROAD_HALF + 4) / this.cell)));
  }

  row(z: number): number {
    return Math.min(this.rows - 1, Math.max(0, Math.floor((z + balance.road.length + 14) / this.cell)));
  }

  build(pool: UnitPool): void {
    this.head.fill(-1);
    for (let i = 0; i < pool.size; i++) {
      if (pool.alive[i] === 0 || pool.team[i] !== 1) continue;
      const c = this.col(pool.px[i]);
      const r = this.row(pool.pz[i]);
      const k = r * this.cols + c;
      this.next[i] = this.head[k] as number;
      this.head[k] = i;
    }
  }

  // Visits red units whose cell intersects the swept AABB (expanded by pad).
  sweep(
    x0: number,
    z0: number,
    x1: number,
    z1: number,
    pad: number,
    visit: (i: number) => void,
  ): void {
    const minX = Math.min(x0, x1) - pad;
    const maxX = Math.max(x0, x1) + pad;
    const minZ = Math.min(z0, z1) - pad;
    const maxZ = Math.max(z0, z1) + pad;
    const c0 = this.col(minX);
    const c1 = this.col(maxX);
    const r0 = this.row(minZ);
    const r1 = this.row(maxZ);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        let i = this.head[r * this.cols + c] as number;
        while (i >= 0) {
          visit(i);
          i = this.next[i] as number;
        }
      }
    }
  }
}

export interface SimulationOptions {
  stage?: Stage;
}

export class Simulation {
  readonly stage: Stage;
  phase: GamePhase = 'ready';
  tick = 0;
  elapsed = 0;
  destructionTime = 0;

  private rng: Rng;
  readonly units = new UnitPool();
  private grid = new SpatialGrid();

  playerX = 0;
  playerTargetX = 0;
  cannonCount = 0;
  bridgeHealth: number = balance.defense.capacity;
  private shotAccumulator = 0;
  private sweepColumn = 3;
  private infantryAtBridge = false;
  private ramAccumulator = 0;
  private hullCooldown = 0;

  walls: WallState[] = [];
  elites: EliteState[] = [];
  private pendingBoss?: StageElites;
  lanes: UpgradeLaneState[] = [];
  upgrades: UpgradeState[] = [];
  private nextUpgradeId = 1;
  allWavesSpawned = false;
  private waveSpawnAccumulator = 0;

  stats: GameStats = { redDefeated: 0, blueConsumed: 0, cannonLosses: 0, pickups: 0 };

  events: GameEvent[] = [];

  constructor(options: SimulationOptions = {}) {
    this.stage = options.stage ?? bridge01;
    this.rng = createRng(this.stage.seed);
    this.reset();
  }

  // Full re-initialisation: world, accumulators, spawn queues, events,
  // timers, pickups, rng. Retries must not keep any simulation state.
  reset(stage: Stage = this.stage): void {
    this.rng = createRng(stage.seed);
    this.phase = 'ready';
    this.tick = 0;
    this.elapsed = 0;
    this.destructionTime = 0;
    this.units.clear();
    this.playerX = stage.player.x;
    this.playerTargetX = stage.player.x;
    this.cannonCount = stage.player.cannonCount;
    this.bridgeHealth = balance.defense.capacity;
    this.shotAccumulator = 0;
    this.sweepColumn = 3;
    this.infantryAtBridge = false;
    this.ramAccumulator = 0;
    this.hullCooldown = 0;
    this.waveSpawnAccumulator = 0;
    this.allWavesSpawned = false;
    this.nextUpgradeId = 1;
    this.stats = { redDefeated: 0, blueConsumed: 0, cannonLosses: 0, pickups: 0 };
    this.events = [];

    this.walls = stage.walls.map((w) => ({
      id: w.id,
      x: w.x,
      z: w.z,
      hp: w.hp,
      maxHp: w.hp,
      unitDamage: w.unitDamage,
      width: WALL_WIDTH,
      depth: WALL_DEPTH,
      status: 'intact',
      unlocks: w.unlocks,
    }));

    this.elites = stage.elites.map((spec) => createElite(spec, 'ace'));
    this.pendingBoss = stage.finalBoss;

    this.lanes = stage.upgrades.map((u) => ({
      id: u.id,
      x: u.x,
      value: u.value,
      releaseDelay: u.releaseDelay,
      interval: u.interval,
      count: u.count,
      released: false,
      spawnTimer: u.releaseDelay,
      spawned: 0,
      collected: 0,
    }));
    this.upgrades = [];

    // Initial crowd: deep jittered lattice filling the full area (multiple
    // layers deep) so it reads as one thick red mass like the reference.
    const c = stage.initialCrowd;
    let placed = 0;
    let attempts = 0;
    while (placed < c.count && attempts < c.count * 8) {
      attempts++;
      const x = rngRange(this.rng, c.xMin, c.xMax);
      const z = rngRange(this.rng, c.zMin, c.zMax);
      if (this.units.spawn(x, z, 1, 1) < 0) break; // pool full
      placed++;
    }
  }

  start(): void {
    if (this.phase === 'ready' || this.phase === 'victory' || this.phase === 'defeat') {
      if (this.phase !== 'ready') this.reset();
      this.phase = 'playing';
    }
  }

  pause(): void {
    if (this.phase === 'playing') this.phase = 'paused';
  }

  resume(): void {
    if (this.phase === 'paused') this.phase = 'playing';
  }

  drainEvents(): GameEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  // One fixed tick. Order follows PLAN section 7.4.
  step(dt: number, input: InputFrame): void {
    if (this.phase === 'destroying') {
      this.destructionTime = Math.min(balance.boss.destructionDuration, this.destructionTime + dt);
      if (this.destructionTime >= balance.boss.destructionDuration) this.finishVictory();
      return;
    }
    if (this.phase !== 'playing') return;
    this.tick++;
    this.elapsed += dt;

    // 1. input & player follow
    if (input.moveAxis !== 0) {
      this.playerTargetX += input.moveAxis * balance.input.maxSpeed * dt;
    } else {
      this.playerTargetX = input.targetX;
    }
    this.playerTargetX = Math.max(-ROAD_HALF + 0.9, Math.min(ROAD_HALF - 0.9, this.playerTargetX));
    const boss = this.elites.some((e) => e.kind === 'boss' && e.alive);
    const step = laneStep(balance.road.laneX[2], boss) * (dt / STEP);
    this.playerX = moveToLane(this.playerX, this.playerTargetX, step);

    // 2. supply, shooting, remember previous positions
    this.spawnWaves(dt);
    this.shoot(dt);
    this.moveAll(dt);

    // 3. grid + collision candidates
    this.grid.build(this.units);

    // 4. resolve contacts: blue vs red / elites / walls
    this.resolveCombat();

    // 5. walls destroyed -> lanes released; move & collect upgrades
    this.updateLanes(dt);
    this.updateUpgrades();

    // 6. red reach / elite attacks -> cannon losses
    this.applyLosses();

    // 7. cull blue lifetime / off-road
    this.cull();

    // 8. outcome
    this.checkOutcome();
  }

  // ---- spawning -------------------------------------------------------

  private spawnWaves(dt: number): void {
    for (const w of this.stage.waves) {
      if (this.elapsed < w.from || this.elapsed > w.to) continue;
      this.waveSpawnAccumulator += w.unitsPerSecond * dt;
      while (this.waveSpawnAccumulator >= 1) {
        this.waveSpawnAccumulator -= 1;
        this.units.spawn(
          rngRange(this.rng, w.xMin, w.xMax),
          w.spawnZ + rngRange(this.rng, -0.4, 0.4),
          1,
          1,
        );
      }
    }
    this.allWavesSpawned = this.stage.waves.every((w) => this.elapsed >= w.to);
  }

  private shoot(dt: number): void {
    if (this.cannonCount <= 0) return;
    // Accumulator-based cadence: average shots match N * rate regardless of fps.
    this.shotAccumulator += this.cannonCount * balance.cannon.shotsPerSecond * dt;
    while (this.shotAccumulator >= 1) {
      this.shotAccumulator -= 1;
      const spread = Math.min(1.05, .35 + (this.cannonCount-1)*.055);
      const sx = Math.max(-5.15,Math.min(5.15,this.playerX + rngRange(this.rng, -spread, spread)));
      const slot = this.units.spawn(sx, balance.road.playerZ - 0.4, 0, 1);
      if (slot >= 0 && Math.abs(this.playerX) < balance.blue.radius) {
        // Seven overlapping firing lines cover the infantry formation in one cycle.
        this.units.shotTargetX[slot] = (this.sweepColumn - 3) * balance.red.formationHalfWidth / 3;
        this.sweepColumn = (this.sweepColumn + 3) % 7;
      }
      this.events.push({ type: 'Shot', x: sx, z: balance.road.playerZ - 0.4, count: 1 });
    }
  }

  // ---- movement -------------------------------------------------------

  private moveAll(dt: number): void {
    const pool = this.units;
    for (let i = 0; i < pool.size; i++) {
      if (pool.alive[i] === 0) continue;
      pool.prevX[i] = pool.px[i];
      pool.prevZ[i] = pool.pz[i];
      if (pool.team[i] === 0) {
        const dx = pool.shotTargetX[i] - pool.px[i];
        pool.px[i] += Math.sign(dx) * Math.min(Math.abs(dx), balance.blue.speed * dt * .75);
        pool.pz[i] -= balance.blue.speed * dt;
      } else {
        pool.pz[i] += balance.red.speed * dt;
      }
      pool.age[i] += dt;
    }
  }

  // ---- combat ---------------------------------------------------------

  private resolveCombat(): void {
    const pool = this.units;
    for (let i = 0; i < pool.size; i++) {
      if (pool.alive[i] === 0 || pool.team[i] !== 0) continue;
      const radius = balance.blue.radius;
      let target: number = -1;
      let targetT = Number.POSITIVE_INFINITY;

      // red soldiers: swept-cell query, nearest hit along the sweep wins.
      this.grid.sweep(pool.prevX[i], pool.prevZ[i], pool.px[i], pool.pz[i], radius + balance.red.radius, (r) => {
        if (pool.alive[r] === 0 || pool.team[r] !== 1) return;
        if (circleTouch(pool.prevX[i], pool.prevZ[i], pool.px[i], pool.pz[i], radius, pool.px[r], pool.pz[r], balance.red.radius)) {
          const t = segT(pool.prevX[i], pool.prevZ[i], pool.px[i], pool.pz[i], pool.px[r], pool.pz[r]);
          if (t < targetT) {
            targetT = t;
            target = r;
          }
        }
      });

      // walls: AABB hit on the swept segment.
      let wallTarget: WallState | null = null;
      let wallT = Number.POSITIVE_INFINITY;
      for (const wall of this.walls) {
        if (wall.status === 'destroyed') continue;
        const t = sweptAabbTime(
          pool.prevX[i],
          pool.prevZ[i],
          pool.px[i],
          pool.pz[i],
          wall.x,
          wall.z,
          wall.width / 2 + radius,
          wall.depth / 2 + radius,
        );
        if (t !== null && t < wallT) {
          wallT = t;
          wallTarget = wall;
        }
      }

      // elites: circle approximations.
      let eliteTarget: EliteState | null = null;
      let eliteT = Number.POSITIVE_INFINITY;
      for (const elite of this.elites) {
        if (!elite.alive) continue;
        const t = elite.kind === 'boss'
          ? sweptAabbTime(pool.prevX[i], pool.prevZ[i], pool.px[i], pool.pz[i],
              elite.x, elite.z, balance.boss.width / 2 + radius, balance.boss.depth / 2 + radius)
          : sweptCircleTime(pool.prevX[i], pool.prevZ[i], pool.px[i], pool.pz[i],
              elite.x, elite.z, balance.elite.radius + radius);
        if (t !== null && t < eliteT) {
          eliteT = t;
          eliteTarget = elite;
        }
      }

      // Deterministic priority on exact ties: red < wall < elite, then lowest id.
      if (target >= 0 && (wallTarget === null || targetT <= wallT) && (eliteTarget === null || targetT <= eliteT)) {
        pool.kill(target);
        pool.kill(i);
        this.stats.blueConsumed += 1;
        this.stats.redDefeated += 1;
        this.events.push({ type: 'UnitClash', x: pool.px[i], z: pool.pz[i], count: 1 });
        continue;
      }
      if (wallTarget !== null && (eliteTarget === null || wallT <= eliteT)) {
        const dmg = Math.min(wallTarget.hp, wallTarget.unitDamage);
        wallTarget.hp -= dmg;
        this.stats.blueConsumed += 1;
        if (wallTarget.hp <= 0) {
          wallTarget.hp = 0;
          wallTarget.status = 'destroyed';
          this.events.push({ type: 'WallDestroyed', id: wallTarget.id, laneId: wallTarget.unlocks });
        } else {
          this.events.push({ type: 'WallHit', id: wallTarget.id, hp: wallTarget.hp });
        }
        pool.kill(i);
        continue;
      }
      if (eliteTarget !== null) {
        const dmg = Math.min(eliteTarget.hp, balance.combat.blueVsElite);
        eliteTarget.hp -= dmg;
        this.stats.blueConsumed += 1;
        this.events.push({ type: 'EliteHit', id: eliteTarget.id, hp: Math.max(0, eliteTarget.hp) });
        if (eliteTarget.hp <= 0) {
          eliteTarget.hp = 0;
          eliteTarget.alive = false;
          this.stats.redDefeated += 1;
          this.events.push({ type: 'EliteDefeated', id: eliteTarget.id, x: eliteTarget.x, z: eliteTarget.z });
        }
        pool.kill(i);
      }
    }

    // Elite movement happens with a light attack check inside updateLanes? No:
    // elites are entities of step 6; done in applyLosses.
  }

  // ---- elite behaviour + cannon losses -------------------------------

  private updateElitesAndLosses(dt: number): void {
    for (const elite of this.elites) {
      if (!elite.alive) continue;
      elite.prevX = elite.x;
      elite.prevZ = elite.z;
      if (elite.kind === 'boss') {
        this.updateBoss(elite, dt);
        continue;
      }
      elite.z = Math.min(-1.1, elite.z + balance.elite.speed * dt);
      if (elite.z >= balance.elite.contactZ) {
        const distance = this.playerX - elite.x;
        elite.x += Math.sign(distance)*Math.min(Math.abs(distance),dt*.65);
      }
      if (elite.z < balance.elite.contactZ || Math.abs(elite.x - this.playerX) > balance.elite.reachX) continue;
      elite.attackCooldown -= dt;
      if (elite.attackCooldown <= 0 && this.cannonCount > 0) {
        elite.attackCooldown = balance.elite.attackInterval;
        elite.lastStrike = { at: this.elapsed, x: this.playerX };
        this.loseCannons(balance.elite.cannonLossPerHit);
      }
    }
  }

  private updateBoss(boss: EliteState, dt: number): void {
    const attack = balance.boss;
    boss.attackCooldown -= dt;
    let volley = boss.volley;
    if (!volley && boss.attackCooldown <= attack.warning) {
      const xs = balance.road.laneX;
      const target = xs.reduce<number>((near, x) =>
        Math.abs(x - this.playerX) < Math.abs(near - this.playerX) ? x : near, xs[0]);
      const lanes = [target];
      if (boss.hp < boss.maxHp * 0.5) {
        // An outer lane always has an adjacent escape route.
        lanes.push(target === 0 ? xs[this.tick % 2 === 0 ? 0 : 2] : -target);
      }
      const muzzleZ = boss.z + attack.muzzleZ;
      boss.volley = volley = { lanes, z: muzzleZ, prevZ: muzzleZ, firedAt: null, impactAt: null };
    }
    if (!volley) return;
    if (volley.firedAt === null) {
      if (boss.attackCooldown <= 0) {
        volley.firedAt = this.elapsed;
        boss.attackCooldown = boss.hp < boss.maxHp * 0.5 ? attack.rapidInterval : attack.interval;
        this.events.push({ type: 'TankFired' });
      }
      return;
    }
    if (volley.impactAt !== null) {
      if (this.elapsed - volley.impactAt > attack.impactDuration) boss.volley = null;
      return;
    }
    volley.prevZ = volley.z;
    volley.z = Math.min(balance.road.playerZ, volley.z + attack.shellSpeed * dt);
    if (volley.z >= balance.road.playerZ) {
      volley.impactAt = this.elapsed;
      if (volley.lanes.some((x) => Math.abs(this.playerX - x) <= attack.blastRadius)) {
        const losses = Math.max(attack.minCannonLoss, Math.ceil(this.cannonCount * attack.squadDamageFraction));
        this.loseCannons(losses);
      }
    }
  }

  private applyLosses(): void {
    this.hullCooldown = Math.max(0,this.hullCooldown-STEP);
    this.updateElitesAndLosses(STEP);
    const pool = this.units;
    const reachZ = balance.road.playerZ - 0.9;
    let rammed = 0;
    this.infantryAtBridge = false;
    for (let i = 0; i < pool.size; i++) {
      if (pool.alive[i] === 0 || pool.team[i] !== 1) continue;
      if (pool.pz[i] >= reachZ && pool.pz[i] <= .45 && Math.abs(pool.px[i] - this.playerX) < 1.4) {
        rammed += pool.count[i];
        pool.kill(i);
      } else if (pool.pz[i] >= balance.defense.lineZ) {
        this.bridgeHealth = Math.max(0, this.bridgeHealth - pool.count[i]);
        pool.kill(i);
      } else if (pool.pz[i] >= balance.defense.lineZ - balance.defense.warningDistance) {
        this.infantryAtBridge = true;
      }
    }
    if (rammed > 0) {
      this.ramAccumulator += rammed;
      const perLoss = balance.cannon.breachHitsPerLoss;
      if (this.ramAccumulator >= perLoss) {
        this.ramAccumulator %= perLoss;
        this.loseCannons(1);
      }
    }
  }

  private loseCannons(n: number): void {
    if(this.hullCooldown > 0)return;
    this.hullCooldown = balance.cannon.damageGrace;
    const before = this.cannonCount;
    this.cannonCount = Math.max(0, this.cannonCount - n);
    const lost = before - this.cannonCount;
    if (lost > 0) {
      this.stats.cannonLosses += lost;
      this.events.push({ type: 'CannonLost', count: lost, remaining: this.cannonCount });
    }
  }

  // ---- upgrade lanes --------------------------------------------------

  private laneUnlocked(laneId: string): boolean {
    return this.walls.some((w) => w.unlocks === laneId && w.status === 'destroyed');
  }

  private updateLanes(dt: number): void {
    for (const lane of this.lanes) {
      if (!lane.released) {
        if (this.laneUnlocked(lane.id)) {
          lane.released = true;
          lane.spawnTimer = lane.releaseDelay;
        }
        continue;
      }
      const needsBossSupply = lane.value === 99 && lane.collected < 2
        && this.elites.some((e) => e.kind === 'boss' && e.alive);
      if (lane.spawned < lane.count || needsBossSupply) {
        lane.spawnTimer -= dt;
        if (lane.spawnTimer <= 0) {
          lane.spawnTimer += lane.interval;
          lane.spawned++;
          this.upgrades.push({
            id: this.nextUpgradeId++,
            laneId: lane.id,
            x: lane.x,
            z: this.walls.find(w => w.unlocks === lane.id)!.z - 1,
            value: lane.value,
            collected: false,
          });
        }
      }
    }
    for (const up of this.upgrades) {
      up.z += balance.upgrade.speed * STEP;
    }
  }

  private updateUpgrades(): void {
    const reachZ = balance.road.playerZ - 0.2;
    for (const up of this.upgrades) {
      if (up.collected) continue;
      const nearPlayer =
        Math.abs(up.x - this.playerX) <= balance.upgrade.pickupHalfWidth &&
        Math.abs(up.z - reachZ) <= balance.upgrade.pickupHalfDepth;
      if (nearPlayer) {
        up.collected = true;
        this.cannonCount += up.value;
        this.stats.pickups++;
        const lane = this.lanes.find((l) => l.id === up.laneId);
        if (lane) lane.collected++;
        this.events.push({ type: 'UpgradeCollected', id: up.id, value: up.value, cannonCount: this.cannonCount });
      } else if (up.z > balance.road.playerZ + 6) {
        up.collected = true; // expired past the player
      }
    }
    this.upgrades = this.upgrades.filter((u) => !u.collected || u.z <= balance.road.playerZ + 6);
  }

  // ---- culling & outcome ----------------------------------------------

  private cull(): void {
    const pool = this.units;
    for (let i = 0; i < pool.size; i++) {
      if (pool.alive[i] === 0) continue;
      if (pool.team[i] === 0 && (pool.age[i] > balance.blue.lifetime || pool.pz[i] < -balance.road.length / 2 - 6)) {
        pool.kill(i);
        this.stats.blueConsumed += 1;
      } else if (pool.pz[i] > balance.road.playerZ + 8) {
        pool.kill(i);
      }
    }
    // Compact free list bookkeeping is not needed for correctness.
  }

  // Exposed for fixtures/tests: evaluates victory/defeat without a full step.
  checkOutcome(): void {
    if (this.phase !== 'playing') return;
    if (this.cannonCount <= 0 || this.bridgeHealth === 0) {
      this.phase = 'defeat';
      this.events.push({ type: 'GameEnded', result: 'defeat' });
      return;
    }
    const elitesAlive = this.elites.some((e) => e.alive);
    if (this.allWavesSpawned && this.units.aliveRed <= 0 && !elitesAlive) {
      if (this.pendingBoss) {
        this.elites.push(createElite(this.pendingBoss, 'boss'));
        this.pendingBoss = undefined;
        return;
      }
      if (this.elites.some((e) => e.kind === 'boss')) {
        this.phase = 'destroying';
        this.units.clear();
        this.upgrades = [];
        this.events.push({ type: 'TankDestroyed' });
      } else {
        this.finishVictory();
      }
    }
  }

  private finishVictory(): void {
    this.phase = 'victory';
    this.events.push({ type: 'GameEnded', result: 'victory' });
  }

  snapshot(): GameSnapshot {
    return {
      phase: this.phase,
      tick: this.tick,
      elapsed: this.elapsed,
      playerX: this.playerX,
      cannonCount: this.cannonCount,
      redAlive: this.units.aliveRed,
      blueAlive: this.units.aliveBlue,
      bridgeHealth: this.bridgeHealth,
      infantryAtBridge: this.infantryAtBridge,
      walls: this.walls.map((w) => ({ id: w.id, hp: w.hp, maxHp: w.maxHp, status: w.status })),
      elites: this.elites.map((e) => ({ kind: e.kind, id: e.id, hp: e.hp, maxHp: e.maxHp, alive: e.alive })),
      lanes: this.lanes.map((l) => ({ id: l.id, released: l.released, collected: l.collected })),
      stats: { ...this.stats },
      seed: this.stage.seed,
    };
  }
}

function createElite(spec: StageElites, kind: EliteState['kind']): EliteState {
  return {
    ...spec, kind, maxHp: spec.hp, prevX: spec.x, prevZ: spec.z, alive: true,
    attackCooldown: kind === 'boss' ? balance.boss.interval : balance.elite.attackInterval,
    volley: null, lastStrike: null,
  };
}

// ---- geometry helpers ---------------------------------------------------

function circleTouch(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  r0: number,
  x2: number,
  z2: number,
  r2: number,
): boolean {
  const rr = r0 + r2;
  const dx = x2 - x1;
  const dz = z2 - z1;
  if (dx * dx + dz * dz <= rr * rr) return true;
  // swept point vs point (blue moves fast): distance from red to segment.
  const sx = x1 - x0;
  const sz = z1 - z0;
  const len2 = sx * sx + sz * sz;
  let t = 0;
  if (len2 > 1e-12) t = Math.max(0, Math.min(1, ((x2 - x0) * sx + (z2 - z0) * sz) / len2));
  const cx = x0 + sx * t - x2;
  const cz = z0 + sz * t - z2;
  return cx * cx + cz * cz <= rr * rr;
}

// First time along segment p0->p1 entering the axis-aligned box, or null.
function sweptAabbTime(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  cx: number,
  cz: number,
  hw: number,
  hd: number,
): number | null {
  const minX = cx - hw;
  const maxX = cx + hw;
  const minZ = cz - hd;
  const maxZ = cz + hd;
  let tMin = 0;
  let tMax = 1;
  const dx = x1 - x0;
  const dz = z1 - z0;
  for (const [p, d, lo, hi] of [
    [x0, dx, minX, maxX],
    [z0, dz, minZ, maxZ],
  ] as const) {
    if (Math.abs(d) < 1e-12) {
      if (p < lo || p > hi) return null;
    } else {
      let t1 = (lo - p) / d;
      let t2 = (hi - p) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tMin = Math.max(tMin, t1);
      tMax = Math.min(tMax, t2);
      if (tMin > tMax) return null;
    }
  }
  return tMin;
}

// First time along segment p0->p1 entering the circle, or null.
function sweptCircleTime(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  cx: number,
  cz: number,
  r: number,
): number | null {
  const sx = x1 - x0;
  const sz = z1 - z0;
  const fx = x0 - cx;
  const fz = z0 - cz;
  const len2 = sx * sx + sz * sz;
  if (len2 < 1e-12) {
    return fx * fx + fz * fz <= r * r ? 0 : null;
  }
  const b = 2 * (fx * sx + fz * sz);
  const c = fx * fx + fz * fz - r * r;
  const disc = b * b - 4 * len2 * c;
  if (disc < 0) return null;
  const sq = Math.sqrt(disc);
  const t1 = (-b - sq) / (2 * len2);
  const t2 = (-b + sq) / (2 * len2);
  if (t2 < 0 || t1 > 1) return null;
  return Math.max(0, Math.min(1, t1));
}

// Position of a point along the segment, for tie ordering.
function segT(x0: number, z0: number, x1: number, z1: number, x2: number, z2: number): number {
  const sx = x1 - x0;
  const sz = z1 - z0;
  const len2 = sx * sx + sz * sz;
  if (len2 < 1e-12) return 1;
  return Math.max(0, Math.min(1, ((x2 - x0) * sx + (z2 - z0) * sz) / len2));
}