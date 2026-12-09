import type { PrincessDef } from '../data/princesses';

export class PrincessCage {
  public def: PrincessDef;
  public x = 270;
  public y = -90;
  public radius = 40;
  public swingAge = 0;
  public rescued = false;
  public rescueFlyTimer = 0;
  public princessX = 270;
  public princessY = -90;
  public alive = true;

  constructor(def: PrincessDef) {
    this.def = def;
    this.x = 170 + ((def.id * 97) % 200);
    this.princessX = this.x;
  }

  public rescue(): void {
    if (this.rescued) return;
    this.rescued = true;
    this.rescueFlyTimer = 2.0;
    this.princessX = this.x;
    this.princessY = this.y;
  }

  public update(dt: number, scrollDeltaPx: number): void {
    this.swingAge += dt;
    if (!this.rescued) {
      this.y += scrollDeltaPx * 0.78;
      this.x += Math.sin(this.swingAge * 2.5) * 28 * dt;
      this.princessX = this.x;
      this.princessY = this.y;
      if (this.y > 1080) {
        this.alive = false;
      }
    } else {
      this.rescueFlyTimer -= dt;
      this.princessY -= 380 * dt;
      this.princessX += Math.sin(this.swingAge * 8) * 65 * dt;
      if (this.rescueFlyTimer <= 0) {
        this.alive = false;
      }
    }
  }
}
