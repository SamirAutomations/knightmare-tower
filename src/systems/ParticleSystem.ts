export interface Particle {
  kind: 'spark' | 'smoke' | 'star' | 'ember' | 'ring' | 'splitHalf' | 'bar';
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  accent?: string;
  alpha: number;
  life: number;
  maxLife: number;
  rotation: number;
  vRot: number;
  side?: -1 | 1;
}

export interface FloatingText {
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export class ParticleSystem {
  public particles: Particle[] = [];
  public texts: FloatingText[] = [];

  public clear(): void {
    this.particles = [];
    this.texts = [];
  }

  public addText(text: string, x: number, y: number, color = '#fde047', scale = 1): void {
    this.texts.push({
      text,
      x,
      y,
      vy: -78,
      color,
      scale,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  public spawnShockwave(x: number, y: number, color: string, maxRadius = 150): void {
    this.particles.push({
      kind: 'ring',
      x,
      y,
      vx: 0,
      vy: 0,
      size: maxRadius,
      color,
      alpha: 0.95,
      life: 0.34,
      maxLife: 0.34,
      rotation: 0,
      vRot: 0,
    });
  }

  public spawnHitSparks(x: number, y: number, color: string, count = 8): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 110 + Math.random() * 240;
      this.particles.push({
        kind: i % 3 === 0 ? 'star' : 'spark',
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 5 + Math.random() * 6,
        color: i % 2 === 0 ? color : '#fef08a',
        alpha: 1,
        life: 0.32 + Math.random() * 0.22,
        maxLife: 0.54,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 14,
      });
    }
  }

  public spawnEnemySplit(x: number, y: number, radius: number, bodyColor: string, accentColor: string): void {
    // Two spinning halves flying apart!
    for (const side of [-1, 1] as const) {
      this.particles.push({
        kind: 'splitHalf',
        x: x + side * 6,
        y,
        vx: side * (140 + Math.random() * 75),
        vy: -175 - Math.random() * 80,
        size: radius,
        color: bodyColor,
        accent: accentColor,
        alpha: 1,
        life: 0.72,
        maxLife: 0.72,
        rotation: 0,
        vRot: side * (6 + Math.random() * 4),
        side,
      });
    }
    this.spawnHitSparks(x, y, accentColor, 10);
  }

  public spawnCageShatter(x: number, y: number): void {
    for (let i = 0; i < 8; i++) {
      const ang = (Math.PI * 2 * i) / 8 + Math.random() * 0.3;
      this.particles.push({
        kind: 'bar',
        x,
        y,
        vx: Math.cos(ang) * (160 + Math.random() * 110),
        vy: Math.sin(ang) * (160 + Math.random() * 110) - 90,
        size: 16,
        color: '#94a3b8',
        alpha: 1,
        life: 0.85,
        maxLife: 0.85,
        rotation: ang,
        vRot: (Math.random() - 0.5) * 14,
      });
    }
    this.spawnHitSparks(x, y, '#f472b6', 18);
    this.spawnShockwave(x, y, '#fde047', 160);
  }

  public spawnRocketSmoke(x: number, y: number): void {
    this.particles.push({
      kind: 'smoke',
      x: x + (Math.random() - 0.5) * 18,
      y: y + 26,
      vx: (Math.random() - 0.5) * 55,
      vy: 140 + Math.random() * 90,
      size: 10 + Math.random() * 10,
      color: Math.random() < 0.4 ? '#fb923c' : '#e2e8f0',
      alpha: 0.85,
      life: 0.45,
      maxLife: 0.45,
      rotation: Math.random() * Math.PI,
      vRot: (Math.random() - 0.5) * 3,
    });
  }

  public spawnEmber(x: number, y: number): void {
    this.particles.push({
      kind: 'ember',
      x,
      y,
      vx: (Math.random() - 0.5) * 40,
      vy: -90 - Math.random() * 120,
      size: 3 + Math.random() * 3.5,
      color: Math.random() < 0.5 ? '#f97316' : '#fde047',
      alpha: 0.9,
      life: 0.9 + Math.random() * 0.6,
      maxLife: 1.5,
      rotation: 0,
      vRot: 0,
    });
  }

  public update(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.kind === 'splitHalf' || p.kind === 'bar') {
        p.vy += 680 * dt;
      } else if (p.kind === 'spark' || p.kind === 'star') {
        p.vy += 260 * dt;
      } else if (p.kind === 'smoke') {
        p.size += 28 * dt;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rotation += p.vRot * dt;
      p.alpha = Math.max(0, p.life / p.maxLife);
    }

    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= 0.94;
    }
  }
}
