import { dragLanes } from '../../mob-rush-fixed/assets/lane-controls.js';
import { Audio } from '../audio/Audio';
import { installIcons } from '../ui/Icons';
import { FrostBattle, bossHealth, laneOf, stepSeconds } from './Battle';
import { createView } from './View';

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = get<HTMLCanvasElement>('field'),
  panel = get<HTMLDialogElement>('panel'),
  deploy = get<HTMLButtonElement>('deploy');
const audio = new Audio(true),
  ja = navigator.language.startsWith('ja');
const tr = (en: string, jp: string) => (ja ? jp : en);
if (ja) {
  document.documentElement.lang = 'ja';
  document.querySelectorAll<HTMLElement>('[data-ja]').forEach((el) => {
    if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.dataset.ja!);
    else el.textContent = el.dataset.ja!;
  });
}
installIcons();
let low = false,
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
try {
  const prefs = JSON.parse(localStorage.getItem('mob-rush.preferences') || '{}');
  low = prefs.low === true;
  reduced ||= prefs.reduced === true;
  audio.setMuted(prefs.mute === true);
} catch {
  /* Use defaults if storage is unavailable. */
}
function soundLabel() {
  get('sound').querySelector('span')!.textContent = audio.muted
    ? tr('Sound off', '音声オフ')
    : tr('Sound on', '音声オン');
  get('sound').setAttribute(
    'aria-label',
    audio.muted ? tr('Enable sound', '音声オン') : tr('Mute sound', '音声オフ'),
  );
  get('sound').setAttribute('aria-pressed', String(audio.muted));
}
soundLabel();
get('sound').onclick = () => {
  audio.unlock();
  audio.setMuted(!audio.muted);
  soundLabel();
  try {
    const prefs = JSON.parse(localStorage.getItem('mob-rush.preferences') || '{}');
    localStorage.setItem(
      'mob-rush.preferences',
      JSON.stringify({ ...prefs, version: 1, mute: audio.muted }),
    );
  } catch {
    /* Session-only sound setting. */
  }
};

let game = new FrostBattle(),
  view: Awaited<ReturnType<typeof createView>>;
let menu = true,
  lane = 1,
  last = 0,
  acc = 0,
  ending = 0,
  damage = 0,
  failed = false;
let drag: { id: number; x: number; lane: number } | undefined;
const playing = () => !menu && !panel.open && !game.result && !failed;
function music() {
  audio.setMusic(playing() ? (game.boss ? 'whiteout' : 'aurora') : null);
}
function resetClock() {
  if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
  drag = undefined;
  last = performance.now();
  acc = 0;
}
function start(retry = false) {
  panel.close();
  resetClock();
  game = retry ? game.retry() : new FrostBattle();
  lane = laneOf(game.x);
  ending = damage = 0;
  view.reset();
  menu = false;
  document.body.classList.add('play');
  get('home').hidden = true;
  get('hud').hidden = get('pause').hidden = false;
  audio.unlock();
  audio.resetMusic();
  music();
  canvas.focus({ preventScroll: true });
  hud();
}
function dialog() {
  resetClock();
  const won = game.result === 'won';
  get('panel-title').textContent = failed
    ? tr('Graphics unavailable', '描画できません')
    : won
      ? tr('Crown shattered', '氷の王を撃破！')
      : game.result
        ? tr('Keep overrun', '防衛失敗')
        : tr('Paused', '一時停止');
  get('detail').textContent = failed
    ? tr('Check WebGL 2 and reload the game.', 'WebGL 2 の設定を確認して再読み込みしてください。')
    : won
      ? tr('The northern keep is free.', '北の砦を奪還した。') +
        '\n' +
        (game.elapsed / 60).toFixed(1) +
        ' s  ·  ♥ ' +
        game.lives
      : game.boss
        ? tr(
            'Move one lane to ×2 on each chime. Below half health, the king strikes in groups of three.',
            '音に合わせて隣の「×2」へ。氷の王の体力が半分を切ったら、3連撃に注意！',
          )
        : game.result
          ? tr(
              'Intercept the red ranks and dodge the marked lanes.',
              '赤い兵団を迎撃し、予告の出たレーンを避けよう。',
            )
          : tr(
              'Swipe or use ← → to change lanes. Fire is automatic.',
              'スワイプか左右キーで移動。射撃は自動です。',
            );
  get('resume').hidden = !!game.result || failed;
  get('retry').hidden = won || failed;
  get('retry').classList.toggle('primary', game.result === 'lost');
  get('next-eclipse').hidden = !won || failed;
  get('restart').classList.toggle('primary', failed);
  if (failed) get('restart').textContent = tr('Reload', '再読み込み');
  if (!panel.open) panel.showModal();
  music();
}
function resume() {
  if (game.result || failed) return;
  panel.close();
  resetClock();
  music();
  if (game.boss && game.storm) audio.frostWarning(game.storm.danger);
}
deploy.onclick = () => start();
get('pause').onclick = () => {
  if (playing()) dialog();
};
get('resume').onclick = resume;
get('retry').onclick = () => start(true);
get('restart').onclick = () => (failed ? location.reload() : start());
panel.oncancel = (e) => {
  e.preventDefault();
  resume();
};
window.addEventListener('blur', () => {
  if (playing()) dialog();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing()) dialog();
  resetClock();
});
function move(next: number) {
  lane = Math.max(0, Math.min(2, next));
}
window.addEventListener('keydown', (e) => {
  if (!playing() || e.repeat) return;
  if (e.code === 'Escape') {
    e.preventDefault();
    dialog();
    return;
  }
  if (['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].includes(e.code)) {
    e.preventDefault();
    move(lane + (['ArrowLeft', 'KeyA'].includes(e.code) ? -1 : 1));
  }
});
canvas.onpointerdown = (e) => {
  if (!playing() || !e.isPrimary || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, lane };
};
canvas.onpointermove = (e) => {
  if (!playing() || drag?.id !== e.pointerId) return;
  move(drag.lane + dragLanes(e.clientX - drag.x, canvas));
};
canvas.onpointerup = (e) => {
  if (drag?.id === e.pointerId) {
    canvas.onpointermove?.(e);
    drag = undefined;
  }
};
canvas.onlostpointercapture = canvas.onpointercancel = (e) => {
  if (drag?.id === e.pointerId) drag = undefined;
};

function write(id: string, value: string) {
  const el = get(id);
  if (el.textContent !== value) el.textContent = value;
}
function hud() {
  write('chapter', game.boss ? 'FINAL BOSS' : 'WAVE 0' + (game.section + 1) + ' / 02');
  write(
    'objective',
    game.boss ? tr('Frost King', '氷の王') : tr('Squads left  ', '残り部隊　') + game.remaining,
  );
  const bar = get<HTMLProgressElement>('health');
  bar.hidden = !game.boss;
  bar.max = bossHealth;
  bar.value = game.hp;
  write('lives', '♥ ' + game.lives);
  write('power', tr('Power ', '威力 ') + game.power);
  const danger = game.showBands && !!game.storm?.danger.includes(laneOf(game.x));
  get('hint').classList.toggle('danger', danger);
  if (game.result) write('hint', tr('Battle over', '戦闘終了'));
  else if (game.boss) {
    const count = game.storm?.combo ? `${game.storm.combo}/3  ` : '';
    const target = [tr('← LEFT', '← 左'), tr('◆ CENTER', '◆ 中央'), tr('RIGHT →', '右 →')][game.weakLane];
    write(
      'hint',
      game.bossIntro
        ? tr('Watch the arms and core', '腕と胸の光に注目')
        : count + target + (danger ? tr('  ·  Dodge!', '　回避！') : '  ·  ×2'),
    );
  } else if (danger) write('hint', tr('Move out of the red lane!', '赤いレーンから逃げよう！'));
  else if (game.storm) write('hint', tr('Safe here · Hold position', 'ここは安全。そのまま待とう'));
  else
    write(
      'hint',
      game.groups.some((g) => g.crystal)
        ? tr('Shoot gold crystals for +1 power', '金の結晶を撃つと威力が上がる')
        : tr('Stop the red squads before they reach you', '赤い兵団が到達する前に倒そう'),
    );
}
function tick() {
  game.step(lane);
  let impact = false;
  for (const e of game.events) {
    view.effect(e, game.result === 'won');
    switch (e.kind) {
      case 'fire':
        audio.shot(performance.now() / 1000);
        break;
      case 'power':
        audio.pickup();
        break;
      case 'hurt':
        damage = 0.32;
        audio.cannonLost();
        break;
      case 'warning':
        if (game.boss && game.storm) audio.frostWarning(game.storm.danger);
        else audio.tankFired();
        break;
      case 'strike':
        if (game.boss && !impact) audio.frostStrike();
        impact = true;
        break;
      case 'smash':
        audio.wallBreak();
        break;
      case 'clear':
        if (game.result === 'won') audio.tankExplosion();
        else audio.pickup();
        music();
        break;
    }
  }
  game.events.length = 0;
  if (game.result) {
    music();
    audio.fanfare(game.result === 'won');
    ending = game.result === 'won' ? 1.8 : 0.48;
    get('pause').hidden = true;
  }
}
function frame(now: number) {
  if (failed) return;
  const dt = Math.max(0, Math.min(0.15, (now - last) / 1000));
  last = now;
  if (playing()) {
    acc += dt;
    while (acc >= stepSeconds && !game.result) {
      tick();
      acc -= stepSeconds;
    }
    hud();
  }
  if (ending > 0 && (ending -= dt) <= 0) dialog();
  damage = Math.max(0, damage - dt);
  document.body.classList.toggle('hurt', !reduced && damage > 0);
  view.render(game, menu, panel.open ? 0 : dt);
  requestAnimationFrame(frame);
}
function failure(error: unknown) {
  console.error(error);
  failed = true;
  dialog();
}
canvas.addEventListener('webglcontextlost', failure);
createView(canvas, low, reduced)
  .then((loaded) => {
    view = loaded;
    deploy.disabled = false;
    deploy.querySelector('span')!.textContent = tr('Deploy squad', '出撃する');
    requestAnimationFrame(frame);
  })
  .catch(failure);
