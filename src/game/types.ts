export type GamePhase = 'ready' | 'playing' | 'paused' | 'destroying' | 'victory' | 'defeat';
export type Team = 'blue' | 'red';

export interface InputFrame {
  targetX: number;
  moveAxis: -1 | 0 | 1;
}

export interface WallState {
  id: string;
  x: number;
  z: number;
  hp: number;
  maxHp: number;
  unitDamage: number;
  width: number;
  depth: number;
  status: 'intact' | 'breaking' | 'destroyed';
  unlocks: string;
}

export interface TankVolley {
  lanes: number[];
  firedAt: number | null;
  impactAt: number | null;
  z: number;
  prevZ: number;
}

export interface EliteState {
  kind: 'ace' | 'boss';
  volley: TankVolley | null;
  id: string;
  x: number;
  z: number;
  prevX: number;
  prevZ: number;
  hp: number;
  maxHp: number;
  attackCooldown: number;
  lastStrike: { at: number; x: number } | null;
  alive: boolean;
}

export interface UpgradeState {
  id: number;
  laneId: string;
  x: number;
  z: number;
  value: number;
  collected: boolean;
}

export interface UpgradeLaneState {
  id: string;
  x: number;
  value: number;
  releaseDelay: number;
  interval: number;
  count: number;
  released: boolean;
  spawnTimer: number;
  spawned: number;
  collected: number;
}

export interface StageWaves {
  from: number;
  to: number;
  unitsPerSecond: number;
  spawnZ: number;
  xMin: number;
  xMax: number;
}

export type GameEvent =
  | { type: 'UnitClash'; x: number; z: number; count: number }
  | { type: 'Shot'; x: number; z: number; count: number }
  | { type: 'WallHit'; id: string; hp: number }
  | { type: 'WallDestroyed'; id: string; laneId: string }
  | { type: 'UpgradeCollected'; id: number; value: number; cannonCount: number }
  | { type: 'EliteHit'; id: string; hp: number }
  | { type: 'EliteDefeated'; id: string; x: number; z: number }
  | { type: 'TankFired' }
  | { type: 'TankDestroyed' }
  | { type: 'CannonLost'; count: number; remaining: number }
  | { type: 'GameEnded'; result: 'victory' | 'defeat' };

export interface GameStats {
  redDefeated: number;
  blueConsumed: number;
  cannonLosses: number;
  pickups: number;
}

export interface GameSnapshot {
  phase: GamePhase;
  tick: number;
  elapsed: number;
  playerX: number;
  cannonCount: number;
  redAlive: number;
  blueAlive: number;
  bridgeHealth: number;
  infantryAtBridge: boolean;
  walls: ReadonlyArray<Pick<WallState, 'id' | 'hp' | 'maxHp' | 'status'>>;
  elites: ReadonlyArray<Pick<EliteState, 'kind' | 'id' | 'hp' | 'maxHp' | 'alive'>>;
  lanes: ReadonlyArray<{ id: string; released: boolean; collected: number }>;
  stats: GameStats;
  seed: number;
}