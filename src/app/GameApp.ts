import { Audio } from '../audio/Audio';
import { balance, qualitySettings, type Quality } from '../game/balance';
import { Simulation } from '../game/Simulation';
import { bridge01 } from '../game/stages/bridge-01';
import type { GameSnapshot } from '../game/types';
import { GameLoop } from './GameLoop';
import { Input } from './Input';
import { Renderer } from '../render/Renderer';
import { WorldView } from '../render/WorldView';
import { HUD } from '../ui/HUD';

const STORAGE_KEY = 'crowd-cannon-prefs';

export interface GameTestBridge {
  snapshot(): GameSnapshot;
  stepTicks(n: number): void;
  loadFixture(name: FixtureName): void;
  setQuality(q: Quality): void;
  debug(): Record<string, number | string>;
}

type FixtureName =
  'initial' | 'wall-crack' | 'pickup' | 'elite' | 'mass-battle' | 'right-wall' | 'boss' | 'victory' | 'defeat';

// Application lifecycle: owns Simulation, Renderer, WorldView, Input,
// GameLoop, Audio and HUD. The simulation never touches DOM or Three.js.
export class GameApp {
  readonly simulation = new Simulation();
  readonly renderer: Renderer;
  private view!: WorldView;
  private input!: Input;
  private loop!: GameLoop;
  readonly audio = new Audio();
  private hud: HUD;
  private quality: Quality = 'high';
  private stageSynced = false;
  private fpsEma = 60;
  private qualityTimer = 0;
  private lastShotTime = 0;
  private lastFrame = 0;
  private debugEnabled = import.meta.env.DEV && new URLSearchParams(location.search).has('debug');
  debugInfo: Record<string, number | string> = {};

  constructor(host: HTMLElement) {
    this.renderer = new Renderer(host);
    if (!this.renderer.supported) {
      this.hud = new HUD({ ...this.callbacks(), onStart: () => this.hud.showNoGl() });
      this.hud.showPhase('ready');
      return;
    }
    const prefs = loadPrefs();
    this.audio.muted = prefs.muted === true;
    this.quality = prefs.quality === 'low' || prefs.quality === 'medium' ? prefs.quality : 'high';
    this.applyQuality();

    this.view = new WorldView(this.renderer, qualitySettings[this.quality].redVisual);
    this.input = new Input(host);
    this.input.setTarget(this.simulation.playerX);
    this.hud = new HUD(this.callbacks());
    this.loop = new GameLoop(this.simulation, this.input, {
      onRender: (alpha) => this.onRender(alpha),
      onPhaseChanged: () => {
        this.syncMusic();
        this.hud.showPhase(this.simulation.phase, this.simulation.snapshot().stats);
      },
    });
    this.input.onPauseToggle = () => this.togglePause();
    this.input.worldPerPixel = this.renderer.worldPerPixel();
    window.addEventListener('resize', () => {
      this.input.worldPerPixel = this.renderer.worldPerPixel();
    });
    this.audio.unlock();
    this.hud.setMuted(this.audio.muted);
    this.hud.showPhase('ready');
    this.syncMusic();
    const unlockTitle = (event: Event) => {
      if (event.target instanceof Element && event.target.closest('#btn-mute')) return;
      if (!this.audio.muted) this.audio.unlock();
      document.removeEventListener('click', unlockTitle);
      document.removeEventListener('keydown', unlockTitle);
    };
    document.addEventListener('click', unlockTitle);
    document.addEventListener('keydown', unlockTitle);
    document.addEventListener('visibilitychange', () => this.syncMusic());
    this.loop.start();

    const canvas = this.renderer.gl.domElement;
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.simulation.pause();
      this.syncMusic();
      this.hud.showContextLost();
    });

    if (import.meta.env.DEV) installTestBridge(this);
  }

  private callbacks() {
    return {
      onStart: () => {
        this.audio.unlock();
        this.simulation.start();
        this.showBattle();
      },
      onResume: () => {
        this.audio.unlock();
        this.simulation.resume();
        this.loop.resetClock();
        this.showBattle();
      },
      onRestart: () => {
        this.audio.unlock();
        this.audio.resetMusic();
        this.simulation.reset();
        this.view.resetStage();
        this.stageSynced = false;
        this.input.reset();
        this.input.setTarget(this.simulation.playerX);
        this.simulation.start();
        this.loop.resetClock();
        this.showBattle();
      },
      onTogglePause: () => this.togglePause(),
      onToggleMute: () => {
        const mute = !this.audio.muted;
        if (!mute) this.audio.unlock();
        this.audio.setMuted(mute);
        this.hud.setMuted(this.audio.muted);
        savePrefs({ muted: this.audio.muted, quality: this.quality });
      },
      onReload: () => window.location.reload(),
    };
  }

  private showBattle(): void {
    this.syncMusic();
    this.hud.showPhase('playing');
    this.renderer.resize();
    this.input.worldPerPixel = this.renderer.worldPerPixel();
  }

  private togglePause(): void {
    if (this.simulation.phase === 'playing') {
      this.simulation.pause();
      this.syncMusic();
      this.hud.showPhase('paused');
    } else if (this.simulation.phase === 'paused') {
      this.simulation.resume();
      this.loop.resetClock();
      this.showBattle();
    }
  }

  private applyQuality(): void {
    const q = qualitySettings[this.quality];
    this.renderer.setQuality({ dpr: q.dpr, shadows: q.shadows });
    if (this.view) {
      this.view.setVisualLimit(q.redVisual);
      this.view.effects.setLimit(q.effects);
    }
  }

  setQuality(q: Quality): void {
    this.quality = q;
    this.applyQuality();
    savePrefs({ muted: this.audio.muted, quality: q });
  }

  private syncMusic(): void {
    const sim = this.simulation;
    if (document.hidden) this.audio.setMusic(null);
    else if (sim.phase === 'ready') this.audio.setMusic('title');
    else if (sim.phase === 'playing') this.audio.setMusic(sim.elites.some((e) => e.kind === 'boss' && e.alive) ? 'boss' : 'battle');
    else this.audio.setMusic(null);
  }

  private onRender(alpha: number): void {
    this.syncMusic();
    const sim = this.simulation;
    if (sim.phase === 'ready' || document.hidden) {
      this.lastFrame = 0;
      return;
    }
    const now = performance.now();
    const interval = this.lastFrame ? now - this.lastFrame : 1000 / 60;
    this.lastFrame = now;
    if (!this.stageSynced && sim.walls.length > 0) {
      this.view.syncStage(sim);
      this.stageSynced = true;
    }
    const t0 = performance.now();
    this.view.update(
      sim,
      sim.phase === 'playing' ? alpha : 1,
      sim.phase === 'playing' || sim.phase === 'destroying' ? Math.min(0.08, interval / 1000) : 0,
    );
    const t1 = performance.now();

    // Consume events: audio + visual effects only. Game logic state lives in
    // the simulation and is never driven by these.
    let muzzleBudget = 8;
    let clashBudget = 18;
    for (const ev of sim.drainEvents()) {
      const now = performance.now() / 1000;
      switch (ev.type) {
        case 'Shot':
          if (muzzleBudget-- <= 0) break;
          this.view.effects.muzzle(ev.x, ev.z);
          if (now - this.lastShotTime > 0.09) {
            this.lastShotTime = now;
            this.audio.shot(now);
          }
          break;
        case 'UnitClash':
          if (clashBudget-- <= 0) break;
          this.view.effects.clash(ev.x, ev.z, ev.count);
          this.audio.clash(now);
          break;
        case 'WallHit':
          this.audio.clash(now);
          break;
        case 'WallDestroyed':
          this.view.effects.debris(
            sim.walls.find((w) => w.id === ev.id)?.x ?? 0,
            sim.walls.find((w) => w.id === ev.id)?.z ?? 0,
            16,
          );
          this.audio.wallBreak();
          break;
        case 'UpgradeCollected':
          this.view.effects.popup(
            sim.playerX,
            balance.road.playerZ - 0.5,
            `+${ev.value}`,
            ev.value >= 99,
          );
          this.audio.pickup();
          break;
        case 'EliteHit':
          break;
        case 'EliteDefeated':
          this.audio.wallBreak();
          break;
        case 'TankDestroyed':
          this.audio.tankExplosion();
          this.hud.showPhase('destroying');
          break;
        case 'TankFired':
          this.audio.tankFired();
          break;
        case 'CannonLost':
          this.hud.showCannonLoss(ev.count);
          if (ev.count > 1) this.view.effects.debris(sim.playerX, balance.road.playerZ, 12);
          this.audio.cannonLost();
          break;
        case 'GameEnded':
          this.audio.fanfare(ev.result === 'victory');
          this.hud.setSnapshot(sim.snapshot());
          this.hud.showPhase(ev.result, sim.stats);
          break;
      }
    }

    if (sim.phase === 'playing' || sim.phase === 'paused') {
      this.hud.setSnapshot(sim.snapshot());
    }
    this.renderer.render(alpha, sim.playerX, sim.destructionTime);

    // FPS / adaptive quality with hysteresis.
    const frameMs = t1 - t0;
    this.fpsEma = this.fpsEma * 0.95 + (1000 / Math.max(1, interval)) * 0.05;
    if (sim.phase !== 'playing') return;
    this.qualityTimer += 1;
    if (this.qualityTimer >= 120) {
      this.qualityTimer = 0;
      const fps = this.fpsEma;
      if (fps < 26 && this.quality === 'high') this.setQuality('medium');
      else if (fps < 20 && this.quality === 'medium') this.setQuality('low');
    }
    this.debugInfo = {
      fps: Math.round(this.fpsEma),
      simMs: Number(frameMs.toFixed(2)),
      red: sim.units.aliveRed,
      blue: sim.units.aliveBlue,
      cannons: sim.cannonCount,
      tick: sim.tick,
      phase: sim.phase,
      seed: sim.stage.seed,
      quality: this.quality,
      drawCalls: this.renderer.supported ? this.renderer.gl.info.render.calls : -1,
    };
    if (this.debugEnabled) renderDebugPanel(this.debugInfo);
  }

  // ---- test bridge (dev builds only) ------------------------------------

  bridge(): GameTestBridge {
    return {
      snapshot: () => this.simulation.snapshot(),
      stepTicks: (n: number) => {
        const dt = 1 / balance.simulationHz;
        for (let i = 0; i < n; i++) {
          if (this.simulation.phase !== 'playing' && this.simulation.phase !== 'destroying') break;
          this.simulation.step(dt, { targetX: this.simulation.playerTargetX, moveAxis: 0 });
        }
      },
      loadFixture: (name: FixtureName) => this.loadFixture(name),
      setQuality: (q: Quality) => this.setQuality(q),
      debug: () => ({ ...this.debugInfo }),
    };
  }

  private loadFixture(name: FixtureName): void {
    this.simulation.reset();
    this.view.resetStage();
    this.stageSynced = false;
    const sim = this.simulation;
    switch (name) {
      case 'initial':
        break;
      case 'wall-crack': {
        sim.walls[0].hp = 1;
        sim.phase = 'playing';
        break;
      }
      case 'pickup': {
        sim.walls[0].hp = 0;
        sim.walls[0].status = 'destroyed';
        sim.lanes[0].released = true;
        sim.cannonCount = 6;
        sim.playerTargetX = -3.4;
        sim.playerX = -3.4;
        sim.upgrades.push({
          id: 9000,
          laneId: 'left-upgrades',
          x: -3.4,
          z: -2.2,
          value: 1,
          collected: false,
        });
        sim.phase = 'playing';
        break;
      }
      case 'elite': {
        sim.walls[0].hp = 0;
        sim.walls[0].status = 'destroyed';
        sim.cannonCount = 12;
        sim.elites[0].z = -8;
        sim.elites[0].hp = 112;
        sim.phase = 'playing';
        break;
      }
      case 'mass-battle': {
        sim.walls[0].hp = 0;
        sim.walls[0].status = 'destroyed';
        sim.cannonCount = 24;
        sim.playerTargetX = 0.3;
        sim.playerX = 0.3;
        sim.elites[1].z = -14;
        sim.elites[1].hp = 500;
        sim.elapsed = 24;
        sim.phase = 'playing';
        break;
      }
      case 'right-wall': {
        sim.walls[0].hp = 0;
        sim.walls[0].status = 'destroyed';
        sim.cannonCount = 20;
        sim.playerTargetX = 3.4;
        sim.playerX = 3.4;
        sim.walls[1].hp = 897;
        sim.phase = 'playing';
        break;
      }
      case 'boss':
      case 'victory': {
        sim.walls[0].hp = 0;
        sim.walls[0].status = 'destroyed';
        sim.cannonCount = 216;
        sim.lanes[1].collected = 2;
        sim.walls[1].hp = 0;
        sim.walls[1].status = 'destroyed';
        for (const e of sim.elites) {
          e.alive = false;
          e.hp = 0;
        }
        for (let i = 0; i < sim.units.size; i++)
          if (sim.units.get(i) && sim.units.team[i] === 1) sim.units.kill(i);
        sim.elapsed = bridge01.waves[0].to + 1;
        sim.playerX = sim.playerTargetX = 0;
        this.input.setTarget(0);
        sim.allWavesSpawned = true;
        sim.phase = 'playing';
        sim.checkOutcome();
        if (name === 'victory') {
          const boss = sim.elites.find((e) => e.kind === 'boss')!;
          boss.hp = 0;
          boss.alive = false;
          sim.checkOutcome();
        }
        break;
      }
      case 'defeat': {
        sim.cannonCount = 0;
        sim.phase = 'playing';
        sim.step(1 / balance.simulationHz, { targetX: sim.playerTargetX, moveAxis: 0 });
        break;
      }
    }
  }
}

function installTestBridge(app: GameApp): void {
  (window as unknown as { __game: GameTestBridge }).__game = app.bridge();
}

function renderDebugPanel(info: Record<string, number | string>): void {
  const el = document.getElementById('debug-panel');
  if (!el) return;
  el.classList.remove('hidden');
  el.textContent = Object.entries(info)
    .map(([k, v]) => `${k}: ${v}`)
    .join('\n');
}

function loadPrefs(): { muted?: boolean; quality?: string } {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as {
      muted?: boolean;
      quality?: string;
    };
  } catch {
    return {};
  }
}

function savePrefs(prefs: { muted: boolean; quality: Quality }): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Storage unavailable: still playable.
  }
}

export function boot(host: HTMLElement): GameApp {
  return new GameApp(host);
}

export { bridge01 };
