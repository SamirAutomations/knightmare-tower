import type { EnemyVariantDef } from '../data/enemies';
import { SHAFT_LEFT, SHAFT_RIGHT } from '../engine/Physics';
import { Projectile } from './Projectile';

export interface WormSegment {
  x: number;
  y: number;
  radius: number;
}

export interface OrbitStone {
  angle: number;
  dist: number;
  active: boolean;
}

export class Enemy {
  public id: number;
  public def: EnemyVariantDef;
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  public hp: number;
  public maxHp: number;
  public radius: number;

  public age = 0;
  public hitFlash = 0;
  public squash = 0;
  public facing = 1; // 1 right, -1 left
  public alive = true;

  // Telegraph / Spike / Attack state machine
  public spiked = false;
  public telegraphTimer = 0; // > 0 means warning shake/glow before spiking or firing
  public stateTimer = 0;
  public state: 'idle' | 'warn' | 'active' = 'idle';

  // Archetype specifics
  public baseX: number;
  public wallSide: -1 | 1 = -1; // For dragons
  public nozzleAngles: number[] = []; // For peepers
  public segments: WormSegment[] = []; // For boulderdash/boulderdoom
  public orbitStones: OrbitStone[] = []; // For stone wizards

  private static nextId = 1;

  constructor(def: EnemyVariantDef, x: number, y: number) {
    this.id = Enemy.nextId++;
    this.def = def;
    this.x = x;
    this.y = y;
    this.baseX = x;
    this.hp = def.hp;
    this.maxHp = def.hp;
    this.radius = def.radius;
    this.vx = 0;
    this.vy = 0;

    this.initArchetype();
  }

  private initArchetype(): void {
    switch (this.def.archetype) {
      case 'goblin': {
        this.vx = (Math.random() < 0.5 ? -1 : 1) * (55 + Math.random() * 65);
        this.vy = -120 - Math.random() * 140;
        break;
      }
      case 'bat': {
        this.facing = Math.random() < 0.5 ? 1 : -1;
        this.vx = this.facing * (95 + Math.random() * 55);
        break;
      }
      case 'boulder': {
        this.vx = (Math.random() - 0.5) * 35;
        this.state = 'idle';
        this.stateTimer = 0.8 + Math.random() * 1.1;
        break;
      }
      case 'peeper': {
        this.state = 'idle';
        this.stateTimer = 1.1 + Math.random() * 0.9;
        // Directional nozzles: Left, Right, Up
        const dirs = [Math.PI, 0, -Math.PI / 2];
        if (this.def.specialCount === 1) {
          this.nozzleAngles = [dirs[Math.floor(Math.random() * dirs.length)]];
        } else if (this.def.specialCount === 2) {
          this.nozzleAngles = [Math.PI, 0];
        } else {
          this.nozzleAngles = [Math.PI, 0, -Math.PI / 2];
        }
        break;
      }
      case 'spinyImp': {
        this.facing = Math.random() < 0.5 ? 1 : -1;
        this.vx = this.facing * 125;
        this.state = 'idle';
        this.stateTimer = 0.9 + Math.random() * 0.7;
        break;
      }
      case 'dragon': {
        this.wallSide = Math.random() < 0.5 ? -1 : 1;
        this.x = this.wallSide === -1 ? SHAFT_LEFT + 34 : SHAFT_RIGHT - 34;
        this.facing = this.wallSide === -1 ? 1 : -1;
        this.state = 'idle';
        this.stateTimer = 1.0 + Math.random() * 0.6;
        break;
      }
      case 'boulderdash': {
        this.facing = Math.random() < 0.5 ? 1 : -1;
        this.vx = this.facing * 115;
        this.segments = [];
        for (let i = 0; i < this.def.specialCount; i++) {
          this.segments.push({
            x: this.x - this.facing * (i + 1) * 26,
            y: this.y,
            radius: Math.max(14, this.radius - 3 - i * 1.1),
          });
        }
        break;
      }
      case 'fireWisp': {
        this.state = 'idle';
        this.stateTimer = 1.1 + Math.random() * 0.6;
        break;
      }
      case 'stoneWizard': {
        this.state = 'idle';
        this.stateTimer = 1.2;
        this.orbitStones = [];
        for (let i = 0; i < this.def.specialCount; i++) {
          this.orbitStones.push({
            angle: (Math.PI * 2 * i) / this.def.specialCount,
            dist: 48,
            active: true,
          });
        }
        break;
      }
    }
  }

  public takeDamage(dmg: number): boolean {
    this.hp -= dmg;
    this.hitFlash = 0.12;
    this.squash = 0.35;
    if (this.hp <= 0) {
      this.alive = false;
      return true;
    }
    return false;
  }

  public update(
    dt: number,
    scrollDeltaPx: number,
    knightX: number,
    knightY: number,
    spawnProjectile: (p: Projectile) => void,
  ): void {
    this.age += dt;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.squash > 0) this.squash = Math.max(0, this.squash - dt * 3.5);

    // World scrolling pulls enemies down screen relative to tower climb
    const scrollFactor = this.def.archetype === 'goblin' ? 0.72 : 0.86;
    this.y += scrollDeltaPx * scrollFactor;

    const minX = SHAFT_LEFT + this.radius + 4;
    const maxX = SHAFT_RIGHT - this.radius - 4;

    switch (this.def.archetype) {
      case 'goblin': {
        this.vy += 320 * dt;
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        if (this.x < minX) {
          this.x = minX;
          this.vx = Math.abs(this.vx);
        } else if (this.x > maxX) {
          this.x = maxX;
          this.vx = -Math.abs(this.vx);
        }
        this.facing = this.vx >= 0 ? 1 : -1;
        break;
      }

      case 'bat': {
        this.x += this.vx * dt;
        this.y += Math.sin(this.age * 5.2) * 58 * dt;
        if (this.x < minX) {
          this.x = minX;
          this.vx = Math.abs(this.vx);
        } else if (this.x > maxX) {
          this.x = maxX;
          this.vx = -Math.abs(this.vx);
        }
        this.facing = this.vx >= 0 ? 1 : -1;
        break;
      }

      case 'boulder': {
        this.x += this.vx * dt;
        if (this.x < minX || this.x > maxX) this.vx = -this.vx;
        this.stateTimer -= dt;
        if (this.state === 'idle' && this.stateTimer <= 0) {
          this.state = 'warn';
          this.telegraphTimer = 0.5;
          this.stateTimer = 0.5;
        } else if (this.state === 'warn') {
          this.telegraphTimer = Math.max(0, this.stateTimer);
          if (this.stateTimer <= 0) {
            this.state = 'active';
            this.spiked = true;
            this.stateTimer = 1.45;
          }
        } else if (this.state === 'active' && this.stateTimer <= 0) {
          this.state = 'idle';
          this.spiked = false;
          this.stateTimer = 1.45;
        }
        break;
      }

      case 'peeper': {
        this.x = this.baseX + Math.sin(this.age * 2.1) * 24;
        this.stateTimer -= dt;
        if (this.y > 40 && this.y < 760) {
          if (this.state === 'idle' && this.stateTimer <= 0) {
            this.state = 'warn';
            this.telegraphTimer = 0.55;
            this.stateTimer = 0.55;
          } else if (this.state === 'warn') {
            this.telegraphTimer = Math.max(0, this.stateTimer);
            if (this.stateTimer <= 0) {
              for (const ang of this.nozzleAngles) {
                const spd = 250;
                spawnProjectile(
                  new Projectile(
                    'peeperBolt',
                    this.x + Math.cos(ang) * (this.radius + 6),
                    this.y + Math.sin(ang) * (this.radius + 6),
                    Math.cos(ang) * spd,
                    Math.sin(ang) * spd,
                    8,
                    this.def.eyeColor,
                  ),
                );
              }
              this.state = 'idle';
              this.stateTimer = 1.8;
            }
          }
        }
        break;
      }

      case 'spinyImp': {
        this.x += this.vx * dt;
        this.y += Math.sin(this.age * 6.5) * 45 * dt;
        if (this.x < minX) {
          this.x = minX;
          this.vx = Math.abs(this.vx);
        } else if (this.x > maxX) {
          this.x = maxX;
          this.vx = -Math.abs(this.vx);
        }
        this.facing = this.vx >= 0 ? 1 : -1;
        this.stateTimer -= dt;
        if (this.state === 'idle' && this.stateTimer <= 0) {
          this.state = 'warn';
          this.telegraphTimer = 0.35;
          this.stateTimer = 0.35;
        } else if (this.state === 'warn') {
          this.telegraphTimer = Math.max(0, this.stateTimer);
          if (this.stateTimer <= 0) {
            this.state = 'active';
            this.spiked = true;
            this.stateTimer = 1.05;
          }
        } else if (this.state === 'active' && this.stateTimer <= 0) {
          this.state = 'idle';
          this.spiked = false;
          this.stateTimer = 1.0;
        }
        break;
      }

      case 'dragon': {
        // Stay anchored near tower wall, slight bob
        const anchorX = this.wallSide === -1 ? SHAFT_LEFT + 34 : SHAFT_RIGHT - 34;
        const rearOffset = this.state === 'warn' ? -this.facing * 12 : 0;
        this.x += (anchorX + rearOffset - this.x) * Math.min(1, dt * 8);
        this.y += Math.sin(this.age * 3.2) * 20 * dt;
        this.stateTimer -= dt;
        if (this.y > 50 && this.y < 760) {
          if (this.state === 'idle' && this.stateTimer <= 0) {
            this.state = 'warn';
            this.telegraphTimer = 0.6;
            this.stateTimer = 0.6;
          } else if (this.state === 'warn') {
            this.telegraphTimer = Math.max(0, this.stateTimer);
            if (this.stateTimer <= 0) {
              const count = this.def.specialCount;
              for (let i = 0; i < count; i++) {
                spawnProjectile(
                  new Projectile(
                    'fireball',
                    this.x + this.facing * (this.radius + 6 + i * 24),
                    this.y + (i - (count - 1) / 2) * 14,
                    this.facing * 265,
                    0,
                    10,
                    '#f97316',
                  ),
                );
              }
              this.state = 'idle';
              this.stateTimer = 2.0;
            }
          }
        }
        break;
      }

      case 'boulderdash': {
        this.x += this.vx * dt;
        this.y += Math.sin(this.age * 4.5) * 85 * dt;
        if (this.x < minX + 10) {
          this.x = minX + 10;
          this.vx = Math.abs(this.vx);
        } else if (this.x > maxX - 10) {
          this.x = maxX - 10;
          this.vx = -Math.abs(this.vx);
        }
        this.facing = this.vx >= 0 ? 1 : -1;

        // Follow-the-leader chain for spiked body segments
        let prevX = this.x;
        let prevY = this.y;
        for (const seg of this.segments) {
          seg.y += scrollDeltaPx * scrollFactor;
          const dx = prevX - seg.x;
          const dy = prevY - seg.y;
          const dist = Math.hypot(dx, dy) || 1;
          const spacing = 24;
          if (dist > spacing) {
            seg.x = prevX - (dx / dist) * spacing;
            seg.y = prevY - (dy / dist) * spacing;
          }
          prevX = seg.x;
          prevY = seg.y;
        }
        break;
      }

      case 'fireWisp': {
        this.x = this.baseX + Math.sin(this.age * 2.8) * 42;
        this.stateTimer -= dt;
        if (this.y > 40 && this.y < 760) {
          if (this.state === 'idle' && this.stateTimer <= 0) {
            this.state = 'warn';
            this.telegraphTimer = 0.55;
            this.stateTimer = 0.55;
          } else if (this.state === 'warn') {
            this.telegraphTimer = Math.max(0, this.stateTimer);
            if (this.stateTimer <= 0) {
              const baseAng = Math.atan2(knightY - this.y, knightX - this.x);
              for (const offset of [-0.14, 0.14]) {
                const a = baseAng + offset;
                spawnProjectile(
                  new Projectile('fireball', this.x, this.y, Math.cos(a) * 260, Math.sin(a) * 260, 9, '#fb923c'),
                );
              }
              this.state = 'idle';
              this.stateTimer = 2.0;
            }
          }
        }
        break;
      }

      case 'stoneWizard': {
        this.x = this.baseX + Math.cos(this.age * 1.9) * 34;
        for (const st of this.orbitStones) {
          st.angle += dt * 2.2;
        }
        this.stateTimer -= dt;
        if (this.y > 40 && this.y < 720 && this.stateTimer <= 0) {
          // Drop one orbiting stone downward as a projectile, then regenerate
          const activeStone = this.orbitStones.find((s) => s.active);
          if (activeStone) {
            const sx = this.x + Math.cos(activeStone.angle) * activeStone.dist;
            const sy = this.y + Math.sin(activeStone.angle) * activeStone.dist;
            activeStone.active = false;
            spawnProjectile(new Projectile('wizardStone', sx, sy, (Math.random() - 0.5) * 40, 240, 10, '#94a3b8'));
          } else {
            this.orbitStones.forEach((s) => (s.active = true));
          }
          this.stateTimer = 1.05;
        }
        break;
      }
    }
  }
}
