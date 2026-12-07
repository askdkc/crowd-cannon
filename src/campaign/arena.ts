// All positions here are arena-local. Moving targets expose their near face.
export type Party = { shots: number; power: number; gold: boolean };
export type TargetKind =
  'gate' | 'add' | 'wood' | 'silver' | 'gold' | 'pickup' | 'crowd' | 'brute' | 'boss';
export interface Target {
  id: string;
  kind: TargetKind;
  x: number;
  z: number;
  previousZ: number;
  width: number;
  hp: number;
  max: number;
  value: number;
  speed: number;
  needs?: string;
  flash: number;
}
export interface Packet {
  id: number;
  x: number;
  z: number;
  units: number;
  power: number;
  gold: boolean;
  passed: Set<string>;
}
export type Cue = 'shot' | 'hit' | 'upgrade' | 'gate' | 'impact' | 'victory';
export interface Feedback {
  cue: Cue;
  x: number;
  z: number;
  color: number;
}
export const makeTarget = (
  id: string,
  kind: TargetKind,
  x: number,
  z: number,
  width: number,
  hp: number,
  value = 0,
  speed = 0,
): Target => ({ id, kind, x, z, previousZ: z, width, hp, max: hp, value, speed, flash: 0 });

export function desertTargets(): Target[] {
  const list = [
    makeTarget('wood', 'wood', -4, -10, 3.2, 5),
    makeTarget('silver', 'silver', 4, -12, 3.2, 99),
    makeTarget('gold', 'gold', 4, -24, 3.2, 599),
    makeTarget('g3', 'gate', 0, -2, 3.4, 1, 3),
    makeTarget('g4', 'gate', 1.8, -15, 7.2, 1, 4),
    makeTarget('g100', 'gate', 0, -34, 12, 1, 100),
    makeTarget('front', 'crowd', 0, -18, 3.6, 270, 0, 1.5),
    makeTarget('middle', 'crowd', 0, -28, 3.8, 490, 0, 1.25),
    makeTarget('rear', 'crowd', 0, -46, 7.2, 2850, 0, 1.05),
  ];
  for (const [x, count, z, value, needs] of [
    [-4, 8, -14, 1, 'wood'],
    [4, 3, -28, 99, 'gold'],
  ] as const) {
    for (let i = 0; i < count; i++)
      list.push({ ...makeTarget(needs + i, 'pickup', x, z - i * 2, 2.4, 1, value), needs });
  }
  return list;
}

export function skeletonGates(): Target[] {
  return [
    makeTarget('bonus', 'add', -3.5, -12, 3.6, 1, 99),
    makeTarget('triple', 'gate', 3.5, -12, 3.6, 1, 3),
  ];
}
export const hostile = (t: Target) => ['crowd', 'brute', 'boss'].includes(t.kind);
export function advanceTargets(targets: Target[], dt: number) {
  for (const t of targets) {
    t.previousZ = t.z;
    if (!t.hp) continue;
    t.z += t.speed * dt;
    t.flash = Math.max(0, t.flash - dt);
    if (t.kind !== 'brute') continue;
    for (const gate of targets) {
      if (
        gate.kind === 'gate' &&
        t.previousZ < gate.z &&
        gate.z <= t.z &&
        Math.abs(gate.x - t.x) <= (t.width + gate.width) / 2
      )
        gate.hp = 0;
    }
  }
}
export function sweep(
  p: Packet,
  endX: number,
  endZ: number,
  targets: Target[],
  party: Party,
  events: Feedback[],
) {
  const hits: { t: Target; u: number }[] = [];
  for (const t of targets) {
    if (!t.hp || p.passed.has(t.id)) continue;
    if (t.needs && targets.some((o) => o.id === t.needs && o.hp > 0)) continue;
    const from = p.z - t.previousZ,
      to = endZ - t.z;
    if (from < 0 || to > 0 || from === to) continue;
    const u = from / (from - to);
    if (Math.abs(p.x + (endX - p.x) * u - t.x) <= t.width / 2) hits.push({ t, u });
  }
  hits.sort((a, b) => a.u - b.u || a.t.id.localeCompare(b.t.id));
  for (const { t } of hits) {
    if (!p.units) break;
    t.flash = 0.12;
    if (t.kind === 'gate' || t.kind === 'add') {
      p.passed.add(t.id);
      if (t.kind === 'gate') p.units *= t.value;
      else {
        p.units += t.value;
        t.hp = 0;
      }
      if (p.units > 1e9) throw new Error('Packet unit limit exceeded');
      events.push({ cue: 'gate', x: p.x, z: t.z, color: 0xd48aff });
    } else if (hostile(t)) {
      const used = Math.min(p.units, Math.ceil(t.hp / p.power));
      t.hp = Math.max(0, t.hp - used * p.power);
      p.units -= used;
      events.push({ cue: 'hit', x: p.x, z: t.z, color: 0xffd76b });
    } else {
      t.hp = Math.max(0, t.hp - p.units * p.power);
      p.units = 0;
      if (t.hp) continue;
      if (t.kind === 'silver') party.gold = true;
      if (t.kind === 'gold') party.power++;
      if (t.kind === 'wood' || t.kind === 'pickup')
        party.shots = Math.min(9999, party.shots + (t.value || 1));
      events.push({ cue: 'upgrade', x: t.x, z: t.z, color: 0x76fff5 });
    }
  }
  p.x = endX;
  p.z = endZ;
}
