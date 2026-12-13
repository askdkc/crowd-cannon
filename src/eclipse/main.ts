import { Audio } from '../audio/Audio';
import { installIcons } from '../ui/Icons';
import { EclipseBattle, maxHealth, swipe, type Move } from './Battle';
import { eruptionTime, introDuration } from './Rebirth';
import { createView } from './View';

const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = get<HTMLCanvasElement>('field'),
  panel = get<HTMLDialogElement>('panel'),
  film = document.querySelector<HTMLVideoElement>('#intro'),
  deploy = get<HTMLButtonElement>('deploy'),
  bar = get<HTMLProgressElement>('health');
const final = document.body.classList.contains('rebirth');
const newBattle = () => new EclipseBattle(Math.random, final ? 5 : 4);
const audio = new Audio(true);
const ja = navigator.language.startsWith('ja');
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
const prefs = 'mob-rush.preferences';
function sound() {
  if (film) film.muted = audio.muted;
  get('sound').querySelector('span')!.textContent = audio.muted
    ? tr('Sound off', '音声オフ')
    : tr('Sound on', '音声オン');
  get('sound').setAttribute(
    'aria-label',
    audio.muted ? tr('Enable sound', '音声オン') : tr('Mute sound', '音声オフ'),
  );
  get('sound').setAttribute('aria-pressed', String(audio.muted));
}
try {
  const options = JSON.parse(localStorage.getItem(prefs) || '{}');
  low = options.low === true;
  reduced ||= options.reduced === true;
  audio.setMuted(options.mute === true);
} catch {
  /* Optional local preferences. */
}
if (film) film.volume = 0.52;
sound();
get('sound').onclick = () => {
  audio.unlock();
  audio.setMuted(!audio.muted);
  sound();
  try {
    localStorage.setItem(
      prefs,
      JSON.stringify({ ...JSON.parse(localStorage.getItem(prefs) || '{}'), version: 1, mute: audio.muted }),
    );
  } catch {
    /* Keep the session setting. */
  }
};

let game = newBattle(),
  render: ReturnType<typeof createView>;
let mode: 'home' | 'film' | 'battle' | 'error' = 'home';
let introTime = 0;
let last = 0,
  acc = 0,
  ending = 0;
let drag: { id: number; x: number; y: number } | undefined;
const playing = () => mode === 'battle' && !panel.open && !game.result;
const labels: Record<Move, string> = {
  front: tr('↑  Front roll', '↑  前ロリ'),
  back: tr('↓  Back roll', '↓  後ろロリ'),
  left: tr('←  Left', '←  左へ'),
  right: tr('Right  →', '右へ  →'),
};
function resetClock() {
  last = performance.now();
  acc = 0;
  if (drag && canvas.hasPointerCapture(drag.id)) canvas.releasePointerCapture(drag.id);
  drag = undefined;
}
function music() {
  audio.setMusic(playing() ? (game.form === 1 ? 'boss' : 'whiteout') : null);
}
function write(id: string, text: string) {
  const el = get(id);
  if (el.textContent !== text) el.textContent = text;
}
function hud() {
  bar.max = maxHealth;
  bar.value = game.hp;
  if (!final) write('chapter', 'STAGE 04  ·  ' + (game.form === 1 ? 'PHASE I' : 'PHASE II'));
  write('lives', '♥'.repeat(game.lives));
  write('power', tr('Dodges ', '回避 ') + game.dodges);
  const a = game.attack,
    prev = game.lastStrike;
  const age = game.elapsed - (prev?.time ?? -100);
  document.body.classList.toggle('hurt', !reduced && age < 14 && !prev?.dodged);
  if (final) return;
  const count = a && a.count > 1 ? a.index + '/' + a.count + '　' : '';
  let hint = tr('Watch her hands', '手の動きに注目'),
    move = '';
  if (game.result) hint = game.result === 'won' ? tr('Victory', '勝利') : tr('Defeat', '敗北');
  else if (game.transform) hint = tr('Phase II  ·  Chain attacks', '第二形態　連撃に注意！');
  else if (a && game.released) {
    hint = count + labels[a.move];
    move = a.move;
  } else if (prev && age < 18) {
    hint = prev.dodged ? tr('Evaded!', '回避成功！') : tr('Hit!', '被弾！');
    if (!prev.dodged) move = 'hurt';
  } else if (a) hint = count + tr('Wait…', 'まだ待とう…');
  write('hint', hint);
  const tag = get('hint');
  if (move) tag.dataset.move = move;
  else delete tag.dataset.move;
}
function start() {
  panel.close();
  resetClock();
  film?.pause();
  get('cinema').hidden = true;
  document.body.classList.remove('showing');
  document.body.classList.add('play');
  get('hud').hidden = get('pause').hidden = false;
  mode = 'battle';
  game = newBattle();
  ending = 0;
  audio.resetMusic();
  music();
  hud();
  canvas.focus({ preventScroll: true });
}
function endFilm() {
  if (mode === 'film' && !panel.open) start();
}
function playFilm() {
  if (!film) {
    if (!introTime) audio.eclipseRebirth();
    return;
  }
  if (film.error || film.ended) return endFilm();
  void film.play().catch(() => {
    if (!panel.open) endFilm();
  });
}
deploy.onclick = () => {
  audio.unlock();
  resetClock();
  mode = 'film';
  get('home').hidden = true;
  get('cinema').hidden = get('pause').hidden = false;
  document.body.classList.add('showing');
  get('skip').focus({ preventScroll: true });
  playFilm();
};
if (film) film.onended = film.onerror = endFilm;
get('skip').onclick = endFilm;
function dialog() {
  resetClock();
  film?.pause();
  audio.setMusic(null);
  if (final) audio.stopEffects();
  const failed = mode === 'error',
    won = game.result === 'won';
  write(
    'panel-title',
    failed
      ? tr('Graphics unavailable', '描画できません')
      : won
        ? final
          ? tr('Dawn returns', '黒蝕の終焉')
          : tr('Eclipse broken', '女王を撃破！')
        : game.result
          ? tr('Squad down', '部隊全滅')
          : tr('Paused', '一時停止'),
  );
  write(
    'detail',
    failed
      ? tr('Check WebGL 2 and reload.', 'WebGL 2 の設定を確認して再読み込みしてください。')
      : won
        ? (final
            ? tr('Sunlight returns to the observatory.', '天文台に、朝の光が戻った。')
            : tr('Selene falls. The eclipse lingers.', 'セレーネは倒れた。だが、日蝕はまだ終わらない。')) +
          '\n' +
          (game.elapsed / 60).toFixed(1) +
          ' s  ·  ♥ ' +
          game.lives +
          '  ·  ' +
          get('power').textContent
        : final
          ? ''
          : tr(
              'Roll up on the high chime, down on the low one. Follow the side arrows to the gold lane.',
              '高い音で上にスワイプして前ロリ。低い音で下にスワイプして後ろロリ。左右の矢印が出たら金のレーンへ。',
            ),
  );
  get('detail').hidden = final && !won && !failed;
  if (!final) get('next-rebirth').hidden = !won || failed;
  get('resume').hidden = failed || !!game.result;
  get('retry').hidden = mode === 'film' || failed;
  get('retry').classList.toggle('primary', !!game.result && (final || !won));
  get('guide').hidden = mode === 'film';
  if (failed) write('guide', tr('Reload', '再読み込み'));
  if (!panel.open) panel.showModal();
}

function pause() {
  if (!panel.open && (playing() || mode === 'film')) dialog();
}
function resume() {
  if (game.result || mode === 'error') return;
  panel.close();
  resetClock();
  if (mode === 'film') return playFilm();
  audio.unlock();
  music();
  if (!final && game.released && game.attack) audio.eclipseCue(game.attack.move);
}
get('pause').onclick = pause;
get('resume').onclick = resume;
get('retry').onclick = start;
get('guide').onclick = () => location.reload();
panel.oncancel = (e) => {
  e.preventDefault();
  resume();
};
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
  resetClock();
});
const keys: Record<string, Move> = {
  ArrowUp: 'front',
  KeyW: 'front',
  ArrowDown: 'back',
  KeyS: 'back',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};
window.addEventListener('keydown', (e) => {
  if (panel.open || e.repeat) return;
  if (e.code === 'Escape') {
    e.preventDefault();
    pause();
  } else if (playing() && keys[e.code]) {
    e.preventDefault();
    game.move(keys[e.code]);
  }
});
canvas.onpointerdown = (e) => {
  if (!playing() || !e.isPrimary || e.button !== 0) return;
  canvas.setPointerCapture(e.pointerId);
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
};
function track(e: PointerEvent) {
  if (!playing() || drag?.id !== e.pointerId) return;
  const move = swipe(e.clientX - drag.x, e.clientY - drag.y);
  if (move) {
    game.move(move);
    drag = undefined;
  }
}
function cancel(e: PointerEvent) {
  if (drag?.id === e.pointerId) drag = undefined;
}
canvas.onpointermove = track;
canvas.onpointerup = (e) => {
  track(e);
  cancel(e);
};
canvas.onpointercancel = canvas.onlostpointercapture = cancel;
function tick() {
  game.step();
  for (const e of game.events) {
    switch (e) {
      case 'delay':
        audio.eclipseDelay();
        break;
      case 'cue':
        audio.eclipseCue(game.attack!.move);
        break;
      case 'roll':
        audio.eclipseRoll();
        break;
      case 'shot':
        audio.shot(performance.now() / 1000);
        break;
      case 'dodge':
        audio.frostStrike();
        break;
      case 'hurt':
        audio.cannonLost();
        break;
      case 'transform':
        audio.wallBreak();
        music();
        break;
      case 'won':
      case 'lost':
        audio.setMusic(null);
        if (e === 'won') audio.tankExplosion();
        audio.fanfare(e === 'won');
        get('pause').hidden = true;
        break;
    }
  }
  game.events.length = 0;
}
function frame(now: number) {
  if (mode === 'error') return;
  const dt = Math.max(0, Math.min(0.15, (now - last) / 1000));
  last = now;
  if (playing()) {
    acc += dt;
    while (acc >= 1 / 60 && !game.result) {
      tick();
      acc -= 1 / 60;
    }
    hud();
  }
  if (mode === 'film' && final && !panel.open) {
    const previous = introTime;
    introTime += dt;
    if (previous < eruptionTime && introTime >= eruptionTime) {
      audio.wallBreak();
      audio.eclipseRebirth();
    }
    get('reveal').style.opacity = String(
      Math.max(0, Math.min(1, (introTime - 3) * 2, (introDuration - introTime) * 2)),
    );
    render(game, false, dt, 0, introTime);
    if (introTime >= introDuration) endFilm();
  } else if (mode !== 'film' && !panel.open) {
    if (game.result) {
      ending += dt;
      if (ending > (game.result === 'won' ? 1.7 : 0.55)) dialog();
    }
    render(game, mode === 'home', dt, ending);
  }
  requestAnimationFrame(frame);
}
function failure(error: unknown) {
  console.error(error);
  mode = 'error';
  dialog();
}
canvas.addEventListener('webglcontextlost', failure);
try {
  render = createView(canvas, low, reduced, final);
  deploy.disabled = false;
  deploy.querySelector('span')!.textContent = tr('Deploy squad', '出撃する');
  requestAnimationFrame(frame);
} catch (error) {
  failure(error);
}
