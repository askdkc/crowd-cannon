import { Campaign, bosses, dt } from './Campaign';
import { Models } from './Models';
import { Sound } from './Sound';
import { View } from './View';
const get = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const canvas = get<HTMLCanvasElement>('field'),
  dialog = get<HTMLDialogElement>('panel');
const deploy = get<HTMLButtonElement>('deploy'),
  audio = new Sound();
let sim = new Campaign(),
  view: View,
  screen: 'menu' | 'play' | 'result' = 'menu',
  modal = '',
  loaded = false;
let last = 0,
  acc = 0,
  pointer: number | null = null,
  startX = 0,
  startClient = 0,
  targetX = 0;
const keys = new Set<string>();
const defaults = {
  version: 1,
  mute: false,
  low: false,
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  best: 0,
};
let prefs = { ...defaults };
try {
  const p = JSON.parse(localStorage.getItem('mob-rush.preferences') ?? 'null');
  if (p?.version === 1)
    prefs = {
      version: 1,
      mute: typeof p.mute === 'boolean' ? p.mute : defaults.mute,
      low: p.low === true,
      reduced: typeof p.reduced === 'boolean' ? p.reduced : defaults.reduced,
      best: Number.isFinite(p.best) && p.best > 0 ? p.best : 0,
    };
} catch {
  /* Storage can be disabled. */
}
function save() {
  try {
    localStorage.setItem('mob-rush.preferences', JSON.stringify(prefs));
  } catch {
    /* Private browsing may disable storage. */
  }
}
function applyPrefs() {
  audio.muted = prefs.mute;
  if (prefs.mute) audio.clear();
  view?.setQuality(!prefs.low);
  get<HTMLSelectElement>('sound').value = prefs.mute ? 'off' : 'on';
  get<HTMLSelectElement>('quality').value = prefs.low ? 'low' : 'high';
  get<HTMLSelectElement>('motion').value = prefs.reduced ? 'off' : 'on';
}
for (const id of ['sound', 'quality', 'motion'])
  get(id).onchange = () => {
    prefs.mute = get<HTMLSelectElement>('sound').value === 'off';
    prefs.low = get<HTMLSelectElement>('quality').value === 'low';
    prefs.reduced = get<HTMLSelectElement>('motion').value === 'off';
    applyPrefs();
    save();
  };
function resetInput() {
  if (pointer !== null && canvas.hasPointerCapture(pointer)) canvas.releasePointerCapture(pointer);
  pointer = null;
  keys.clear();
  targetX = sim.x;
  acc = 0;
  last = performance.now();
}
function setScreen(mode: typeof screen) {
  screen = mode;
  document.body.dataset.screen = mode;
  get('home').hidden = mode !== 'menu';
  get('hud').hidden = mode === 'menu';
  get('pause').hidden = mode !== 'play';
  get('settings').hidden = mode === 'result';
}
function close() {
  if (dialog.open) dialog.close();
  modal = '';
  resetInput();
}
function open(type: 'pause' | 'settings' | 'won' | 'lost' | 'error', detail = '') {
  resetInput();
  audio.clear();
  modal = type;
  const titles = {
    pause: '一時停止',
    settings: '設定',
    won: '作戦完了',
    lost: '作戦失敗',
    error: '起動できませんでした',
  };
  get('panel-title').textContent = titles[type];
  get('panel-label').textContent = {
    pause: 'PAUSED',
    settings: 'OPTIONS',
    won: 'VICTORY',
    lost: 'DEFEAT',
    error: 'LOAD ERROR',
  }[type];
  get('message').textContent = detail;
  get('message').hidden = !detail;
  get('prefs').hidden = type !== 'settings';
  get('resume').hidden = ['won', 'lost', 'error'].includes(type);
  get('resume').textContent = type === 'settings' && screen === 'menu' ? '閉じる' : '続ける';
  get('retry').hidden = type === 'settings';
  get('retry').textContent =
    type === 'error' ? '再読み込み' : type === 'won' ? 'もう一度出撃する' : 'もう一度';
  get('back').hidden = type === 'settings' || type === 'error';
  if (!dialog.open) dialog.showModal();
}
function start(retry = false) {
  if (!loaded) return;
  close();
  if (retry) sim.retry();
  else sim = new Campaign();
  resetInput();
  view.clearEffects();
  audio.clear();
  audio.unlock();
  setScreen('play');
  hud();
}
deploy.onclick = () => start();
get('settings').onclick = () => open('settings');
get('pause').onclick = () => open('pause');
get('resume').onclick = close;
get('retry').onclick = () => {
  if (modal === 'error') {
    location.reload();
    return;
  }
  start(modal !== 'won');
};
get('back').onclick = () => {
  window.location.assign('./');
};
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (modal === 'pause' || modal === 'settings') close();
});
const canMove = () => screen === 'play' && !dialog.open && sim.combat;
canvas.onpointerdown = (e) => {
  if (!canMove() || pointer !== null || !e.isPrimary || e.button !== 0) return;
  pointer = e.pointerId;
  canvas.setPointerCapture(pointer);
  startClient = e.clientX;
  startX = sim.x;
};
function drag(e: PointerEvent) {
  if (e.pointerId === pointer && canMove())
    targetX = Math.max(-4.9, Math.min(4.9, startX + ((e.clientX - startClient) * 12) / canvas.clientWidth));
}
canvas.onpointermove = drag;
canvas.onpointerup = (e) => {
  if (e.pointerId === pointer) {
    drag(e);
    pointer = null;
  }
};
canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
  if (e.pointerId === pointer) pointer = null;
};
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !e.repeat && screen === 'play' && !dialog.open) {
    e.preventDefault();
    open('pause');
    return;
  }
  if (canMove() && ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
    keys.add(e.code);
  }
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
function blur() {
  if (screen === 'play' && !dialog.open) open('pause');
  else resetInput();
}
window.addEventListener('blur', blur);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blur();
  else resetInput();
});
const phaseNames = {
  intro: '巨骸骨との遭遇',
  flight: '吹き飛ばし',
  landing: '強化地点に着地',
  desert: '強化地点を防衛',
  march: '進軍',
  battle: '',
  death: '撃破',
  won: '作戦完了',
  lost: '作戦失敗',
};
const hudNodes = Object.fromEntries(
  ['chapter', 'objective', 'health', 'value', 'hint', 'shots', 'power', 'weapon', 'lives'].map((k) => [
    k,
    get(k),
  ]),
);
function updateText(id: string, v: string) {
  if (hudNodes[id].textContent !== v) hudNodes[id].textContent = v;
}

function hud() {
  const b = bosses[sim.index],
    phase = sim.phase,
    boss = sim.boss;
  document.body.dataset.phase = phase;
  canvas.setAttribute('aria-valuenow', sim.x.toFixed(2));
  updateText(
    'chapter',
    phase === 'desert'
      ? 'DESERT SIEGE'
      : phase === 'march'
        ? 'RETURN ROUTE'
        : phase === 'battle' || phase === 'death'
          ? 'BOSS ' + (sim.index + 1) + ' / 4'
          : 'MOB RUSH',
  );
  updateText(
    'objective',
    phase === 'battle'
      ? sim.index === 3
        ? '巨骸骨との再戦'
        : b.name
      : phase === 'march'
        ? b.name + 'へ進軍'
        : phaseNames[phase],
  );
  hudNodes.health.hidden = !boss;
  if (boss)
    (hudNodes.health.firstElementChild as HTMLElement).style.width = (100 * boss.hp) / boss.max + '%';
  const remaining =
    phase === 'desert'
      ? sim.targets.reduce((sum, t) => sum + (['crowd', 'brute'].includes(t.kind) ? t.hp : 0), 0)
      : 0;
  updateText(
    'value',
    boss
      ? 'HP ' + boss.hp.toLocaleString() + ' / ' + boss.max.toLocaleString()
      : phase === 'desert'
        ? '残敵 ' + remaining.toLocaleString() + '　' + Math.ceil(90 - sim.time) + ' 秒'
        : phase === 'march'
          ? Math.max(0, Math.round((100 * sim.time) / 3)) + '%'
          : '',
  );
  let hint = '';
  if (phase === 'intro')
    hint = sim.time > 8.8 ? '全幅攻撃！　衝撃に備えよう' : sim.time < 6 ? '右の ×3 に狙いを合わせよう' : '';
  if (phase === 'flight')
    hint =
      sim.time < 0.7
        ? '砲台が吹き飛ばされた！'
        : sim.time < 1.7
          ? '赤巨人'
          : sim.time < 2.55
            ? '緑のドラゴン'
            : sim.time < 3.7
              ? '紅の術者'
              : '強化地点へ';
  if (phase === 'landing') hint = '着地！';
  if (phase === 'desert') {
    hint =
      sim.party.shots < 10
        ? '左の台と +1 を狙って発射数を増やそう'
        : !sim.party.gold
          ? '右の銀台を壊して黄色弾へ進化'
          : '中央で前列を倒そう。余裕があれば右の金台へ';
  }
  if (phase === 'battle')
    hint =
      sim.attack && sim.attack.age <= b.warn + b.hold
        ? b.attackName + '！　予告帯の外へ'
        : sim.time < 4
          ? sim.index === 3
            ? '右の ×3 から砲撃！'
            : '照準を中央へ。予告帯が出たら回避！'
          : '';
  updateText('hint', hint);
  updateText('shots', String(sim.party.shots));
  updateText('power', String(sim.party.power));
  updateText('weapon', sim.party.gold ? '黄色弾' : '青小人');
  updateText('lives', phase === 'battle' ? '♥'.repeat(sim.lives) : '—');
}
function frame(now: number) {
  const delta = Math.min(0.1, (now - last) / 1000);
  last = now;
  let advanced = 0;
  if (screen === 'play' && !dialog.open && !document.hidden) {
    acc += Math.max(0, delta);
    for (let n = 0; n < 5 && acc >= dt; n++) {
      if (sim.combat) {
        const axis =
          Number(keys.has('KeyD') || keys.has('ArrowRight')) -
          Number(keys.has('KeyA') || keys.has('ArrowLeft'));
        if (axis) targetX = Math.max(-4.9, Math.min(4.9, sim.x + axis * 8 * dt));
      }
      const prev = sim.phase;
      sim.step(targetX);
      acc -= dt;
      advanced += dt;
      if (prev !== sim.phase) {
        targetX = sim.x;
        keys.clear();
        pointer = null;
      }
      for (const e of sim.feedback) {
        view.effect(e, sim);
        audio.play(e.cue);
      }
      sim.feedback.length = 0;
      if (sim.phase === 'won' || sim.phase === 'lost') {
        hud();
        setScreen('result');
        const won = sim.phase === 'won';
        if (won) {
          prefs.best = prefs.best ? Math.min(prefs.best, sim.elapsed) : sim.elapsed;
          save();
        }
        open(
          won ? 'won' : 'lost',
          won
            ? '巨骸骨を撃破しました。\n作戦時間 ' +
                Math.round(sim.elapsed) +
                ' 秒　最速 ' +
                Math.round(prefs.best) +
                ' 秒'
            : sim.reason,
        );
        if (won) audio.play('victory');
        break;
      }
    }
    acc %= dt;
    hud();
  }
  view.draw(sim, screen === 'menu', prefs.reduced, advanced);
  requestAnimationFrame(frame);
}
async function boot() {
  try {
    const models = new Models();
    await models.load();
    view = new View(canvas, models);
    applyPrefs();
    deploy.textContent = '出撃する';
    deploy.disabled = false;
    loaded = true;
    last = performance.now();
    requestAnimationFrame(frame);
  } catch (error) {
    console.error(error);
    open(
      'error',
      error instanceof Error && error.message.includes('モデル')
        ? error.message
        : 'WebGL 2 を利用できるブラウザで開いてください。',
    );
  }
}
void boot();
