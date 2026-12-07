// Central tuning values. Everything the plan designates as design-time numbers
// lives here or in stage data, never scattered through the simulation.
export const balance = {
  simulationHz: 60,
  road: { width: 10.8, length: 110, playerZ: 0, laneX: [-3.4, 0, 3.4] },
  input: { maxSpeed: 12, followTime: 0.075, swipeThresholdPx: 24 },
  defense: { capacity: 100, lineZ: 0.8, warningDistance: 2.8 },
  cannon: {
    initialCount: 1,
    visualLimit: 48,
    shotsPerSecond: 8,
    rowSpacing: 0.6,
    columnSpacing: 0.62,
    breachHitsPerLoss: 5,
    damageGrace: 1.1,
  },
  blue: { speed: 11, radius: 0.14, lifetime: 12 },
  red: { speed: 1.25, radius: 0.14, formationHalfWidth: 1.38 },
  combat: { blueVsRed: 1, blueVsElite: 1 },
  elite: { speed: 1.25, radius: 0.95, contactZ: -1.2, reachX: 1.6, attackInterval: 0.65, cannonLossPerHit: 1 },
  boss: {
    width: 10.5, depth: 4.8, muzzleZ: 3.65, shellSpeed: 16, blastRadius: 1.48,
    interval: 1.7, rapidInterval: 1.38, warning: 0.52, impactDuration: 0.18, destructionDuration: 2.8, minCannonLoss: 32, squadDamageFraction: 0.4,
  },
  upgrade: { speed: 4.8, pickupHalfWidth: 1.0, pickupHalfDepth: 0.65 },
  limits: {
    redVisualHigh: 6000,
    blueVisualHigh: 2500,
    effectParticlesHigh: 1200,
  },
} as const;

export type Quality = 'high' | 'medium' | 'low';

export const qualitySettings: Record<
  Quality,
  {
    dpr: number;
    redVisual: number;
    blueVisual: number;
    cannonVisual: number;
    effects: number;
    shadows: boolean;
  }
> = {
  high: { dpr: 1.75, redVisual: 6000, blueVisual: 2500, cannonVisual: 48, effects: 1200, shadows: true },
  medium: {
    dpr: 1.25,
    redVisual: 3500,
    blueVisual: 1400,
    cannonVisual: 48,
    effects: 650,
    shadows: true,
  },
  low: { dpr: 1.0, redVisual: 1800, blueVisual: 800, cannonVisual: 32, effects: 300, shadows: false },
};
