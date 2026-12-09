export type ProjectileKind = 'fireball' | 'peeperBolt' | 'wizardStone' | 'meteor';

export class Projectile {
  public kind: ProjectileKind;
  public x: number;
  public y: number;
  public vx: number;
  public vy: number;
  public radius: number;
  public color: string;
  public age = 0;
  public alive = true;

  constructor(
    kind: ProjectileKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    color: string,
  ) {
    this.kind = kind;
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.color = color;
  }

  public update(dt: number, scrollDeltaPx: number): void {
    this.age += dt;
    if (this.kind === 'wizardStone') {
      this.vy += 180 * dt;
    }
    this.x += this.vx * dt;
    this.y += this.vy * dt + scrollDeltaPx * 0.45;

    if (this.x < -40 || this.x > 580 || this.y < -80 || this.y > 1040) {
      this.alive = false;
    }
  }
}
