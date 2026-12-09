import type { Boss } from '../entities/Boss';
import type { Enemy } from '../entities/Enemy';
import type { Knight } from '../entities/Knight';
import type { Pickup } from '../entities/Pickup';
import type { PrincessCage } from '../entities/PrincessCage';
import type { Projectile } from '../entities/Projectile';

const OUTLINE = '#140d1c';

const ARMOR_PALETTES = [
  { main: '#9ca3af', hi: '#d1d5db', plume: '#ef4444', cape: '#b91c1c', trim: '#78716c' }, // 0 Rusty Tin
  { main: '#cbd5e1', hi: '#f1f5f9', plume: '#38bdf8', cape: '#1d4ed8', trim: '#64748b' }, // 1 Iron Plate
  { main: '#e2e8f0', hi: '#ffffff', plume: '#22c55e', cape: '#15803d', trim: '#38bdf8' }, // 2 Steel Knight
  { main: '#facc15', hi: '#fef08a', plume: '#f97316', cape: '#dc2626', trim: '#fef08a' }, // 3 Golden Paladin
  { main: '#991b1b', hi: '#f87171', plume: '#facc15', cape: '#1f2937', trim: '#f59e0b' }, // 4 Crimson Dark Knight
  { main: '#581c87', hi: '#c084fc', plume: '#38bdf8', cape: '#be123c', trim: '#fde047' }, // 5 Mythic Dragonplate
];

const SWORD_PALETTES = [
  { blade: '#cbd5e1', edge: '#f8fafc', hilt: '#92400e', len: 30, width: 7 },
  { blade: '#bae6fd', edge: '#ffffff', hilt: '#f59e0b', len: 35, width: 8 },
  { blade: '#86efac', edge: '#ffffff', hilt: '#eab308', len: 40, width: 9 },
  { blade: '#fde047', edge: '#fffbeb', hilt: '#ef4444', len: 45, width: 11 },
  { blade: '#fb7185', edge: '#ffe4e6', hilt: '#1e1b4b', len: 49, width: 12 },
  { blade: '#c084fc', edge: '#fef08a', hilt: '#facc15', len: 55, width: 14 },
];

export interface KnightGearVisuals {
  armorTier: number;
  swordTier: number;
  bootsTier: number;
  rocketTier: number;
  onRocket: boolean;
  dashing: boolean;
  bisonMode: boolean;
  hardenMode: boolean;
  ghostMode: boolean;
  levitateMode: boolean;
  enchantMode: boolean;
  slashTimer: number;
  slashDir: number;
  animTime: number;
}

export class SpritePainter {
  public drawKnight(
    ctx: CanvasRenderingContext2D,
    knight: Knight,
    armorTier: number,
    swordTier: number,
    bootsTier: number,
    rocketTier: number,
  ): void {
    // Draw slash crescent arcs first
    for (const s of knight.slashes) {
      const p = s.life / s.maxLife;
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.globalAlpha = Math.min(1, p * 1.4);
      ctx.strokeStyle = s.color;
      ctx.lineWidth = (s.isDash ? 20 : 14) * p;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.72, -1.15, 1.15);
      ctx.stroke();

      ctx.strokeStyle = s.accent;
      ctx.lineWidth = (s.isDash ? 9 : 6) * p;
      ctx.beginPath();
      ctx.arc(0, 0, s.radius * 0.72, -0.95, 0.95);
      ctx.stroke();
      ctx.restore();
    }

    // Afterimages
    for (const img of knight.afterimages) {
      ctx.save();
      ctx.globalAlpha = img.alpha * 0.45;
      ctx.fillStyle = img.tint;
      ctx.beginPath();
      ctx.arc(img.x, img.y, 19, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Invulnerability blink
    if (knight.invulnTimer > 0 && Math.floor(knight.invulnTimer * 18) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(knight.x, knight.y);
    ctx.rotate(knight.tilt);
    ctx.scale(knight.scaleX, knight.scaleY);

    if (knight.hasPotion('ghost')) {
      ctx.globalAlpha = 0.68;
    }

    this.drawKnightSprite(ctx, {
      armorTier,
      swordTier,
      bootsTier,
      rocketTier,
      onRocket: knight.onRocket || knight.rescuing,
      dashing: knight.dashing,
      bisonMode: knight.hasPotion('bison'),
      hardenMode: knight.hasPotion('harden'),
      ghostMode: knight.hasPotion('ghost'),
      levitateMode: knight.hasPotion('levitate'),
      enchantMode: knight.hasPotion('enchant'),
      slashTimer: knight.slashTimer,
      slashDir: knight.slashDir,
      animTime: knight.animTime,
    });

    // Radial potion countdown ring around knight
    if (knight.potionTimer > 0) {
      const ratio = knight.potionTimer / knight.potionMaxDuration;
      ctx.strokeStyle = knight.hasPotion('bison') ? '#ef4444' : '#e879f9';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
      ctx.stroke();
    }

    ctx.restore();
  }

  public drawKnightSprite(ctx: CanvasRenderingContext2D, g: KnightGearVisuals): void {
    const pal = ARMOR_PALETTES[Math.min(5, g.armorTier)];
    const sw = SWORD_PALETTES[Math.min(5, g.swordTier)];
    const bob = Math.sin(g.animTime * 8) * 2.5;

    ctx.lineWidth = 2.8;
    ctx.strokeStyle = OUTLINE;
    ctx.lineJoin = 'round';

    // Levitate wings behind knight
    if (g.levitateMode) {
      const flap = Math.sin(g.animTime * 18) * 0.25;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 16, -2);
        ctx.rotate(side * (-0.3 + flap));
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(side * 34, -22, side * 38, -2);
        ctx.quadraticCurveTo(side * 24, 14, 0, 10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Rocket strapped behind/under knight
    if (g.onRocket) {
      this.drawRocket(ctx, g.rocketTier, g.animTime);
    }

    // Flowing Cape
    ctx.fillStyle = g.bisonMode ? '#dc2626' : pal.cape;
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(12, -4);
    ctx.quadraticCurveTo(18 + Math.sin(g.animTime * 14) * 5, 22, 12, 30);
    ctx.lineTo(-12, 30);
    ctx.quadraticCurveTo(-18 + Math.sin(g.animTime * 14) * 5, 22, -12, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Boots (visual evolution by bootsTier)
    const bootColor = g.bootsTier >= 4 ? '#facc15' : g.bootsTier >= 2 ? '#38bdf8' : '#78350f';
    for (const side of [-1, 1]) {
      ctx.fillStyle = bootColor;
      ctx.beginPath();
      ctx.roundRect(side * 9 - 6, 14, 12, 13, 4);
      ctx.fill();
      ctx.stroke();
      // Winged sabatons at tier >= 2
      if (g.bootsTier >= 2) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(side * 15, 17);
        ctx.lineTo(side * 23, 12);
        ctx.lineTo(side * 16, 23);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    // Torso Armor Plate
    ctx.fillStyle = g.hardenMode ? '#e2e8f0' : g.bisonMode ? '#991b1b' : pal.main;
    ctx.beginPath();
    ctx.roundRect(-15, -7 + bob * 0.4, 30, 25, 8);
    ctx.fill();
    ctx.stroke();

    // Cel highlight & chest emblem
    ctx.fillStyle = g.hardenMode ? '#ffffff' : pal.hi;
    ctx.fillRect(-10, -4 + bob * 0.4, 9, 14);
    if (g.armorTier >= 3) {
      ctx.fillStyle = pal.trim;
      ctx.beginPath();
      ctx.moveTo(0, -3 + bob * 0.4);
      ctx.lineTo(6, 5 + bob * 0.4);
      ctx.lineTo(0, 12 + bob * 0.4);
      ctx.lineTo(-6, 5 + bob * 0.4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Shoulder pauldrons (bigger at higher armor tiers)
    const pauldronR = 6 + Math.min(4, g.armorTier);
    for (const side of [-1, 1]) {
      ctx.fillStyle = g.hardenMode ? '#cbd5e1' : pal.main;
      ctx.beginPath();
      ctx.arc(side * 16, 1 + bob * 0.3, pauldronR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Sword (raised or swinging or pointing straight down during Dash)
    ctx.save();
    if (g.dashing) {
      ctx.translate(0, 14);
      ctx.rotate(Math.PI);
    } else if (g.slashTimer > 0) {
      ctx.translate(g.slashDir * 14, -4);
      ctx.rotate(g.slashDir * 1.45);
    } else {
      ctx.translate(16, -2 + bob * 0.3);
      ctx.rotate(0.45 + Math.sin(g.animTime * 9) * 0.08);
    }
    // Blade
    ctx.fillStyle = g.enchantMode ? '#c084fc' : sw.blade;
    ctx.beginPath();
    ctx.moveTo(-sw.width / 2, 0);
    ctx.lineTo(-sw.width / 2, -sw.len + 10);
    ctx.lineTo(0, -sw.len);
    ctx.lineTo(sw.width / 2, -sw.len + 10);
    ctx.lineTo(sw.width / 2, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Blade shine
    ctx.fillStyle = g.enchantMode ? '#fde047' : sw.edge;
    ctx.fillRect(-sw.width * 0.16, -sw.len + 10, sw.width * 0.32, sw.len - 13);

    // Crossguard & hilt
    ctx.fillStyle = sw.hilt;
    ctx.fillRect(-10, -2, 20, 6);
    ctx.strokeRect(-10, -2, 20, 6);
    ctx.fillRect(-3, 4, 6, 9);
    ctx.strokeRect(-3, 4, 6, 9);
    ctx.restore();

    // Helmet OR Berserk Bison Luchador Mask!
    ctx.save();
    ctx.translate(0, -17 + bob * 0.5);
    if (g.bisonMode) {
      // Masked Raging Luchador Bison!
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Gold luchador trim
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.moveTo(0, -16);
      ctx.lineTo(6, -3);
      ctx.lineTo(-6, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Curved bull horns
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#fef3c7';
        ctx.beginPath();
        ctx.moveTo(side * 12, -8);
        ctx.quadraticCurveTo(side * 28, -14, side * 24, -27);
        ctx.quadraticCurveTo(side * 17, -18, side * 9, -13);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Glowing fierce eyes
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(-10, -3, 7, 5);
      ctx.fillRect(3, -3, 7, 5);
    } else {
      // Plume (grows grander per armor tier)
      ctx.fillStyle = pal.plume;
      ctx.beginPath();
      ctx.moveTo(-4, -14);
      ctx.quadraticCurveTo(0, -28 - g.armorTier * 2, 16 + g.armorTier * 2, -20);
      ctx.quadraticCurveTo(10, -10, 4, -13);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Helmet dome
      ctx.fillStyle = g.hardenMode ? '#f1f5f9' : pal.main;
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Specular highlight
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 0.45;
      ctx.beginPath();
      ctx.arc(-5, -6, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;

      // Horns on tier 4-5 armor
      if (g.armorTier >= 4) {
        for (const side of [-1, 1]) {
          ctx.fillStyle = g.armorTier === 5 ? '#fde047' : '#cbd5e1';
          ctx.beginPath();
          ctx.moveTo(side * 12, -6);
          ctx.lineTo(side * 22, -18);
          ctx.lineTo(side * 14, 1);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }

      // Visor slit & heroic eyes
      ctx.fillStyle = '#140d1c';
      ctx.beginPath();
      ctx.roundRect(-11, -4, 22, 9, 3);
      ctx.fill();
      ctx.fillStyle = g.enchantMode ? '#e879f9' : '#38bdf8';
      ctx.fillRect(-7, -2, 4, 4);
      ctx.fillRect(3, -2, 4, 4);
    }
    ctx.restore();

    // Harden metallic shield halo
    if (g.hardenMode) {
      ctx.strokeStyle = '#f8fafc';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(0, 0, 32, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private drawRocket(ctx: CanvasRenderingContext2D, tier: number, animTime: number): void {
    const bodyColors = ['#b45309', '#64748b', '#eab308', '#dc2626', '#be123c', '#7e22ce'];
    const stripeColors = ['#fef3c7', '#38bdf8', '#ef4444', '#facc15', '#38bdf8', '#fde047'];
    const body = bodyColors[Math.min(5, tier)];
    const stripe = stripeColors[Math.min(5, tier)];
    const finSpread = 16 + tier * 2.5;
    const flameLen = 22 + tier * 5 + Math.sin(animTime * 40) * 8;

    ctx.save();
    ctx.translate(0, 12);

    // Thruster flames (twin/triple at high tiers!)
    const nozzles = tier >= 5 ? [-12, 0, 12] : tier >= 2 ? [-9, 9] : [0];
    for (const nx of nozzles) {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.moveTo(nx - 7, 22);
      ctx.lineTo(nx, 22 + flameLen);
      ctx.lineTo(nx + 7, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.moveTo(nx - 3.5, 22);
      ctx.lineTo(nx, 22 + flameLen * 0.6);
      ctx.lineTo(nx + 3.5, 22);
      ctx.closePath();
      ctx.fill();
    }

    // Side fins
    for (const side of [-1, 1]) {
      ctx.fillStyle = stripe;
      ctx.beginPath();
      ctx.moveTo(side * 12, 4);
      ctx.lineTo(side * (12 + finSpread * 0.65), 24);
      ctx.lineTo(side * 11, 22);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Rocket fuselage
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.roundRect(-14, -18, 28, 42, 10);
    ctx.fill();
    ctx.stroke();

    // Nose cone & stripe
    ctx.fillStyle = stripe;
    ctx.fillRect(-13, 4, 26, 7);
    ctx.strokeRect(-13, 4, 26, 7);
    ctx.restore();
  }

  public drawEnemy(ctx: CanvasRenderingContext2D, enemy: Enemy, knightDamage: number): void {
    const shake = enemy.telegraphTimer > 0 ? (Math.random() - 0.5) * 6 : 0;
    const scaleX = 1 + enemy.squash * 0.45;
    const scaleY = 1 - enemy.squash * 0.35;

    ctx.save();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = OUTLINE;
    ctx.lineJoin = 'round';

    // Draw Boulderdash trailing spiked segments first
    if (enemy.def.archetype === 'boulderdash') {
      for (let i = enemy.segments.length - 1; i >= 0; i--) {
        const seg = enemy.segments[i];
        ctx.save();
        ctx.translate(seg.x, seg.y);
        this.drawSpikeRing(ctx, seg.radius, 7, 9, '#ef4444');
        ctx.fillStyle = '#52525b';
        ctx.beginPath();
        ctx.arc(0, 0, seg.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Draw Stone Wizard orbiting stones
    if (enemy.def.archetype === 'stoneWizard') {
      for (const st of enemy.orbitStones) {
        if (!st.active) continue;
        const sx = enemy.x + Math.cos(st.angle) * st.dist;
        const sy = enemy.y + Math.sin(st.angle) * st.dist;
        ctx.fillStyle = '#94a3b8';
        ctx.beginPath();
        ctx.arc(sx, sy, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.translate(enemy.x + shake, enemy.y);
    ctx.scale(scaleX, scaleY);

    const flash = enemy.hitFlash > 0;
    const bodyCol = flash ? '#ffffff' : enemy.def.bodyColor;
    const accentCol = flash ? '#ffffff' : enemy.def.accentColor;

    // Telegraph warning halo
    if (enemy.telegraphTimer > 0) {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3.5;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius + 9 + Math.sin(enemy.age * 35) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Spikes if active
    if (enemy.spiked) {
      this.drawSpikeRing(ctx, enemy.radius, Math.max(8, enemy.def.specialCount), 12, '#f87171');
    }

    switch (enemy.def.archetype) {
      case 'goblin': {
        // Pointy goblin ears
        for (const side of [-1, 1]) {
          ctx.fillStyle = bodyCol;
          ctx.beginPath();
          ctx.moveTo(side * 14, -4);
          ctx.lineTo(side * 29, -12);
          ctx.lineTo(side * 16, 6);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        // Round cheeky goblin body
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Belly patch
        ctx.fillStyle = accentCol;
        ctx.beginPath();
        ctx.arc(0, 7, enemy.radius * 0.52, 0, Math.PI * 2);
        ctx.fill();
        this.drawCartoonEyes(ctx, enemy.def.eyeColor, enemy.facing * 3, -4, 5.5, true);
        // Toothy grin
        ctx.fillStyle = '#140d1c';
        ctx.beginPath();
        ctx.arc(enemy.facing * 2, 7, 7, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-3 + enemy.facing * 2, 7, 3, 3);
        ctx.fillRect(2 + enemy.facing * 2, 7, 3, 3);
        break;
      }

      case 'bat': {
        // Flapping cartoon bat wings
        const flap = Math.sin(enemy.age * 20) * 10;
        for (const side of [-1, 1]) {
          ctx.fillStyle = bodyCol;
          ctx.beginPath();
          ctx.moveTo(side * 10, -2);
          ctx.quadraticCurveTo(side * 34, -22 + flap, side * 38, 2 + flap * 0.6);
          ctx.quadraticCurveTo(side * 24, 10, side * 12, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 0.86, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Bat ears
        for (const side of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo(side * 6, -12);
          ctx.lineTo(side * 13, -24);
          ctx.lineTo(side * 14, -8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        this.drawCartoonEyes(ctx, enemy.def.eyeColor, 0, -2, 4.5, true);
        break;
      }

      case 'boulder': {
        // Faceted rock polygon
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        const sides = 8;
        for (let i = 0; i < sides; i++) {
          const a = (Math.PI * 2 * i) / sides + 0.2;
          const r = enemy.radius * (i % 2 === 0 ? 1.04 : 0.92);
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Rock highlight crack
        ctx.fillStyle = accentCol;
        ctx.globalAlpha = 0.35;
        ctx.beginPath();
        ctx.arc(-6, -7, enemy.radius * 0.36, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        this.drawCartoonEyes(ctx, enemy.spiked ? '#ef4444' : enemy.def.eyeColor, 0, -2, 5.5, true);
        break;
      }

      case 'peeper': {
        // Directional nozzles
        for (const ang of enemy.nozzleAngles) {
          ctx.save();
          ctx.rotate(ang);
          ctx.fillStyle = '#334155';
          ctx.fillRect(enemy.radius - 6, -7, 16, 14);
          ctx.strokeRect(enemy.radius - 6, -7, 16, 14);
          ctx.restore();
        }
        // Eyeball body
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Giant sclera & iris
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 0.62, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = enemy.def.eyeColor;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 0.34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#140d1c';
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius * 0.16, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'spinyImp': {
        // Imp wings & horns
        const flap = Math.sin(enemy.age * 24) * 7;
        for (const side of [-1, 1]) {
          ctx.fillStyle = accentCol;
          ctx.beginPath();
          ctx.moveTo(side * 12, 0);
          ctx.lineTo(side * 32, -16 + flap);
          ctx.lineTo(side * 24, 12);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        for (const side of [-1, 1]) {
          ctx.fillStyle = '#fef3c7';
          ctx.beginPath();
          ctx.moveTo(side * 7, -14);
          ctx.lineTo(side * 15, -28);
          ctx.lineTo(side * 14, -10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
        this.drawCartoonEyes(ctx, enemy.def.eyeColor, enemy.facing * 2, -2, 5, true);
        break;
      }

      case 'dragon': {
        // Wall-hugging dragon head + wing
        ctx.save();
        ctx.scale(enemy.facing, 1);
        ctx.fillStyle = accentCol;
        ctx.beginPath();
        ctx.moveTo(-10, -4);
        ctx.lineTo(-34, -26 + Math.sin(enemy.age * 12) * 6);
        ctx.lineTo(-22, 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.roundRect(-22, -20, 44, 38, 12);
        ctx.fill();
        ctx.stroke();

        // Snout & nostrils
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.roundRect(8, -10, 22, 22, 6);
        ctx.fill();
        ctx.stroke();

        // Dragon horns
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.moveTo(-8, -18);
        ctx.lineTo(-20, -34);
        ctx.lineTo(2, -18);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Fierce eye
        ctx.fillStyle = enemy.def.eyeColor;
        ctx.beginPath();
        ctx.arc(6, -8, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        break;
      }

      case 'boulderdash': {
        // Vulnerable stone worm head with glowing weak-spot crest
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = accentCol;
        ctx.beginPath();
        ctx.arc(0, -8, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        this.drawCartoonEyes(ctx, enemy.def.eyeColor, enemy.facing * 4, 0, 5.5, true);
        break;
      }

      case 'fireWisp': {
        // Flickering flame spirit
        const f = Math.sin(enemy.age * 20) * 5;
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(0, -enemy.radius - 14 - f);
        ctx.quadraticCurveTo(enemy.radius + 8, -4, enemy.radius * 0.7, enemy.radius * 0.8);
        ctx.quadraticCurveTo(0, enemy.radius + 6, -enemy.radius * 0.7, enemy.radius * 0.8);
        ctx.quadraticCurveTo(-enemy.radius - 8, -4, 0, -enemy.radius - 14 - f);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = accentCol;
        ctx.beginPath();
        ctx.arc(0, 2, enemy.radius * 0.55, 0, Math.PI * 2);
        ctx.fill();
        this.drawCartoonEyes(ctx, '#140d1c', 0, 0, 4.5, false);
        break;
      }

      case 'stoneWizard': {
        // Floating robe + tall wizard hat
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.arc(0, 4, enemy.radius * 0.85, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Pointy wizard hat
        ctx.fillStyle = bodyCol;
        ctx.beginPath();
        ctx.moveTo(-24, -6);
        ctx.lineTo(0, -38);
        ctx.lineTo(24, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Hat band
        ctx.fillStyle = accentCol;
        ctx.fillRect(-16, -12, 32, 6);
        ctx.strokeRect(-16, -12, 32, 6);
        this.drawCartoonEyes(ctx, enemy.def.eyeColor, 0, 4, 4.5, true);
        break;
      }
    }

    ctx.restore();

    // SMART HEALTH BAR: ONLY show when enemy.hp > knightDamage!
    if (enemy.hp > knightDamage) {
      this.drawHealthBar(ctx, enemy.x, enemy.y - enemy.radius - 14, 42, 7, enemy.hp / enemy.maxHp, '#ef4444');
    }
  }

  public drawBoss(ctx: CanvasRenderingContext2D, boss: Boss): void {
    const shake = boss.telegraphTimer > 0 ? (Math.random() - 0.5) * 7 : 0;
    const sx = 1 + boss.squash * 0.3;
    const sy = 1 - boss.squash * 0.24;

    ctx.save();
    ctx.translate(boss.x + shake, boss.y);
    ctx.scale(sx, sy);
    ctx.lineWidth = 3.2;
    ctx.strokeStyle = OUTLINE;
    ctx.lineJoin = 'round';

    const flash = boss.hitFlash > 0;

    if (boss.telegraphTimer > 0) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, boss.radius + 12 + Math.sin(boss.age * 35) * 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3.2;
    }

    if (boss.spiked) {
      this.drawSpikeRing(ctx, boss.radius, 12, 16, '#ef4444');
    }

    if (boss.kind === 'tryoshka') {
      // Ornate armored Russian nesting-doll monster
      ctx.fillStyle = flash ? '#ffffff' : boss.splitTier === 0 ? '#dc2626' : boss.splitTier === 1 ? '#f59e0b' : '#ec4899';
      ctx.beginPath();
      ctx.ellipse(0, 6, boss.radius * 0.9, boss.radius, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Gold ornate sash
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-boss.radius * 0.72, 2, boss.radius * 1.44, 12);
      ctx.strokeRect(-boss.radius * 0.72, 2, boss.radius * 1.44, 12);
      // Face oval
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(0, -boss.radius * 0.35, boss.radius * 0.42, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      this.drawCartoonEyes(ctx, '#dc2626', 0, -boss.radius * 0.38, 5, true);
    } else if (boss.kind === 'ribbles') {
      // Crowned armored frog-knight
      ctx.fillStyle = flash ? '#ffffff' : '#16a34a';
      ctx.beginPath();
      ctx.ellipse(0, 4, boss.radius, boss.radius * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Belly
      ctx.fillStyle = '#bef264';
      ctx.beginPath();
      ctx.ellipse(0, 12, boss.radius * 0.65, boss.radius * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
      // Armored spiky crown on top (dangerous when topArmored)
      if (boss.topArmored) {
        ctx.fillStyle = '#f87171';
        for (const ox of [-18, 0, 18]) {
          ctx.beginPath();
          ctx.moveTo(ox - 8, -boss.radius * 0.65);
          ctx.lineTo(ox, -boss.radius - 14);
          ctx.lineTo(ox + 8, -boss.radius * 0.65);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      }
      this.drawCartoonEyes(ctx, '#facc15', 0, -8, 7, true);
    } else if (boss.kind === 'critters') {
      // Hyper-fast spiky furball critter
      ctx.fillStyle = flash ? '#ffffff' : '#9333ea';
      ctx.beginPath();
      ctx.arc(0, 0, boss.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      this.drawCartoonEyes(ctx, '#4ade80', 0, -4, 6, true);
      // Fang grin
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(-10, 6);
      ctx.lineTo(-6, 15);
      ctx.lineTo(-2, 6);
      ctx.moveTo(2, 6);
      ctx.lineTo(6, 15);
      ctx.lineTo(10, 6);
      ctx.fill();
      ctx.stroke();
    } else {
      // === THE DARK OVERLORD (Summit Final Boss) ===
      const auraCol = boss.phase === 3 ? '#f43f5e' : boss.phase === 2 ? '#f97316' : '#a855f7';
      ctx.save();
      ctx.globalAlpha = 0.25 + Math.sin(boss.age * 8) * 0.1;
      ctx.fillStyle = auraCol;
      ctx.beginPath();
      ctx.arc(0, 0, boss.radius + 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Demon cape wings
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#3b0764';
        ctx.beginPath();
        ctx.moveTo(side * 24, -10);
        ctx.lineTo(side * 82, -32 + Math.sin(boss.age * 8) * 10);
        ctx.lineTo(side * 66, 36);
        ctx.lineTo(side * 20, 22);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Armored Overlord body
      ctx.fillStyle = flash ? '#ffffff' : '#1e1b4b';
      ctx.beginPath();
      ctx.arc(0, 0, boss.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Giant crimson curved horns
      for (const side of [-1, 1]) {
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.moveTo(side * 24, -32);
        ctx.quadraticCurveTo(side * 64, -52, side * 52, -84);
        ctx.quadraticCurveTo(side * 36, -56, side * 12, -46);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Golden dark crown
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.moveTo(-24, -40);
      ctx.lineTo(-16, -64);
      ctx.lineTo(0, -48);
      ctx.lineTo(16, -64);
      ctx.lineTo(24, -40);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing overlord eyes & jaw
      this.drawCartoonEyes(ctx, boss.phase === 3 ? '#fef08a' : '#ef4444', 0, -6, 10, true);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.roundRect(-24, 16, 48, 14, 5);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();

    // Boss HP Bar
    const barW = boss.kind === 'overlord' ? 120 : 66;
    this.drawHealthBar(ctx, boss.x, boss.y - boss.radius - 20, barW, 10, boss.hp / boss.maxHp, '#facc15');
  }

  public drawPrincessCage(ctx: CanvasRenderingContext2D, cage: PrincessCage): void {
    ctx.save();
    ctx.lineWidth = 2.8;
    ctx.strokeStyle = OUTLINE;

    // Draw hanging chain if not rescued
    if (!cage.rescued) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(cage.x, 0);
      ctx.lineTo(cage.x, cage.y - 42);
      ctx.stroke();
      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 2.8;
    }

    // Draw Princess inside (or flying free!)
    ctx.save();
    ctx.translate(cage.princessX, cage.princessY);
    // Dress
    ctx.fillStyle = cage.def.dressColor;
    ctx.beginPath();
    ctx.moveTo(-14, 24);
    ctx.lineTo(-8, -2);
    ctx.lineTo(8, -2);
    ctx.lineTo(14, 24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Hair back
    ctx.fillStyle = cage.def.hairColor;
    ctx.beginPath();
    ctx.arc(0, -12, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Face
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(0, -10, 9.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Eyes
    ctx.fillStyle = '#140d1c';
    ctx.beginPath();
    ctx.arc(-3.5, -11, 1.8, 0, Math.PI * 2);
    ctx.arc(3.5, -11, 1.8, 0, Math.PI * 2);
    ctx.fill();
    // Crown
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-8, -19);
    ctx.lineTo(-6, -28);
    ctx.lineTo(0, -22);
    ctx.lineTo(6, -28);
    ctx.lineTo(8, -19);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Draw iron cage bars around princess if not yet rescued
    if (!cage.rescued) {
      ctx.save();
      ctx.translate(cage.x, cage.y);
      // Glowing callout ring so player never misses her!
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 3;
      ctx.globalAlpha = 0.6 + Math.sin(cage.swingAge * 8) * 0.25;
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.strokeStyle = OUTLINE;
      ctx.lineWidth = 3;
      ctx.fillStyle = '#475569';
      // Top & bottom plates
      ctx.fillRect(-32, -38, 64, 9);
      ctx.strokeRect(-32, -38, 64, 9);
      ctx.fillRect(-32, 28, 64, 9);
      ctx.strokeRect(-32, 28, 64, 9);
      // Bars
      for (const bx of [-24, -8, 8, 24]) {
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(bx - 2.5, -29, 5, 57);
        ctx.strokeRect(bx - 2.5, -29, 5, 57);
      }
      // Label
      ctx.font = 'bold 12px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fbcfe8';
      ctx.strokeText(`PRINCESS #${cage.def.id}`, 0, -45);
      ctx.fillText(`PRINCESS #${cage.def.id}`, 0, -45);
      ctx.restore();
    }

    ctx.restore();
  }

  public drawPickup(ctx: CanvasRenderingContext2D, item: Pickup): void {
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = OUTLINE;

    const pulse = 1 + Math.sin(item.age * 8) * 0.06;
    ctx.scale(pulse, pulse);

    if (item.kind === 'coin') {
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(0, 0, item.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(-3, -3, item.radius * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind.startsWith('sack_')) {
      const col = item.kind === 'sack_huge' ? '#f59e0b' : item.kind === 'sack_large' ? '#d97706' : '#b45309';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 4, item.radius * 0.9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Tied neck
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-8, -item.radius * 0.7, 16, 6);
      ctx.strokeRect(-8, -item.radius * 0.7, 16, 6);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 14px Impact, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('$', 0, 9);
    } else if (item.kind === 'heart' || item.kind === 'doubleHeart') {
      this.drawHeart(ctx, item.kind === 'doubleHeart' ? -7 : 0, 0, 14, '#f43f5e');
      if (item.kind === 'doubleHeart') {
        this.drawHeart(ctx, 8, -3, 14, '#fb7185');
      }
    } else if (item.kind === 'potion') {
      // Glowing corked potion flask
      ctx.fillStyle = '#c084fc';
      ctx.beginPath();
      ctx.arc(0, 5, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-5, -14, 10, 9);
      ctx.strokeRect(-5, -14, 10, 9);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(-6, -18, 12, 5);
      ctx.strokeRect(-6, -18, 12, 5);
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(-4, 2, 4, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'bomb1' || item.kind === 'bomb2' || item.kind === 'bomb3') {
      const col = item.kind === 'bomb3' ? '#7e22ce' : item.kind === 'bomb2' ? '#b91c1c' : '#1e293b';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(0, 3, 17, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Fuse spark
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.quadraticCurveTo(8, -24, 13, -19);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(13, -19, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'horn1' || item.kind === 'horn2' || item.kind === 'horn3') {
      const col = item.kind === 'horn3' ? '#f43f5e' : item.kind === 'horn2' ? '#38bdf8' : '#facc15';
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(-16, 10);
      ctx.quadraticCurveTo(0, 14, 18, -12);
      ctx.lineTo(10, -18);
      ctx.quadraticCurveTo(-4, 2, -18, 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (item.kind === 'juicyBeast') {
      // Rainbow chubby winged treasure beast!
      const hue = (item.age * 180) % 360;
      ctx.fillStyle = `hsl(${hue}, 85%, 60%)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Little wings
      const flap = Math.sin(item.age * 28) * 8;
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.ellipse(-18, -10 + flap, 10, 6, -0.4, 0, Math.PI * 2);
      ctx.ellipse(18, -10 + flap, 10, 6, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      this.drawCartoonEyes(ctx, '#140d1c', 0, -2, 4.5, false);
    }

    ctx.restore();
  }

  public drawProjectile(ctx: CanvasRenderingContext2D, p: Projectile): void {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = OUTLINE;

    if (p.kind === 'wizardStone') {
      ctx.rotate(p.age * 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);
      ctx.strokeRect(-p.radius, -p.radius, p.radius * 2, p.radius * 2);
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#fef9c3';
      ctx.beginPath();
      ctx.arc(-2, -2, p.radius * 0.45, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawSpikeRing(ctx: CanvasRenderingContext2D, r: number, count: number, spikeLen: number, color: string): void {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count;
      const a1 = a - 0.16;
      const a2 = a + 0.16;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a1) * (r - 2), Math.sin(a1) * (r - 2));
      ctx.lineTo(Math.cos(a) * (r + spikeLen), Math.sin(a) * (r + spikeLen));
      ctx.lineTo(Math.cos(a2) * (r - 2), Math.sin(a2) * (r - 2));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  private drawCartoonEyes(
    ctx: CanvasRenderingContext2D,
    irisColor: string,
    ox: number,
    oy: number,
    r: number,
    angry: boolean,
  ): void {
    for (const side of [-1, 1]) {
      const ex = ox + side * (r * 1.45);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex, oy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = irisColor;
      ctx.beginPath();
      ctx.arc(ex, oy, r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      if (angry) {
        ctx.beginPath();
        ctx.moveTo(ex - side * r, oy - r * 0.5);
        ctx.lineTo(ex + side * r, oy - r * 1.2);
        ctx.stroke();
      }
    }
  }

  private drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string): void {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, size * 0.75);
    ctx.bezierCurveTo(-size * 1.2, size * 0.1, -size * 1.1, -size * 0.9, 0, -size * 0.3);
    ctx.bezierCurveTo(size * 1.1, -size * 0.9, size * 1.2, size * 0.1, 0, size * 0.75);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  private drawHealthBar(
    ctx: CanvasRenderingContext2D,
    cx: number,
    y: number,
    w: number,
    h: number,
    ratio: number,
    color: string,
  ): void {
    const clamped = Math.max(0, Math.min(1, ratio));
    ctx.save();
    ctx.fillStyle = '#140d1c';
    ctx.fillRect(cx - w / 2 - 2, y - 2, w + 4, h + 4);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(cx - w / 2, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(cx - w / 2, y, w * clamped, h);
    ctx.restore();
  }
}
