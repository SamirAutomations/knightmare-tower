import type { SoundEngine } from '../audio/SoundEngine';
import { getFloorForAltitude } from '../data/princesses';
import type { RunStats } from '../data/quests';
import type { Physics } from '../engine/Physics';
import type { SaveManager } from '../engine/SaveManager';
import { Boss, type BossActionCallbacks } from '../entities/Boss';
import type { Enemy } from '../entities/Enemy';
import type { Knight } from '../entities/Knight';
import { Pickup } from '../entities/Pickup';
import type { PrincessCage } from '../entities/PrincessCage';
import type { Projectile } from '../entities/Projectile';
import type { ParticleSystem } from './ParticleSystem';
import type { Spawner } from './Spawner';

export interface CombatHooks {
  triggerHitstop: (durationSec: number) => void;
  addScreenShake: (amount: number) => void;
  addScreenFlash: (color: string, alpha: number) => void;
  showBanner: (title: string, subtitle: string, tone: 'princess' | 'boss' | 'quest' | 'info') => void;
  onBossDefeated: (boss: Boss) => void;
  onPrincessRescued: (cage: PrincessCage) => void;
  bossCallbacks: BossActionCallbacks;
}

export class CombatSystem {
  public resolve(
    knight: Knight,
    enemies: Enemy[],
    bosses: Boss[],
    projectiles: Projectile[],
    pickups: Pickup[],
    cages: PrincessCage[],
    physics: Physics,
    save: SaveManager,
    spawner: Spawner,
    particles: ParticleSystem,
    sound: SoundEngine,
    runStats: RunStats,
    survivalMode: boolean,
    hooks: CombatHooks,
  ): void {
    const floor = getFloorForAltitude(physics.state.altitude);
    const dmg = knight.getDamage(save);
    const slashReach = knight.getSlashRadius(save) * 0.52;
    const isImmuneToHazards = knight.onRocket || knight.rescuing || knight.hasPotion('harden');

    // === 1. PRINCESS CAGES ===
    for (const cage of cages) {
      if (cage.rescued) continue;
      const dist = Math.hypot(knight.x - cage.x, knight.y - cage.y);
      if (dist < knight.radius + cage.radius + 16) {
        cage.rescue();
        knight.triggerSlashVisual(save, cage.x, cage.y, knight.dashing);
        knight.bounceFromHit(true);
        knight.heal(1);
        physics.injectClimbBoost(190, save.getExtractionMultiplier(), knight.hasPotion('leech'));
        particles.spawnCageShatter(cage.x, cage.y);
        particles.addText(`+${cage.def.rescueGold}g!`, cage.x, cage.y - 30, '#f472b6', 1.35);
        sound.playPrincessFanfare();
        hooks.triggerHitstop(0.055);
        hooks.addScreenShake(12);
        hooks.addScreenFlash('#fbcfe8', 0.45);
        hooks.onPrincessRescued(cage);
      }
    }

    // === 2. ENEMIES ===
    for (const enemy of enemies) {
      if (!enemy.alive) continue;

      // Check Boulderdash spiked body segments first
      if (enemy.def.archetype === 'boulderdash' && !isImmuneToHazards) {
        for (const seg of enemy.segments) {
          if (Math.hypot(knight.x - seg.x, knight.y - seg.y) < knight.radius + seg.radius - 4) {
            if (knight.takeDamage(1)) {
              sound.playHurt();
              hooks.addScreenShake(14);
              hooks.addScreenFlash('#ef4444', 0.4);
              particles.addText('OUCH!', knight.x, knight.y - 25, '#f87171', 1.2);
            }
          }
        }
      }

      // Check Stone Wizard orbiting stones
      if (enemy.def.archetype === 'stoneWizard' && !isImmuneToHazards) {
        for (const st of enemy.orbitStones) {
          if (!st.active) continue;
          const sx = enemy.x + Math.cos(st.angle) * st.dist;
          const sy = enemy.y + Math.sin(st.angle) * st.dist;
          if (Math.hypot(knight.x - sx, knight.y - sy) < knight.radius + 9) {
            if (knight.takeDamage(1)) {
              sound.playHurt();
              hooks.addScreenShake(12);
              hooks.addScreenFlash('#ef4444', 0.35);
              particles.addText('OUCH!', knight.x, knight.y - 25, '#f87171', 1.2);
            }
          }
        }
      }

      const dist = Math.hypot(knight.x - enemy.x, knight.y - enemy.y);
      const hitDist = knight.radius + enemy.radius + slashReach * 0.45;
      if (dist > hitDist) continue;

      // Spiked enemy hurts knight unless Harden/Rocket/Rescue active!
      if (enemy.spiked && !isImmuneToHazards) {
        if (knight.takeDamage(1)) {
          sound.playHurt();
          hooks.addScreenShake(15);
          hooks.addScreenFlash('#ef4444', 0.42);
          particles.addText('SPIKED!', knight.x, knight.y - 28, '#f87171', 1.25);
        }
        continue;
      }

      // Auto-slash & Speed Extraction!
      const wasDash = knight.dashing;
      const dealt = wasDash ? Math.ceil(dmg * 1.25) : dmg;
      const killed = enemy.takeDamage(dealt);

      knight.triggerSlashVisual(save, enemy.x, enemy.y, wasDash);
      knight.bounceFromHit(wasDash);

      if (killed) {
        this.handleEnemyKilled(enemy, wasDash, floor, knight, pickups, physics, save, spawner, particles, sound, runStats, survivalMode);
        hooks.triggerHitstop(0.035);
        hooks.addScreenShake(wasDash ? 9 : 5.5);
      } else {
        // Non-lethal hit still gives momentum + sparks
        physics.injectClimbBoost(wasDash ? 70 : 42, save.getExtractionMultiplier(), knight.hasPotion('leech'));
        particles.spawnHitSparks(enemy.x, enemy.y, '#fef08a', 7);
        particles.addText(`${dealt}`, enemy.x, enemy.y - 22, '#ffffff', 0.95);
        sound.playSlashHit(knight.combo, false);
        hooks.triggerHitstop(0.025);
        hooks.addScreenShake(4.5);
      }

      // Berserk Bison AoE shockwave on every sword hit!
      if (knight.hasPotion('bison')) {
        this.triggerBisonShockwave(enemy.x, enemy.y, dmg, enemies, bosses, pickups, floor, knight, physics, save, spawner, particles, sound, runStats, survivalMode, hooks);
      }

      // Only one auto-slash bounce per physics step unless dashing through
      if (!wasDash) break;
    }

    // === 3. BOSSES (Mini-Bosses + Summit Final Boss) ===
    for (const boss of bosses) {
      if (!boss.alive) continue;
      const dist = Math.hypot(knight.x - boss.x, knight.y - boss.y);
      const hitDist = knight.radius + boss.radius + slashReach * 0.45;
      if (dist > hitDist) continue;

      if (boss.isDangerousToKnight(knight.x, knight.y) && !isImmuneToHazards) {
        if (knight.takeDamage(1)) {
          sound.playHurt();
          hooks.addScreenShake(16);
          hooks.addScreenFlash('#ef4444', 0.45);
          particles.addText('ARMORED!', knight.x, knight.y - 30, '#f87171', 1.25);
        }
        continue;
      }

      const wasDash = knight.dashing;
      const dealt = wasDash ? Math.ceil(dmg * 1.35) : dmg;
      const killed = boss.takeDamage(dealt, hooks.bossCallbacks);
      knight.triggerSlashVisual(save, boss.x, boss.y, wasDash);
      knight.bounceFromHit(true);
      knight.combo += 1;
      knight.comboTimer = 2.6;
      if (knight.combo > runStats.maxCombo) runStats.maxCombo = knight.combo;

      physics.injectClimbBoost(killed ? 210 : 95, save.getExtractionMultiplier(), knight.hasPotion('leech'));
      particles.spawnHitSparks(boss.x, boss.y, '#facc15', killed ? 22 : 10);
      particles.addText(killed ? 'VANQUISHED!' : `POW! -${dealt}`, boss.x, boss.y - boss.radius, '#fde047', killed ? 1.4 : 1.15);
      sound.playSlashHit(knight.combo, killed);
      hooks.triggerHitstop(killed ? 0.065 : 0.035);
      hooks.addScreenShake(killed ? 15 : 8);

      if (knight.hasPotion('bison')) {
        this.triggerBisonShockwave(boss.x, boss.y, dmg, enemies, bosses, pickups, floor, knight, physics, save, spawner, particles, sound, runStats, survivalMode, hooks);
      }

      if (killed) {
        particles.spawnEnemySplit(boss.x, boss.y, boss.radius, '#dc2626', '#fde047');
        hooks.onBossDefeated(boss);
      }
      break;
    }

    // === 4. PROJECTILES ===
    for (const proj of projectiles) {
      if (!proj.alive) continue;
      if (Math.hypot(knight.x - proj.x, knight.y - proj.y) < knight.radius + proj.radius - 3) {
        proj.alive = false;
        if (!isImmuneToHazards && knight.takeDamage(1)) {
          sound.playHurt();
          hooks.addScreenShake(13);
          hooks.addScreenFlash('#ef4444', 0.38);
          particles.spawnHitSparks(proj.x, proj.y, proj.color, 10);
          particles.addText('-1 HEART', knight.x, knight.y - 24, '#f87171', 1.15);
        } else if (isImmuneToHazards) {
          particles.spawnHitSparks(proj.x, proj.y, '#cbd5e1', 8);
          particles.addText('BLOCKED!', proj.x, proj.y - 16, '#e2e8f0', 0.95);
        }
      }
    }

    // === 5. PICKUPS ===
    for (const item of pickups) {
      if (!item.alive) continue;
      const dist = Math.hypot(knight.x - item.x, knight.y - item.y);
      const reach = item.kind === 'coin' ? knight.radius + item.radius + 14 : knight.radius + item.radius + 12;
      if (dist > reach) continue;

      item.alive = false;
      this.collectPickup(item, knight, enemies, bosses, pickups, physics, save, spawner, particles, sound, runStats, survivalMode, hooks);
    }
  }

  private handleEnemyKilled(
    enemy: Enemy,
    wasDash: boolean,
    floor: number,
    knight: Knight,
    pickups: Pickup[],
    physics: Physics,
    save: SaveManager,
    spawner: Spawner,
    particles: ParticleSystem,
    sound: SoundEngine,
    runStats: RunStats,
    survivalMode: boolean,
  ): void {
    knight.combo += 1;
    knight.comboTimer = 2.4;
    if (knight.combo > runStats.maxCombo) runStats.maxCombo = knight.combo;

    if (wasDash) {
      knight.dashKillsThisDive += 1;
      if (knight.dashKillsThisDive > runStats.maxDashKills) {
        runStats.maxDashKills = knight.dashKillsThisDive;
      }
    }

    runStats.killsTotal += 1;
    runStats.killsByArchetype[enemy.def.archetype] = (runStats.killsByArchetype[enemy.def.archetype] ?? 0) + 1;

    const baseBoost = wasDash ? 128 : 88;
    physics.injectClimbBoost(baseBoost, save.getExtractionMultiplier(), knight.hasPotion('leech'));

    particles.spawnEnemySplit(enemy.x, enemy.y, enemy.radius, enemy.def.bodyColor, enemy.def.accentColor);
    spawner.spawnEnemyDrops(enemy, floor, save, pickups);

    // Direct kill bounty (in addition to physical coins/sacks/potions dropped above)
    const speedBonusMult = physics.getSpeedRatio() > 0.8 ? 1.35 : 1.0;
    const survivalMult = survivalMode ? 1.5 : 1.0;
    const earned = Math.max(4, Math.round(enemy.def.gold * 0.5 * save.getLuckMultiplier() * speedBonusMult * survivalMult));
    runStats.goldCollected += earned;

    if (knight.combo >= 3 && knight.combo % 3 === 0) {
      particles.addText(`COMBO x${knight.combo}!`, enemy.x, enemy.y - 34, '#38bdf8', 1.25);
    } else if (wasDash) {
      particles.addText(`CRIT! +${earned}g`, enemy.x, enemy.y - 26, '#facc15', 1.15);
    } else {
      particles.addText(`+${earned}g`, enemy.x, enemy.y - 22, '#fde047', 1.0);
    }

    sound.playSlashHit(knight.combo, true);
  }

  private triggerBisonShockwave(
    cx: number,
    cy: number,
    dmg: number,
    enemies: Enemy[],
    bosses: Boss[],
    pickups: Pickup[],
    floor: number,
    knight: Knight,
    physics: Physics,
    save: SaveManager,
    spawner: Spawner,
    particles: ParticleSystem,
    sound: SoundEngine,
    runStats: RunStats,
    survivalMode: boolean,
    hooks: CombatHooks,
  ): void {
    particles.spawnShockwave(cx, cy, '#ef4444', 180);
    hooks.addScreenShake(10);
    for (const e of enemies) {
      if (!e.alive) continue;
      if (Math.hypot(e.x - cx, e.y - cy) < 175) {
        if (e.takeDamage(dmg)) {
          this.handleEnemyKilled(e, false, floor, knight, pickups, physics, save, spawner, particles, sound, runStats, survivalMode);
        }
      }
    }
    for (const b of bosses) {
      if (!b.alive) continue;
      if (Math.hypot(b.x - cx, b.y - cy) < 185) {
        if (b.takeDamage(Math.ceil(dmg * 0.6), hooks.bossCallbacks)) {
          hooks.onBossDefeated(b);
        }
      }
    }
  }

  private collectPickup(
    item: Pickup,
    knight: Knight,
    enemies: Enemy[],
    bosses: Boss[],
    pickups: Pickup[],
    physics: Physics,
    save: SaveManager,
    spawner: Spawner,
    particles: ParticleSystem,
    sound: SoundEngine,
    runStats: RunStats,
    survivalMode: boolean,
    hooks: CombatHooks,
  ): void {
    const floor = getFloorForAltitude(physics.state.altitude);

    if (item.kind === 'coin' || item.kind.startsWith('sack_')) {
      const bonus = Math.round(item.value * (survivalMode ? 1.4 : 1.0));
      runStats.goldCollected += bonus;
      sound.playCoin();
      particles.spawnHitSparks(item.x, item.y, '#fde047', item.kind === 'coin' ? 4 : 12);
      particles.addText(`+${bonus}g`, item.x, item.y - 18, '#fde047', item.kind === 'coin' ? 0.9 : 1.25);
      if (item.kind !== 'coin') {
        knight.bounceFromHit(knight.dashing);
        physics.injectClimbBoost(65, save.getExtractionMultiplier(), knight.hasPotion('leech'));
      }
      return;
    }

    if (item.kind === 'heart' || item.kind === 'doubleHeart') {
      const amount = item.kind === 'doubleHeart' ? 2 : 1;
      knight.heal(amount);
      knight.bounceFromHit(knight.dashing);
      sound.playPotion();
      particles.spawnHitSparks(item.x, item.y, '#fb7185', 12);
      particles.addText(amount === 2 ? '+2 HEARTS!' : '+1 HEART!', item.x, item.y - 24, '#fb7185', 1.2);
      return;
    }

    if (item.kind === 'potion') {
      const unlocked = save.getUnlockedPotions();
      knight.activateAllPotions(unlocked);
      knight.bounceFromHit(knight.dashing);
      physics.injectClimbBoost(95, save.getExtractionMultiplier(), true);
      runStats.potionsDrunk += 1;
      sound.playPotion();
      particles.spawnShockwave(item.x, item.y, '#c084fc', 130);
      particles.addText(
        knight.hasPotion('bison') ? 'BERSERK BISON!!' : 'POTION SURGE!',
        item.x,
        item.y - 28,
        '#e879f9',
        1.3,
      );
      return;
    }

    if (item.kind === 'bomb1' || item.kind === 'bomb2' || item.kind === 'bomb3') {
      const bombDmg = item.kind === 'bomb3' ? 22 : item.kind === 'bomb2' ? 10 : 4;
      runStats.bombsUsed += 1;
      knight.bounceFromHit(true);
      physics.injectClimbBoost(140, save.getExtractionMultiplier(), knight.hasPotion('leech'));
      sound.playBomb();
      hooks.addScreenShake(18);
      hooks.addScreenFlash('#fef08a', 0.55);
      particles.spawnShockwave(item.x, item.y, '#f97316', 320);
      particles.addText(`BOOM! (${bombDmg} DMG)`, item.x, item.y - 30, '#fb923c', 1.4);

      for (const e of enemies) {
        if (!e.alive) continue;
        if (e.takeDamage(bombDmg)) {
          this.handleEnemyKilled(e, false, floor, knight, pickups, physics, save, spawner, particles, sound, runStats, survivalMode);
        }
      }
      for (const b of bosses) {
        if (!b.alive) continue;
        if (b.takeDamage(bombDmg, hooks.bossCallbacks)) {
          hooks.onBossDefeated(b);
        }
      }
      return;
    }

    if (item.kind === 'juicyBeast') {
      runStats.juicyBeastsCaught += 1;
      knight.triggerSlashVisual(save, item.x, item.y, true);
      knight.bounceFromHit(true);
      physics.injectClimbBoost(180, save.getExtractionMultiplier(), knight.hasPotion('leech'));
      sound.playPrincessFanfare();
      hooks.addScreenShake(12);
      particles.spawnShockwave(item.x, item.y, '#4ade80', 180);
      particles.addText('JUICY JACKPOT!', item.x, item.y - 30, '#4ade80', 1.4);
      // Shower of coins, sacks, and potion!
      for (let i = 0; i < 10; i++) {
        pickups.push(new Pickup('coin', item.x, item.y, Math.round(25 * save.getLuckMultiplier())));
      }
      pickups.push(spawner.createRandomSack(item.x - 28, item.y, floor, save));
      if (save.hasUnlock('potions')) {
        pickups.push(new Pickup('potion', item.x + 28, item.y, 0));
      }
      return;
    }

    if (item.kind === 'horn1' || item.kind === 'horn2' || item.kind === 'horn3') {
      knight.bounceFromHit(true);
      physics.injectClimbBoost(120, save.getExtractionMultiplier(), knight.hasPotion('leech'));
      sound.playWarHorn();
      hooks.addScreenShake(14);
      hooks.addScreenFlash('#fde047', 0.35);

      if (item.kind === 'horn1') {
        bosses.push(new Boss('tryoshka', 270, 210, 0));
        hooks.showBanner('KING TRYOSHKA AWAKENS!', 'Lv.1 Legendary Nesting Doll Mini-Boss', 'boss');
      } else if (item.kind === 'horn2') {
        bosses.push(new Boss('ribbles', 175, 220));
        bosses.push(new Boss('ribbles', 365, 220));
        hooks.showBanner('KING RIBBLES LEAP IN!', 'Defeat Both Armored Frog-Knights!', 'boss');
      } else {
        bosses.push(new Boss('critters', 150, 200));
        bosses.push(new Boss('critters', 270, 240));
        bosses.push(new Boss('critters', 390, 200));
        hooks.showBanner('KING CRITTERS SWARM!', 'Vanquish All 3 Spiky Critters!', 'boss');
      }
    }
  }
}
