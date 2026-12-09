import { getActiveQuests, type QuestDef, type RunStats } from '../data/quests';
import type { SaveManager } from '../engine/SaveManager';

export interface SummaryCallbacks {
  onOpenShop: () => void;
  onLaunchAgain: () => void;
  onReturnTitle: () => void;
  onResume?: () => void;
}

export class SummaryModal {
  private root: HTMLElement;
  private cb: SummaryCallbacks;
  private tallyTimer: number | null = null;

  constructor(root: HTMLElement, cb: SummaryCallbacks) {
    this.root = root;
    this.cb = cb;
  }

  public clear(): void {
    if (this.tallyTimer !== null) {
      window.clearInterval(this.tallyTimer);
      this.tallyTimer = null;
    }
    this.root.innerHTML = '';
  }

  public renderPause(save: SaveManager): void {
    this.clear();
    const activeQuests = getActiveQuests(save.data.completedQuests);
    this.root.innerHTML = `
      <div class="pointer-events-auto w-full h-full flex items-center justify-center p-5 bg-black/70">
        <div class="cartoon-panel rounded-2xl p-5 w-full max-w-[380px] text-center">
          <h2 class="font-display text-3xl text-amber-300 text-stroke-sm mb-3">PAUSED</h2>
          <div class="text-left bg-black/30 rounded-xl p-3 mb-4 border border-white/10">
            <div class="text-[10px] font-extrabold uppercase tracking-widest text-amber-300 mb-1.5">Active Quests</div>
            ${activeQuests
              .map(
                (q) => `
                <div class="flex justify-between text-xs py-0.5 text-amber-50">
                  <span class="truncate pr-2">• ${q.title}</span>
                  <span class="font-display text-amber-300 shrink-0">+${q.reward}g</span>
                </div>`,
              )
              .join('')}
          </div>
          <div class="flex flex-col gap-2.5">
            <button id="pause-resume-btn" class="cartoon-btn py-2.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-display text-xl text-stroke-sm cursor-pointer">
              RESUME
            </button>
            <button id="pause-restart-btn" class="cartoon-btn py-2 rounded-xl bg-amber-600 text-white font-display text-base text-stroke-sm cursor-pointer">
              RESTART RUN
            </button>
            <button id="pause-title-btn" class="cartoon-btn py-2 rounded-xl bg-slate-700 text-white font-display text-base text-stroke-sm cursor-pointer">
              TITLE SCREEN
            </button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#pause-resume-btn')!.addEventListener('click', () => this.cb.onResume?.());
    this.root.querySelector('#pause-restart-btn')!.addEventListener('click', () => this.cb.onLaunchAgain());
    this.root.querySelector('#pause-title-btn')!.addEventListener('click', () => this.cb.onReturnTitle());
  }

  public renderSummary(
    run: RunStats,
    newlyCompletedQuests: QuestDef[],
    save: SaveManager,
    reason: 'lava' | 'hearts' | 'victory',
    survivalMode: boolean,
  ): void {
    this.clear();
    const questBonus = newlyCompletedQuests.reduce((s, q) => s + q.reward, 0);
    const totalEarned = run.goldCollected + questBonus;
    const nextQuests = getActiveQuests(save.data.completedQuests);

    const headline =
      reason === 'victory'
        ? 'VICTORY! OVERLORD SLAIN!'
        : reason === 'lava'
          ? 'SWALLOWED BY LAVA!'
          : 'DEFEATED IN BATTLE!';
    const headColor = reason === 'victory' ? 'text-amber-300' : 'text-rose-400';

    this.root.innerHTML = `
      <div class="pointer-events-auto w-full h-full flex items-center justify-center p-4 bg-[#0f0819]/88">
        <div class="cartoon-panel rounded-2xl p-4 w-full max-w-[430px] flex flex-col gap-3">
          <div class="text-center">
            <div class="text-[11px] font-extrabold tracking-widest uppercase text-purple-300">
              ${survivalMode ? 'SURVIVAL RUN COMPLETE' : 'STORY RUN COMPLETE'}
            </div>
            <h2 class="font-display text-3xl ${headColor} text-stroke-sm leading-tight mt-0.5">${headline}</h2>
            ${
              reason === 'victory'
                ? `<div class="mt-1 inline-block px-3 py-0.5 rounded-full bg-purple-600/80 border border-amber-300 text-xs font-bold text-amber-200">SURVIVAL MODE UNLOCKED!</div>`
                : ''
            }
          </div>

          <!-- Animated Tally Box -->
          <div class="bg-black/35 rounded-xl p-3 border border-white/10 space-y-1.5 text-sm">
            <div class="flex justify-between">
              <span class="text-purple-200 font-semibold">Altitude Reached</span>
              <span id="sum-alt" class="font-display text-white">0m</span>
            </div>
            <div class="flex justify-between">
              <span class="text-purple-200 font-semibold">Monsters Slain</span>
              <span id="sum-kills" class="font-display text-white">0</span>
            </div>
            <div class="flex justify-between">
              <span class="text-purple-200 font-semibold">Gold Collected</span>
              <span id="sum-gold" class="font-display text-amber-300">+0g</span>
            </div>
            <div class="flex justify-between">
              <span class="text-purple-200 font-semibold">Quest Bonuses</span>
              <span id="sum-qbonus" class="font-display text-emerald-300">+0g</span>
            </div>
            <div class="border-t border-white/15 pt-1.5 flex justify-between text-base">
              <span class="text-amber-200 font-bold">Total Treasury</span>
              <span id="sum-total" class="font-display text-amber-300 text-lg">${save.data.gold.toLocaleString()}g</span>
            </div>
          </div>

          <!-- Completed Quests This Run -->
          ${
            newlyCompletedQuests.length > 0
              ? `
            <div class="bg-emerald-950/60 border border-emerald-400/40 rounded-xl p-2.5">
              <div class="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 mb-1">Quests Completed!</div>
              ${newlyCompletedQuests
                .map(
                  (q) => `
                  <div class="flex justify-between text-xs text-emerald-100 font-bold">
                    <span>✓ ${q.title}</span>
                    <span class="text-amber-300">+${q.reward}g</span>
                  </div>`,
                )
                .join('')}
            </div>`
              : ''
          }

          <!-- Next Active Quests -->
          <div class="bg-black/25 rounded-xl p-2.5 border border-white/5">
            <div class="text-[10px] font-extrabold uppercase tracking-wider text-amber-300 mb-1">Current Quests</div>
            ${
              nextQuests.length > 0
                ? nextQuests
                    .map(
                      (q) => `
                      <div class="flex justify-between text-[11px] text-amber-50/90">
                        <span class="truncate pr-2">• ${q.title}</span>
                        <span class="font-display text-amber-300 shrink-0">+${q.reward}g</span>
                      </div>`,
                    )
                    .join('')
                : `<div class="text-xs text-emerald-300 font-bold">All Quests Completed!</div>`
            }
          </div>

          <!-- Action Buttons -->
          <div class="flex flex-col gap-2 pt-1">
            <div class="grid grid-cols-2 gap-2.5">
              <button id="summary-shop-btn" class="cartoon-btn py-3 rounded-xl bg-gradient-to-b from-amber-400 to-orange-600 text-white font-display text-lg text-stroke-sm cursor-pointer">
                UPGRADE SHOP
              </button>
              <button id="summary-launch-btn" class="cartoon-btn py-3 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-display text-lg text-stroke-sm cursor-pointer">
                LAUNCH AGAIN
              </button>
            </div>
            <button id="summary-title-btn" class="cartoon-btn py-2 rounded-xl bg-slate-700 text-purple-100 font-display text-sm cursor-pointer">
              TITLE SCREEN
            </button>
          </div>
        </div>
      </div>
    `;

    this.root.querySelector('#summary-shop-btn')!.addEventListener('click', () => this.cb.onOpenShop());
    this.root.querySelector('#summary-launch-btn')!.addEventListener('click', () => this.cb.onLaunchAgain());
    this.root.querySelector('#summary-title-btn')!.addEventListener('click', () => this.cb.onReturnTitle());

    // Animate numeric tally smoothly over 650ms
    const altEl = this.root.querySelector('#sum-alt')!;
    const killsEl = this.root.querySelector('#sum-kills')!;
    const goldEl = this.root.querySelector('#sum-gold')!;
    const qBonusEl = this.root.querySelector('#sum-qbonus')!;
    const totalEl = this.root.querySelector('#sum-total')!;

    const targetAlt = Math.floor(run.altitude);
    const startBank = Math.max(0, save.data.gold - totalEarned);
    let step = 0;
    const totalSteps = 22;

    this.tallyTimer = window.setInterval(() => {
      step++;
      const t = Math.min(1, step / totalSteps);
      const ease = 1 - Math.pow(1 - t, 3);
      altEl.textContent = `${Math.round(targetAlt * ease)}m`;
      killsEl.textContent = `${Math.round(run.killsTotal * ease)}`;
      goldEl.textContent = `+${Math.round(run.goldCollected * ease).toLocaleString()}g`;
      qBonusEl.textContent = `+${Math.round(questBonus * ease).toLocaleString()}g`;
      totalEl.textContent = `${Math.round(startBank + totalEarned * ease).toLocaleString()}g`;

      if (step >= totalSteps && this.tallyTimer !== null) {
        window.clearInterval(this.tallyTimer);
        this.tallyTimer = null;
      }
    }, 28);
  }
}
