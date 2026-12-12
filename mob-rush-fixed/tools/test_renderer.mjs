#!/usr/bin/env node
// Actual supplied GLBs, bundled Three.js, renderer methods, and animation mixer.
// GPU rasterization and Canvas2D glyph painting are deliberately outside this test.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createHash } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const results = [], assetDetails = [];
const sha256 = text => createHash('sha256').update(text).digest('hex');
const canvasContext = () => new Proxy({}, { get(target, key) {
  if (key in target) return target[key];
  return () => {};
} });
globalThis.document = {
  createElement(name) {
    if (name === 'link') return { relList: { supports: () => true } };
    return { width: 256, height: 128, getContext: canvasContext };
  }
};
globalThis.self = globalThis;
globalThis.devicePixelRatio = 1;
const three = await import('../assets/WorldLabels-D45QKlU7.js');
const { vn, attackGroundLayout, rigidBossPose, skeletonPoseFrame } = await import('../assets/stage2-renderer.js');
const engine = await import('../assets/stage2-simulation.js');
const { gt, E, O } = engine;
const { ft: Object3D, gt: PlaneGeometry, ot: Material, F: InstancedMesh, Vt: Vector3 } = three;

// Parse with the GLTFLoader shipped in the entry. Do not introduce another loader version.
const entryPath = path.join(root, 'assets/stage-2-fixed.js');
const entry = fs.readFileSync(entryPath, 'utf8');
const loaderStart = entry.indexOf('function _t('), loaderEnd = entry.indexOf('var pn =');
assert(loaderStart > 0 && loaderEnd > loaderStart, 'Actual GLTFLoader extraction anchors');
const header = entry.slice(entry.indexOf('import '), loaderStart)
  .replace(/from\s+["']([^"']+)["']/g, (_, url) => 'from ' + JSON.stringify(pathToFileURL(path.resolve(root, 'assets', url)).href));
const loaderSource = header + entry.slice(loaderStart, loaderEnd) + '\nexport { yt };';
const { yt: GLTFLoader } = await import('data:text/javascript;base64,' + Buffer.from(loaderSource).toString('base64'));
const files = new Map(), modelDir = path.join(root, 'assets/models');
for (const filename of fs.readdirSync(modelDir).filter(name => name.endsWith('.glb'))) {
  const bytes = fs.readFileSync(path.join(modelDir, filename));
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const model = await new GLTFLoader().parseAsync(buffer, '');
  files.set(filename.slice(0, -4), model);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString('utf8'));
  assetDetails.push({ file: 'assets/models/' + filename, sha256: sha256(bytes),
    nodes: json.nodes.map(node => node.name ?? '(unnamed mesh)'),
    skins: json.skins?.length ?? 0, animations: model.animations.map(clip => ({ name: clip.name, duration: clip.duration })) });
}
const models = {
  object: name => files.get(name).scene.clone(true),
  clips: name => files.get(name).animations,
  mesh(name) {
    let found;
    files.get(name).scene.traverse(node => { if (node.isMesh && !found) found = node; });
    return found;
  }
};
const gpuBoundary = { calls: 0, setPixelRatio() {}, setSize() {}, render() { this.calls++; } };
const renderer = new vn({ clientWidth: 720, clientHeight: 1100 }, models, () => gpuBoundary);
function draw(sim, delta = O, reduced = false) {
  renderer.draw(sim, false, reduced, delta);
  renderer.scene.updateMatrixWorld(true);
}
function battle(index = 0) {
  const sim = new gt();
  sim.index = index; sim.party = { shots: 10, power: 1, gold: false };
  sim.enterCombat('battle');
  renderer.clearEffects();
  return sim;
}
function test(name, body) {
  try { results.push({ name, status: 'passed', detail: body() ?? null }); }
  catch (error) { results.push({ name, status: 'failed', error: error.stack }); }
}
function close(actual, expected, tolerance = 1e-5) {
  assert(Math.abs(actual - expected) <= tolerance, String(actual) + ' != ' + expected);
}
function instancePosition(model, index = 0, owner = renderer) {
  const matrix = owner.dummy.matrix.clone();
  owner.pool.get(model).getMatrixAt(index, matrix);
  return { x: matrix.elements[12], y: matrix.elements[13], z: matrix.elements[14] };
}
function planeBounds(mesh) {
  mesh.updateMatrixWorld(true);
  const points = [], positions = mesh.geometry.getAttribute('position');
  for (let index = 0; index < positions.count; index++)
    points.push(new Vector3().fromBufferAttribute(positions, index).applyMatrix4(mesh.matrixWorld));
  return { minX: Math.min(...points.map(point => point.x)), maxX: Math.max(...points.map(point => point.x)),
    minZ: Math.min(...points.map(point => point.z)), maxZ: Math.max(...points.map(point => point.z)) };
}
function packetState() {
  const sim = battle();
  sim.packets = [{ id: 100, units: 24, x: 2.3, previousX: 2.3, z: 4, previousZ: 4, power: 1, gold: false, passed: new Set() }];
  return sim;
}

test('the pilot follows the visible carrier across every upgrade and the boss detail stays on its original nodes', () => {
  const sim = battle();
  const rider = renderer.carrier.getObjectByName('mica');
  assert(rider?.isMesh);
  for (const [index, shots] of [1, 3, 9, 10].entries()) {
    sim.party = { shots, power: 1, gold: index === 3 };
    renderer.draw(sim, false, false, O, 1.25, .8);
    assert.equal(renderer.guns[index].visible, true);
    assert(rider.visible && rider.parent === renderer.carrier);
    close(renderer.carrier.position.x, 1.25);
    assert.notEqual(renderer.carrier.rotation.z, 0);
    assert.equal(sim.x, 0);
  }
  for (const [i, spec] of E.entries()) {
    const names = i === 3 ? ['SkeletonRoot', 'SpinePivot', 'ArmSwing'] : [spec.model];
    for (const name of names) {
      const detail = renderer.bossVisuals[i].getObjectByName(name + '-detail');
      assert.equal(detail.parent.name, name);
      assert(detail.geometry.attributes.position.array.every(Number.isFinite));
    }
  }
  assert.equal(renderer.landmarks[3].getObjectByName('WeaponAnchor').parent.name, 'ArmSwing');
});

test('the desert defense stripe marks the breach and disappears in boss arenas', () => {
  const sim = new gt();
  sim.enterCombat('desert');
  draw(sim);
  assert(renderer.defenseStripe?.visible, 'No visible defense stripe');
  close(renderer.defenseStripe.position.z, 6.8);
  draw(battle());
  assert.equal(renderer.defenseStripe.visible, false);
});

test('supplied assets parse and rigid models are not treated as bones', () => {
  for (const name of ['mage_crimson', 'dragon_green', 'hero_red_titan']) {
    assert.equal(files.get(name).animations.length, 0);
    const data = assetDetails.find(asset => asset.file.endsWith('/' + name + '.glb'));
    assert.equal(data.skins, 0); assert.equal(data.nodes.length, 2);
  }
  const skeleton = renderer.landmarks[3];
  for (const name of ['SkeletonRoot', 'SpinePivot', 'ArmSwing', 'WeaponAnchor'])
    assert(skeleton.getObjectByName(name), name);
  for (const name of ['idle', 'windup', 'slam', 'recover', 'death']) assert(renderer.actions.has(name));
  return { models: files.size, skeletonClipNames: [...renderer.actions.keys()] };
});

test('friendly leader matches collision packet and advances 16 metres per simulation second', () => {
  const sim = packetState(); draw(sim);
  const first = renderer.packetVisuals.find(packet => packet.id === 100);
  const position = instancePosition(first.model, first.instanceIndex);
  close(position.x, sim.packets[0].x); close(position.z, sim.anchor + sim.packets[0].z);
  const originalZ = position.z;
  for (let step = 0; step < 3; step++) sim.step(sim.x);
  draw(sim);
  const next = renderer.packetVisuals.find(packet => packet.id === 100);
  close(instancePosition(next.model, next.instanceIndex).z - originalZ, -16 * O * 3);
  return { leaderZ: originalZ, deltaZ: -16 * O * 3, simulatedSeconds: O * 3 };
});

test('multiplied packet is visually compact at the impact point', () => {
  const sim = packetState(); draw(sim);
  const worldZ = sim.anchor + sim.packets[0].z;
  let min = Infinity, max = -Infinity;
  for (const name of ['mob_blue', 'mob_blue_lod'])
    for (let index = 0; index < renderer.pool.get(name).count; index++) {
      const z = instancePosition(name, index).z;
      min = Math.min(min, z); max = Math.max(max, z);
    }
  assert(max - worldZ <= 1.0); assert(min >= worldZ - .05);
  return { maximumTrailMetres: max - worldZ, visibleUnits: 24 };
});

test('both escorts occupy their simulated lanes and their instances advance', () => {
  const sim = battle(); draw(sim);
  const left = renderer.enemyVisuals.find(target => target.id === 'escort-left');
  const right = renderer.enemyVisuals.find(target => target.id === 'escort-right');
  assert(left.visible > 0 && right.visible > 0);
  const leftPositions = Array.from({ length: left.visible }, (_, index) => instancePosition('mob_red_lod', index));
  const rightPositions = Array.from({ length: right.visible }, (_, index) => instancePosition('mob_red_lod', left.visible + index));
  assert(leftPositions.every(position => position.x < -1.5));
  assert(rightPositions.every(position => position.x > 1.5));
  const z = leftPositions[0].z;
  sim.step(sim.x); draw(sim);
  close(instancePosition('mob_red_lod').z - z, 1.1 * O);
  return { leftX: left.x, rightX: right.x, deltaZ: 1.1 * O };
});

test('dense rear wave has a bounded depth and dead waves remove every instance', () => {
  const sim = new gt(); sim.enterCombat('desert');
  const rear = sim.targets.find(target => target.id === 'rear');
  sim.targets = [rear]; draw(sim);
  const positions = Array.from({ length: renderer.pool.get('mob_red_lod').count }, (_, index) => instancePosition('mob_red_lod', index));
  const depth = Math.max(...positions.map(position => position.z)) - Math.min(...positions.map(position => position.z));
  assert(depth <= 32.08);
  assert(renderer.pool.get('mob_red_lod').count <= 924);
  rear.hp = 0; draw(sim);
  assert.equal(renderer.pool.get('mob_red_lod').count, 0);
  return { maximumDepthMetres: depth, budget: 924, hpStillRepresents: 2850 };
});

test('moving instance pools disable stale-bound frustum culling and upload new matrices', () => {
  const sim = packetState(); draw(sim);
  const versions = [...renderer.pool].map(([name, mesh]) => [name, mesh.instanceMatrix.version]);
  sim.step(sim.x); draw(sim);
  for (const [name, version] of versions) {
    const mesh = renderer.pool.get(name);
    assert.equal(mesh.frustumCulled, false);
    assert(mesh.instanceMatrix.version > version);
    assert(mesh.count <= mesh.instanceMatrix.count);
  }
});

test('all bosses use attack-specific warn and reach the player row at active', () => {
  const details = [];
  for (let index = 0; index < 4; index++) {
    const sim = battle(index); sim.attack.age = sim.attack.warn;
    draw(sim);
    const layout = attackGroundLayout(sim), bounds = planeBounds(renderer.dangerBands[0]);
    assert(layout.active); close(bounds.maxZ, sim.z + .65); close(bounds.minZ, sim.anchor + sim.attack.originZ);
    assert(renderer.spells[index].some(effect => effect.visible && Math.abs(effect.position.z - sim.z) < 1e-5));
    assert(renderer.spells.filter((_, group) => group !== index).flat().every(effect => !effect.visible));
    details.push({ model: E[index].model, activeSec: sim.attack.warn, nearZ: bounds.maxZ });
  }
  return details;
});

test('split bands match the entire road outside the safe lane', () => {
  const details = [];
  for (const safeX of [-4, 0, 4]) {
    const sim = battle(1);
    Object.assign(sim.attack, { kind: 'split', safeX, warn: 1.35, age: 1.35 });
    draw(sim);
    const layout = attackGroundLayout(sim), safe = planeBounds(renderer.safeBand);
    close(safe.minX, safeX - 1.6); close(safe.maxX, safeX + 1.6);
    assert(renderer.safeLabel.visible);
    assert.equal(layout.danger.length, 2);
    const bounds = renderer.dangerBands.map(planeBounds);
    close(bounds[0].minX, -6); close(bounds[0].maxX, safe.minX);
    close(bounds[1].minX, safe.maxX); close(bounds[1].maxX, 6);
    for (const effect of renderer.spells[1].filter(effect => effect.visible)) {
      const effectBounds = planeBounds(effect);
      assert(effectBounds.maxX <= safe.minX || effectBounds.minX >= safe.maxX,
        'The actual active effect geometry must stay outside the safe lane');
    }
    details.push({ safeX, safeWidth: safe.maxX - safe.minX });
  }
  return details;
});

test('active hit range and visuals share the final active boundary and cancellation', () => {
  const sim = battle(0);
  sim.attack.age = sim.attack.warn - 5e-9; assert(attackGroundLayout(sim).active);
  sim.attack.age = sim.attack.warn + sim.attack.hold; draw(sim);
  assert.equal(attackGroundLayout(sim), null);
  assert(renderer.dangerBands.every(band => !band.visible));
  assert(renderer.spells.flat().every(effect => !effect.visible));
  sim.attack = null; draw(sim);
  assert(!renderer.safeBand.visible && !renderer.safeLabel.visible);
});

test('rigid bosses retain a release pose during damage and recover without changing collision roots', () => {
  const details = [];
  for (let index = 0; index < 3; index++) {
    const sim = battle(index); sim.boss.x = .7; sim.attack.age = sim.attack.warn;
    draw(sim);
    const rootNode = renderer.landmarks[index], visual = renderer.bossVisuals[index];
    close(rootNode.position.x, .7); close(renderer.footShadows[index].position.x, .7);
    close(rootNode.position.z, sim.anchor + sim.boss.z);
    close(rootNode.rotation.x, 0);
    assert(Math.abs(visual.rotation.x) > .2);
    assert(visual.scale.y < renderer.bossRest[index].scale.y);
    const activePitch = visual.rotation.x;
    sim.attack.age += sim.attack.hold + .35; draw(sim);
    close(visual.rotation.x, 0);
    details.push({ model: E[index].model, activePitchRadians: activePitch });
  }
  return details;
});

test('actual skeleton mixer contacts at 0.22 sec for both attack kinds', () => {
  const details = [];
  for (const [kind, warn] of [['targeted', .85], ['split', 1.35]]) {
    const sim = battle(3);
    Object.assign(sim.attack, { kind, warn, age: warn - .22 });
    draw(sim);
    const arm = renderer.landmarks[3].getObjectByName('ArmSwing');
    const before = arm.quaternion.clone();
    sim.attack.age = warn; draw(sim);
    assert.equal(renderer.lastClip, 'slam');
    close(renderer.actions.get('slam').time, .22);
    assert(before.angleTo(arm.quaternion) > .5, 'The real arm must actually swing');
    const contactTime = renderer.actions.get('slam').time;
    sim.attack.age = warn + sim.attack.hold; draw(sim);
    assert.equal(renderer.lastClip, 'recover');
    details.push({ kind, windupSec: warn, contactClipSec: contactTime });
  }
  return details;
});

test('opening slam and flying cannon retain their shared contact frame', () => {
  const sim = new gt();
  sim.tick = 647; sim.elapsed = sim.time;
  draw(sim);
  assert.equal(renderer.lastClip, 'slam');
  sim.step(sim.x);
  for (const event of sim.feedback) renderer.effect(event, sim);
  draw(sim);
  assert.equal(sim.phase, 'flight'); assert.equal(renderer.lastClip, 'slam');
  close(renderer.actions.get('slam').time, .22);
  close(renderer.carrier.position.z, sim.z);
  assert(renderer.rings.some(ring => ring.mesh.visible && Math.abs(ring.mesh.position.z - sim.z) < 1e-5),
    'The cannon receives a visible impulse on the same scripted impact');
  for (let step = 0; step < 42; step++) sim.step(sim.x);
  draw(sim);
  close(renderer.carrier.position.z, -244); close(renderer.carrier.position.y, 9.04);
  return { contactWorldZ: -292, flyingWorldZAtPoint7Sec: renderer.carrier.position.z };
});

test('landing uses actual three brutes instead of duplicate preview actors', () => {
  const sim = new gt(); sim.phase = 'flight'; sim.tick = 250; sim.z = -50;
  draw(sim);
  assert(!renderer.brutePreview.visible && !renderer.secondBrute.visible);
  assert.deepEqual([...renderer.signs.keys()].filter(name => name.startsWith('brute')).sort(), ['brute0', 'brute1', 'brute2']);
});

test('death cosmetics survive the fast march while gameplay stays unblocked', () => {
  const sim = battle(0);
  const defeatedAt = sim.elapsed;
  sim.boss.hp = 0; sim.step(sim.x);
  for (let step = 0; step < 13; step++) sim.step(sim.x);
  assert.equal(sim.phase, 'march'); draw(sim);
  assert(renderer.landmarks[0].visible);
  close(renderer.landmarks[0].position.z, sim.defeatedBosses[0].worldZ);
  assert(renderer.bossVisuals[0].rotation.x < 0);
  return { phase: sim.phase, cosmeticAgeSec: sim.elapsed - defeatedAt };
});

test('each boss defeat launches a blast, ascending shells and aerial bursts', () => {
  for (let index = 0; index < 4; index++) {
    const sim = battle(index);
    sim.boss.hp = 0;
    sim.step(sim.x);
    const events = sim.feedback.filter(event => event.cue === 'bossDefeat');
    assert.equal(events.length, 1);
    renderer.effect(events[0], sim);
    draw(sim, .28);
    const fx = renderer.celebration;
    assert(fx.blast.root.visible && fx.shells[0].rocket.visible);
    assert(fx.shells[0].group.position.y > 2);
    draw(sim, .65);
    assert(fx.shells[0].sparks.every(spark => spark.visible));
    draw(sim, 2);
    assert(!fx.fireworks.visible && !fx.blast.root.visible);
  }
});

test('won finishes the actual death clip with a capped visual-only tail', () => {
  const sim = battle(3); sim.boss.hp = 0; sim.step(sim.x);
  for (let step = 0; step < 12; step++) sim.step(sim.x);
  assert.equal(sim.phase, 'won');
  const frozen = JSON.stringify(sim);
  for (let frame = 0; frame < 180; frame++) draw(sim, O);
  assert.equal(JSON.stringify(sim), frozen);
  close(renderer.victoryTail, 1.2);
  assert.equal(renderer.lastClip, 'death');
  close(renderer.actions.get('death').time, renderer.actions.get('death').getClip().duration);
  renderer.clearEffects(); close(renderer.victoryTail, 0);
});

test('paused frame is deterministic and reduced motion preserves hazard geometry', () => {
  const sim = battle(2); sim.attack.age = .4;
  draw(sim, 0);
  const snapshot = JSON.stringify(renderer.debugSnapshot(sim));
  const arm = renderer.landmarks[3].getObjectByName('ArmSwing').quaternion.clone();
  draw(sim, 0);
  assert.equal(JSON.stringify(renderer.debugSnapshot(sim)), snapshot);
  close(arm.angleTo(renderer.landmarks[3].getObjectByName('ArmSwing').quaternion), 0);
  const before = renderer.dangerBands.filter(band => band.visible).map(planeBounds);
  const normalPitch = renderer.bossVisuals[2].rotation.x;
  draw(sim, 0, true);
  assert.deepEqual(renderer.dangerBands.filter(band => band.visible).map(planeBounds), before);
  assert(Math.abs(renderer.bossVisuals[2].rotation.x) < Math.abs(normalPitch));
  const frozen = JSON.stringify(sim); draw(sim, 0); assert.equal(JSON.stringify(sim), frozen);
});

// Verify that the tests reject the corresponding shipped original behavior.
// This source span is preserved separately for reproducibility, without evaluating its UI.
const originalCandidates = [
  path.join(root, 'assets/stage-2-Bu_ezQ6n.js'),
  path.join(root, '..', 'mob-rush-original/assets/stage-2-Bu_ezQ6n.js')
];
const originalPath = originalCandidates.find(filename => fs.existsSync(filename));
let baseline = null;
if (originalPath) {
  const original = fs.readFileSync(originalPath, 'utf8');
  const startMatch = /(?:var\s+)?vn\s*=\s*class/.exec(original);
  const endMatch = /,\s*L\s*=\s*e\s*=>\s*document\.getElementById/.exec(original);
  assert(startMatch && endMatch && endMatch.index > startMatch.index, 'Original renderer source anchors');
  const classStart = original.indexOf('class', startMatch.index);
  const classSource = original.slice(classStart, endMatch.index).trim().replace(/;$/, '');
  const OriginalRenderer = vm.runInNewContext('(' + classSource + ')', {});
  const old = Object.create(OriginalRenderer.prototype);
  Object.assign(old, { quality: true, counts: new Map(), pool: new Map(), dummy: new Object3D() });
  for (const [name, count] of [['mob_red_lod', 3600], ['mob_blue_lod', 1200], ['projectile_gold', 1200], ['mob_blue', 48], ['mob_red', 32]])
    old.pool.set(name, new InstancedMesh(new PlaneGeometry(.2, .2), new Material(), count));
  const failures = [];
  const packet = packetState(); old.crowds(packet, false);
  const leader = instancePosition('mob_blue_lod', 0, old);
  if (Math.abs(leader.x - packet.packets[0].x) > .01 || Math.abs(leader.z - packet.anchor - packet.packets[0].z) > .01)
    failures.push('friendly leader does not match logical packet');
  const escort = battle(); old.crowds(escort, false);
  if (Math.abs(instancePosition('mob_red_lod', 0, old).x) < 1.5)
    failures.push('escort x offset ignored');
  const rear = new gt(); rear.enterCombat('desert'); rear.targets = rear.targets.filter(target => target.id === 'rear');
  old.crowds(rear, false);
  const depth = instancePosition('mob_red_lod', 0, old).z - instancePosition('mob_red_lod', old.pool.get('mob_red_lod').count - 1, old).z;
  if (depth > 32.08) failures.push('rear wave extends beyond the visible depth budget');
  assert.equal(failures.length, 3, 'Baseline checks must actually reject all three original defects');
  baseline = { file: path.relative(root, originalPath), originalFileSha256: sha256(original), rendererSpanSha256: sha256(classSource),
    expectedFailures: failures, originalRearDepthMetres: depth };
}
const failed = results.filter(result => result.status === 'failed');
const report = {
  scope: '実アプリの Three.js scene・供給 GLB・animation mixer・instance 行列と描画コードの headless 検査',
  limitation: 'WebGL rasterization・ブラウザの見え方・Canvas2D の文字描画・音声再生は未確認。画像を見た検証ではない。',
  boundariesReplaced: ['WebGLRenderer GPU adapter', 'Canvas2D text/ring canvas calls', 'modulepreload link feature detection'],
  rendererSha256: sha256(fs.readFileSync(path.join(root, 'assets/stage2-renderer.js'))),
  loaderSpanSha256: sha256(entry.slice(loaderStart, loaderEnd)),
  threeBundleSha256: sha256(fs.readFileSync(path.join(root, 'assets/WorldLabels-D45QKlU7.js'))),
  passed: results.length - failed.length, failed: failed.length, results, baseline, assets: assetDetails
};
fs.mkdirSync(path.join(root, 'qa'), { recursive: true });
fs.writeFileSync(path.join(root, 'qa/renderer-report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ passed: report.passed, failed: report.failed, baseline,
  failures: failed.map(result => ({ name: result.name, error: result.error })) }, null, 2));
if (failed.length) process.exitCode = 1;
