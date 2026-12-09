import { SoundEngine } from '../audio/SoundEngine';
import { getVariantById } from '../data/enemies';
import { PRINCESSES, SUMMIT_ALTITUDE } from '../data/princesses';
import { createEmptyRunStats, getActiveQuests, type QuestDef, type RunStats } from '../data/quests';
import { Boss, type BossActionCallbacks } from '../entities/Boss';
import { Enemy } from '../entities/Enemy';
import { Knight } from '../entities/Knight';
import { Pickup } from '../entities/Pickup';
import { PrincessCage } from '../entities/PrincessCage';
import { Projectile } from '../entities/Projectile';
import { Renderer } from '../graphics/Renderer';
import { CombatSystem } from '../systems/CombatSystem';
import { LavaSystem } from '../systems/LavaSystem';
import { ParticleSystem } from '../systems/ParticleSystem';
import { Spawner } from '../systems/Spawner';
import { HUD } from '../ui/HUD';
import { ShopModal } from '../ui/ShopModal';
import { SummaryModal } from '../ui/SummaryModal';
import { TitleScreen } from '../ui/TitleScreen';
import { InputManager } from './InputManager';
import { Physics } from './Physics';
import { SaveManager } from './SaveManager';

type GameState = 'title' | 'launch' | 'playing' | 'paused' | 'summary' | 'victory';

export class GameLoop {
  private readonly FIXED_DT = 1 / 60;
  private accumulator = 0;
  private lastTime = 0;
  private hitstopTimer = 0;

  public state: GameState = 'title';
  public survivalMode = false;
  public inBossArena = false;
  private shopOpenFrom: 'title' | 'summary' | null = null;
  private debugOpen = false;

  // Launch gauge
  private launchGaugePhase = 0;
  private launchGaugeValue = 0.5;

  // Core modules
  public save = new SaveManager();
  public physics = new Physics();
  public sound = new SoundEngine();
  public input: InputManager;
  public renderer: Renderer;
  public particles = new ParticleSystem();
  public lava = new LavaSystem();
  public spawner = new Spawner();
  public combat = new CombatSystem();

  // Entities
  public knight = new Knight();
  public enemies: Enemy[] = [];
  public bosses: Boss[] = [];
  public projectiles: Projectile[] = [];
  public pickups: Pickup[] = [];
  public cages: PrincessCage[] = [];

  // Run tracking
  public runStats: RunStats = createEmptyRunStats();
  private completedQuestsThisRun: QuestDef[] = [];
  private notifiedQuestIds: Set<string> = new Set();

  // UI
  private hud: HUD;
  private titleUI: TitleScreen;
  private shopUI: ShopModal;
  private summaryUI: SummaryModal;
  private bannerLayer: HTMLElement;
  private modalLayer: HTMLElement;
  private debugLayer: HTMLElement;

  constructor(
    canvas: HTMLCanvasElement,
    hudLayer: HTMLElement,
    modalLayer: HTMLElement,
    bannerLayer: HTMLElement,
    debugLayer: HTMLElement,
  ) {
    this.modalLayer = modalLayer;
    this.bannerLayer = bannerLayer;
    this.debugLayer = debugLayer;

    this.input = new InputManager(canvas);
    this.renderer = new Renderer(canvas);
    this.sound.setMuted(this.save.data.muted);
    this.sound.bgmMuted = this.save.data.bgmMuted;

    this.hud = new HUD(hudLayer, {
      onPause: () => this.togglePause(),
      onToggleMute: () => this.toggleMute(),
    });

    this.titleUI = new TitleScreen(modalLayer, {
      onStartStory: () => {
        this.sound.unlock();
        this.sound.playClick();
        this.startRun(false);
      },
      onStartSurvival: () => {
        this.sound.unlock();
        this.sound.playClick();
        this.startRun(true);
      },
      onOpenShop: () => {
        this.sound.unlock();
        this.sound.playClick();
        this.openShop('title');
      },
      onToggleMute: () => this.toggleMute(),
      onResetSave: () => {
        this.save.reset();
        this.sound.setMuted(false);
        this.knight.reset(this.save);
        this.showBanner('SAVE RESET', 'Starting a fresh adventure!', 'info');
      },
    });

    this.shopUI = new ShopModal(modalLayer, {
      onPurchase: () => {
        this.sound.unlock();
        this.sound.playCoin();
        this.evaluateQuests(true);
      },
      onClose: () => {
        this.sound.playClick();
        if (this.shopOpenFrom === 'summary') {
          this.shopOpenFrom = null;
          this.state = 'summary';
          this.summaryUI.renderSummary(
            this.runStats,
            this.completedQuestsThisRun,
            this.save,
            this.runStats.bossDefeated ? 'victory' : 'hearts',
            this.survivalMode,
          );
        } else {
          this.shopOpenFrom = null;
          this.enterTitle();
        }
      },
      onLaunch: () => {
        this.sound.unlock();
        this.sound.playClick();
        this.shopOpenFrom = null;
        this.startRun(this.survivalMode);
      },
    });

    this.summaryUI = new SummaryModal(modalLayer, {
      onOpenShop: () => {
        this.sound.playClick();
        this.openShop('summary');
      },
      onLaunchAgain: () => {
        this.sound.unlock();
        this.sound.playClick();
        this.startRun(this.survivalMode);
      },
      onReturnTitle: () => {
        this.sound.playClick();
        this.enterTitle();
      },
      onResume: () => {
        this.sound.playClick();
        this.togglePause();
      },
    });

    this.enterTitle();
    this.mountDebugPanel();
  }

  public start(): void {
    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  public enterTitle(): void {
    this.shopUI.stopPreview();
    this.summaryUI.clear();
    this.state = 'title';
    this.inBossArena = false;
    this.hud.setVisible(false);
    this.sound.setBgmMode('idle');

    this.enemies = [];
    this.bosses = [];
    this.projectiles = [];
    this.pickups = [];
    this.cages = [];
    this.particles.clear();
    this.physics.reset(this.save.getMaxClimbSpeed());
    this.knight.reset(this.save);
    this.knight.x = 270;
    this.knight.y = 530;
    this.knight.onRocket = true;
    this.titleUI.render(this.save);
  }

  public openShop(from: 'title' | 'summary'): void {
    this.shopOpenFrom = from;
    this.summaryUI.clear();
    this.hud.setVisible(false);
    this.shopUI.render(this.save);
  }

  public startRun(survival: boolean): void {
    this.shopUI.stopPreview();
    this.summaryUI.clear();
    this.modalLayer.innerHTML = '';
    this.survivalMode = survival;
    this.inBossArena = false;
    this.state = 'launch';

    this.enemies = [];
    this.bosses = [];
    this.projectiles = [];
    this.pickups = [];
    this.cages = [];
    this.particles.clear();
    this.spawner.reset();
    this.lava.reset();
    this.physics.reset(this.save.getMaxClimbSpeed());
    this.knight.reset(this.save);
    this.knight.x = 270;
    this.knight.y = 770;
    this.knight.onRocket = true;

    this.runStats = createEmptyRunStats();
    this.completedQuestsThisRun = [];
    this.notifiedQuestIds = new Set(this.save.data.completedQuests);
    this.launchGaugePhase = 0;
    this.launchGaugeValue = 0.5;
    this.input.clearTransient();

    this.hud.setVisible(true);
    this.sound.setBgmMode('idle');
  }

  private igniteRocket(): void {
    const rocketPower = this.save.getRocketPower();
    const g = this.launchGaugeValue;
    const isPerfect = g >= 0.8;
    const isGood = !isPerfect && g >= 0.48;

    const qualityMult = isPerfect ? 1.38 : isGood ? 1.08 : 0.78;
    const initialSpeed = (460 + rocketPower * 165) * qualityMult;
    const burnSec = (1.15 + rocketPower * 0.42) * (isPerfect ? 1.25 : 1.0);

    this.physics.state.climbSpeed = Math.min(this.save.getMaxClimbSpeed() * 1.15, initialSpeed);
    this.knight.onRocket = true;
    this.knight.rocketBurnTimer = burnSec;
    this.knight.rocketMaxBurn = burnSec;
    this.runStats.perfectLaunch = isPerfect;

    this.sound.playRocketLaunch(isPerfect);
    this.renderer.addShake(isPerfect ? 15 : 9);
    this.renderer.addFlash(isPerfect ? '#fef08a' : '#fb923c', 0.32);

    const callout = isPerfect ? 'PERFECT LAUNCH!!' : isGood ? 'GREAT LAUNCH!' : 'LAUNCH!';
    this.particles.addText(callout, this.knight.x, this.knight.y - 60, isPerfect ? '#4ade80' : '#facc15', 1.45);

    this.state = 'playing';
    this.sound.setBgmMode('combat', this.physics.getSpeedRatio());
    this.evaluateQuests(false);
  }

  private togglePause(): void {
    if (this.state === 'playing') {
      this.state = 'paused';
      this.sound.setBgmMode('idle');
      this.summaryUI.renderPause(this.save);
    } else if (this.state === 'paused') {
      this.state = 'playing';
      this.summaryUI.clear();
      this.sound.setBgmMode(this.bosses.length > 0 ? 'boss' : 'combat', this.physics.getSpeedRatio());
    }
  }

  private toggleMute(): void {
    this.sound.unlock();
    this.save.data.muted = !this.save.data.muted;
    this.sound.setMuted(this.save.data.muted);
    this.save.save();
    if (!this.save.data.muted && this.state === 'playing') {
      this.sound.setBgmMode(this.bosses.length > 0 ? 'boss' : 'combat', this.physics.getSpeedRatio());
    }
  }

  private finishRun(reason: 'lava' | 'hearts' | 'victory'): void {
    this.state = reason === 'victory' ? 'victory' : 'summary';
    this.sound.setBgmMode('idle');
    this.hud.setVisible(false);

    if (reason === 'victory') {
      this.runStats.bossDefeated = true;
      this.save.data.storyCompleted = true;
      this.sound.playPrincessFanfare();
    } else {
      this.sound.playHurt();
    }

    // Final quest check & payout
    this.evaluateQuests(false);
    const questBonus = this.completedQuestsThisRun.reduce((s, q) => s + q.reward, 0);
    this.save.data.gold += this.runStats.goldCollected + questBonus;
    this.save.data.totalRuns += 1;
    this.save.data.totalKills += this.runStats.killsTotal;

    if (this.survivalMode) {
      this.save.data.bestAltitudeSurvival = Math.max(this.save.data.bestAltitudeSurvival, this.runStats.altitude);
      const score = Math.round(this.runStats.altitude * 10 + this.runStats.killsTotal * 25 + this.runStats.goldCollected);
      this.save.data.bestScoreSurvival = Math.max(this.save.data.bestScoreSurvival, score);
    } else {
      this.save.data.bestAltitudeStory = Math.max(this.save.data.bestAltitudeStory, this.runStats.altitude);
    }
    this.save.save();

    this.summaryUI.renderSummary(this.runStats, this.completedQuestsThisRun, this.save, reason, this.survivalMode);
    this.input.clearTransient();
  }

  private evaluateQuests(saveImmediately: boolean): void {
    // Evaluate up to 3 currently active quests sequentially
    let progressed = true;
    while (progressed) {
      progressed = false;
      const active = getActiveQuests(this.save.data.completedQuests);
      for (const q of active) {
        if (q.evaluate(this.runStats, this.save.data)) {
          this.save.data.completedQuests.push(q.id);
          if (saveImmediately) {
            this.save.data.gold += q.reward;
            this.save.save();
          } else {
            this.completedQuestsThisRun.push(q);
          }
          if (!this.notifiedQuestIds.has(q.id)) {
            this.notifiedQuestIds.add(q.id);
            this.sound.playQuestComplete();
            this.showBanner('QUEST COMPLETE!', `${q.title} (+${q.reward}g)`, 'quest');
          }
          progressed = true;
        }
      }
    }
  }

  public showBanner(title: string, subtitle: string, tone: 'princess' | 'boss' | 'quest' | 'info'): void {
    const palette = {
      princess: 'from-pink-600 to-rose-500 border-amber-300',
      boss: 'from-red-700 to-purple-800 border-amber-400',
      quest: 'from-emerald-600 to-teal-700 border-amber-300',
      info: 'from-indigo-600 to-slate-700 border-sky-300',
    }[tone];

    const el = document.createElement('div');
    el.className = `banner-anim w-full max-w-[440px] bg-gradient-to-r ${palette} border-2 rounded-xl px-4 py-2 text-center shadow-xl`;
    el.innerHTML = `
      <div class="font-display text-lg text-amber-200 text-stroke-sm leading-tight">${title}</div>
      <div class="text-xs font-bold text-white/95">${subtitle}</div>
    `;
    this.bannerLayer.appendChild(el);
    window.setTimeout(() => el.remove(), 3500);
  }

  private frame(now: number): void {
    const rawDt = Math.min(0.08, (now - this.lastTime) / 1000);
    this.lastTime = now;

    if (this.input.consumeDebug()) {
      this.debugOpen = !this.debugOpen;
      this.debugLayer.classList.toggle('hidden', !this.debugOpen);
    }

    this.accumulator += rawDt;
    while (this.accumulator >= this.FIXED_DT) {
      this.fixedUpdate(this.FIXED_DT);
      this.accumulator -= this.FIXED_DT;
    }

    this.renderer.render({
      mode: this.state,
      scrollPixels: this.physics.state.scrollPixels,
      altitude: this.physics.state.altitude,
      speedRatio: this.physics.getSpeedRatio(),
      inBossArena: this.inBossArena,
      launchGaugeValue: this.launchGaugeValue,
      knight: this.knight,
      enemies: this.enemies,
      bosses: this.bosses,
      projectiles: this.projectiles,
      pickups: this.pickups,
      cages: this.cages,
      particles: this.particles,
      lava: this.lava,
      save: this.save,
      dt: rawDt,
    });

    requestAnimationFrame((t) => this.frame(t));
  }

  private fixedUpdate(dt: number): void {
    // Pause toggle
    if (this.input.consumePause()) {
      if (this.state === 'playing' || this.state === 'paused') {
        this.togglePause();
      }
    }

    // Spacebar quick-relaunch on summary screen (if shop isn't open)
    if ((this.state === 'summary' || this.state === 'victory') && this.shopOpenFrom === null) {
      if (this.input.consumeAction()) {
        this.sound.unlock();
        this.startRun(this.survivalMode);
      }
      return;
    }

    if (this.state === 'title') {
      this.knight.animTime += dt;
      this.knight.y = 530 + Math.sin(this.knight.animTime * 3) * 10;
      if (Math.random() < 0.28) {
        this.particles.spawnRocketSmoke(this.knight.x, this.knight.y);
      }
      this.particles.update(dt);
      this.input.clearTransient();
      return;
    }

    if (this.state === 'paused') {
      this.input.clearTransient();
      return;
    }

    // Phase 1: Curved oscillating Rocket Launch Gauge
    if (this.state === 'launch') {
      this.knight.animTime += dt;
      this.launchGaugePhase += dt * 4.2;
      this.launchGaugeValue = (Math.sin(this.launchGaugePhase) + 1) * 0.5;
      if (Math.random() < 0.35) {
        this.particles.spawnRocketSmoke(this.knight.x, this.knight.y);
      }
      this.particles.update(dt);

      if (this.input.consumeAction()) {
        this.sound.unlock();
        this.igniteRocket();
      }
      this.hud.update(
        this.knight,
        this.physics.state.altitude,
        this.physics.state.climbSpeed,
        this.physics.getSpeedRatio(),
        this.runStats.goldCollected,
        this.lava,
        this.save,
        this.survivalMode,
        this.inBossArena,
      );
      return;
    }

    if (this.state !== 'playing') return;

    // Hitstop freeze frames for crisp impact juice!
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.particles.update(dt * 0.25);
      return;
    }

    // Downward dash trigger
    if (this.input.consumeAction()) {
      if (this.knight.startDash(this.save)) {
        this.sound.playDash();
      }
    }

    // Dual Vertical Physics update
    const scrollDeltaPx = this.physics.updateTower(
      dt,
      this.save.getOilFrictionMultiplier(),
      this.knight.hasPotion('ghost'),
      this.inBossArena,
    );

    this.runStats.altitude = Math.max(this.runStats.altitude, this.physics.state.altitude);
    this.runStats.maxClimbSpeed = Math.max(this.runStats.maxClimbSpeed, this.physics.state.climbSpeed);

    // Check Summit Final Boss trigger (Story Mode after rescuing all 10 princesses)
    if (
      !this.survivalMode &&
      !this.inBossArena &&
      this.save.data.rescuedPrincesses.length >= 10 &&
      this.physics.state.altitude >= SUMMIT_ALTITUDE
    ) {
      this.enterSummitBossArena();
    }

    // Update Knight
    const { fellOffBottom } = this.knight.update(
      dt,
      this.input.pointerX,
      this.input.pointerActive,
      this.input.left,
      this.input.right,
      this.save,
      this.inBossArena,
    );

    if (this.knight.onRocket || this.knight.rescuing) {
      if (Math.random() < 0.75) {
        this.particles.spawnRocketSmoke(this.knight.x, this.knight.y);
      }
    }

    if (fellOffBottom) {
      this.physics.applyRescuePenalty(this.save.data.upgrades.rocket);
      this.knight.startRocketRescue();
      this.sound.playRocketLaunch(false);
      this.renderer.addShake(8);
      this.particles.addText('ROCKET RESCUE!', 270, 860, '#fb923c', 1.25);
    }

    // Spawner
    this.spawner.update(
      scrollDeltaPx,
      this.physics.state.altitude,
      this.survivalMode,
      this.inBossArena,
      this.save,
      this.enemies,
      this.pickups,
      this.cages,
      this.bosses.length > 0,
    );

    // Update Enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.update(dt, scrollDeltaPx, this.knight.x, this.knight.y, (p) => this.projectiles.push(p));
      if (!e.alive || e.y > 1060) {
        this.enemies.splice(i, 1);
      }
    }

    // Boss action callbacks
    const bossCallbacks: BossActionCallbacks = {
      spawnProjectile: (p) => this.projectiles.push(p),
      spawnMinion: (variantId, x, y) => {
        if (this.enemies.length < 12) {
          this.enemies.push(new Enemy(getVariantById(variantId), x, y));
        }
      },
      spawnPotion: (x, y) => this.pickups.push(new Pickup('potion', x, y, 0)),
      spawnChildBoss: (child) => this.bosses.push(child),
      spawnGoldBurst: (x, y, count, val) => {
        for (let k = 0; k < count; k++) {
          this.pickups.push(new Pickup('coin', x, y, val));
        }
      },
    };

    // Update Bosses
    for (let i = this.bosses.length - 1; i >= 0; i--) {
      const b = this.bosses[i];
      b.update(dt, this.knight.x, this.knight.y, bossCallbacks);
      if (!b.alive) {
        this.bosses.splice(i, 1);
      }
    }

    // Update Projectiles, Pickups, Cages, Particles, Lava
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      this.projectiles[i].update(dt, scrollDeltaPx);
      if (!this.projectiles[i].alive) this.projectiles.splice(i, 1);
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      this.pickups[i].update(dt, scrollDeltaPx, this.knight.x, this.knight.y);
      if (!this.pickups[i].alive) this.pickups.splice(i, 1);
    }
    for (let i = this.cages.length - 1; i >= 0; i--) {
      this.cages[i].update(dt, scrollDeltaPx);
      if (!this.cages[i].alive) this.cages.splice(i, 1);
    }

    // Combat Resolution
    this.combat.resolve(
      this.knight,
      this.enemies,
      this.bosses,
      this.projectiles,
      this.pickups,
      this.cages,
      this.physics,
      this.save,
      this.spawner,
      this.particles,
      this.sound,
      this.runStats,
      this.survivalMode,
      {
        triggerHitstop: (sec) => {
          this.hitstopTimer = Math.max(this.hitstopTimer, sec);
        },
        addScreenShake: (amt) => this.renderer.addShake(amt),
        addScreenFlash: (col, alpha) => this.renderer.addFlash(col, alpha),
        showBanner: (title, sub, tone) => this.showBanner(title, sub, tone),
        bossCallbacks,
        onPrincessRescued: (cage) => {
          if (!this.save.data.rescuedPrincesses.includes(cage.def.id)) {
            this.save.data.rescuedPrincesses.push(cage.def.id);
            this.save.save();
          }
          this.runStats.princessesRescuedThisRun.push(cage.def.id);
          this.runStats.goldCollected += cage.def.rescueGold;
          this.showBanner(`PRINCESS #${cage.def.id} SAVED!`, cage.def.unlockTitle, 'princess');
          this.evaluateQuests(false);
        },
        onBossDefeated: (boss) => {
          this.runStats.goldCollected += boss.goldReward;
          if (boss.kind === 'overlord') {
            this.finishRun('victory');
            return;
          }
          // Check if all mini-bosses of that kind are defeated
          const remainingSame = this.bosses.filter((other) => other.alive && other.kind === boss.kind).length;
          if (remainingSame === 0) {
            if (boss.kind === 'tryoshka' && boss.splitTier === 2) {
              this.runStats.tryoshkaDefeated = true;
              this.showBanner('KING TRYOSHKA DEFEATED!', 'Massive Treasure Bounty Claimed!', 'boss');
            } else if (boss.kind === 'ribbles') {
              this.runStats.ribblesDefeated = true;
              this.showBanner('KING RIBBLES DEFEATED!', 'Both Frog-Knights Vanquished!', 'boss');
            } else if (boss.kind === 'critters') {
              this.runStats.crittersDefeated = true;
              this.showBanner('KING CRITTERS DEFEATED!', 'All 3 Chaotic Critters Slain!', 'boss');
            }
            this.evaluateQuests(false);
          }
        },
      },
    );

    if (this.state !== 'playing') return;

    // Update Lava & Particles
    this.lava.update(dt, this.physics.state.altitude, this.survivalMode, this.inBossArena, this.particles);
    this.particles.update(dt);

    // Dynamic BGM tempo & mode
    this.sound.setBgmMode(this.bosses.length > 0 ? 'boss' : 'combat', this.physics.getSpeedRatio());

    // Live Quest evaluation
    this.evaluateQuests(false);

    // Check Game Over conditions
    if (this.knight.hp <= 0) {
      this.finishRun('hearts');
      return;
    }
    if (!this.inBossArena && !this.knight.onRocket && this.lava.isKnightBurned(this.physics.state.altitude, this.knight.y)) {
      this.finishRun('lava');
      return;
    }

    // Update HUD
    this.hud.update(
      this.knight,
      this.physics.state.altitude,
      this.physics.state.climbSpeed,
      this.physics.getSpeedRatio(),
      this.runStats.goldCollected,
      this.lava,
      this.save,
      this.survivalMode,
      this.inBossArena,
    );
  }

  private enterSummitBossArena(): void {
    this.inBossArena = true;
    this.enemies = [];
    this.bosses = [new Boss('overlord', 270, 210)];
    this.sound.playWarHorn();
    this.sound.setBgmMode('boss', 1);
    this.renderer.addShake(16);
    this.renderer.addFlash('#a855f7', 0.45);
    this.showBanner('THE DARK OVERLORD!', 'Summit Final Boss — Bounce Off Minions to Strike!', 'boss');
  }

  private mountDebugPanel(): void {
    this.debugLayer.innerHTML = `
      <div class="cartoon-panel rounded-xl p-2.5 text-[11px] flex flex-col gap-1.5 w-48 pointer-events-auto">
        <div class="flex items-center justify-between font-display text-amber-300 text-xs">
          <span>SANDBOX (F9)</span>
          <button id="dbg-close" class="text-rose-300 cursor-pointer">✕</button>
        </div>
        <button id="dbg-gold" class="cartoon-btn bg-amber-600 text-white py-1 rounded font-bold cursor-pointer">+5,000 Gold</button>
        <button id="dbg-unlock" class="cartoon-btn bg-purple-600 text-white py-1 rounded font-bold cursor-pointer">Unlock 10 Princesses & Survival</button>
        <button id="dbg-boss" class="cartoon-btn bg-rose-700 text-white py-1 rounded font-bold cursor-pointer">Warp to Summit Boss</button>
        <button id="dbg-end" class="cartoon-btn bg-slate-700 text-white py-1 rounded font-bold cursor-pointer">End Run → Summary</button>
      </div>
    `;

    this.debugLayer.querySelector('#dbg-close')!.addEventListener('click', () => {
      this.debugOpen = false;
      this.debugLayer.classList.add('hidden');
    });
    this.debugLayer.querySelector('#dbg-gold')!.addEventListener('click', () => {
      this.save.data.gold += 5000;
      this.save.save();
      if (this.state === 'title') this.titleUI.render(this.save);
      if (this.shopOpenFrom) this.shopUI.render(this.save);
      this.showBanner('SANDBOX', '+5,000 Gold granted!', 'info');
    });
    this.debugLayer.querySelector('#dbg-unlock')!.addEventListener('click', () => {
      this.save.data.rescuedPrincesses = PRINCESSES.map((p) => p.id);
      this.save.data.storyCompleted = true;
      this.save.save();
      if (this.state === 'title') this.titleUI.render(this.save);
      if (this.shopOpenFrom) this.shopUI.render(this.save);
      this.showBanner('SANDBOX', 'All 10 Princesses, Potions & Survival Unlocked!', 'info');
    });
    this.debugLayer.querySelector('#dbg-boss')!.addEventListener('click', () => {
      this.save.data.rescuedPrincesses = PRINCESSES.map((p) => p.id);
      this.save.save();
      if (this.state !== 'playing') this.startRun(false);
      this.knight.onRocket = false;
      this.physics.state.altitude = SUMMIT_ALTITUDE;
      this.enterSummitBossArena();
    });
    this.debugLayer.querySelector('#dbg-end')!.addEventListener('click', () => {
      if (this.state === 'playing' || this.state === 'launch') {
        this.finishRun('hearts');
      }
    });
  }
}
