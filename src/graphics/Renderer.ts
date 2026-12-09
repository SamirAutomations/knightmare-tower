import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../engine/InputManager';
import type { SaveManager } from '../engine/SaveManager';
import type { Boss } from '../entities/Boss';
import type { Enemy } from '../entities/Enemy';
import type { Knight } from '../entities/Knight';
import type { Pickup } from '../entities/Pickup';
import type { PrincessCage } from '../entities/PrincessCage';
import type { Projectile } from '../entities/Projectile';
import type { LavaSystem } from '../systems/LavaSystem';
import type { ParticleSystem } from '../systems/ParticleSystem';
import { SpritePainter } from './SpritePainter';
import { TowerBackground } from './TowerBackground';

export interface RenderContextData {
  mode: 'title' | 'launch' | 'playing' | 'paused' | 'summary' | 'victory';
  scrollPixels: number;
  altitude: number;
  speedRatio: number;
  inBossArena: boolean;
  launchGaugeValue: number; // 0..1 oscillating
  knight: Knight;
  enemies: Enemy[];
  bosses: Boss[];
  projectiles: Projectile[];
  pickups: Pickup[];
  cages: PrincessCage[];
  particles: ParticleSystem;
  lava: LavaSystem;
  save: SaveManager;
  dt: number;
}

export class Renderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  public background = new TowerBackground();
  public painter = new SpritePainter();

  private shakeMag = 0;
  private flashColor = '#ffffff';
  private flashAlpha = 0;
  private speedLineSeed = 0;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D rendering context');
    this.ctx = ctx;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  public resize(): void {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = LOGICAL_WIDTH * dpr;
    this.canvas.height = LOGICAL_HEIGHT * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public addShake(amount: number): void {
    this.shakeMag = Math.min(24, Math.max(this.shakeMag, amount));
  }

  public addFlash(color: string, alpha: number): void {
    this.flashColor = color;
    this.flashAlpha = Math.max(this.flashAlpha, alpha);
  }

  public render(data: RenderContextData): void {
    const ctx = this.ctx;
    this.speedLineSeed += data.dt * 22;

    // Decay camera shake & screen flash
    const shakeX = this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    const shakeY = this.shakeMag > 0.2 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
    this.shakeMag *= Math.pow(0.02, data.dt);
    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - data.dt * 2.2);
    }

    ctx.save();
    ctx.translate(shakeX, shakeY);

    // 1. Parallax Tower Background
    this.background.draw(ctx, data.scrollPixels, data.altitude, data.inBossArena, data.dt);

    // 2. Princess Cages
    for (const cage of data.cages) {
      this.painter.drawPrincessCage(ctx, cage);
    }

    // 3. Pickups
    for (const item of data.pickups) {
      this.painter.drawPickup(ctx, item);
    }

    // 4. Enemies (Smart Health Bars compare against current Knight damage)
    const knightDmg = data.knight.getDamage(data.save);
    for (const enemy of data.enemies) {
      this.painter.drawEnemy(ctx, enemy, knightDmg);
    }

    // 5. Bosses
    for (const boss of data.bosses) {
      this.painter.drawBoss(ctx, boss);
    }

    // 6. Knight
    const u = data.save.data.upgrades;
    this.painter.drawKnight(ctx, data.knight, u.armor, u.sword, u.boots, u.rocket);

    // 7. Projectiles
    for (const proj of data.projectiles) {
      this.painter.drawProjectile(ctx, proj);
    }

    // 8. Particles & Floating Popups
    this.drawParticles(ctx, data.particles);

    // 9. Rising Lava + Heat Underglow + Bottom Warning Pulse
    if (data.mode !== 'title') {
      this.drawLava(ctx, data.lava, data.altitude);
    }

    // 10. Anime Speed Lines at high climbSpeed
    if ((data.mode === 'playing' || data.mode === 'launch') && data.speedRatio > 0.62) {
      this.drawSpeedLines(ctx, data.speedRatio);
    }

    // 11. Curved Rocket Launch Power Gauge
    if (data.mode === 'launch') {
      this.drawLaunchGauge(ctx, data.knight.x, data.knight.y, data.launchGaugeValue);
    }

    // 12. Full-screen hit/bomb flash
    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = this.flashColor;
      ctx.globalAlpha = this.flashAlpha;
      ctx.fillRect(-30, -30, LOGICAL_WIDTH + 60, LOGICAL_HEIGHT + 60);
      ctx.globalAlpha = 1;
    }

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D, ps: ParticleSystem): void {
    for (const p of ps.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha));
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);

      if (p.kind === 'ring') {
        const progress = 1 - p.life / p.maxLife;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(2, 12 * (1 - progress));
        ctx.beginPath();
        ctx.arc(0, 0, Math.max(8, p.size * progress), 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'splitHalf') {
        // Spinning cut half of defeated enemy!
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#140d1c';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        if (p.side === -1) {
          ctx.arc(0, 0, p.size, Math.PI * 0.5, Math.PI * 1.5);
        } else {
          ctx.arc(0, 0, p.size, -Math.PI * 0.5, Math.PI * 0.5);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (p.kind === 'bar') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#140d1c';
        ctx.lineWidth = 2;
        ctx.fillRect(-3, -p.size, 6, p.size * 2);
        ctx.strokeRect(-3, -p.size, 6, p.size * 2);
      } else if (p.kind === 'star') {
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#140d1c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const r = i % 2 === 0 ? p.size : p.size * 0.4;
          const a = (Math.PI * i) / 4;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Floating combat popups
    for (const t of ps.texts) {
      ctx.save();
      const alpha = Math.min(1, (t.life / t.maxLife) * 1.5);
      ctx.globalAlpha = alpha;
      ctx.font = `900 ${Math.round(20 * t.scale)}px Impact, "Arial Black", sans-serif`;
      ctx.textAlign = 'center';
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = '#140d1c';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }

  private drawLava(ctx: CanvasRenderingContext2D, lava: LavaSystem, altitude: number): void {
    const dist = lava.getDistanceMeters(altitude);
    const lavaY = lava.getLavaSurfaceY(altitude);

    // Orange heat underglow when lava is within 60m
    if (dist < 60) {
      const intensity = Math.max(0, 1 - dist / 60);
      const glowH = 110 + intensity * 190;
      const g = ctx.createLinearGradient(0, LOGICAL_HEIGHT - glowH, 0, LOGICAL_HEIGHT);
      g.addColorStop(0, 'rgba(249, 115, 22, 0)');
      g.addColorStop(1, `rgba(239, 68, 68, ${0.18 + intensity * 0.42})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, LOGICAL_HEIGHT - glowH, LOGICAL_WIDTH, glowH);

      // Pulsing DANGER banner near bottom edge when very close
      if (dist < 26 && lavaY > LOGICAL_HEIGHT - 10) {
        const pulse = 0.55 + Math.sin(lava.time * 14) * 0.45;
        ctx.save();
        ctx.globalAlpha = pulse;
        ctx.font = '900 18px Impact, sans-serif';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#140d1c';
        ctx.lineWidth = 4;
        const msg = `▲ LAVA RISING! (${Math.round(dist)}m) ▲`;
        ctx.strokeText(msg, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT - 22);
        ctx.fillStyle = '#fde047';
        ctx.fillText(msg, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT - 22);
        ctx.restore();
      }
    }

    // Bubbling glowing lava wall when inside viewport
    if (lavaY < LOGICAL_HEIGHT + 30) {
      ctx.save();
      const bodyGrad = ctx.createLinearGradient(0, lavaY, 0, LOGICAL_HEIGHT + 40);
      bodyGrad.addColorStop(0, '#facc15');
      bodyGrad.addColorStop(0.18, '#f97316');
      bodyGrad.addColorStop(0.55, '#dc2626');
      bodyGrad.addColorStop(1, '#7f1d1d');
      ctx.fillStyle = bodyGrad;

      ctx.beginPath();
      ctx.moveTo(0, LOGICAL_HEIGHT + 40);
      ctx.lineTo(0, lavaY);
      for (let x = 0; x <= LOGICAL_WIDTH; x += 24) {
        const wave = Math.sin(x * 0.045 + lava.time * 6) * 9 + Math.cos(x * 0.08 - lava.time * 4) * 5;
        ctx.lineTo(x, lavaY + wave);
      }
      ctx.lineTo(LOGICAL_WIDTH, LOGICAL_HEIGHT + 40);
      ctx.closePath();
      ctx.fill();

      // Bright bubbling crest outline
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.stroke();

      // Lava bubbles
      for (let i = 0; i < 6; i++) {
        const bx = ((i * 93 + lava.time * 18) % (LOGICAL_WIDTH - 80)) + 40;
        const by = lavaY + 18 + ((i * 37) % 40);
        const br = 6 + Math.sin(lava.time * 7 + i * 2) * 3.5;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(bx, by, Math.max(2, br), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawSpeedLines(ctx: CanvasRenderingContext2D, speedRatio: number): void {
    const strength = Math.min(1, (speedRatio - 0.62) / 0.45);
    ctx.save();
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.14 + strength * 0.25})`;
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 14; i++) {
      const side = i % 2 === 0 ? 1 : -1;
      const x = side === 1 ? 60 + ((i * 19) % 52) : LOGICAL_WIDTH - 60 - ((i * 23) % 52);
      const y = ((i * 173 + this.speedLineSeed * 32) % (LOGICAL_HEIGHT + 160)) - 120;
      const len = 70 + strength * 95;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawLaunchGauge(ctx: CanvasRenderingContext2D, kx: number, ky: number, gaugeVal: number): void {
    const cx = kx;
    const cy = ky - 115;
    const radius = 92;
    const startAng = Math.PI * 1.15;
    const endAng = Math.PI * 1.85;
    const span = endAng - startAng;

    ctx.save();
    // Dark backing arc
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#140d1c';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAng, endAng);
    ctx.stroke();

    // Red Low zone
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAng, startAng + span * 0.48);
    ctx.stroke();

    // Yellow Good zone
    ctx.strokeStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAng + span * 0.48, startAng + span * 0.8);
    ctx.stroke();

    // Green/Gold PERFECT sweet spot
    ctx.strokeStyle = '#22c55e';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, startAng + span * 0.8, endAng);
    ctx.stroke();

    // Oscillating needle
    const needleAng = startAng + span * gaugeVal;
    const nx1 = cx + Math.cos(needleAng) * (radius - 20);
    const ny1 = cy + Math.sin(needleAng) * (radius - 20);
    const nx2 = cx + Math.cos(needleAng) * (radius + 20);
    const ny2 = cy + Math.sin(needleAng) * (radius + 20);

    ctx.strokeStyle = '#140d1c';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(nx1, ny1);
    ctx.lineTo(nx2, ny2);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(nx1, ny1);
    ctx.lineTo(nx2, ny2);
    ctx.stroke();

    // Callout prompt
    ctx.font = '900 22px Impact, "Arial Black", sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = '#140d1c';
    ctx.lineWidth = 5;
    const label = 'CLICK OR PRESS SPACE TO LAUNCH!';
    ctx.strokeText(label, LOGICAL_WIDTH / 2, cy - 110);
    ctx.fillStyle = '#fef08a';
    ctx.fillText(label, LOGICAL_WIDTH / 2, cy - 110);

    ctx.font = 'bold 14px "Trebuchet MS", sans-serif';
    ctx.fillStyle = '#86efac';
    ctx.strokeText('AIM FOR THE GREEN SWEET SPOT!', LOGICAL_WIDTH / 2, cy - 86);
    ctx.fillText('AIM FOR THE GREEN SWEET SPOT!', LOGICAL_WIDTH / 2, cy - 86);
    ctx.restore();
  }
}
