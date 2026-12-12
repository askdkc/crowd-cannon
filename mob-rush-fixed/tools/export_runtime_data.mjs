import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { laneStep } from '../assets/lane-controls.js';
import { RULES, E, ct, st } from '../assets/stage2-simulation.js';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = fs.readFileSync(path.join(root, 'assets/stage2-simulation.js'));
const snapshot = {
  purpose: 'Generated inspection/handoff snapshot. Runtime source of truth is assets/stage2-simulation.js; do not edit this JSON to tune the game.',
  sourceSha256: createHash('sha256').update(source).digest('hex'),
  fixedStepHz: 60, shotsPerSecond: 5, playerX: [-4.9,4.9],
  laneCenters: [-4, 0, 4], laneStepPerTick: { normal: laneStep(4, false), boss: laneStep(4, true) },
  verificationSpeed: RULES.keyboardSpeed, friendlySpeed: { blue:16,gold:24 },
  rules: RULES, intro: { bossHp:1000, slamSec:10.8, flightSec:4.7, landingSec:.2, flightPath:st },
  desertTargets: ct(), bosses:E,
  lifeRecoveryOnBossKill: 0,
  siegeRoute: [
    {until:'10 shots',x:-4}, {until:'front defeated',x:0},
    {until:'yellow rounds (standard) or 307 shots (maximum)',x:4},
    {until:'brute0 defeated',x:-3.35}, {until:'brute1 defeated',x:3.35},
    {until:'all remaining enemies defeated',x:0}
  ]
};
fs.mkdirSync(path.join(root, 'data'), {recursive:true});
fs.writeFileSync(path.join(root, 'data/runtime-tuning.json'), JSON.stringify(snapshot,null,2)+'\n');
console.log('Exported runtime-tuning.json from actual simulation');
