import { PX_PER_METER } from '../engine/Physics';
import type { ParticleSystem } from './ParticleSystem';

export class LavaSystem {
  public lavaAltitude = -42; // Starts safely below tower floor 0
  public time = 0;
  private emberAccum = 0;

  public reset(): void {
    this.lavaAltitude = -42;
    this.time = 0;
    this.emberAccum = 0;
  }

  public update(
    dt: number,
    playerAltitude: number,
    survivalMode: boolean,
    inBossArena: boolean,
    particles: ParticleSystem,
  ): void {
    this.time += dt;

    if (inBossArena) {
      // Hold lava dramatically just below the Summit Arena parapet
      const target = playerAltitude - 24;
      this.lavaAltitude += (target - this.lavaAltitude) * Math.min(1, dt * 2.5);
    } else {
      // Steadily escalating chase rate (meters/sec)
      const baseRate = survivalMode ? 9.2 : 6.2;
      const altScale = survivalMode ? playerAltitude * 0.0046 : Math.min(15, playerAltitude * 0.0036);
      // Slight rubber-band so lava stays exciting if player blasts super far ahead
      const gap = playerAltitude - this.lavaAltitude;
      const catchUp = gap > 130 ? (gap - 130) * 0.14 : 0;
      const riseSpeed = baseRate + altScale + catchUp;
      this.lavaAltitude += riseSpeed * dt;
    }

    // Spawn heat embers when lava gets within 55m
    const dist = this.getDistanceMeters(playerAltitude);
    if (dist < 55) {
      const intensity = Math.max(0.2, 1 - dist / 55);
      this.emberAccum += dt * (4 + intensity * 16);
      while (this.emberAccum >= 1) {
        this.emberAccum -= 1;
        particles.spawnEmber(60 + Math.random() * 420, 955);
      }
    }
  }

  public getDistanceMeters(playerAltitude: number): number {
    return Math.max(0, playerAltitude - this.lavaAltitude);
  }

  /**
   * Computes Y coordinate of the lava surface on the 960px viewport.
   * When lavaAltitude === playerAltitude - 20m, lava sits right at bottom (y=960).
   */
  public getLavaSurfaceY(playerAltitude: number): number {
    const metersBelow = playerAltitude - this.lavaAltitude;
    // Knight center is around y=560; 15m below knight ~ bottom of viewport
    return 560 + metersBelow * PX_PER_METER;
  }

  public isKnightBurned(playerAltitude: number, knightY: number): boolean {
    const lavaY = this.getLavaSurfaceY(playerAltitude);
    return knightY + 18 >= lavaY;
  }
}
