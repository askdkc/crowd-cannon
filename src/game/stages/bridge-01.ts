import { balance } from '../balance';

export interface StageWalls {
  id: string;
  x: number;
  z: number;
  hp: number;
  unitDamage: number;
  unlocks: string;
}

export interface StageUpgrades {
  id: string;
  x: number;
  value: number;
  releaseDelay: number;
  interval: number;
  count: number;
}

export interface StageElites {
  id: string;
  hp: number;
  x: number;
  z: number;
}

export interface Stage {
  id: string;
  seed: number;
  player: { x: number; z: number; cannonCount: number };
  walls: readonly StageWalls[];
  upgrades: readonly StageUpgrades[];
  initialCrowd: { count: number; xMin: number; xMax: number; zMin: number; zMax: number };
  elites: readonly StageElites[];
  finalBoss?: StageElites;
  waves: readonly {
    from: number;
    to: number;
    unitsPerSecond: number;
    spawnZ: number;
    xMin: number;
    xMax: number;
  }[];
}

export const bridge01 = {
  id: 'bridge-01',
  seed: 0xc0ffee,
  player: { x: -3.4, z: 0, cannonCount: 1 },
  walls: [
    { id: 'left-wall', x: -3.4, z: -9, hp: 3, unitDamage: 1, unlocks: 'left-upgrades' },
    { id: 'right-wall', x: 3.4, z: -9, hp: 1000, unitDamage: 4, unlocks: 'right-upgrades' },
  ],
  upgrades: [
    { id: 'left-upgrades', x: -3.4, value: 1, releaseDelay: 0.2, interval: 0.28, count: 144 },
    { id: 'right-upgrades', x: 3.4, value: 99, releaseDelay: 0.8, interval: 2.8, count: 3 },
  ],
  initialCrowd: { count: 2400, xMin: -balance.red.formationHalfWidth, xMax: balance.red.formationHalfWidth, zMin: -49, zMax: -9.8 },
  elites: [
    { id: 'elite-150', hp: 150, x: 0, z: -17 },
    { id: 'elite-500', hp: 500, x: 0.3, z: -35 },
  ],
  finalBoss: { id: 'crimson-regent', hp: 42000, x: 0, z: -14 },
  waves: [{ from: 0, to: 28, unitsPerSecond: 34, spawnZ: -50, xMin: -balance.red.formationHalfWidth, xMax: balance.red.formationHalfWidth }],
} as const satisfies Stage;