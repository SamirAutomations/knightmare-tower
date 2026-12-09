import { getFloorForAltitude } from '../data/princesses';
import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../engine/InputManager';
import { SHAFT_LEFT, SHAFT_RIGHT } from '../engine/Physics';

interface BiomePalette {
  name: string;
  bgTop: string;
  bgBot: string;
  brickFill: string;
  brickAlt: string;
  wallMain: string;
  wallTrim: string;
  windowGlow: string;
  torchGlow: string;
  chainColor: string;
}

const BIOMES: BiomePalette[] = [
  // Floors 1-3: Warm Torchlit Dungeon
  {
    name: 'Torchlit Dungeon',
    bgTop: '#241826',
    bgBot: '#33202e',
    brickFill: '#3b2838',
    brickAlt: '#31202e',
    wallMain: '#52384b',
    wallTrim: '#2a1a27',
    windowGlow: '#583b66',
    torchGlow: 'rgba(251, 146, 60, 0.32)',
    chainColor: '#47364d',
  },
  // Floors 4-6: Mossy Emerald Battlements
  {
    name: 'Emerald Battlements',
    bgTop: '#162825',
    bgBot: '#1f3a32',
    brickFill: '#24453a',
    brickAlt: '#1e3930',
    wallMain: '#335c4b',
    wallTrim: '#14261f',
    windowGlow: '#38bdf8',
    torchGlow: 'rgba(74, 222, 128, 0.28)',
    chainColor: '#2d4a41',
  },
  // Floors 7-9: Volcanic Obsidian Spire
  {
    name: 'Volcanic Obsidian Spire',
    bgTop: '#221015',
    bgBot: '#3a1414',
    brickFill: '#3b1c20',
    brickAlt: '#2e1519',
    wallMain: '#4d2329',
    wallTrim: '#1c0a0d',
    windowGlow: '#f97316',
    torchGlow: 'rgba(239, 68, 68, 0.36)',
    chainColor: '#4a252a',
  },
  // Floor 10 / Summit: Storm-Lit Purple Sky Keep
  {
    name: 'Storm-Lit Sky Keep',
    bgTop: '#171130',
    bgBot: '#2d1b54',
    brickFill: '#312059',
    brickAlt: '#271947',
    wallMain: '#4c357d',
    wallTrim: '#150d29',
    windowGlow: '#c084fc',
    torchGlow: 'rgba(192, 132, 252, 0.34)',
    chainColor: '#3f2e69',
  },
];

export class TowerBackground {
  public time = 0;

  public getBiome(altitude: number): BiomePalette {
    const floor = getFloorForAltitude(altitude);
    if (floor <= 3) return BIOMES[0];
    if (floor <= 6) return BIOMES[1];
    if (floor <= 9) return BIOMES[2];
    return BIOMES[3];
  }

  public draw(
    ctx: CanvasRenderingContext2D,
    scrollPixels: number,
    altitude: number,
    inBossArena: boolean,
    dt: number,
  ): void {
    this.time += dt;
    const biome = this.getBiome(altitude);

    // 1. Interior shaft gradient
    const grad = ctx.createLinearGradient(0, 0, 0, LOGICAL_HEIGHT);
    grad.addColorStop(0, biome.bgTop);
    grad.addColorStop(1, biome.bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // 2. Parallax far background stonework (0.35x scroll)
    const farScroll = (scrollPixels * 0.35) % 96;
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(10, 6, 16, 0.45)';
    for (let row = -1; row < 12; row++) {
      const y = row * 96 + farScroll;
      const offset = row % 2 === 0 ? 0 : 48;
      for (let col = -1; col < 7; col++) {
        const x = SHAFT_LEFT + col * 96 + offset;
        ctx.fillStyle = (row + col) % 2 === 0 ? biome.brickFill : biome.brickAlt;
        ctx.fillRect(x, y, 94, 94);
        ctx.strokeRect(x, y, 94, 94);
      }
    }

    // 3. Arched arrow slits / windows (0.45x scroll)
    const winScroll = (scrollPixels * 0.45) % 320;
    for (let i = -1; i < 4; i++) {
      const wy = i * 320 + winScroll + 80;
      for (const wx of [165, 375]) {
        ctx.save();
        ctx.fillStyle = '#120b1a';
        ctx.beginPath();
        ctx.arc(wx, wy, 24, Math.PI, 0);
        ctx.lineTo(wx + 24, wy + 52);
        ctx.lineTo(wx - 24, wy + 52);
        ctx.closePath();
        ctx.fill();

        // Inner window glow
        ctx.fillStyle = biome.windowGlow;
        ctx.globalAlpha = 0.55 + Math.sin(this.time * 2 + i) * 0.1;
        ctx.beginPath();
        ctx.arc(wx, wy + 2, 16, Math.PI, 0);
        ctx.lineTo(wx + 16, wy + 44);
        ctx.lineTo(wx - 16, wy + 44);
        ctx.closePath();
        ctx.fill();

        // Cross mullion
        ctx.globalAlpha = 1;
        ctx.strokeStyle = '#120b1a';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(wx, wy - 18);
        ctx.lineTo(wx, wy + 46);
        ctx.moveTo(wx - 18, wy + 18);
        ctx.lineTo(wx + 18, wy + 18);
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Parallax dangling chains (0.6x scroll)
    const chainScroll = (scrollPixels * 0.6) % 36;
    ctx.strokeStyle = biome.chainColor;
    ctx.lineWidth = 4;
    for (const cx of [104, 436]) {
      for (let y = -36 + chainScroll; y < LOGICAL_HEIGHT + 36; y += 36) {
        ctx.beginPath();
        ctx.ellipse(cx, y, 5, 11, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // 5. Flickering wall torches (0.85x scroll)
    const torchScroll = (scrollPixels * 0.85) % 260;
    for (let i = -1; i < 5; i++) {
      const ty = i * 260 + torchScroll;
      for (const tx of [SHAFT_LEFT + 18, SHAFT_RIGHT - 18]) {
        const flicker = Math.sin(this.time * 15 + i * 2.3 + tx) * 3;
        // Ambient light halo
        const halo = ctx.createRadialGradient(tx, ty - 14, 4, tx, ty - 14, 68 + flicker * 2);
        halo.addColorStop(0, biome.torchGlow);
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(tx, ty - 14, 72, 0, Math.PI * 2);
        ctx.fill();

        // Sconce bracket
        ctx.fillStyle = '#1e1628';
        ctx.strokeStyle = '#0f0914';
        ctx.lineWidth = 2.5;
        ctx.fillRect(tx - 5, ty - 6, 10, 22);
        ctx.strokeRect(tx - 5, ty - 6, 10, 22);

        // Animated flame
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.moveTo(tx - 9, ty - 6);
        ctx.quadraticCurveTo(tx - 6, ty - 26 - flicker, tx, ty - 30 - flicker);
        ctx.quadraticCurveTo(tx + 6, ty - 24 - flicker, tx + 9, ty - 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(tx, ty - 12, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Launch floor plinth at base of tower (visible near altitude 0)
    if (altitude < 20) {
      const floorY = 850 + scrollPixels * 0.85;
      if (floorY < LOGICAL_HEIGHT + 120) {
        ctx.fillStyle = '#47364f';
        ctx.strokeStyle = '#120b1a';
        ctx.lineWidth = 3;
        ctx.fillRect(SHAFT_LEFT, floorY, SHAFT_RIGHT - SHAFT_LEFT, 160);
        ctx.strokeRect(SHAFT_LEFT, floorY, SHAFT_RIGHT - SHAFT_LEFT, 160);

        // Launch pad platform
        ctx.fillStyle = '#78716c';
        ctx.fillRect(195, floorY - 12, 150, 18);
        ctx.strokeRect(195, floorY - 12, 150, 18);
      }
    }

    // 7. Summit Boss Arena parapet floor
    if (inBossArena) {
      ctx.fillStyle = '#3b215e';
      ctx.strokeStyle = '#120b1a';
      ctx.lineWidth = 3;
      ctx.fillRect(SHAFT_LEFT, 888, SHAFT_RIGHT - SHAFT_LEFT, 80);
      ctx.strokeRect(SHAFT_LEFT, 888, SHAFT_RIGHT - SHAFT_LEFT, 80);
      // Glowing rune line across arena floor
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(SHAFT_LEFT + 12, 896);
      ctx.lineTo(SHAFT_RIGHT - 12, 896);
      ctx.stroke();
    }

    // 8. Thick stone foreground side walls (1.0x scroll)
    const wallScroll = scrollPixels % 64;
    ctx.fillStyle = biome.wallMain;
    ctx.fillRect(0, 0, SHAFT_LEFT, LOGICAL_HEIGHT);
    ctx.fillRect(SHAFT_RIGHT, 0, LOGICAL_WIDTH - SHAFT_RIGHT, LOGICAL_HEIGHT);

    // Side wall stone blocks + bevels
    ctx.strokeStyle = '#120b1a';
    ctx.lineWidth = 3;
    for (let y = -64 + wallScroll; y < LOGICAL_HEIGHT + 64; y += 64) {
      // Left wall stones
      ctx.fillStyle = biome.wallMain;
      ctx.fillRect(-4, y, SHAFT_LEFT + 4, 64);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(0, y + 3, SHAFT_LEFT - 10, 8);
      ctx.strokeRect(-4, y, SHAFT_LEFT + 4, 64);

      // Right wall stones
      ctx.fillStyle = biome.wallMain;
      ctx.fillRect(SHAFT_RIGHT, y, LOGICAL_WIDTH - SHAFT_RIGHT + 4, 64);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(SHAFT_RIGHT + 10, y + 3, LOGICAL_WIDTH - SHAFT_RIGHT, 8);
      ctx.strokeRect(SHAFT_RIGHT, y, LOGICAL_WIDTH - SHAFT_RIGHT + 4, 64);
    }

    // Inner shaft heavy border shadow
    ctx.fillStyle = 'rgba(12, 7, 18, 0.35)';
    ctx.fillRect(SHAFT_LEFT, 0, 12, LOGICAL_HEIGHT);
    ctx.fillRect(SHAFT_RIGHT - 12, 0, 12, LOGICAL_HEIGHT);
  }
}
