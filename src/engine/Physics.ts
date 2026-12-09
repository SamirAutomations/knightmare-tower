export const SHAFT_LEFT = 56;
export const SHAFT_RIGHT = 484;
export const PX_PER_METER = 26;

export interface TowerPhysicsState {
  altitude: number; // meters
  climbSpeed: number; // px/s (tower scrolling downward)
  maxSpeedCap: number; // px/s
  frictionBase: number; // px/s^2
  peakClimbSpeed: number;
  scrollPixels: number;
}

export class Physics {
  public state: TowerPhysicsState;

  constructor() {
    this.state = {
      altitude: 0,
      climbSpeed: 0,
      maxSpeedCap: 820,
      frictionBase: 64,
      peakClimbSpeed: 0,
      scrollPixels: 0,
    };
  }

  public reset(maxSpeedCap: number): void {
    this.state = {
      altitude: 0,
      climbSpeed: 0,
      maxSpeedCap,
      frictionBase: 64,
      peakClimbSpeed: 0,
      scrollPixels: 0,
    };
  }

  /**
   * Advances dual vertical tower physics:
   * - Applies air friction (reduced by Oil, zeroed by Ghost potion)
   * - Applies soft cap easing above maxSpeedCap
   * - Integrates altitude (meters) and scrollPixels
   */
  public updateTower(
    dt: number,
    oilMultiplier: number,
    ghostActive: boolean,
    freezeAltitude: boolean,
  ): number {
    if (freezeAltitude) {
      // Summit arena locks altitude while letting minor visual drift settle
      this.state.climbSpeed = Math.max(0, this.state.climbSpeed * (1 - dt * 3));
      return 0;
    }

    if (!ghostActive) {
      // Slight aerodynamic drag scaling at high speeds
      const speedFactor = 0.72 + (this.state.climbSpeed / Math.max(400, this.state.maxSpeedCap)) * 0.65;
      const decay = this.state.frictionBase * oilMultiplier * speedFactor;
      this.state.climbSpeed = Math.max(30, this.state.climbSpeed - decay * dt);
    }

    // Soft-cap bleed if over maxSpeedCap (allows brief exhilarating spikes)
    if (this.state.climbSpeed > this.state.maxSpeedCap) {
      const excess = this.state.climbSpeed - this.state.maxSpeedCap;
      this.state.climbSpeed -= excess * Math.min(1, dt * 1.8);
    }

    if (this.state.climbSpeed > this.state.peakClimbSpeed) {
      this.state.peakClimbSpeed = this.state.climbSpeed;
    }

    const deltaPx = this.state.climbSpeed * dt;
    this.state.scrollPixels += deltaPx;
    this.state.altitude += deltaPx / PX_PER_METER;
    return deltaPx;
  }

  public injectClimbBoost(
    baseBoost: number,
    extractionMultiplier: number,
    leechActive: boolean,
  ): void {
    const leechMult = leechActive ? 1.75 : 1.0;
    const added = baseBoost * extractionMultiplier * leechMult;
    const hardCap = this.state.maxSpeedCap * 1.18;
    this.state.climbSpeed = Math.min(hardCap, this.state.climbSpeed + added);
  }

  public applyRescuePenalty(rocketTier: number): void {
    // Higher rocket tiers retain far more climb velocity on fall rescue
    const keepRatio = Math.min(0.88, 0.56 + rocketTier * 0.064);
    this.state.climbSpeed = Math.max(150, this.state.climbSpeed * keepRatio);
  }

  public getSpeedRatio(): number {
    return Math.max(0, Math.min(1.15, this.state.climbSpeed / Math.max(1, this.state.maxSpeedCap)));
  }
}
