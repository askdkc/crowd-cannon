// Deterministic seeded RNG (mulberry32). Same seed + same inputs => same run.
export interface Rng {
  state: number;
  next(): number;
}

export function createRng(seed: number): Rng {
  const rng: Rng = {
    state: seed >>> 0,
    next() {
      rng.state = (rng.state + 0x6d2b79f5) >>> 0;
      let t = rng.state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
  };
  return rng;
}

export function rngRange(rng: Rng, min: number, max: number): number {
  return min + rng.next() * (max - min);
}