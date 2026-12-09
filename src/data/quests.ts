import type { SaveData } from '../engine/SaveManager';

export interface RunStats {
  altitude: number;
  maxClimbSpeed: number;
  killsTotal: number;
  killsByArchetype: Record<string, number>;
  maxCombo: number;
  maxDashKills: number;
  bombsUsed: number;
  potionsDrunk: number;
  juicyBeastsCaught: number;
  princessesRescuedThisRun: number[];
  tryoshkaDefeated: boolean;
  ribblesDefeated: boolean;
  crittersDefeated: boolean;
  bossDefeated: boolean;
  goldCollected: number;
  perfectLaunch: boolean;
}

export interface QuestDef {
  id: string;
  title: string;
  reward: number;
  evaluate: (run: RunStats, save: SaveData) => boolean;
}

export function createEmptyRunStats(): RunStats {
  return {
    altitude: 0,
    maxClimbSpeed: 0,
    killsTotal: 0,
    killsByArchetype: {},
    maxCombo: 0,
    maxDashKills: 0,
    bombsUsed: 0,
    potionsDrunk: 0,
    juicyBeastsCaught: 0,
    princessesRescuedThisRun: [],
    tryoshkaDefeated: false,
    ribblesDefeated: false,
    crittersDefeated: false,
    bossDefeated: false,
    goldCollected: 0,
    perfectLaunch: false,
  };
}

export const QUESTS: QuestDef[] = [
  {
    id: 'q_slay_10_goblins',
    title: 'Slay 10 Goblins in a single run',
    reward: 120,
    evaluate: (run) => (run.killsByArchetype['goblin'] ?? 0) >= 10,
  },
  {
    id: 'q_perfect_launch',
    title: 'Hit a PERFECT Rocket Launch',
    reward: 150,
    evaluate: (run) => run.perfectLaunch,
  },
  {
    id: 'q_save_p1',
    title: 'Rescue Princess #1 (Aurelia)',
    reward: 200,
    evaluate: (_run, save) => save.rescuedPrincesses.includes(1),
  },
  {
    id: 'q_combo_8',
    title: 'Reach an 8x Slash Combo',
    reward: 220,
    evaluate: (run) => run.maxCombo >= 8,
  },
  {
    id: 'q_reach_300m',
    title: 'Climb past 300m altitude',
    reward: 260,
    evaluate: (run) => run.altitude >= 300,
  },
  {
    id: 'q_dash_3',
    title: 'Slash 3 monsters in a single Dash',
    reward: 320,
    evaluate: (run) => run.maxDashKills >= 3,
  },
  {
    id: 'q_save_p2',
    title: 'Rescue Princess #2 (Beatrice)',
    reward: 350,
    evaluate: (_run, save) => save.rescuedPrincesses.includes(2),
  },
  {
    id: 'q_speed_750',
    title: 'Exceed 75 Speed on the Speed Meter',
    reward: 400,
    evaluate: (run) => run.maxClimbSpeed >= 750,
  },
  {
    id: 'q_save_p3',
    title: 'Rescue Princess #3 (Celeste)',
    reward: 480,
    evaluate: (_run, save) => save.rescuedPrincesses.includes(3),
  },
  {
    id: 'q_buy_potion',
    title: 'Buy your first Potion upgrade in the Shop',
    reward: 550,
    evaluate: (_run, save) => Object.values(save.potions).some(Boolean),
  },
  {
    id: 'q_slay_35',
    title: 'Slay 35 monsters in a single run',
    reward: 600,
    evaluate: (run) => run.killsTotal >= 35,
  },
  {
    id: 'q_save_p4',
    title: 'Rescue Princess #4 (Daphne)',
    reward: 700,
    evaluate: (_run, save) => save.rescuedPrincesses.includes(4),
  },
  {
    id: 'q_catch_juicy',
    title: 'Catch a Juicy Beast mid-flight',
    reward: 850,
    evaluate: (run) => run.juicyBeastsCaught >= 1,
  },
  {
    id: 'q_save_p5',
    title: 'Rescue Princess #5 (Evelyn)',
    reward: 950,
    evaluate: (_run, save) => save.rescuedPrincesses.includes(5),
  },
  {
    id: 'q_defeat_tryoshka',
    title: 'Defeat King Tryoshka (Lv.1 Horn)',
    reward: 1200,
    evaluate: (run) => run.tryoshkaDefeated,
  },
  {
    id: 'q_save_p6',
    title: 'Rescue Princess #6 (Fiona)',
    reward: 1350,
    evaluate: (_run, save) => save.rescuedPrincesses.includes(6),
  },
  {
    id: 'q_reach_1200m',
    title: 'Climb past 1,200m altitude',
    reward: 1500,
    evaluate: (run) => run.altitude >= 1200,
  },
  {
    id: 'q_save_p7',
    title: 'Rescue Princess #7 (Gwendolyn)',
    reward: 1800,
    evaluate: (_run, save) => save.rescuedPrincesses.includes(7),
  },
  {
    id: 'q_defeat_ribbles',
    title: 'Defeat both King Ribbles (Lv.2 Horn)',
    reward: 2200,
    evaluate: (run) => run.ribblesDefeated,
  },
  {
    id: 'q_save_p8',
    title: 'Rescue Princess #8 (Helena)',
    reward: 2500,
    evaluate: (_run, save) => save.rescuedPrincesses.includes(8),
  },
  {
    id: 'q_save_p9',
    title: 'Rescue Princess #9 (Isolde)',
    reward: 3200,
    evaluate: (_run, save) => save.rescuedPrincesses.includes(9),
  },
  {
    id: 'q_defeat_critters',
    title: 'Defeat all three King Critters (Lv.3 Horn)',
    reward: 3800,
    evaluate: (run) => run.crittersDefeated,
  },
  {
    id: 'q_save_p10',
    title: 'Rescue Princess #10 (Juliet)',
    reward: 4500,
    evaluate: (_run, save) => save.rescuedPrincesses.includes(10),
  },
  {
    id: 'q_defeat_overlord',
    title: 'Slay the Dark Overlord at the Summit!',
    reward: 8000,
    evaluate: (run, save) => run.bossDefeated || save.storyCompleted,
  },
];

export function getActiveQuests(completedIds: string[]): QuestDef[] {
  const completed = new Set(completedIds);
  return QUESTS.filter((q) => !completed.has(q.id)).slice(0, 3);
}
