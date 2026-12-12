import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { dragLanes } from '../assets/lane-controls.js';
import { gt, E, O, RULES } from '../assets/stage2-simulation.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const entry = fs.readFileSync(path.join(root, 'assets/stage-2-fixed.js'), 'utf8');
const ui = entry.slice(entry.indexOf('var   L ='), entry.indexOf('async function In()'));
assert(ui.includes('function Fn('), 'Test must execute the shipped UI, not a duplicated loop');
const results = [];
function mount(source = ui, preferences = {}) {
  const elements = new Map();
  const listeners = new Map();
  const clock = { now: 0 };
  const get = id => {
    if (!elements.has(id)) {
      const captured = new Set();
      const el = {
        id, textContent: '', hidden: false, open: false, disabled: false, clientWidth: 1024, clientHeight: 768,
        value: '', style: {}, dataset: {}, firstElementChild: { style: {} }, attrs: {},
        setAttribute(key, value) { this.attrs[key] = String(value); },
        addEventListener() {}, showModal() { this.open = true; }, close() { this.open = false; },
        setPointerCapture(pointerId) { captured.add(pointerId); },
        hasPointerCapture(pointerId) { return captured.has(pointerId); },
        releasePointerCapture(pointerId) { captured.delete(pointerId); }
      };
      elements.set(id, el);
    }
    return elements.get(id);
  };
  const document = { hidden: false, body: { dataset: {} }, getElementById: get, addEventListener: (name, fn) => listeners.set(name, fn) };
  const music = [];
  const audio = class { stopMusic() {} startMusic(restart = false) { music.push(restart ? "restart" : "resume"); } muted = false; play() {} clear() { music.push("stop"); } unlock() {} };
  const context = vm.createContext({
    gt, E, O, RULES, dragLanes, DesertAudio: audio, document, console,
    performance: { now: () => clock.now },
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame() {},
    localStorage: { getItem: () => JSON.stringify(preferences), setItem(_key, value) { Object.assign(preferences, JSON.parse(value)); } },
    window: { addEventListener: (name, fn) => listeners.set(name, fn), location: { assign() {} } },
    location: { reload() {} }
  });
  vm.runInContext(source + `\nglobalThis.drawRecords = []; H = { draw(game, menu, reduced, delta) { drawRecords.push({ phase: game.phase, delta }); }, effect() {}, setQuality() {}, clearEffects() {} }; bn = true;
    globalThis.testUI = { get game() { return V; }, get keys() { return Y; },
      get target() { return J; }, get pointer() { return q; },
      start() { On(); }, frame: Fn, pause() { Q('pause'); }, resume: Dn,
      setTarget(x) { J = x; }, hud: Pn, get mode() { return U; } };`, context);
  const api = context.testUI;
  api.start();
  const frame = ms => { clock.now = ms; api.frame(ms); };
  return { music, api, frame, get, document, listeners, clock, draws: context.drawRecords };
}
function test(name, run) {
  try { const detail = run(); results.push({ name, status: 'passed', ...(detail ? { detail } : {}) }); }
  catch (error) { results.push({ name, status: 'failed', error: error.stack }); }
}
function enterDesert(harness) {
  const game = harness.api.game;
  game.party = { shots: 1, power: 1, gold: false };
  game.enterCombat('desert');
  return game;
}
function checkTiming(source, hz) {
  const h = mount(source);
  const game = enterDesert(h);
  for (let i = 1; i <= hz; i++) h.frame(i * 1000 / hz);
  assert(Math.abs(game.time - 1) < 1e-8, `${hz}Hz ran ${game.time}s instead of 1s`);
  return { renderHz: hz, fixedTicks: game.tick, simulationSec: game.time };
}
for (const hz of [10, 30, 60, 120]) test(`fixed clock at ${hz}Hz`, () => checkTiming(ui, hz));

test('pause freezes actual simulation and resumes without queued damage', () => {
  const h = mount(); const game = enterDesert(h);
  h.frame(100); h.api.pause();
  const snapshot = JSON.stringify(game);
  h.frame(60000);
  assert.equal(JSON.stringify(game), snapshot);
  h.api.resume(); h.frame(60000 + 1000 / 60);
  assert.equal(game.tick, 7);
  return { pausedWallSeconds: 59.9, ticksAfterResume: game.tick };
});

test('deployment starts the score and pause/resume preserves its position', () => {
  const h = mount();
  assert.equal(h.music.at(-1), 'restart');
  h.api.pause();
  assert.equal(h.music.at(-1), 'stop');
  h.api.resume();
  assert.equal(h.music.at(-1), 'resume');
});

test('hidden tab cannot advance combat', () => {
  const h = mount(); const game = enterDesert(h);
  h.frame(100); h.document.hidden = true;
  h.listeners.get('visibilitychange')(); const tick = game.tick;
  h.frame(20000); assert.equal(game.tick, tick);
  h.document.hidden = false; h.listeners.get('visibilitychange')();
  assert.equal(h.get('panel').open, true);
  h.api.resume(); h.frame(20000 + 1000 / 60);
  assert.equal(game.tick, tick + 1);
});

test('tap and hold choose one adjacent lane, including quick reversals and touch', () => {
  const h = mount(), game = enterDesert(h);
  const press = (code, repeat=false) => h.listeners.get('keydown')({ code, repeat, preventDefault() {} });
  const release = code => h.listeners.get('keyup')({code});
  press('ArrowLeft'); release('ArrowLeft');
  h.frame(50);
  assert(game.x > -4 && game.x < 0);
  h.api.pause();
  h.api.resume();
  for(let i=4;i<=30;i++) h.frame(i*1000/60);
  assert.equal(game.x,-4);
  press('KeyD');
  for(let i=31;i<=90;i++) { press('KeyD',true); h.frame(i*1000/60); }
  assert.equal(game.x,0);
  release('KeyD');
  press('ArrowRight');release('ArrowRight');
  press('KeyA');release('KeyA');
  assert.equal(h.api.target,0);
  const touch = {pointerId:2, pointerType:'touch', isPrimary:true, button:0,clientY:200};
  const field = h.get('field');
  field.onpointerdown({...touch,clientX:50});
  field.onpointermove({...touch,clientX:120});
  field.onpointerup({...touch,clientX:420});
  assert.equal(h.api.target,4);
});

for (const pointerType of ['touch', 'mouse']) test(pointerType + ' tracks one or two lanes and reverses before release', () => {
  const h = mount(), field = h.get('field');
  enterDesert(h);
  h.listeners.get('keydown')({ code: 'KeyA', preventDefault() {} });
  const drag = clientX => ({ pointerId: 1, isPrimary: true, button: 0, pointerType, clientX, clientY: 100 });
  field.onpointerdown(drag(100));
  field.onpointermove(drag(120));
  assert.equal(h.api.target, -4);
  field.onpointermove(drag(121));
  assert.equal(h.api.target, 0);
  field.onpointermove(drag(370));
  assert.equal(h.api.target, 4);
  field.onpointermove(drag(100));
  assert.equal(h.api.target, -4);
  field.onpointerup(drag(400));
  assert.equal(h.api.target, 4);
});

for (const phase of ['desert', 'battle']) test(phase + ' uses Stage 3 lane timing', () => {
  const h = mount(), game = enterDesert(h);
  if (phase === 'battle') game.enterCombat('battle');
  h.listeners.get('keydown')({ code: 'KeyD', preventDefault() {} });
  const step = phase === 'battle' ? .32 : .26;
  for (let i = 1; i <= 14; i++) {
    h.frame(i * 1000 / 60);
    assert(Math.abs(game.x / 4 - Math.min(1, i * step / 3.6)) < 1e-9);
  }
  assert.equal(game.x, 4);
});

// Exercise the real pointer entry with only the three reachable lane centers.
function routeLane(game, maximum, dodge) {
  if (game.phase === 'desert') {
    const alive = id => game.targets.some(t => t.id === id && t.hp > 0);
    if (game.party.shots < 10) return -4;
    if (alive('front')) return 0;
    if (!game.party.gold || (maximum && game.party.shots < 307)) return 4;
    if (alive('brute0')) return -4;
    if (alive('brute1')) return 4;
    return 0;
  }
  if (game.phase !== 'battle') return game.targetX;
  const a = game.attack;
  if (!dodge || !a || a.age >= a.warn + a.hold) return 0;
  if (a.age < .25) return game.targetX;
  if (a.kind === 'split') return a.safeX;
  if (Math.abs(a.x) > 2.1) return 0;
  return game.attackSequence % 2 ? 4 : -4;
}

for (const [maximum, dodge] of [[false, true], [true, true], [true, false]]) {
  test(`swipe campaign (maximum: ${maximum}, dodge: ${dodge})`, () => {
    const h = mount(), field = h.get('field'), game = h.api.game;
    const touch = { pointerId: 1, isPrimary: true, button: 0, pointerType: 'touch', clientX: 500, clientY: 300 };
    for (let tick = 1; tick <= 60 * 300 && h.api.mode === 'play'; tick++) {
      const x = routeLane(game, maximum, dodge);
      if (game.controllable && h.api.target !== x) {
        field.onpointerdown(touch);
        field.onpointerup({ ...touch, clientX: touch.clientX + (x - h.api.target) * 40 });
        assert.equal(h.api.target, x);
      }
      h.frame(tick * 1000 / 60);
    }
    assert.equal(game.party.shots, maximum ? 307 : 10);
    assert.equal(game.phase, dodge ? 'won' : 'lost');
    return { result: game.phase, seconds: game.elapsed, lives: game.lives };
  });
}

function checkHeldInput(source) {
  const h = mount(source); const game = enterDesert(h);
  h.listeners.get('keydown')({ code: 'KeyD', repeat: false, preventDefault() {} });
  for (const target of game.targets) if (['crowd', 'brute'].includes(target.kind)) target.hp = 0;
  h.frame(1000 / 60);
  assert.equal(game.phase, 'march');
  assert(h.api.keys.has('KeyD'), 'Held key was cleared on wave clear');
  const atClear = game.x;
  for (let i = 2; i <= 20; i++) h.frame(i * 1000 / 60);
  assert(game.x > atClear + 1, 'Held direction must remain responsive during march');
  assert(game.x > 0, 'March must not force cannon back to center');
  return { xAtClear: atClear, xDuringMarch: game.x };
}
test('held movement survives wave clear', () => checkHeldInput(ui));

test('active drag capture survives normal wave clear', () => {
  const h = mount(); const game = enterDesert(h); const canvas = h.get('field');
  canvas.onpointerdown({ pointerId: 7, isPrimary: true, button: 0, clientX: 300 });
  canvas.onpointermove({ pointerId: 7, clientX: 500 });
  for (const target of game.targets) if (['crowd', 'brute'].includes(target.kind)) target.hp = 0;
  h.frame(1000 / 60);
  assert.equal(game.phase, 'march'); assert.equal(h.api.pointer, 7);
  assert(canvas.hasPointerCapture(7));
  assert.equal(h.api.target, 4);
  canvas.onpointermove({ pointerId: 7, clientX: 200 });
  assert.equal(h.api.target, -4);
});

test('HUD names the actual split safe lane and remaining pressure', () => {
  const h = mount(); const game = enterDesert(h);
  h.api.hud();
  assert.match(h.get('value').textContent, /防衛線まで/);
  game.index = 0; game.enterCombat('battle');
  game.attack = { kind: 'split', attackName: '検証攻撃', warn: 1.35, hold: .25, age: .1 };
  h.api.hud(); assert.match(h.get('hint').textContent, /緑の安全帯/);
});

test('split warnings identify the safe lane and clear their emphasis after impact', () => {
  const h = mount();
  const game = h.api.game;
  game.index = 1;
  game.enterCombat('battle');
  for (const [x, label] of [[-4, '左'], [0, '中央'], [4, '右']]) {
    Object.assign(game.attack, { kind: 'split', safeX: x, age: 0.2 });
    h.api.hud();
    assert(h.get('hint').textContent.includes(label));
    assert.equal(h.get('hint').dataset.tone, 'safe');
  }
  game.attack = null;
  h.api.hud();
  assert.equal(h.get('hint').dataset.tone, 'counter');
});

test('victory presentation advances without further combat ticks', () => {
  const h = mount(); const game = h.api.game;
  game.phase = 'won'; const before = game.elapsed;
  h.frame(100); h.frame(200);
  assert.equal(game.elapsed, before);
  assert.equal(h.api.mode, 'result');
  assert.equal(h.get('panel').dataset.kind, 'won');
  assert.equal(h.get('panel-title').textContent, '大勝利！');
  assert.equal(h.get('panel').open, true);
  assert(h.draws.at(-1).delta > 0);
});

test('tracks the siege record separately from earlier difficulty settings', () => {
  const prefs = { version: 1, best: 42, mute: true };
  function win(seconds) {
    const h = mount(ui, prefs);
    h.api.game.phase = 'won';
    h.api.game.elapsed = seconds;
    h.frame(100);
    return h.get('message').textContent;
  }
  assert.match(win(92), /最速 92 秒/);
  assert.match(win(100), /最速 92 秒/);
  assert.match(win(87), /最速 87 秒/);
  assert.equal(prefs.best, 42);
  assert.equal(prefs.mute, true);
});

test('stage1 Continue targets auto-start stage2 entry', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.match(html, /id="next-stage"[^>]*href="\.\/stage-2\.html\?continue=1"/);
  assert(entry.includes('get("continue") === "1") On()'));
  return 'Static navigation contract only; browser navigation was blocked by environment policy.';
});

const mutations = [];
for (const [name, change, assertion] of [
  ['clear held keys on phase transition', s => s.replace('if (previous !== V.phase) {', 'if (previous !== V.phase) { Y.clear();'), s => checkHeldInput(s)],
  ['restore five-step frame budget', s => s.replace('count < 10 && K', 'count < 5 && K'), s => checkTiming(s, 10)]
]) {
  const changed = change(ui); assert.notEqual(changed, ui);
  try { assertion(changed); mutations.push({ name, detected: false }); }
  catch (error) { mutations.push({ name, detected: true, evidence: error.message }); }
}
const report = {
  scope: 'Shipped stage2 entry functions in Node VM with DOM, audio and draw boundaries stubbed; real simulation imported. No browser/WebGL run.',
  entrySha256: createHash('sha256').update(entry).digest('hex'),
  simulationSha256: createHash('sha256').update(fs.readFileSync(path.join(root, 'assets/stage2-simulation.js'))).digest('hex'),
  results, mutations,
  passed: results.every(x => x.status === 'passed') && mutations.every(x => x.detected)
};
fs.mkdirSync(path.join(root, 'qa'), { recursive: true });
fs.writeFileSync(path.join(root, 'qa/ui-verification.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ passed: report.passed, checks: results.length, failures: results.filter(x => x.status !== 'passed').map(x => ({ name: x.name, error: x.error })), mutations }, null, 2));
if (!report.passed) process.exitCode = 1;
