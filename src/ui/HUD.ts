import { POTION_UPGRADES } from '../data/upgrades';
import { PRINCESSES, SUMMIT_ALTITUDE } from '../data/princesses';
import type { SaveManager } from '../engine/SaveManager';
import type { Knight } from '../entities/Knight';
import type { LavaSystem } from '../systems/LavaSystem';

export interface HudCallbacks {
  onPause: () => void;
  onToggleMute: () => void;
}

export class HUD {
  private root: HTMLElement;
  private cb: HudCallbacks;

  private heartsEl!: HTMLElement;
  private buffsEl!: HTMLElement;
  private altitudeEl!: HTMLElement;
  private comboEl!: HTMLElement;
  private progressBarEl!: HTMLElement;
  private progressLabelEl!: HTMLElement;
  private goldEl!: HTMLElement;
  private muteBtn!: HTMLButtonElement;
  private speedFillEl!: HTMLElement;
  private speedValEl!: HTMLElement;
  private lavaMarkerEl!: HTMLElement;
  private lavaDistEl!: HTMLElement;

  constructor(root: HTMLElement, cb: HudCallbacks) {
    this.root = root;
    this.cb = cb;
    this.mount();
  }

  private mount(): void {
    this.root.innerHTML = `
      <div id="hud-wrap" class="hidden w-full h-full relative pointer-events-none">
        <!-- Top Bar -->
        <div class="flex items-start justify-between px-2.5 pt-2.5 gap-2">
          <!-- Top-Left: Hearts + Active Potions -->
          <div class="flex flex-col gap-1.5 min-w-[108px]">
            <div id="hud-hearts" class="flex flex-wrap gap-1"></div>
            <div id="hud-buffs" class="flex flex-wrap gap-1"></div>
          </div>

          <!-- Top-Center: Altitude + Princess Progress + Combo -->
          <div class="flex flex-col items-center flex-1 max-w-[180px]">
            <div class="flex items-baseline gap-1">
              <span id="hud-altitude" class="font-display text-2xl text-amber-100 text-stroke leading-none">0m</span>
            </div>
            <div class="w-full h-2.5 bg-[#120b1a] rounded-full border-2 border-[#120b1a] overflow-hidden mt-1 shadow">
              <div id="hud-progress-bar" class="h-full bg-gradient-to-r from-pink-500 to-amber-300 transition-all duration-150" style="width: 0%"></div>
            </div>
            <div id="hud-progress-label" class="text-[10px] font-bold text-pink-200 text-stroke-sm mt-0.5 tracking-wide">
              NEXT: PRINCESS #1
            </div>
            <div id="hud-combo" class="hidden mt-1 px-2 py-0.5 rounded-full bg-sky-500 border-2 border-[#140d1c] font-display text-xs text-white shadow">
              COMBO x0
            </div>
          </div>

          <!-- Top-Right: Gold + Audio + Pause -->
          <div class="flex flex-col items-end gap-1.5 min-w-[108px]">
            <div class="flex items-center gap-1 bg-[#1e132b]/90 border-2 border-[#120b1a] rounded-lg px-2 py-0.5 shadow">
              <span class="inline-block w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-[#140d1c]"></span>
              <span id="hud-gold" class="font-display text-sm text-amber-300 text-stroke-sm">0</span>
            </div>
            <div class="flex items-center gap-1 pointer-events-auto">
              <button id="hud-mute-btn" title="Toggle Audio" class="cartoon-btn bg-slate-700 text-amber-100 text-[11px] font-bold px-2 py-1 rounded-md cursor-pointer">
                SFX
              </button>
              <button id="hud-pause-btn" title="Pause (Esc / P)" class="cartoon-btn bg-amber-600 text-white text-[11px] font-bold px-2 py-1 rounded-md cursor-pointer">
                II
              </button>
            </div>
          </div>
        </div>

        <!-- Right-Edge Vertical Speed & Lava Meter -->
        <div class="absolute right-2 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1">
          <div class="text-[9px] font-display text-sky-200 text-stroke-sm">SPD</div>
          <div class="relative w-4 h-52 bg-[#140d1c]/90 rounded-full border-2 border-[#140d1c] overflow-hidden shadow-lg">
            <!-- Quest speed target notch (~75%) -->
            <div class="absolute inset-x-0 top-[25%] h-0.5 bg-amber-300 z-10"></div>
            <div id="hud-speed-fill" class="absolute bottom-0 inset-x-0 bg-gradient-to-t from-sky-500 via-emerald-400 to-amber-300 transition-all duration-75" style="height: 0%"></div>
            <!-- Lava proximity icon climbing from bottom -->
            <div id="hud-lava-marker" class="absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-red-600 to-orange-400 border-t-2 border-yellow-200 transition-all duration-100" style="bottom: 0%"></div>
          </div>
          <div id="hud-speed-val" class="font-display text-[10px] text-amber-200 text-stroke-sm">0</div>
          <div id="hud-lava-dist" class="text-[9px] font-bold text-orange-400 text-stroke-sm">LAVA 40m</div>
        </div>
      </div>
    `;

    this.heartsEl = this.root.querySelector('#hud-hearts')!;
    this.buffsEl = this.root.querySelector('#hud-buffs')!;
    this.altitudeEl = this.root.querySelector('#hud-altitude')!;
    this.comboEl = this.root.querySelector('#hud-combo')!;
    this.progressBarEl = this.root.querySelector('#hud-progress-bar')!;
    this.progressLabelEl = this.root.querySelector('#hud-progress-label')!;
    this.goldEl = this.root.querySelector('#hud-gold')!;
    this.muteBtn = this.root.querySelector('#hud-mute-btn') as HTMLButtonElement;
    this.speedFillEl = this.root.querySelector('#hud-speed-fill')!;
    this.speedValEl = this.root.querySelector('#hud-speed-val')!;
    this.lavaMarkerEl = this.root.querySelector('#hud-lava-marker')!;
    this.lavaDistEl = this.root.querySelector('#hud-lava-dist')!;

    this.root.querySelector('#hud-pause-btn')!.addEventListener('click', () => this.cb.onPause());
    this.muteBtn.addEventListener('click', () => this.cb.onToggleMute());
  }

  public setVisible(visible: boolean): void {
    const wrap = this.root.querySelector('#hud-wrap')!;
    wrap.classList.toggle('hidden', !visible);
  }

  public update(
    knight: Knight,
    altitude: number,
    climbSpeed: number,
    speedRatio: number,
    runGold: number,
    lava: LavaSystem,
    save: SaveManager,
    survivalMode: boolean,
    inBossArena: boolean,
  ): void {
    // 1. Hearts
    let heartsHtml = '';
    for (let i = 0; i < knight.maxHp; i++) {
      const full = i < knight.hp;
      heartsHtml += `
        <span class="inline-flex items-center justify-center w-5 h-5 rounded-full border-2 border-[#140d1c] text-[11px] font-black leading-none shadow ${
          full ? 'bg-gradient-to-b from-rose-400 to-red-600 text-white' : 'bg-slate-800/80 text-slate-600'
        }">♥</span>
      `;
    }
    this.heartsEl.innerHTML = heartsHtml;

    // 2. Active Potion Buff Badges with radial countdown
    if (knight.potionTimer > 0 && knight.activePotions.size > 0) {
      const pct = Math.round((knight.potionTimer / knight.potionMaxDuration) * 100);
      let buffsHtml = '';
      for (const p of POTION_UPGRADES) {
        if (!knight.activePotions.has(p.key)) continue;
        buffsHtml += `
          <div class="relative w-7 h-7 rounded-full border-2 border-[#140d1c] flex items-center justify-center text-[8px] font-black text-white shadow"
               style="background: conic-gradient(${p.color} ${pct}%, #1f162b ${pct}%)">
            <span class="bg-[#140d1c]/75 px-0.5 rounded">${p.shortTag}</span>
          </div>
        `;
      }
      this.buffsEl.innerHTML = buffsHtml;
    } else {
      this.buffsEl.innerHTML = '';
    }

    // 3. Altitude & Next Princess / Summit progress
    this.altitudeEl.textContent = `${Math.floor(altitude)}m`;
    if (inBossArena) {
      this.progressBarEl.style.width = '100%';
      this.progressLabelEl.textContent = 'SUMMIT: DARK OVERLORD';
    } else if (survivalMode) {
      const best = Math.max(100, save.data.bestAltitudeSurvival);
      const pct = Math.min(100, (altitude / best) * 100);
      this.progressBarEl.style.width = `${pct}%`;
      this.progressLabelEl.textContent = `SURVIVAL (BEST ${Math.floor(save.data.bestAltitudeSurvival)}m)`;
    } else {
      const nextPrincess = PRINCESSES.find((p) => !save.data.rescuedPrincesses.includes(p.id));
      if (nextPrincess) {
        const prevAlt = nextPrincess.id > 1 ? PRINCESSES[nextPrincess.id - 2].altitude : 0;
        const pct = Math.max(0, Math.min(100, ((altitude - prevAlt) / Math.max(1, nextPrincess.altitude - prevAlt)) * 100));
        this.progressBarEl.style.width = `${pct}%`;
        this.progressLabelEl.textContent = `PRINCESS #${nextPrincess.id} (${nextPrincess.altitude}m)`;
      } else {
        const pct = Math.max(0, Math.min(100, (altitude / SUMMIT_ALTITUDE) * 100));
        this.progressBarEl.style.width = `${pct}%`;
        this.progressLabelEl.textContent = `SUMMIT BOSS (${SUMMIT_ALTITUDE}m)`;
      }
    }

    // 4. Combo
    if (knight.combo >= 2) {
      this.comboEl.classList.remove('hidden');
      this.comboEl.textContent = `COMBO x${knight.combo}`;
    } else {
      this.comboEl.classList.add('hidden');
    }

    // 5. Gold & Audio button state
    this.goldEl.textContent = `${runGold.toLocaleString()}`;
    this.muteBtn.textContent = save.data.muted ? 'MUTE' : 'SFX';
    this.muteBtn.className = `cartoon-btn ${
      save.data.muted ? 'bg-rose-800 text-rose-200' : 'bg-slate-700 text-amber-100'
    } text-[11px] font-bold px-2 py-1 rounded-md cursor-pointer`;

    // 6. Vertical Speed Meter + Lava Proximity Marker
    const speedPct = Math.max(0, Math.min(100, speedRatio * 100));
    this.speedFillEl.style.height = `${speedPct}%`;
    this.speedValEl.textContent = `${Math.round(climbSpeed / 10)}`;

    const lavaDist = lava.getDistanceMeters(altitude);
    const lavaDanger = Math.max(0, Math.min(92, (1 - lavaDist / 120) * 92));
    this.lavaMarkerEl.style.bottom = `${lavaDanger}%`;
    this.lavaDistEl.textContent = `LAVA ${Math.round(lavaDist)}m`;
    this.lavaDistEl.className = `text-[9px] font-bold text-stroke-sm ${
      lavaDist < 28 ? 'text-red-400 animate-pulse' : 'text-orange-300'
    }`;
  }
}
