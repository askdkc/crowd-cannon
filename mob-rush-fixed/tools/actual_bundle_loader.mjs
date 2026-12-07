/** Load the uploaded game's actual logic, never the earlier specification reference. */
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import vm from 'node:vm';
import path from 'node:path';

export const sha256 = value => createHash('sha256').update(value).digest('hex');
export async function exists(filename) { try { await readFile(filename); return true; } catch { return false; } }
export function sourceSpan(source, start, end, filename) {
  return { file: filename, firstCharacter: start, lastCharacterExclusive: end,
    firstByte: Buffer.byteLength(source.slice(0, start)), lastByteExclusive: Buffer.byteLength(source.slice(0, end)),
    sourceSha256: sha256(source), extractedSha256: sha256(source.slice(start, end)) };
}
export async function loadStage1(directory) {
  const filename = path.join(directory, 'assets/index-B9hF-kwP.js');
  const source = await readFile(filename, 'utf8');
  const startMatch = /,O\s*=\s*\{simulationHz\s*:/.exec(source);
  const endMatch = /var\s+j\s*=\s*1\s*\/\s*O\.simulationHz/.exec(source);
  if (!startMatch || !endMatch) throw new Error('Stage 1 actual bundle extraction anchors changed');
  const start = startMatch.index + 1, end = endMatch.index;
  const code = `var ${source.slice(start, end)}\nglobalThis.__actual = {Config:O,Stage:Me,Simulation:Be,makeElite:Ve};`;
  const context = vm.createContext({ console });
  new vm.Script(code, { filename: filename + ':actual-simulation-span' }).runInContext(context, { timeout: 5000 });
  return { ...context.__actual, metadata: sourceSpan(source, start, end, filename), rawLogic: `var ${source.slice(start, end)}` };
}
export async function loadStage2(directory, { original = false } = {}) {
  const extracted = path.join(directory, 'assets/stage2-simulation.js');
  if (!original && await exists(extracted)) {
    const source = await readFile(extracted, 'utf8');
    const exports = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
    return { ...exports, metadata: sourceSpan(source, 0, source.length, extracted), rawLogic: source };
  }
  const filename = path.join(directory, 'assets/stage-2-Bu_ezQ6n.js');
  const source = await readFile(filename, 'utf8');
  const startMatch = /var\s+st\s*=/.exec(source), endMatch = /function\s+_t\s*\(/.exec(source);
  if (!startMatch || !endMatch) throw new Error('Stage 2 actual bundle extraction anchors changed');
  const start = startMatch.index, end = endMatch.index, rawLogic = source.slice(start, end);
  const context = vm.createContext({ console });
  new vm.Script(rawLogic + '\nglobalThis.__actual={st,E,D,ct,lt,ut,dt,ft,O,pt,mt,ht,gt};',
    { filename: filename + ':actual-simulation-span' }).runInContext(context, { timeout: 5000 });
  return { ...context.__actual, metadata: sourceSpan(source, start, end, filename), rawLogic };
}

/** Executes the real UI frame function with DOM/render/audio boundary spies. No WebGL claim. */
export async function loadStage2FrameLoop(directory, engine, simulation) {
  const fixed = path.join(directory, 'assets/stage-2-fixed.js');
  const filename = await exists(fixed) ? fixed : path.join(directory, 'assets/stage-2-Bu_ezQ6n.js');
  const source = await readFile(filename, 'utf8');
  const start = source.search(/function\s+Fn\s*\(/), end = source.search(/async\s+function\s+In\s*\(/);
  const zStart = source.search(/function\s+Z\s*\(/), zEnd = source.search(/function\s+En\s*\(/);
  if (start < 0 || end < start || zStart < 0 || zEnd < zStart) throw new Error('Stage 2 frame-loop extraction anchors changed');
  let now = 0;
  const draws = [], events = [];
  const context = vm.createContext({
    V: simulation, O: engine.O, E: engine.E, U: 'play', z: { open: false },
    G: 0, K: 0, J: simulation.x, Y: new Set(), q: null,
    document: { hidden: false }, performance: { now: () => now },
    R: { hasPointerCapture: () => false, releasePointerCapture() {} },
    H: { draw: (...args) => draws.push({ delta: args[3], phase: args[0].phase }), effect() {} },
    B: { play: cue => events.push(cue), clear() {} }, X: { reduced: false, best: 0 },
    Pn() {}, En(mode) { context.U = mode; }, Q() { context.z.open = true; }, wn() {},
    requestAnimationFrame() {}, console,
  });
  new vm.Script(source.slice(zStart, zEnd) + '\n' + source.slice(start, end),
    { filename: filename + ':actual-frame-loop-span' }).runInContext(context, { timeout: 5000 });
  return { context, draws, events, metadata: sourceSpan(source, start, end, filename),
    frame(milliseconds) { now = milliseconds; context.Fn(milliseconds); },
    resetClock(milliseconds) { now = milliseconds; context.Z(); } };
}

export function enterDesert(engine, party = { shots: 1, power: 1, gold: false }) {
  const state = new engine.gt(); state.party = { ...party }; state.enterCombat('desert'); return state;
}
export function enterBoss(engine, index, party = { shots: 10, power: 1, gold: true }, lives = 3) {
  const state = new engine.gt(); state.index = index; state.party = { ...party }; state.lives = lives;
  state.enterCombat('battle'); return state;
}
export function runStage2(engine, state, maximumSeconds, policy = value => value.x, options = {}) {
  const transitions = [], hits = [], attacks = [], samples = [];
  const initialElapsed = state.elapsed;
  for (let tick = 0; tick < Math.ceil(maximumSeconds / engine.O); tick++) {
    if (state.phase === 'won' || state.phase === 'lost') break;
    const phase = state.phase, lives = state.lives, index = state.index, hp = state.boss?.hp;
    state.step(policy(state));
    if (state.phase !== phase) transitions.push({ at: state.elapsed - initialElapsed, from: phase, to: state.phase, index });
    if (state.lives < lives) hits.push({ at: state.elapsed - initialElapsed, phase, index, from: lives, to: state.lives });
    for (const event of state.feedback) if (event.cue === 'impact') attacks.push({ at: state.elapsed - initialElapsed, phase, index, x: event.x });
    if (tick % 60 === 0 && options.samples) samples.push({ at: state.elapsed - initialElapsed, phase: state.phase,
      x: state.x, lives: state.lives, shots: state.party.shots, bossHp: state.boss?.hp ?? null,
      enemies: state.targets.filter(target => engine.ut(target) && target.hp > 0).length });
    state.feedback.length = 0;
    if (options.stopOnPhaseChange && phase !== state.phase) break;
    if (options.stopOnBossDeath && hp > 0 && (!state.boss || state.boss.hp === 0)) break;
    if (options.stopWhen?.(state)) break;
  }
  return { phase: state.phase, durationSec: state.elapsed - initialElapsed, lives: state.lives,
    party: { ...state.party }, transitions, hits, attacks, samples };
}
