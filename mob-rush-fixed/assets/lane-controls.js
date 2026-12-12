// Re-evaluate from the press position so a single drag can reverse direction.
export function dragLanes(dx, field) {
  if (Math.abs(dx) <= 20) return 0;
  const span = Math.min(field.clientWidth * 0.32, field.clientHeight * 0.26);
  return Math.sign(dx) * (Math.abs(dx) > span * 1.35 ? 2 : 1);
}

// Match Frost Crown's travel time on roads with different lane spacing (60 Hz).
export function laneStep(spacing, boss) {
  return (boss ? 0.32 : 0.26) * (spacing / 3.6);
}

export function moveToLane(x, target, step) {
  return x + Math.max(-step, Math.min(step, target - x));
}
