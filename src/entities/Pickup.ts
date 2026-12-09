import { SHAFT_LEFT, SHAFT_RIGHT } from '../engine/Physics';

export type PickupKind =
  | 'coin'
  | 'sack_small'
  | 'sack_medium'
  | 'sack_large'
  | 'sack_huge'
  | 'heart'
  | 'doubleHeart'
  | 'bomb1'
  | 'bomb2'
  | 'bomb3'
  | 'potion'
  | 'horn1'
  | 'horn2'
  | 'horn3'
  | 'juicyBeast';

export class Pickup {
  public kind: PickupKind;
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  public value: number;
  public radius: number;
  public age = 0;
  public alive = true;

  constructor(kind: PickupKind, x: number, y: number, value = 10) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.value = value;

    switch (kind) {
      case 'coin':
        this.radius = 12;
        this.vx = (Math.random() - 0.5) * 140;
        this.vy = -160 - Math.random() * 110;
        break;
      case 'sack_small':
        this.radius = 17;
        this.vx = (Math.random() - 0.5) * 70;
        this.vy = -120;
        break;
      case 'sack_medium':
        this.radius = 20;
        this.vx = (Math.random() - 0.5) * 60;
        this.vy = -110;
        break;
      case 'sack_large':
        this.radius = 23;
        this.vx = (Math.random() - 0.5) * 50;
        this.vy = -100;
        break;
      case 'sack_huge':
        this.radius = 27;
        this.vx = (Math.random() - 0.5) * 40;
        this.vy = -90;
        break;
      case 'juicyBeast':
        this.radius = 26;
        this.vx = (Math.random() < 0.5 ? -1 : 1) * 255;
        this.vy = -40;
        break;
      case 'bomb1':
      case 'bomb2':
      case 'bomb3':
      case 'horn1':
      case 'horn2':
      case 'horn3':
        this.radius = 22;
        this.vx = (Math.random() - 0.5) * 45;
        this.vy = -60;
        break;
      default:
        this.radius = 19;
        this.vx = (Math.random() - 0.5) * 65;
        this.vy = -95;
        break;
    }
  }

  public update(dt: number, scrollDeltaPx: number, knightX: number, knightY: number): void {
    this.age += dt;
    const minX = SHAFT_LEFT + this.radius + 4;
    const maxX = SHAFT_RIGHT - this.radius - 4;

    if (this.kind === 'juicyBeast') {
      // Fast zipping rare creature!
      this.x += this.vx * dt;
      this.y += Math.sin(this.age * 9) * 110 * dt + scrollDeltaPx * 0.55;
      if (this.x < minX) {
        this.x = minX;
        this.vx = Math.abs(this.vx);
      } else if (this.x > maxX) {
        this.x = maxX;
        this.vx = -Math.abs(this.vx);
      }
    } else if (this.kind === 'coin') {
      // Gentle magnetic pull toward knight when close
      const dx = knightX - this.x;
      const dy = knightY - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 145 && dist > 1) {
        this.vx += (dx / dist) * 1100 * dt;
        this.vy += (dy / dist) * 1100 * dt;
      } else {
        this.vy += 320 * dt;
      }
      this.x += this.vx * dt;
      this.y += this.vy * dt + scrollDeltaPx * 0.4;
    } else {
      this.vy += 170 * dt;
      this.vy = Math.min(this.vy, 160);
      this.x += this.vx * dt;
      this.y += this.vy * dt + scrollDeltaPx * 0.65;
      if (this.x < minX || this.x > maxX) {
        this.vx = -this.vx;
        this.x = Math.max(minX, Math.min(maxX, this.x));
      }
    }

    if (this.y > 1050) {
      this.alive = false;
    }
  }
}
