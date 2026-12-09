import { getActiveQuests } from '../data/quests';
import type { SaveManager } from '../engine/SaveManager';

export interface TitleCallbacks {
  onStartStory: () => void;
  onStartSurvival: () => void;
  onOpenShop: () => void;
  onToggleMute: () => void;
  onResetSave: () => void;
}

export class TitleScreen {
  private root: HTMLElement;
  private cb: TitleCallbacks;
  private showControls = false;
  private confirmReset = false;

  constructor(root: HTMLElement, cb: TitleCallbacks) {
    this.root = root;
    this.cb = cb;
  }

  public render(save: SaveManager): void {
    const activeQuests = getActiveQuests(save.data.completedQuests);
    const survivalUnlocked = save.data.storyCompleted;

    this.root.innerHTML = `
      <div class="pointer-events-auto w-full h-full flex flex-col justify-between p-5 bg-gradient-to-b from-[#150c24]/75 via-transparent to-[#140b21]/92">
        <!-- Top Utility Row -->
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-1.5 bg-[#1e132b]/90 border-2 border-[#120b1a] rounded-xl px-3 py-1">
            <span class="inline-block w-3.5 h-3.5 rounded-full bg-amber-400 border-2 border-[#140d1c]"></span>
            <span class="font-display text-base text-amber-300 text-stroke-sm">${save.data.gold.toLocaleString()}g</span>
          </div>
          <div class="flex items-center gap-1.5">
            <button id="title-audio-btn" class="cartoon-btn ${
              save.data.muted ? 'bg-rose-700' : 'bg-slate-700'
            } text-white font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer">
              ${save.data.muted ? 'AUDIO: OFF' : 'AUDIO: ON'}
            </button>
            <button id="title-controls-btn" class="cartoon-btn bg-indigo-600 text-white font-bold text-xs px-3 py-1.5 rounded-lg cursor-pointer">
              CONTROLS
            </button>
          </div>
        </div>

        <!-- Medieval Emblem Logo -->
        <div class="flex flex-col items-center text-center mt-2">
          <div class="inline-block px-3 py-0.5 rounded-full bg-amber-500/20 border-2 border-amber-400/60 text-amber-200 text-[11px] font-extrabold tracking-widest uppercase mb-2">
            RESCUE 10 PRINCESSES • OUTRUN THE LAVA
          </div>
          <h1 class="font-display text-[clamp(2.35rem,9vw,3.15rem)] px-2 leading-[0.95] text-transparent bg-clip-text bg-gradient-to-b from-amber-200 via-amber-400 to-orange-600 drop-shadow-[0_5px_0_#140d1c]">
            KNIGHTMARE
          </h1>
          <h2 class="font-display text-[clamp(1.9rem,7.2vw,2.45rem)] leading-none text-slate-100 text-stroke mt-1 tracking-wider">
            TOWER
          </h2>
          <div class="mt-2.5 flex items-center gap-3 text-xs font-bold text-amber-200/90 text-stroke-sm">
            <span>Princesses: ${save.data.rescuedPrincesses.length}/10</span>
            <span>•</span>
            <span>Best: ${Math.floor(save.data.bestAltitudeStory)}m</span>
          </div>
        </div>

        <!-- Middle Spacer (shows animated idle Knight on Rocket in canvas!) -->
        <div class="flex-1"></div>

        <!-- Active Quests Strip -->
        <div class="cartoon-panel rounded-xl p-2.5 mb-3">
          <div class="text-[10px] font-extrabold uppercase tracking-widest text-amber-300 mb-1">Active Quests</div>
          <div class="flex flex-col gap-1">
            ${
              activeQuests.length > 0
                ? activeQuests
                    .map(
                      (q) => `
                  <div class="flex items-center justify-between text-xs bg-black/25 rounded-lg px-2 py-1 border border-white/5">
                    <span class="text-amber-50 font-semibold truncate pr-2">• ${q.title}</span>
                    <span class="text-amber-300 font-display shrink-0">+${q.reward}g</span>
                  </div>`,
                    )
                    .join('')
                : `<div class="text-xs text-emerald-300 font-bold">All 24 Royal Quests Complete!</div>`
            }
          </div>
        </div>

        <!-- Primary Action Buttons -->
        <div class="flex flex-col gap-2.5">
          <button id="title-play-story" class="cartoon-btn w-full py-3.5 rounded-xl bg-gradient-to-b from-emerald-400 to-emerald-600 text-white font-display text-2xl text-stroke-sm cursor-pointer">
            PLAY STORY MODE
          </button>

          <div class="grid grid-cols-2 gap-2.5">
            <button
              id="title-play-survival"
              ${survivalUnlocked ? '' : 'disabled'}
              title="${survivalUnlocked ? 'Endless vertical tower climb!' : 'Defeat the Dark Overlord in Story Mode to unlock!'}"
              class="cartoon-btn py-2.5 rounded-xl bg-gradient-to-b from-purple-500 to-purple-700 text-white font-display text-base text-stroke-sm cursor-pointer"
            >
              ${survivalUnlocked ? 'SURVIVAL MODE' : '🔒 SURVIVAL'}
            </button>
            <button id="title-shop-btn" class="cartoon-btn py-2.5 rounded-xl bg-gradient-to-b from-amber-400 to-orange-600 text-white font-display text-base text-stroke-sm cursor-pointer">
              UPGRADE SHOP
            </button>
          </div>

          <div class="flex items-center justify-between pt-1">
            <span class="text-[10px] text-purple-200/70 font-semibold">Tip: Press F9 for Sandbox Debug</span>
            <button id="title-reset-btn" class="text-[11px] font-bold text-rose-300/80 hover:text-rose-200 underline cursor-pointer">
              Reset Save
            </button>
          </div>
        </div>

        <!-- Controls Help Modal -->
        ${
          this.showControls
            ? `
          <div class="absolute inset-0 bg-black/75 flex items-center justify-center p-5 z-40">
            <div class="cartoon-panel rounded-2xl p-5 w-full max-w-[400px] text-amber-50">
              <h3 class="font-display text-2xl text-amber-300 text-stroke-sm mb-3">HOW TO PLAY</h3>
              <ul class="space-y-2 text-xs leading-relaxed">
                <li><strong class="text-emerald-300">Launch:</strong> Click or press <kbd class="px-1.5 py-0.5 bg-black/50 rounded">Space</kbd> when the needle hits the green sweet spot!</li>
                <li><strong class="text-sky-300">Steer:</strong> Move your Mouse/Finger horizontally, or use <kbd class="px-1.5 py-0.5 bg-black/50 rounded">A/D</kbd> or <kbd class="px-1.5 py-0.5 bg-black/50 rounded">←/→</kbd>.</li>
                <li><strong class="text-amber-300">Auto-Slash:</strong> Collide with vulnerable monsters to slash, bounce upward, and boost climb speed!</li>
                <li><strong class="text-orange-300">Downward Dash:</strong> Click / Tap / <kbd class="px-1.5 py-0.5 bg-black/50 rounded">Space</kbd> / <kbd class="px-1.5 py-0.5 bg-black/50 rounded">↓</kbd> to dive sword-first for bonus power & bounce.</li>
                <li><strong class="text-rose-300">Watch Telegraphs:</strong> Avoid glowing spikes, stone worm tails, and projectiles — or use Harden Potion!</li>
              </ul>
              <button id="close-controls-btn" class="cartoon-btn mt-4 w-full py-2 rounded-xl bg-amber-500 text-white font-display text-lg text-stroke-sm cursor-pointer">
                GOT IT!
              </button>
            </div>
          </div>`
            : ''
        }

        <!-- Reset Save Confirmation Modal -->
        ${
          this.confirmReset
            ? `
          <div class="absolute inset-0 bg-black/75 flex items-center justify-center p-5 z-40">
            <div class="cartoon-panel rounded-2xl p-5 w-full max-w-[360px] text-center">
              <h3 class="font-display text-2xl text-rose-400 text-stroke-sm mb-2">RESET ALL PROGRESS?</h3>
              <p class="text-xs text-amber-100/90 mb-4">This permanently clears your gold, upgrades, rescued princesses, and quest records.</p>
              <div class="grid grid-cols-2 gap-2.5">
                <button id="cancel-reset-btn" class="cartoon-btn py-2 rounded-xl bg-slate-600 text-white font-display text-base cursor-pointer">CANCEL</button>
                <button id="confirm-reset-btn" class="cartoon-btn py-2 rounded-xl bg-rose-600 text-white font-display text-base cursor-pointer">RESET</button>
              </div>
            </div>
          </div>`
            : ''
        }
      </div>
    `;

    this.root.querySelector('#title-play-story')!.addEventListener('click', () => this.cb.onStartStory());
    const survBtn = this.root.querySelector('#title-play-survival');
    if (survBtn && survivalUnlocked) {
      survBtn.addEventListener('click', () => this.cb.onStartSurvival());
    }
    this.root.querySelector('#title-shop-btn')!.addEventListener('click', () => this.cb.onOpenShop());
    this.root.querySelector('#title-audio-btn')!.addEventListener('click', () => {
      this.cb.onToggleMute();
      this.render(save);
    });
    this.root.querySelector('#title-controls-btn')!.addEventListener('click', () => {
      this.showControls = true;
      this.render(save);
    });
    this.root.querySelector('#title-reset-btn')!.addEventListener('click', () => {
      this.confirmReset = true;
      this.render(save);
    });

    this.root.querySelector('#close-controls-btn')?.addEventListener('click', () => {
      this.showControls = false;
      this.render(save);
    });
    this.root.querySelector('#cancel-reset-btn')?.addEventListener('click', () => {
      this.confirmReset = false;
      this.render(save);
    });
    this.root.querySelector('#confirm-reset-btn')?.addEventListener('click', () => {
      this.confirmReset = false;
      this.cb.onResetSave();
      this.render(save);
    });
  }
}
