#!/usr/bin/env node
/** Executes the actual uploaded/patched game logic. It is not the old handoff simulator. */
import assert from 'node:assert/strict';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadStage1, loadStage2, enterDesert, enterBoss, runStage2, sha256 } from './actual_bundle_loader.mjs';

const root = path.resolve(fileURLToPath(new URL('../', import.meta.url)));
await mkdir(path.join(root, 'qa'), { recursive: true });
const original = await loadStage2(root, { original: true });
const fixed = await loadStage2(root);
const stage1 = await loadStage1(root);
const clone = value => structuredClone(value);
const near = (actual, expected, epsilon = 1e-7) => assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} != ${expected}`);
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
// Steer at keyboard speed: grow, intercept the vanguard, then switch flanks.
function siegeAim(state, maximum) {
  const alive = id => state.targets.some(t => t.id === id && t.hp > 0);
  let x = 0;
  if (state.party.shots < 10) x = -4;
  else if (!alive('front')) {
    if (!state.party.gold || (maximum && state.party.shots < 307)) x = 4;
    else if (alive('brute0')) x = -3.35;
    else if (alive('brute1')) x = 3.35;
  }
  return state.x + clamp(x - state.x, -8 / 60, 8 / 60);
}
const routes = {
  standard: state => siegeAim(state, false),
  maximum: state => siegeAim(state, true),
  stationary: () => 0,
};
function aim(engine, state, dodge = true) {
  const attack = state.attack, config = engine.E[state.index];
  let target = state.index === 3 ? 3.5 : state.boss?.x ?? state.x;
  if (dodge && attack && attack.age < (attack.warn ?? config.warn) + (attack.hold ?? config.hold) - 1e-8) {
    if (attack.age < 0.2 - 1e-8) target = state.x;
    else if (attack.kind === 'split') target = clamp(state.x, Math.max(-4.9, attack.safeX - 1.05), Math.min(4.9, attack.safeX + 1.05));
    else {
      const distance = (attack.band ?? config.band) + 0.45 + 0.1;
      const sides = [attack.x - distance, attack.x + distance].filter(x => x >= -4.9 && x <= 4.9);
      sides.sort((a, b) => Math.abs(a - state.x) - Math.abs(b - state.x) || a - b);
      target = sides[0];
    }
  }
  return state.x + clamp(target - state.x, -8 * engine.O, 8 * engine.O);
}
function measuredBoss(engine, index, party, dodge) {
  const state = enterBoss(engine, index, party);
  const result = runStage2(engine, state, 125, value => aim(engine, value, dodge), { stopOnPhaseChange: true });
  return { ...result, index, boss: engine.E[index].name, dodge,
    initialHp: engine.E[index].base + engine.E[index].factor * party.shots,
    activeCount: state.events?.filter(event => event.type === 'attack_active').length ?? result.attacks.length,
    hitCount: state.events?.filter(event => event.type === 'player_hit').length ?? result.hits.length,
    escortBreaches: state.events?.filter(event => event.type === 'escort_breach').length ?? 0 };
}
function measuredCampaign(engine, route, dodge = true) {
  const state = new engine.gt();
  return runStage2(engine, state, 420, value => value.phase === 'intro' ? 3.5
    : value.phase === 'desert' ? routes[route](value)
    : value.phase === 'battle' ? aim(engine, value, dodge) : value.targetX ?? value.x);
}
function record(list, id, fn) {
  try { const detail = fn(); list.push({ id, passed: true, detail: detail ?? null }); }
  catch (error) { list.push({ id, passed: false, error: error.message }); }
}

function assertLastEnemyClear(engine) {
  const state = enterDesert(engine); state.party.shots = 0;
  for (const target of state.targets) if (engine.ut(target)) target.hp = 0;
  state.step(state.x);
  assert.equal(state.phase, 'march', 'zero combat enemies must advance on this tick');
  near(state.elapsed, engine.O);
  return { delaySec: state.elapsed, remainingNonCombatObjects: state.targets.length };
}
function assertMovement(engine) {
  const state = enterDesert(engine); state.step(-4);
  const first = state.packets[0], packetId = first.id, packetZ = first.z;
  const enemy = state.targets.find(target => target.id === 'front'), enemyZ = enemy.z;
  runStage2(engine, state, 1, () => -4);
  const moved = state.packets.find(packet => packet.id === packetId);
  assert.ok(moved && moved.z < packetZ - 15.9, 'friendly packet is stationary');
  assert.ok(enemy.z > enemyZ + 1, 'red front is stationary');
  return { enemyDistanceMetres: enemy.z - enemyZ, friendlyDistanceMetres: packetZ - moved.z };
}
function assertFirstAttack(engine, index = 0) {
  const state = enterBoss(engine, index); state.party.shots = 0;
  const result = runStage2(engine, state, 1.05);
  assert.ok(result.attacks.length, 'first active attack is missing');
  assert.ok(result.attacks[0].at >= 0.7 && result.attacks[0].at <= 1 + 1e-8,
    `first attack at ${result.attacks[0].at}`);
  return { firstActiveSec: result.attacks[0].at };
}
function firstActiveTime(engine, index = 0) {
  const state = enterBoss(engine, index); state.party.shots = 0;
  for (let tick = 0; tick < 5 / engine.O; tick++) {
    state.step(0);
    if (state.feedback.some(event => event.cue === 'impact')) return state.elapsed;
    state.feedback.length = 0;
  }
  throw new Error('No active attack within five seconds');
}
function assertNoClearHeal(engine) {
  const state = enterBoss(engine, 0);
  state.lives = 1;
  state.boss.hp = 0;
  state.step(0);
  assert.equal(state.lives, 1, 'defeating a boss refunded damage');
}
function assertIntroCannotSkip(engine) {
  const state = new engine.gt(); state.party = { shots: 307, power: 2, gold: true };
  const result = runStage2(engine, state, 16, () => 3.5, { stopWhen: value => value.phase === 'desert' });
  assert.deepEqual(result.transitions.map(event => event.to), ['flight', 'landing', 'desert']);
  near(result.transitions[0].at, 10.8); near(result.durationSec, 15.7);
  assert.equal(state.party.shots, 1);
  return { transitions: result.transitions };
}
function assertXCarry(engine) {
  const state = enterDesert(engine); state.x = 3.4; state.targetX = 3.4;
  state.march(0); runStage2(engine, state, 4, () => 3.4, { stopOnPhaseChange: true });
  assert.equal(state.phase, 'battle'); near(state.x, 3.4);
  return { xAtNextEntry: state.x };
}

function suite(engine) {
  const checks = [], metrics = { siege: [], bosses: [], campaigns: [],
    firstActiveSeconds: [0, 1, 2, 3].map(index => ({ index, seconds: firstActiveTime(engine, index) })) };
  record(checks, 'actual-red-and-friendly-positions-advance', () => assertMovement(engine));
  record(checks, 'farming-side-upgrades-before-intercepting-loses-the-defense', () => {
    const state = enterDesert(engine);
    const run = runStage2(engine, state, 75, s => s.party.shots < 10 ? -4 : s.party.shots < 307 ? 4 : 0,
      {stopOnPhaseChange:true});
    assert.equal(run.phase, 'lost');
  });
  record(checks, 'all-six-desert-threats-exist-at-entry', () => {
    const state = enterDesert(engine), ids = state.targets.filter(target => engine.ut(target)).map(target => target.id);
    assert.equal(ids.length, 6, 'a cleared wave can otherwise skip future delayed enemies'); return { ids };
  });
  record(checks, 'last-enemy-clear-requests-march-on-same-tick', () => assertLastEnemyClear(engine));
  record(checks, 'normal-intro-flight-landing-order-and-timing', () => {
    const state = new engine.gt();
    const result = runStage2(engine, state, 16, () => 3.5, { stopWhen: value => value.phase === 'desert' });
    assert.deepEqual(result.transitions.map(event => event.to), ['flight', 'landing', 'desert']);
    near(result.transitions[0].at, 10.8); near(result.transitions[1].at, 15.5); near(result.transitions[2].at, 15.7);
    assert.equal(state.party.shots, 1); assert.equal(state.party.power, 1); assert.equal(state.party.gold, false);
    return { transitions: result.transitions };
  });
  record(checks, 'strong-intro-cannot-bypass-scripted-slam-and-campaign', () => assertIntroCannotSkip(engine));
  record(checks, 'flight-start-retains-horizontal-input-position', () => {
    const state = new engine.gt(); state.party.shots = 0;
    runStage2(engine, state, 11, () => 3.8, { stopOnPhaseChange: true });
    assert.equal(state.phase, 'flight'); near(state.x, 3.8);
    state.step(3.8); assert.ok(Math.abs(state.x - 3.8) < 0.1);
  });
  record(checks, 'flight-visits-all-recorded-landmark-coordinates', () => {
    const state = new engine.gt(); state.party.shots = 0;
    runStage2(engine, state, 11, () => 0, { stopOnPhaseChange: true });
    const observed = [];
    for (let tick = 1; tick <= 282; tick++) {
      state.step(0);
      const key = [42, 102, 153, 222, 282].indexOf(tick);
      if (key >= 0) { const expected = engine.st[key + 1]; near(state.x, expected[1]); near(state.y, expected[2]); near(state.z, expected[3]); observed.push({ at: tick / 60, x: state.x, y: state.y, z: state.z }); }
    }
    assert.equal(state.phase, 'landing'); return observed;
  });
  record(checks, 'x-position-survives-march-and-next-arena-entry', () => assertXCarry(engine));
  record(checks, 'steering-remains-enabled-during-march-and-death', () => {
    const state = enterBoss(engine, 0); state.party.shots = 0; state.x = 0; state.targetX = 0;
    state.boss.hp = 0; state.step(0); assert.equal(state.phase, 'death');
    state.step(4); assert.ok(state.x > 0, 'death visual blocks steering');
    state.march(1); const x = state.x; state.step(4); assert.ok(state.x > x, 'march blocks steering');
  });
  record(checks, 'entry-and-retry-preserve-lives-x-and-party-snapshot', () => {
    const state = new engine.gt(); state.index = 0; state.party = { shots: 10, power: 2, gold: true };
    state.lives = 2; state.x = 2.8; state.targetX = 2.8; state.enterCombat('battle');
    assert.equal(state.lives, 2); near(state.x, 2.8);
    state.party.shots = 307; state.lives = 1; state.x = -4; state.step(-4); state.retry();
    assert.equal(state.party.shots, 10); assert.equal(state.party.power, 2); assert.equal(state.lives, 2); near(state.x, 2.8);
    assert.equal(state.packets.length, 0); assert.equal(state.boss.hp, state.boss.max);
  });
  record(checks, 'surviving-lives-carry-without-free-clear-heal', () => {
    const state = enterBoss(engine, 0); state.lives = 1; state.boss.hp = 0; state.step(state.x);
    runStage2(engine, state, 4.5, value => value.x, { stopWhen: value => value.phase === 'battle' });
    assert.equal(state.phase, 'battle'); assert.equal(state.index, 1); assert.equal(state.lives, 1);
  });
  record(checks, 'moving-enemy-and-later-gate-resolve-in-travel-order', () => {
    const enemy = engine.D('enemy', 'crowd', 0, -5, 2, 3); enemy.previousZ = -5; enemy.z = -4;
    const gate = engine.D('gate', 'gate', 0, -8, 2, 1, 3);
    const packet = { x: 0, z: 0, units: 5, power: 1, passed: new Set() };
    engine.ft(packet, 0, -10, [gate, enemy], { shots: 1, power: 1, gold: false }, []);
    assert.equal(enemy.hp, 0); assert.equal(packet.units, 6); assert.equal(packet.passed.size, 1);
  });
  record(checks, 'relative-x-crossing-interpolates-moving-boss-position', () => {
    const enemy = engine.D('boss', 'boss', 1, -5, 0.2, 3); enemy.previousX = -1;
    const packet = { x: 0, z: 0, units: 1, power: 1, passed: new Set() };
    engine.ft(packet, 0, -10, [enemy], { shots: 1, power: 1, gold: false }, []);
    assert.equal(enemy.hp, 2, 'boss crosses X=0 at packet impact but collision misses');
  });
  record(checks, 'same-tick-lethal-shot-cancels-boss-and-escort-damage', () => {
    const state = enterBoss(engine, 0); state.party.shots = 0;
    const impactAt = firstActiveTime(engine, 0);
    runStage2(engine, state, Math.max(0, impactAt - engine.O));
    state.boss.hp = 1;
    state.packets.push({ id: 9000, x: 0, z: state.boss.z + 0.1, units: state.boss.hp,
      power: 1, gold: true, passed: new Set() });
    for (const target of state.targets) if (target.escort) target.z = 6.8;
    const lives = state.lives; state.step(0);
    assert.equal(state.phase, 'death'); assert.ok(state.lives >= lives);
    assert.equal(state.attack, null);
  });
  record(checks, 'single-attack-hits-once-even-if-invulnerability-is-cleared', () => {
    const state = enterBoss(engine, 0); state.party.shots = 0; state.lives = 99;
    let hitCount = 0;
    const duration = engine.E[0].first + engine.E[0].warn + engine.E[0].hold + 0.05;
    for (let tick = 0; tick < Math.ceil(duration / engine.O); tick++) { state.invincible = 0; const lives = state.lives; state.step(0); if (state.lives < lives) hitCount++; }
    assert.equal(hitCount, 1);
  });
  for (let index = 0; index < 4; index++) {
    record(checks, `boss-${index}-first-active-within-one-second`, () => assertFirstAttack(engine, index));
    record(checks, `boss-${index}-two-alternating-attack-shapes`, () => {
      const state = enterBoss(engine, index); state.party.shots = 0; state.lives = 99;
      const kinds = new Set();
      for (let tick = 0; tick < 6.5 / engine.O; tick++) { state.step(0); if (state.attack) kinds.add(state.attack.kind); }
      assert.ok(kinds.has('targeted') && kinds.has('split')); return { kinds: [...kinds] };
    });
    record(checks, `boss-${index}-fixed-hp-preserves-upgrade-reward`, () => {
      const standard = enterBoss(engine, index, { shots: 10, power: 1, gold: true });
      const maximum = enterBoss(engine, index, { shots: 307, power: 2, gold: true });
      assert.equal(standard.boss.hp, maximum.boss.hp);
    });
    record(checks, `boss-${index}-death-to-next-state-within-035-seconds`, () => {
      const state = enterBoss(engine, index); state.party.shots = 0; state.boss.hp = 0;
      const at = state.elapsed; state.step(0);
      runStage2(engine, state, 0.35, value => value.x, { stopWhen: value => value.phase === 'march' || value.phase === 'won' });
      assert.ok(state.phase === (index === 3 ? 'won' : 'march')); assert.ok(state.elapsed - at <= 0.35);
      return { delaySec: state.elapsed - at };
    });
    for (const [profile, party] of [['standard', { shots: 10, power: 1, gold: true }], ['maximum', { shots: 307, power: 2, gold: true }]]) {
      for (const dodge of [true, false]) {
        const result = measuredBoss(engine, index, party, dodge); metrics.bosses.push({ profile, ...result });
        record(checks, `boss-${index}-${profile}-${dodge ? 'dodge-wins' : 'no-dodge-loses'}`, () => {
          assert.equal(result.phase, dodge ? 'death' : 'lost'); if (dodge && profile === 'maximum') assert.ok(result.activeCount >= 3, 'upgraded squad skipped the attack cycle');
          return { durationSec: result.durationSec, hits: result.hitCount, active: result.activeCount };
        });
      }
    }
  }
  for (const [id, policy] of Object.entries(routes)) {
    const state = enterDesert(engine), result = runStage2(engine, state, 100, policy, { stopOnPhaseChange: true });
    metrics.siege.push({ id, ...result });
    record(checks, `actual-desert-route:${id}`, () => {
      assert.equal(result.phase, id === 'stationary' ? 'lost' : 'march');
      if (id === 'stationary') assert.ok(result.durationSec <= 30);
      else assert.ok(result.durationSec <= 45);
      if (id === 'maximum') assert.equal(result.party.shots, 307);
      return { phase: result.phase, durationSec: result.durationSec, party: result.party };
    });
  }
  for (const route of ['standard', 'maximum']) {
    const result = measuredCampaign(engine, route); metrics.campaigns.push({ route, ...result });
    record(checks, `complete-actual-campaign:${route}`, () => {
      assert.equal(result.phase, 'won'); assert.ok(result.lives > 0);
      const entries = result.transitions.filter(event => event.to === 'battle').map(event => event.index);
      assert.deepEqual(entries, [0, 1, 2, 3]);
      return { durationSec: result.durationSec, lives: result.lives, battleOrder: entries };
    });
  }
  const carelessMaximum = measuredCampaign(engine, 'maximum', false);
  metrics.campaigns.push({ route: 'maximum-no-dodge', ...carelessMaximum });
  record(checks, 'maximum-upgrades-without-dodging-lose-the-connected-campaign', () => {
    assert.equal(carelessMaximum.phase, 'lost'); assert.equal(carelessMaximum.lives, 0);
    assert.ok(carelessMaximum.transitions[carelessMaximum.transitions.length - 1].index <= 2);
    return { durationSec: carelessMaximum.durationSec, hits: carelessMaximum.hits, transitions: carelessMaximum.transitions };
  });
  return { checks, metrics, passed: checks.filter(check => check.passed).length, total: checks.length };
}

const stage1Checks = [];
function simpleStage1() {
  const definition = clone(stage1.Stage); definition.initialCrowd.count = 0; definition.waves = [];
  definition.walls = []; definition.upgrades = []; definition.elites = []; definition.finalBoss = null;
  return definition;
}
record(stage1Checks, 'stage1-actual-infantry-and-friendly-projectiles-move', () => {
  const state = new stage1.Simulation({ stage: simpleStage1() });
  const red = state.units.spawn(3, -30, 1, 1), blue = state.units.spawn(-3, 0, 0, 1);
  state.start(); for (let tick = 0; tick < 60; tick++) state.step(1 / 60, { targetX: -3.4, moveAxis: 0 });
  near(state.units.pz[red], -28.75, 0.001); near(state.units.pz[blue], -11, 0.001);
});
record(stage1Checks, 'stage1-pause-resume-and-full-reset', () => {
  const state = new stage1.Simulation(); state.start(); state.step(1 / 60, { targetX: 3.4, moveAxis: 0 });
  state.pause(); const before = JSON.stringify(state.snapshot()); state.step(10, { targetX: 0, moveAxis: 1 });
  assert.equal(JSON.stringify(state.snapshot()), before); state.resume(); assert.equal(state.phase, 'playing');
  state.cannonCount = 307; state.bridgeHealth = 2; state.reset();
  assert.equal(state.phase, 'ready'); assert.equal(state.cannonCount, 1); assert.equal(state.bridgeHealth, stage1.Config.defense.capacity);
  assert.equal(state.units.aliveRed, 2400);
});
for (const lane of [-3.4, 3.4]) {
  record(stage1Checks, 'stage1-unattended-center-from-lane-' + lane, () => {
    const state = new stage1.Simulation();
    state.start();
    let warningAt, breachAt;
    for (let tick = 0; tick < 600 && state.phase === 'playing'; tick++) {
      state.step(1 / 60, { targetX: lane, moveAxis: 0 });
      if (state.snapshot().infantryAtBridge) warningAt ??= state.elapsed;
      if (state.bridgeHealth < stage1.Config.defense.capacity) breachAt ??= state.elapsed;
    }
    assert.equal(state.phase, 'defeat');
    assert.equal(state.bridgeHealth, 0);
    assert.ok(state.cannonCount > 0 && warningAt + 2 < breachAt);
    return { lane, warningAt, breachAt, defeatAt: state.elapsed };
  });
}
record(stage1Checks, 'stage1-last-wave-spawns-tank-and-tank-death-reaches-victory', () => {
  const definition = simpleStage1(); definition.finalBoss = clone(stage1.Stage.finalBoss);
  const state = new stage1.Simulation({ stage: definition }); state.start(); state.step(1 / 60, { targetX: 0, moveAxis: 0 });
  const boss = state.elites.find(value => value.kind === 'boss'); assert.ok(boss);
  boss.hp = 0; boss.alive = false; state.step(1 / 60, { targetX: 0, moveAxis: 0 });
  assert.equal(state.phase, 'destroying');
  for (let tick = 0; tick < 180 && state.phase === 'destroying'; tick++) state.step(1 / 60, { targetX: 0, moveAxis: 0 });
  assert.equal(state.phase, 'victory'); assert.ok(state.drainEvents().some(event => event.type === 'GameEnded' && event.result === 'victory'));
  return { destructionSec: state.destructionTime, nextStageIsHtmlNavigation: true,
    fixture: 'Actual Stage 1 engine with empty waves; boss HP set to zero to exercise the real destruction/victory path. Not a full normal-input Stage 1 playthrough.' };
});

const baseline = suite(original), repaired = suite(fixed);
const fixedSource = await readFile(path.join(root, 'assets/stage2-simulation.js'), 'utf8');
// A data URL has no directory for relative module imports.
const mutationSource = fixedSource.replace('./lane-controls.js', new URL('../assets/lane-controls.js', import.meta.url).href);
const mutationCases = [
  ['enemy-movement-disabled', 'dt(this.targets,O);', '/* intentionally disabled movement */', assertMovement],
  ['friendly-movement-disabled', 'packet.z-(packet.gold?24:16)*O', 'packet.z', assertMovement],
  ['empty-field-waits-until-48-seconds', 'if(!alive.length)this.march(0);', 'if(!alive.length&&this.time>=48)this.march(0);', assertLastEnemyClear],
  ['boss-active-delayed-four-seconds', 'bossAttack(){', 'bossAttack(){if(this.time<4)return;', assertFirstAttack],
  ['march-recenters-x', 'this.z=this.marchZ+', 'this.x=0;this.z=this.marchZ+', assertXCarry],
  ['free-clear-heal-refunds-damage', "this.record('boss_defeated',{lives:this.lives});",
    "this.lives=Math.min(3,this.lives+1);this.record('boss_defeated',{lives:this.lives});", assertNoClearHeal],
];
const mutations = [];
for (const [id, needle, replacement, oracle] of mutationCases) {
  assert.equal(fixedSource.split(needle).length - 1, 1, `mutation anchor changed: ${id}`);
  const variant = await import(`data:text/javascript;base64,${Buffer.from(mutationSource.replace(needle, replacement)).toString('base64')}`);
  let detected = false, observed, observedRun;
  try { oracle(variant); } catch (error) { detected = true; observed = error.message; observedRun = error.observedRun; }
  mutations.push({ id, detected, observed, ...(observedRun ? { observedRun } : {}) });
}
const files = ['assets/index-B9hF-kwP.js', 'assets/stage-2-Bu_ezQ6n.js', 'assets/stage2-simulation.js',
  'assets/lane-controls.js', 'tools/check_actual_bundles.mjs', 'tools/actual_bundle_loader.mjs'];
const hashes = Object.fromEntries(await Promise.all(files.map(async file => [file, sha256(await readFile(path.join(root, file)))])));
assert.equal(hashes['assets/stage2-simulation.js'], fixed.metadata.sourceSha256, 'engine changed while this suite was running');
const scope = 'Actual supplied game engine code: legacy bundle spans and the edited runtime module. No old SPEC reference simulator. No browser/WebGL/rendered gameplay claim.';
const baselineReport = { schemaVersion: 1, scope, actualGameLogicExecuted: true, actualBrowserTested: false,
  source: original.metadata, expectation: 'Diagnostic baseline: revised requirements are expected to fail on the old game.', ...baseline };
const report = { schemaVersion: 1, scope, actualGameLogicExecuted: true, actualBrowserTested: false,
  sourceSha256: hashes, stage1Source: stage1.metadata, originalSource: original.metadata, repairedSource: fixed.metadata,
  stage1Checks, ...repaired, mutations,
  baselineFailedRequirements: baseline.checks.filter(check => !check.passed).map(check => ({ id: check.id, error: check.error })),
  allPassed: stage1Checks.every(check => check.passed) && repaired.checks.every(check => check.passed) && mutations.every(check => check.detected),
  limitations: ['The preserved original Stage 2 bundle is an unused baseline; stage-2.html must load stage-2-fixed.js.',
    'WebGL visibility, touch hardware, actual audio, and rendered boss animation still need a browser playthrough.',
    'Stage 1 to Stage 2 is full HTML navigation. Neither original engine transfers a party/session between the two different games.'] };
await writeFile(path.join(root, 'qa/actual-original-baseline.json'), JSON.stringify(baselineReport, null, 2) + '\n');
await writeFile(path.join(root, 'qa/actual-engine-report.json'), JSON.stringify(report, null, 2) + '\n');
const summarizeCampaign = result => ({ result: result.phase, elapsedSec: result.durationSec, lives: result.lives,
  finalBossIndex: result.transitions[result.transitions.length - 1].index, hits: result.hits, party: result.party });
const healMutation = mutations.find(row => row.id === 'free-clear-heal-refunds-damage');
const noHealReport = { kind: 'boss_clear_life_carry', actualBrowserTested: false,
  sourceSha256: hashes['assets/stage2-simulation.js'], healedFixture: healMutation,
  afterMaximumNoDodge: summarizeCampaign(repaired.metrics.campaigns.find(row => row.route === 'maximum-no-dodge')),
  afterStandardDodge: summarizeCampaign(repaired.metrics.campaigns.find(row => row.route === 'standard')),
  afterMaximumDodge: summarizeCampaign(repaired.metrics.campaigns.find(row => row.route === 'maximum')),
  pass: healMutation.detected && repaired.checks.find(row => row.id === 'surviving-lives-carry-without-free-clear-heal').passed };
await writeFile(path.join(root, 'qa/no-heal-regression.json'), JSON.stringify(noHealReport, null, 2) + '\n');
const locationSpecs = [
  ['assets/index-B9hF-kwP.js', ['Be=class', 'checkOutcome(){', 'finishVictory(){', 'bridge(){', 'loadFixture(e){', 'function Gt(){', 'qt(Jt)']],
  ['assets/stage-2-Bu_ezQ6n.js', ['gt=class', 'enterCombat(e){', 'retry(){', 'step(e=this.x){', 'bossAttack(){', 'function Fn(e){', 'function On(e=!1){']],
  ['assets/stage2-simulation.js', ['class gt', 'enterCombat(phase){', 'retry(){', 'defeatedBoss(){', 'bossAttack(){', 'step(targetX=this.targetX){']],
];
const locations = [];
for (const [file, symbols] of locationSpecs) {
  const source = await readFile(path.join(root, file), 'utf8');
  locations.push({ file, sha256: sha256(source), symbols: symbols.map(symbol => {
    const offset = source.indexOf(symbol); assert.ok(offset >= 0, `source symbol absent: ${file} ${symbol}`);
    return { symbol, characterOffset: offset, byteOffset: Buffer.byteLength(source.slice(0, offset)), line: source.slice(0, offset).split('\n').length };
  }) });
}
await writeFile(path.join(root, 'qa/actual-source-locations.json'), JSON.stringify({ kind: 'actual_source_locations', locations }, null, 2) + '\n');
for (const check of [...stage1Checks, ...repaired.checks].filter(check => !check.passed)) console.error(`FAIL ${check.id}: ${check.error}`);
for (const mutation of mutations.filter(mutation => !mutation.detected)) console.error(`SURVIVED ${mutation.id}`);
console.log(`Actual Stage 1: ${stage1Checks.filter(check => check.passed).length}/${stage1Checks.length}; repaired Stage 2: ${repaired.passed}/${repaired.total}; mutations: ${mutations.filter(row => row.detected).length}/${mutations.length}. Browser: NOT VERIFIED.`);
console.log(`Original baseline fails ${baseline.total - baseline.passed}/${baseline.total} revised contracts; original movement/clear/attack observations are retained.`);
process.exitCode = report.allPassed ? 0 : 1;
