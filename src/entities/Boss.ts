import { SHAFT_LEFT, SHAFT_RIGHT } from '../engine/Physics';
import { Projectile } from './Projectile';

export type BossKind = 'tryoshka' | 'ribbles' | 'critters' | 'overlord';

export interface BossActionCallbacks {
  spawnProjectile: (p: Projectile) => void;
  spawnMinion: (variantId: string, x: number, y: number) => void;
  spawnPotion: (x: number, y: number) => void;
  spawnChildBoss: (boss: Boss) => void;
  spawnGoldBurst: (x: number, y: number, count: number, valuePerCoin: number) => void;
}

export class Boss {
  public id: number;
  public kind: BossKind;
  public name: string;
  public x: number;
  public y: number;
  public vx = 0;
  public vy = 0;
  public hp: number;
  public maxHp: number;
  public radius: number;
  public goldReward: number;

  public age = 0;
  public hitFlash = 0;
  public squash = 0;
  public alive = true;

  // Sub-variants / state
  public splitTier = 0; // Tryoshka: 0=large, 1=medium, 2=small
  public spiked = false;
  public topArmored = false; // Ribbles armored back when grounded/descending
  public telegraphTimer = 0;
  public stateTimer = 1.2;
  public phase = 1; // Overlord 1..3
  public actionState: 'hover' | 'warn' | 'attack' | 'dash' | 'shield' = 'hover';
  public minionTimer = 2.4;
  public potionTimer = 7.5;
  public dashTargetX = 270;
  public dashTargetY = 500;

  private static nextId = 1;

  constructor(kind: BossKind, x: number, y: number, splitTier = 0) {
    this.id = Boss.nextId++;
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.splitTier = splitTier;

    if (kind === 'tryoshka') {
      const stats = [
        { name: 'KING TRYOSHKA', hp: 18, r: 46, gold: 280 },
        { name: 'TRYOSHKA DOLL', hp: 10, r: 34, gold: 180 },
        { name: 'MINI TRYOSHKA', hp: 5, r: 24, gold: 130 },
      ][Math.min(2, splitTier)];
      this.name = stats.name;
      this.hp = stats.hp;
      this.maxHp = stats.hp;
      this.radius = stats.r;
      this.goldReward = stats.gold;
      this.vx = (Math.random() < 0.5 ? -1 : 1) * (105 + splitTier * 45);
      this.vy = -120;
    } else if (kind === 'ribbles') {
      this.name = 'KING RIBBLES';
      this.hp = 24;
      this.maxHp = 24;
      this.radius = 36;
      this.goldReward = 550;
      this.vx = (Math.random() < 0.5 ? -1 : 1) * 140;
      this.vy = -180;
      this.topArmored = true;
    } else if (kind === 'critters') {
      this.name = 'KING CRITTERS';
      this.hp = 20;
      this.maxHp = 20;
      this.radius = 28;
      this.goldReward = 650;
      this.vx = (Math.random() < 0.5 ? -1 : 1) * 240;
      this.vy = (Math.random() < 0.5 ? -1 : 1) * 180;
      this.stateTimer = 1.0 + Math.random() * 0.6;
    } else {
      // Summit Final Boss: Dark Overlord
      this.name = 'THE DARK OVERLORD';
      this.hp = 160;
      this.maxHp = 160;
      this.radius = 56;
      this.goldReward = 5000;
      this.vx = 135;
      this.stateTimer = 1.8;
    }
  }

  public isDangerousToKnight(knightX: number, knightY: number): boolean {
    if (this.spiked) return true;
    // King Ribbles has an armored spiky crown on top, vulnerable from sides/underside!
    if (this.kind === 'ribbles' && this.topArmored && knightY < this.y - this.radius * 0.45 && Math.abs(knightX - this.x) < this.radius * 0.8) {
      return true;
    }
    return false;
  }

  public takeDamage(dmg: number, cb: BossActionCallbacks): boolean {
    this.hp -= dmg;
    this.hitFlash = 0.12;
    this.squash = 0.3;

    if (this.kind === 'overlord') {
      const ratio = this.hp / this.maxHp;
      if (ratio <= 0.33) this.phase = 3;
      else if (ratio <= 0.66) this.phase = 2;
    }

    if (this.hp <= 0) {
      this.alive = false;
      cb.spawnGoldBurst(this.x, this.y, this.kind === 'overlord' ? 28 : 10, Math.round(this.goldReward / 10));

      // King Tryoshka splits 1 -> 2 medium -> 4 small dolls
      if (this.kind === 'tryoshka' && this.splitTier < 2) {
        for (const side of [-1, 1]) {
          const child = new Boss('tryoshka', this.x + side * 26, this.y - 10, this.splitTier + 1);
          child.vx = side * (145 + this.splitTier * 40);
          child.vy = -220;
          cb.spawnChildBoss(child);
        }
      }
      return true;
    }
    return false;
  }

  public update(dt: number, knightX: number, knightY: number, cb: BossActionCallbacks): void {
    this.age += dt;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 3.5);

    const minX = SHAFT_LEFT + this.radius + 8;
    const maxX = SHAFT_RIGHT - this.radius - 8;

    if (this.kind === 'tryoshka') {
      this.x += this.vx * dt;
      this.vy += 420 * dt;
      this.y += this.vy * dt;
      if (this.x < minX) {
        this.x = minX;
        this.vx = Math.abs(this.vx);
      } else if (this.x > maxX) {
        this.x = maxX;
        this.vx = -Math.abs(this.vx);
      }
      if (this.y > 540) {
        this.y = 540;
        this.vy = -340 - Math.random() * 90;
      } else if (this.y < 140) {
        this.y = 140;
        this.vy = Math.abs(this.vy) * 0.5;
      }
      return;
    }

    if (this.kind === 'ribbles') {
      // Twin horned frog-knights leaping rhythmically across the shaft
      this.x += this.vx * dt;
      this.vy += 640 * dt;
      this.y += this.vy * dt;
      if (this.x < minX) {
        this.x = minX;
        this.vx = Math.abs(this.vx);
      } else if (this.x > maxX) {
        this.x = maxX;
        this.vx = -Math.abs(this.vx);
      }
      if (this.y > 600) {
        this.y = 600;
        this.vy = -520;
        this.vx = (knightX > this.x ? 1 : -1) * (150 + Math.random() * 65);
      }
      if (this.y < 150) {
        this.y = 150;
        this.vy = 120;
      }
      // Armored back while falling, fully open when leaping upward!
      this.topArmored = this.vy > 40;
      return;
    }

    if (this.kind === 'critters') {
      // Hyper-fast chaotic spiky-cycling critters
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.x < minX) {
        this.x = minX;
        this.vx = Math.abs(this.vx);
      } else if (this.x > maxX) {
        this.x = maxX;
        this.vx = -Math.abs(this.vx);
      }
      if (this.y < 150) {
        this.y = 150;
        this.vy = Math.abs(this.vy);
      } else if (this.y > 620) {
        this.y = 620;
        this.vy = -Math.abs(this.vy);
      }

      this.stateTimer -= dt;
      if (this.actionState === 'hover' && this.stateTimer <= 0) {
        this.actionState = 'warn';
        this.telegraphTimer = 0.4;
        this.stateTimer = 0.4;
      } else if (this.actionState === 'warn') {
        this.telegraphTimer = Math.max(0, this.stateTimer);
        if (this.stateTimer <= 0) {
          this.actionState = 'shield';
          this.spiked = true;
          this.stateTimer = 0.9;
        }
      } else if (this.actionState === 'shield' && this.stateTimer <= 0) {
        this.actionState = 'hover';
        this.spiked = false;
        this.stateTimer = 1.25;
        // Sudden direction jitter
        const ang = Math.random() * Math.PI * 2;
        this.vx = Math.cos(ang) * 265;
        this.vy = Math.sin(ang) * 210;
      }
      return;
    }

    // === SUMMIT FINAL BOSS: DARK OVERLORD ===
    this.minionTimer -= dt;
    if (this.minionTimer <= 0) {
      if (this.phase === 3 && Math.random() < 0.32) {
        cb.spawnMinion('stone_wizard', 120 + Math.random() * 300, 360 + Math.random() * 140);
      } else {
        const pool = ['goblin_yellow', 'goblin_blue', 'bat_fluff', 'bat_fuzz'];
        const pick = pool[Math.floor(Math.random() * pool.length)];
        cb.spawnMinion(pick, 100 + Math.random() * 340, 440 + Math.random() * 200);
      }
      this.minionTimer = this.phase === 3 ? 1.8 : 2.1;
    }

    if (this.phase >= 2) {
      this.potionTimer -= dt;
      if (this.potionTimer <= 0) {
        cb.spawnPotion(120 + Math.random() * 300, 320);
        this.potionTimer = 8.5;
      }
    }

    this.stateTimer -= dt;

    if (this.actionState === 'hover') {
      const speed = this.phase === 3 ? 210 : this.phase === 2 ? 165 : 130;
      this.x += Math.sign(this.vx || 1) * speed * dt;
      this.y += (210 + Math.sin(this.age * 2.4) * 32 - this.y) * Math.min(1, dt * 4);
      if (this.x < minX + 12) {
        this.x = minX + 12;
        this.vx = Math.abs(speed);
      } else if (this.x > maxX - 12) {
        this.x = maxX - 12;
        this.vx = -Math.abs(speed);
      }

      if (this.stateTimer <= 0) {
        this.actionState = 'warn';
        this.telegraphTimer = 0.65;
        this.stateTimer = 0.65;
      }
    } else if (this.actionState === 'warn') {
      this.telegraphTimer = Math.max(0, this.stateTimer);
      if (this.stateTimer <= 0) {
        // Choose phase-appropriate attack
        if (this.phase === 1) {
          // Telegraphed fireball fan spread
          for (let i = -2; i <= 2; i++) {
            const ang = Math.PI / 2 + i * 0.28;
            cb.spawnProjectile(new Projectile('fireball', this.x, this.y + 30, Math.cos(ang) * 260, Math.sin(ang) * 260, 11, '#f97316'));
          }
          this.actionState = 'hover';
          this.stateTimer = 2.1;
        } else if (this.phase === 2) {
          if (Math.random() < 0.48) {
            // Spike shield + aimed meteor volley
            this.actionState = 'shield';
            this.spiked = true;
            this.stateTimer = 1.65;
            const aim = Math.atan2(knightY - this.y, knightX - this.x);
            for (const off of [-0.22, 0, 0.22]) {
              cb.spawnProjectile(new Projectile('meteor', this.x, this.y + 20, Math.cos(aim + off) * 310, Math.sin(aim + off) * 310, 13, '#ef4444'));
            }
          } else {
            // Aimed burst
            const aim = Math.atan2(knightY - this.y, knightX - this.x);
            for (const off of [-0.32, -0.1, 0.1, 0.32]) {
              cb.spawnProjectile(new Projectile('fireball', this.x, this.y + 25, Math.cos(aim + off) * 285, Math.sin(aim + off) * 285, 11, '#fb923c'));
            }
            this.actionState = 'hover';
            this.stateTimer = 1.75;
          }
        } else {
          // Phase 3: Enraged rapid dash OR spiral fireballs
          if (Math.random() < 0.5) {
            this.actionState = 'dash';
            this.spiked = true;
            this.dashTargetX = Math.max(minX + 20, Math.min(maxX - 20, knightX));
            this.dashTargetY = Math.min(620, Math.max(320, knightY - 40));
            this.stateTimer = 0.85;
          } else {
            for (let i = 0; i < 8; i++) {
              const ang = (Math.PI * 2 * i) / 8 + this.age;
              cb.spawnProjectile(new Projectile('meteor', this.x, this.y, Math.cos(ang) * 260, Math.sin(ang) * 260, 11, '#c084fc'));
            }
            this.actionState = 'hover';
            this.stateTimer = 1.45;
          }
        }
      }
    } else if (this.actionState === 'shield') {
      if (this.stateTimer <= 0) {
        this.spiked = false;
        this.actionState = 'hover';
        this.stateTimer = 1.6;
      }
    } else if (this.actionState === 'dash') {
      this.x += (this.dashTargetX - this.x) * Math.min(1, dt * 6.5);
      this.y += (this.dashTargetY - this.y) * Math.min(1, dt * 6.5);
      if (this.stateTimer <= 0) {
        this.spiked = false;
        this.actionState = 'hover';
        this.stateTimer = 1.4;
      }
    }
  }
}
