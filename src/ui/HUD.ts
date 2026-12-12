import { balance } from '../game/balance';
import type { GameSnapshot, GamePhase } from '../game/types';
import { applyLocale, localText, battleTally, missionStats } from './Locale';
import type { Operator } from '../render/Pilot';
import { setupGuide } from './FieldGuide';
import { installIcons } from './Icons';

export interface UiCallbacks {
  onStart: () => void;
  onPilot: (kind: Operator) => void;
  onResume: () => void;
  onRestart: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
  onReload: () => void;
}

const byId = (id: string) => document.getElementById(id)!;
export class HUD {
  private phase: GamePhase = 'ready';
  private cannonCount = byId('cannon-count');
  private muteBtn = byId('btn-mute');
  private message = byId('field-message');
  private bridgePoints = byId('bridge-points');
  private bridgeStrength = byId('bridge-strength');
  private previousHealth: number = balance.defense.capacity;
  private lastBreach = -Infinity;
  private lossTimer = 0;
  private lastMessage = '';
  private fieldTally = byId('field-tally');
  private battleName = byId('battle-name');
  private bossHealth = byId('boss-health') as HTMLProgressElement;
  constructor(cb: UiCallbacks) {
    applyLocale();
    installIcons();
    const guide = byId('guide-dialog') as HTMLDialogElement;
    const controls = byId('controls-dialog') as HTMLDialogElement;
    const openGuide = setupGuide(guide, cb.onPilot);
    const picker = byId('stage-picker') as HTMLDialogElement;
    byId('stages').onclick = () => picker.showModal();
    byId('stage-one').onclick = () => {
      picker.close();
      cb.onStart();
    };
    byId('btn-start').onclick = cb.onStart;
    byId('btn-resume').onclick = cb.onResume;
    for (const id of ['btn-restart-paused', 'btn-retry-victory', 'btn-retry-defeat'])
      byId(id).onclick = cb.onRestart;
    for (const id of ['btn-reload-nogl', 'btn-reload-lost']) byId(id).onclick = cb.onReload;
    document.querySelectorAll<HTMLElement>('[data-home]').forEach((el) => (el.onclick = cb.onReload));
    byId('btn-pause').onclick = cb.onTogglePause;
    this.muteBtn.onclick = cb.onToggleMute;
    document.querySelectorAll<HTMLElement>('[data-guide]').forEach(
      (b) =>
        (b.onclick = () => {
          if (this.phase === 'playing') cb.onTogglePause();
          openGuide();
        }),
    );
    document
      .querySelectorAll<HTMLElement>('[data-controls]')
      .forEach((b) => (b.onclick = () => controls.showModal()));
    document
      .querySelectorAll<HTMLElement>('[data-close]')
      .forEach((b) => (b.onclick = () => b.closest('dialog')?.close()));
    byId('nav-mission').onclick = () => {
      if (this.phase === 'ready') byId('btn-start').focus();
      else if (this.phase === 'playing' || this.phase === 'paused') cb.onTogglePause();
      else cb.onReload();
    };
    const full = byId('fullscreen');
    full.hidden = !document.fullscreenEnabled;
    full.onclick = async () => {
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        full.title = 'Fullscreen unavailable';
      }
    };
    document.addEventListener('fullscreenchange', () =>
      full.setAttribute(
        'aria-label',
        document.fullscreenElement ? 'Exit fullscreen' : 'Enter fullscreen',
      ),
    );
  }
  showPhase(phase: GamePhase, stats?: GameSnapshot['stats']) {
    this.phase = phase;
    if (phase === 'playing') {
      byId('squad-loss').hidden = true;
      byId('red-vignette').classList.remove('on');
    }
    document.body.dataset.phase = phase;
    for (const name of ['paused', 'victory', 'defeat'])
      byId('screen-' + name).classList.toggle('hidden', name !== phase);
    byId('btn-pause').style.visibility = phase === 'playing' ? 'visible' : 'hidden';
    byId('status-text').textContent = localText(
      phase === 'ready' ? 'System ready' : (phase === 'playing' || phase === 'destroying') ? 'Mission active' : phase,
    );
    if ((phase === 'victory' || phase === 'defeat') && stats) {
      byId(phase + '-stats').textContent = missionStats(stats.redDefeated, stats.pickups);
      byId(phase === 'victory' ? 'next-stage' : 'btn-retry-defeat').focus();
    } else if (phase === 'paused') byId('btn-resume').focus();
  }
  showNoGl() {
    document.body.dataset.phase = 'unavailable';
    byId('screen-nogl').classList.remove('hidden');
  }
  showContextLost() {
    byId('screen-contextlost').classList.remove('hidden');
    document.body.dataset.phase = 'unavailable';
  }
  setMuted(muted: boolean) {
    byId('sound-label').textContent = localText(muted ? 'Sound off' : 'Sound on');
    this.muteBtn.setAttribute('aria-pressed', String(muted));
    this.muteBtn.setAttribute('aria-label', localText(muted ? 'Enable sound' : 'Mute sound'));
  }
  setSnapshot(s: GameSnapshot) {
    this.cannonCount.textContent = String(s.cannonCount).padStart(2, '0');
    const boss = s.elites.find((enemy) => enemy.kind === 'boss' && enemy.alive);
    this.battleName.textContent = localText(boss ? 'Crimson Regent' : 'Rubicon River Bridge');
    this.bossHealth.hidden = !boss;
    this.bridgeStrength.hidden = !!boss;
    if (s.bridgeHealth < this.previousHealth) this.lastBreach = s.elapsed;
    if (s.bridgeHealth > this.previousHealth || s.elapsed < this.lastBreach) this.lastBreach = -Infinity;
    this.previousHealth = s.bridgeHealth;
    this.bridgePoints.textContent = s.bridgeHealth + ' / ' + balance.defense.capacity;
    this.bridgeStrength.classList.toggle('critical', s.bridgeHealth <= balance.defense.capacity / 3);
    if (s.phase === 'defeat') {
      byId('defeat-reason').textContent = localText(
        s.bridgeHealth === 0 ? 'Enemy infantry broke through the defense line.' : 'Your last cannon was destroyed.',
      );
    }
    if (boss) {
      this.bossHealth.max = boss.maxHp;
      this.bossHealth.value = boss.hp;
    }
    const aces = s.elites.filter((e) => e.kind === 'ace' && e.alive).length;
    this.fieldTally.textContent = boss ? localText('Final boss') + ' · ' + boss.hp + ' / ' + boss.maxHp : battleTally(aces, s.redAlive);
    let text: string;
    if (boss && s.lanes[1].collected < 2) text = 'Dodge the shells and collect two gold +99 panels';
    else if (boss) text = 'Dodge the shells. Keep firing from any lane';
    else if (s.elapsed - this.lastBreach < 1.2) text = 'Infantry breaking through! Intercept them';
    else if (s.infantryAtBridge) text = 'Infantry closing in! Defend the center';
    else if (!s.lanes[0].released) text = 'Break the left barrier';
    else if (!s.lanes[1].released && s.cannonCount < 18) text = 'Catch the +1 panels on the left';
    else if (!s.lanes[1].released) text = 'Shift right to open the gold lane';
    else if (s.lanes[1].collected < 2) text = 'Collect two gold +99 panels for the siege tank';
    else if (aces > 0) text = 'Line up with the enemy aces';
    else text = 'Hold the bridge until the last wave passes';
    if (text !== this.lastMessage) {
      this.lastMessage = text;
      this.message.textContent = localText(text);
    }
  }
  showCannonLoss(count: number) {
    const loss = byId('squad-loss');
    loss.textContent = '−' + count;
    loss.hidden = false;
    const el = byId('red-vignette');
    el.classList.add('on');
    window.clearTimeout(this.lossTimer);
    this.lossTimer = window.setTimeout(() => {
      el.classList.remove('on');
      loss.hidden = true;
    }, 650);
  }
}
