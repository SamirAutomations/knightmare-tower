import type { PotionKey } from '../data/upgrades';
import { SHAFT_LEFT, SHAFT_RIGHT } from '../engine/Physics';
import type { SaveManager } from '../engine/SaveManager';

export interface SlashEffect {
  x: number;
  y: number;
  radius: number;
  angle: number;
  life: number;
  maxLife: number;
  color: string;
  accent: string;
  isDash: boolean;
  isEnchant: boolean;
}

export class Knight {
  public x = 270;
  public y = 760;
  public vx = 0;
  public vy = 0;
  public radius = 24;

  public hp = 3;
  public maxHp = 3;
  public invulnTimer = 0;
  public flashTimer = 0;

  // States
  public onRocket = true;
  public rocketBurnTimer = 0;
  public rocketMaxBurn = 1.6;
  public dashing = false;
  public dashTimer = 0;
  public dashCooldown = 0;
  public dashKillsThisDive = 0;
  public rescuing = false;
  public rescueTimer = 0;

  // Visual juice
  public tilt = 0;
  public scaleX = 1;
  public scaleY = 1;
  public slashTimer = 0;
  public slashDir = 1;
  public animTime = 0;
  public slashes: SlashEffect[] = [];
  public afterimages: { x: number; y: number; alpha: number; tint: string }[] = [];

  // Active stacked potions
  public potionTimer = 0;
  public potionMaxDuration = 7.0;
  public activePotions: Set<PotionKey> = new Set();

  // Combo
  public combo = 0;
  public comboTimer = 0;

  public reset(save: SaveManager): void {
    this.x = 270;
    this.y = 780;
    this.vx = 0;
    this.vy = 0;
    this.maxHp = save.getMaxHearts();
    this.hp = this.maxHp;
    this.invulnTimer = 0;
    this.flashTimer = 0;
    this.onRocket = true;
    this.rocketBurnTimer = 0;
    this.dashing = false;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.dashKillsThisDive = 0;
    this.rescuing = false;
    this.rescueTimer = 0;
    this.tilt = 0;
    this.scaleX = 1;
    this.scaleY = 1;
    this.slashTimer = 0;
    this.slashes = [];
    this.afterimages = [];
    this.potionTimer = 0;
    this.activePotions.clear();
    this.combo = 0;
    this.comboTimer = 0;
  }

  public hasPotion(key: PotionKey): boolean {
    return this.potionTimer > 0 && this.activePotions.has(key);
  }

  public activateAllPotions(unlocked: PotionKey[]): void {
    if (unlocked.length === 0) {
      // Even if player hasn't bought upgrades yet, grant a short Haste surge
      this.activePotions.add('haste');
    } else {
      unlocked.forEach((p) => this.activePotions.add(p));
    }
    this.potionTimer = this.potionMaxDuration;
  }

  public getDamage(save: SaveManager): number {
    const base = save.getSwordDamage();
    return this.hasPotion('enchant') ? base * 2 : base;
  }

  public getSlashRadius(save: SaveManager): number {
    const swordTier = save.data.upgrades.sword;
    const base = 54 + swordTier * 6;
    return this.dashing ? base + 14 : base;
  }

  public startDash(save: SaveManager): boolean {
    if (this.onRocket || this.rescuing || this.dashing || this.dashCooldown > 0) return false;
    const boots = save.getBootsAgility();
    this.dashing = true;
    this.dashTimer = 0.42;
    this.dashCooldown = Math.max(0.12, 0.24 / Math.sqrt(boots));
    this.dashKillsThisDive = 0;
    this.vy = 1040 * (this.hasPotion('haste') ? 1.2 : 1.0);
    this.scaleX = 0.72;
    this.scaleY = 1.38;
    return true;
  }

  public triggerSlashVisual(save: SaveManager, targetX: number, targetY: number, isDash: boolean): void {
    const swordTier = save.data.upgrades.sword;
    const colors = [
      ['#e2e8f0', '#ffffff'],
      ['#38bdf8', '#e0f2fe'],
      ['#4ade80', '#dcfce7'],
      ['#facc15', '#fef9c3'],
      ['#f43f5e', '#ffe4e6'],
      ['#a855f7', '#fef08a'],
    ];
    let [color, accent] = colors[Math.min(5, swordTier)];
    if (this.hasPotion('enchant')) {
      color = '#c084fc';
      accent = '#fde047';
    } else if (isDash) {
      color = '#facc15';
      accent = '#ffffff';
    }
    this.slashTimer = 0.16;
    this.slashDir = targetX >= this.x ? 1 : -1;
    const angle = Math.atan2(targetY - this.y, targetX - this.x);
    this.slashes.push({
      x: (this.x + targetX) * 0.5,
      y: (this.y + targetY) * 0.5,
      radius: this.getSlashRadius(save),
      angle,
      life: 0.19,
      maxLife: 0.19,
      color,
      accent,
      isDash,
      isEnchant: this.hasPotion('enchant'),
    });
  }

  public bounceFromHit(isDashCancel: boolean): void {
    this.dashing = false;
    this.dashTimer = 0;
    // Bounce upward on screen cleanly, capped so knight stays comfortably visible
    this.vy = isDashCancel ? -610 : -470;
    this.scaleX = 1.28;
    this.scaleY = 0.78;
  }

  public takeDamage(amount = 1): boolean {
    if (this.invulnTimer > 0 || this.onRocket || this.rescuing || this.hasPotion('harden')) {
      return false;
    }
    this.hp = Math.max(0, this.hp - amount);
    this.invulnTimer = 1.25;
    this.flashTimer = 0.25;
    this.dashing = false;
    this.vy = -260;
    this.combo = 0;
    this.comboTimer = 0;
    this.scaleX = 1.35;
    this.scaleY = 0.7;
    return true;
  }

  public heal(amount: number): void {
    this.hp = Math.min(this.maxHp, this.hp + amount);
  }

  public update(
    dt: number,
    pointerX: number | null,
    pointerActive: boolean,
    keyLeft: boolean,
    keyRight: boolean,
    save: SaveManager,
    inBossArena: boolean,
  ): { fellOffBottom: boolean } {
    this.animTime += dt;
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.flashTimer > 0) this.flashTimer = Math.max(0, this.flashTimer - dt);
    if (this.dashCooldown > 0) this.dashCooldown = Math.max(0, this.dashCooldown - dt);
    if (this.slashTimer > 0) this.slashTimer = Math.max(0, this.slashTimer - dt);

    if (this.potionTimer > 0) {
      this.potionTimer = Math.max(0, this.potionTimer - dt);
      if (this.potionTimer === 0) {
        this.activePotions.clear();
      }
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
      }
    }

    // Relax squash & stretch smoothly back to 1
    this.scaleX += (1 - this.scaleX) * Math.min(1, dt * 13);
    this.scaleY += (1 - this.scaleY) * Math.min(1, dt * 13);

    // Update slash smear visuals
    for (let i = this.slashes.length - 1; i >= 0; i--) {
      this.slashes[i].life -= dt;
      if (this.slashes[i].life <= 0) this.slashes.splice(i, 1);
    }

    // Update afterimages
    for (let i = this.afterimages.length - 1; i >= 0; i--) {
      this.afterimages[i].alpha -= dt * 3.8;
      if (this.afterimages[i].alpha <= 0) this.afterimages.splice(i, 1);
    }

    if (this.dashing || this.hasPotion('ghost') || this.hasPotion('haste') || save.data.upgrades.boots >= 3) {
      if (Math.random() < (this.dashing ? 0.9 : 0.35)) {
        const tint = this.dashing
          ? '#facc15'
          : this.hasPotion('ghost')
            ? '#2dd4bf'
            : this.hasPotion('bison')
              ? '#ef4444'
              : '#38bdf8';
        this.afterimages.push({ x: this.x, y: this.y, alpha: 0.55, tint });
      }
    }

    // Horizontal movement (smooth tracking or snappy keys)
    const agility = save.getBootsAgility() * (this.hasPotion('haste') ? 1.38 : 1.0);
    const prevX = this.x;

    if (pointerActive && pointerX !== null) {
      const targetX = Math.max(SHAFT_LEFT + 22, Math.min(SHAFT_RIGHT - 22, pointerX));
      const followRate = 10 + agility * 6.5;
      this.x += (targetX - this.x) * Math.min(1, dt * followRate);
      this.vx = (this.x - prevX) / Math.max(0.001, dt);
    } else {
      const moveSpeed = 360 * agility;
      let dir = 0;
      if (keyLeft) dir -= 1;
      if (keyRight) dir += 1;
      const targetVx = dir * moveSpeed;
      this.vx += (targetVx - this.vx) * Math.min(1, dt * 18);
      this.x += this.vx * dt;
    }

    this.x = Math.max(SHAFT_LEFT + 22, Math.min(SHAFT_RIGHT - 22, this.x));
    const targetTilt = Math.max(-0.42, Math.min(0.42, this.vx / 950));
    this.tilt += (targetTilt - this.tilt) * Math.min(1, dt * 14);

    // Vertical screen physics
    if (this.onRocket) {
      // Smoothly move to upper-mid screen during rocket ascent
      const targetY = 560;
      this.y += (targetY - this.y) * Math.min(1, dt * 4.5);
      this.rocketBurnTimer -= dt;
      if (this.rocketBurnTimer <= 0) {
        this.onRocket = false;
        this.vy = -340;
      }
      return { fellOffBottom: false };
    }

    if (this.rescuing) {
      this.rescueTimer -= dt;
      this.y += (500 - this.y) * Math.min(1, dt * 7.5);
      if (this.rescueTimer <= 0) {
        this.rescuing = false;
        this.vy = -320;
      }
      return { fellOffBottom: false };
    }

    if (this.dashing) {
      this.dashTimer -= dt;
      this.y += this.vy * dt;
      if (this.dashTimer <= 0) {
        this.dashing = false;
      }
    } else {
      // Gentle screen-space gravity drift
      const gravity = inBossArena ? 880 : 620;
      this.vy += gravity * dt;
      this.vy = Math.min(this.vy, 540);
      this.y += this.vy * dt;
    }

    // Soft top screen ceiling so knight never leaves top view
    const minY = inBossArena ? 170 : 195;
    if (this.y < minY) {
      this.y = minY;
      if (this.vy < 0) this.vy *= 0.2;
    }

    // Levitate potion prevents falling off bottom
    if (this.hasPotion('levitate') && this.y > 820) {
      this.y = 820;
      this.dashing = false;
      this.vy = -360;
      return { fellOffBottom: false };
    }

    // In summit boss arena, bounce lightly off the arena parapet floor instead of tower fall
    if (inBossArena && this.y > 860) {
      this.y = 860;
      this.dashing = false;
      this.vy = -520;
      return { fellOffBottom: false };
    }

    if (this.y > 995) {
      return { fellOffBottom: true };
    }

    return { fellOffBottom: false };
  }

  public startRocketRescue(): void {
    this.rescuing = true;
    this.rescueTimer = 0.65;
    this.dashing = false;
    this.y = 975;
    this.vy = 0;
  }
}
