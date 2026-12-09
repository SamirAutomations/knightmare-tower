import {
  ACCESSORY_UPGRADES,
  ARMORY_UPGRADES,
  POTION_UPGRADES,
  type AccessoryKey,
  type ArmoryKey,
  type PotionKey,
  type TierUpgradeDef,
} from '../data/upgrades';
import type { SaveManager } from '../engine/SaveManager';
import { SpritePainter } from '../graphics/SpritePainter';

export interface ShopCallbacks {
  onPurchase: () => void;
  onClose: () => void;
  onLaunch: () => void;
}

type ShopTab = 'armory' | 'accessories' | 'potions';

export class ShopModal {
  private root: HTMLElement;
  private cb: ShopCallbacks;
  private activeTab: ShopTab = 'armory';
  private painter = new SpritePainter();
  private previewRaf: number | null = null;
  private previewTime = 0;

  constructor(root: HTMLElement, cb: ShopCallbacks) {
    this.root = root;
    this.cb = cb;
  }

  public stopPreview(): void {
    if (this.previewRaf !== null) {
      cancelAnimationFrame(this.previewRaf);
      this.previewRaf = null;
    }
  }

  public render(save: SaveManager): void {
    this.stopPreview();
    const potionsUnlocked = save.hasUnlock('potions');

    this.root.innerHTML = `
      <div class="pointer-events-auto w-full h-full flex flex-col p-3.5 bg-[#120a1e]/94">
        <!-- Header -->
        <div class="flex items-center justify-between mb-2">
          <div>
            <h2 class="font-display text-2xl text-amber-300 text-stroke-sm leading-none">ROYAL ARMORY</h2>
            <p class="text-[11px] text-purple-200/80 font-semibold">Upgrade your Knight & dominate the tower</p>
          </div>
          <div class="flex items-center gap-1.5 bg-[#241638] border-2 border-[#120b1a] rounded-xl px-3 py-1.5 shadow">
            <span class="inline-block w-4 h-4 rounded-full bg-amber-400 border-2 border-[#140d1c]"></span>
            <span id="shop-gold" class="font-display text-lg text-amber-300 text-stroke-sm">${save.data.gold.toLocaleString()}g</span>
          </div>
        </div>

        <!-- Live Animated Knight Preview Card -->
        <div class="cartoon-panel rounded-xl p-2.5 mb-2.5 flex items-center gap-3">
          <div class="relative w-24 h-24 shrink-0 rounded-lg bg-gradient-to-b from-[#2b1d42] to-[#191029] border-2 border-[#120b1a] overflow-hidden">
            <canvas id="shop-knight-preview" width="192" height="192" class="w-full h-full"></canvas>
          </div>
          <div class="flex-1 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
            <div class="bg-black/30 rounded px-2 py-1">
              <span class="text-rose-300 font-bold">HP:</span> <span class="font-display text-white">${save.getMaxHearts()} ♥</span>
            </div>
            <div class="bg-black/30 rounded px-2 py-1">
              <span class="text-sky-300 font-bold">DMG:</span> <span class="font-display text-white">${save.getSwordDamage()}</span>
            </div>
            <div class="bg-black/30 rounded px-2 py-1">
              <span class="text-amber-300 font-bold">LUCK:</span> <span class="font-display text-white">x${save.getLuckMultiplier().toFixed(2)}</span>
            </div>
            <div class="bg-black/30 rounded px-2 py-1">
              <span class="text-emerald-300 font-bold">MAX SPD:</span> <span class="font-display text-white">${Math.round(save.getMaxClimbSpeed() / 10)}</span>
            </div>
            <div class="col-span-2 text-[10px] text-amber-200/80 font-semibold truncate">
              Gear: ${ARMORY_UPGRADES[0].tierNames[save.data.upgrades.armor]} • ${ARMORY_UPGRADES[1].tierNames[save.data.upgrades.sword]}
            </div>
          </div>
        </div>

        <!-- Tabs -->
        <div class="grid grid-cols-3 gap-1.5 mb-2.5">
          ${(['armory', 'accessories', 'potions'] as ShopTab[])
            .map((tab) => {
              const isAct = this.activeTab === tab;
              const label =
                tab === 'armory'
                  ? 'ARMORY'
                  : tab === 'accessories'
                    ? 'ACCESSORIES'
                    : potionsUnlocked
                      ? 'POTIONS'
                      : '🔒 POTIONS';
              return `
                <button data-tab="${tab}" class="shop-tab-btn cartoon-btn py-2 rounded-lg font-display text-sm cursor-pointer ${
                  isAct
                    ? 'bg-gradient-to-b from-amber-400 to-orange-600 text-white text-stroke-sm'
                    : 'bg-[#2a1d3d] text-purple-200'
                }">
                  ${label}
                </button>`;
            })
            .join('')}
        </div>

        <!-- Upgrade List -->
        <div class="flex-1 overflow-y-auto shop-scroll pr-1 space-y-2">
          ${this.renderTabBody(save, potionsUnlocked)}
        </div>

        <!-- Footer Buttons -->
        <div class="grid grid-cols-2 gap-2.5 pt-2.5 mt-2 border-t border-white/10">
          <button id="shop-back-btn" class="cartoon-btn py-2.5 rounded-xl bg-slate-700 text-white font-display text-lg text-stroke-sm cursor-pointer">
            BACK
          </button>
          <button id="shop-launch-btn" class="cartoon-btn py-2.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-display text-lg text-stroke-sm cursor-pointer">
            LAUNCH!
          </button>
        </div>
      </div>
    `;

    // Bind Tab Switchers
    this.root.querySelectorAll('.shop-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeTab = (btn as HTMLElement).dataset.tab as ShopTab;
        this.render(save);
      });
    });

    // Bind Tier Upgrade Buys
    this.root.querySelectorAll('.buy-tier-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = (btn as HTMLElement).dataset.key as ArmoryKey | AccessoryKey;
        if (save.buyTierUpgrade(key)) {
          this.cb.onPurchase();
          this.render(save);
        }
      });
    });

    // Bind Potion Buys
    this.root.querySelectorAll('.buy-potion-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = (btn as HTMLElement).dataset.key as PotionKey;
        if (save.buyPotion(key)) {
          this.cb.onPurchase();
          this.render(save);
        }
      });
    });

    this.root.querySelector('#shop-back-btn')!.addEventListener('click', () => {
      this.stopPreview();
      this.cb.onClose();
    });

    this.root.querySelector('#shop-launch-btn')!.addEventListener('click', () => {
      this.stopPreview();
      this.cb.onLaunch();
    });

    this.startPreviewLoop(save);
  }

  private renderTabBody(save: SaveManager, potionsUnlocked: boolean): string {
    if (this.activeTab === 'armory') {
      return ARMORY_UPGRADES.map((u) => this.renderTierCard(u, save)).join('');
    }
    if (this.activeTab === 'accessories') {
      return ACCESSORY_UPGRADES.map((u) => this.renderTierCard(u, save)).join('');
    }
    if (!potionsUnlocked) {
      return `
        <div class="cartoon-panel rounded-xl p-6 text-center mt-4">
          <div class="font-display text-2xl text-purple-300 text-stroke-sm mb-2">POTION BREWERY LOCKED</div>
          <p class="text-xs text-purple-100/85 leading-relaxed">
            Rescue <strong class="text-pink-300">Princess #3 (Celeste at 520m)</strong> in Story Mode to unlock Potions!
            Every potion you buy permanently stacks onto every Potion flask you grab in the tower.
          </p>
        </div>
      `;
    }

    return `
      <div class="text-[11px] text-purple-200/90 bg-purple-950/60 border border-purple-400/30 rounded-lg px-2.5 py-1.5 mb-2">
        All owned Potions trigger <strong>simultaneously</strong> for 7 seconds whenever you drink a Potion in the tower!
      </div>
      ${POTION_UPGRADES.map((p) => {
        const owned = save.data.potions[p.key];
        const canAfford = save.data.gold >= p.cost;
        return `
          <div class="cartoon-panel rounded-xl p-2.5 flex items-center justify-between gap-2.5">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-10 h-10 shrink-0 rounded-full border-2 border-[#140d1c] flex items-center justify-center font-display text-xs text-white text-stroke-sm"
                   style="background: radial-gradient(circle at 35% 30%, ${p.accent}, ${p.color})">
                ${p.shortTag}
              </div>
              <div class="min-w-0">
                <div class="font-display text-sm text-amber-100 leading-tight">${p.name}</div>
                <div class="text-[11px] text-purple-200/80 leading-snug">${p.description}</div>
              </div>
            </div>
            <button
              data-key="${p.key}"
              ${owned || !canAfford ? 'disabled' : ''}
              class="buy-potion-btn cartoon-btn shrink-0 px-3 py-2 rounded-lg font-display text-xs cursor-pointer ${
                owned
                  ? 'bg-emerald-700 text-emerald-100'
                  : canAfford
                    ? 'bg-gradient-to-b from-amber-400 to-orange-600 text-white text-stroke-sm'
                    : 'bg-slate-700 text-slate-300'
              }">
              ${owned ? 'OWNED ✓' : `${p.cost.toLocaleString()}g`}
            </button>
          </div>
        `;
      }).join('')}
    `;
  }

  private renderTierCard(u: TierUpgradeDef, save: SaveManager): string {
    const tier = save.data.upgrades[u.key];
    const maxed = tier >= 5;
    const cost = maxed ? 0 : u.costs[tier];
    const canAfford = !maxed && save.data.gold >= cost;

    let pips = '';
    for (let i = 0; i < 6; i++) {
      pips += `<span class="inline-block w-3.5 h-2 rounded-sm border border-[#140d1c] ${
        i <= tier ? 'bg-amber-400' : 'bg-black/40'
      }"></span>`;
    }

    return `
      <div class="cartoon-panel rounded-xl p-2.5 flex items-center justify-between gap-2.5">
        <div class="min-w-0 flex-1">
          <div class="flex items-center gap-2">
            <span class="font-display text-base text-amber-200 leading-none">${u.name}</span>
            <span class="text-[10px] font-bold px-1.5 py-0.5 rounded bg-black/40 text-sky-300">
              ${u.statLabel(u.values[tier])}${!maxed ? ` → ${u.statLabel(u.values[tier + 1])}` : ''}
            </span>
          </div>
          <div class="text-[11px] font-bold text-amber-100/90 mt-0.5">${u.tierNames[tier]}</div>
          <div class="text-[10px] text-purple-200/75 leading-tight">${u.description}</div>
          <div class="flex items-center gap-1 mt-1.5">${pips}</div>
        </div>
        <button
          data-key="${u.key}"
          ${maxed || !canAfford ? 'disabled' : ''}
          class="buy-tier-btn cartoon-btn shrink-0 min-w-[82px] px-2.5 py-2.5 rounded-lg font-display text-sm cursor-pointer ${
            maxed
              ? 'bg-emerald-700 text-emerald-100'
              : canAfford
                ? 'bg-gradient-to-b from-emerald-400 to-emerald-600 text-white text-stroke-sm'
                : 'bg-slate-700 text-slate-300'
          }">
          ${maxed ? 'MAXED' : `${cost.toLocaleString()}g`}
        </button>
      </div>
    `;
  }

  private startPreviewLoop(save: SaveManager): void {
    const canvas = this.root.querySelector('#shop-knight-preview') as HTMLCanvasElement | null;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const tick = () => {
      this.previewTime += 1 / 60;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Subtle glowing pedestal
      ctx.save();
      ctx.fillStyle = 'rgba(250, 204, 21, 0.14)';
      ctx.beginPath();
      ctx.ellipse(96, 154, 48, 12, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.translate(96, 102);
      ctx.scale(1.65, 1.65);
      this.painter.drawKnightSprite(ctx, {
        armorTier: save.data.upgrades.armor,
        swordTier: save.data.upgrades.sword,
        bootsTier: save.data.upgrades.boots,
        rocketTier: save.data.upgrades.rocket,
        onRocket: true,
        dashing: false,
        bisonMode: save.data.potions.bison,
        hardenMode: false,
        ghostMode: false,
        levitateMode: save.data.potions.levitate,
        enchantMode: save.data.potions.enchant,
        slashTimer: 0,
        slashDir: 1,
        animTime: this.previewTime,
      });
      ctx.restore();

      this.previewRaf = requestAnimationFrame(tick);
    };
    this.previewRaf = requestAnimationFrame(tick);
  }
}
