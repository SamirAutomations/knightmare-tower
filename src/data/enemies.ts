export type EnemyArchetype =
  | 'goblin'
  | 'bat'
  | 'boulder'
  | 'peeper'
  | 'spinyImp'
  | 'dragon'
  | 'boulderdash'
  | 'fireWisp'
  | 'stoneWizard';

export interface EnemyVariantDef {
  id: string;
  name: string;
  archetype: EnemyArchetype;
  hp: number;
  minFloor: number;
  maxFloor: number; // 99 for survival/endless
  gold: number;
  radius: number;
  bodyColor: string;
  accentColor: string;
  eyeColor: string;
  /** Archetype-specific metadata (nozzles, fireballs, worm segments, stone count) */
  specialCount: number;
  weight: number;
}

export const ENEMY_VARIANTS: EnemyVariantDef[] = [
  // GOBLINS (Harmless bounce fuel; leap upward in arcs)
  { id: 'goblin_yellow', name: 'Yellow Goblin', archetype: 'goblin', hp: 1, minFloor: 1, maxFloor: 4, gold: 10, radius: 22, bodyColor: '#eab308', accentColor: '#fef08a', eyeColor: '#dc2626', specialCount: 0, weight: 32 },
  { id: 'goblin_blue', name: 'Blue Goblin', archetype: 'goblin', hp: 2, minFloor: 2, maxFloor: 6, gold: 16, radius: 23, bodyColor: '#3b82f6', accentColor: '#93c5fd', eyeColor: '#fde047', specialCount: 0, weight: 28 },
  { id: 'goblin_green', name: 'Green Goblin', archetype: 'goblin', hp: 3, minFloor: 3, maxFloor: 8, gold: 24, radius: 24, bodyColor: '#22c55e', accentColor: '#86efac', eyeColor: '#ef4444', specialCount: 0, weight: 26 },
  { id: 'goblin_purple', name: 'Purple Goblin', archetype: 'goblin', hp: 4, minFloor: 4, maxFloor: 10, gold: 34, radius: 24, bodyColor: '#9333ea', accentColor: '#d8b4fe', eyeColor: '#4ade80', specialCount: 0, weight: 24 },
  { id: 'goblin_red', name: 'Red Goblin', archetype: 'goblin', hp: 5, minFloor: 8, maxFloor: 99, gold: 52, radius: 25, bodyColor: '#ef4444', accentColor: '#fca5a5', eyeColor: '#fef08a', specialCount: 0, weight: 22 },
  { id: 'goblin_dark', name: 'Dark Goblin', archetype: 'goblin', hp: 6, minFloor: 10, maxFloor: 99, gold: 75, radius: 26, bodyColor: '#312e81', accentColor: '#818cf8', eyeColor: '#f43f5e', specialCount: 0, weight: 22 },

  // BATS (Harmless; fly horizontally in sine waves)
  { id: 'bat_fluff', name: 'Fluffbat', archetype: 'bat', hp: 1, minFloor: 1, maxFloor: 4, gold: 11, radius: 20, bodyColor: '#a855f7', accentColor: '#e9d5ff', eyeColor: '#fde047', specialCount: 0, weight: 30 },
  { id: 'bat_fuzz', name: 'Fuzzbat', archetype: 'bat', hp: 2, minFloor: 3, maxFloor: 7, gold: 20, radius: 21, bodyColor: '#06b6d4', accentColor: '#a5f3fc', eyeColor: '#f97316', specialCount: 0, weight: 26 },
  { id: 'bat_fur', name: 'Furbat', archetype: 'bat', hp: 3, minFloor: 6, maxFloor: 9, gold: 34, radius: 22, bodyColor: '#d97706', accentColor: '#fde68a', eyeColor: '#ef4444', specialCount: 0, weight: 24 },
  { id: 'bat_freak', name: 'Freakbat', archetype: 'bat', hp: 4, minFloor: 7, maxFloor: 10, gold: 48, radius: 22, bodyColor: '#ec4899', accentColor: '#fbcfe8', eyeColor: '#a3e635', specialCount: 0, weight: 22 },
  { id: 'bat_fright', name: 'Frightbat', archetype: 'bat', hp: 5, minFloor: 9, maxFloor: 99, gold: 66, radius: 23, bodyColor: '#b91c1c', accentColor: '#fca5a5', eyeColor: '#fef08a', specialCount: 0, weight: 20 },
  { id: 'bat_fear', name: 'Fearbat', archetype: 'bat', hp: 6, minFloor: 11, maxFloor: 99, gold: 95, radius: 24, bodyColor: '#1e1b4b', accentColor: '#a78bfa', eyeColor: '#ef4444', specialCount: 0, weight: 22 },

  // BOULDERS (Drift slowly; rhythmically extend/retract spikes with 0.5s warning shake)
  { id: 'boulder_small', name: 'Boulder', archetype: 'boulder', hp: 1, minFloor: 1, maxFloor: 5, gold: 18, radius: 24, bodyColor: '#78716c', accentColor: '#d6d3d1', eyeColor: '#facc15', specialCount: 8, weight: 16 },
  { id: 'boulder_big', name: 'Big Boulder', archetype: 'boulder', hp: 3, minFloor: 4, maxFloor: 8, gold: 42, radius: 30, bodyColor: '#57534e', accentColor: '#a8a29e', eyeColor: '#fb923c', specialCount: 10, weight: 14 },
  { id: 'boulder_mega', name: 'Mega Boulder', archetype: 'boulder', hp: 6, minFloor: 7, maxFloor: 99, gold: 80, radius: 35, bodyColor: '#44403c', accentColor: '#f87171', eyeColor: '#ef4444', specialCount: 12, weight: 12 },

  // PEEPERS (Floating turret eyeballs with directional nozzles)
  { id: 'peeper_brown', name: 'Brown Peeper', archetype: 'peeper', hp: 3, minFloor: 2, maxFloor: 6, gold: 32, radius: 23, bodyColor: '#92400e', accentColor: '#fef3c7', eyeColor: '#22c55e', specialCount: 1, weight: 15 },
  { id: 'peeper_red', name: 'Red Peeper', archetype: 'peeper', hp: 5, minFloor: 5, maxFloor: 9, gold: 58, radius: 25, bodyColor: '#dc2626', accentColor: '#fee2e2', eyeColor: '#facc15', specialCount: 2, weight: 14 },
  { id: 'peeper_dark', name: 'Dark Peeper', archetype: 'peeper', hp: 7, minFloor: 9, maxFloor: 99, gold: 98, radius: 27, bodyColor: '#3b0764', accentColor: '#e9d5ff', eyeColor: '#f43f5e', specialCount: 3, weight: 13 },

  // SPINY IMPS (Agile flying demons that toggle spiky aura rapidly)
  { id: 'imp_spiny', name: 'Spiny Imp', archetype: 'spinyImp', hp: 6, minFloor: 3, maxFloor: 7, gold: 50, radius: 23, bodyColor: '#e11d48', accentColor: '#fda4af', eyeColor: '#fef08a', specialCount: 8, weight: 12 },
  { id: 'imp_devil', name: 'Spiny Devil', archetype: 'spinyImp', hp: 10, minFloor: 6, maxFloor: 9, gold: 88, radius: 25, bodyColor: '#9f1239', accentColor: '#fb7185', eyeColor: '#38bdf8', specialCount: 10, weight: 12 },
  { id: 'imp_demon', name: 'Spiny Demon', archetype: 'spinyImp', hp: 14, minFloor: 9, maxFloor: 99, gold: 135, radius: 27, bodyColor: '#4c0519', accentColor: '#f43f5e', eyeColor: '#4ade80', specialCount: 12, weight: 12 },

  // DRAGONS (Hover on left/right wall, telegraph, spit horizontal rows of fireballs)
  { id: 'dragon_base', name: 'Dragon', archetype: 'dragon', hp: 6, minFloor: 4, maxFloor: 9, gold: 72, radius: 30, bodyColor: '#16a34a', accentColor: '#fde047', eyeColor: '#ef4444', specialCount: 2, weight: 11 },
  { id: 'dragon_elder', name: 'Elder Dragon', archetype: 'dragon', hp: 10, minFloor: 9, maxFloor: 99, gold: 120, radius: 33, bodyColor: '#b91c1c', accentColor: '#fb923c', eyeColor: '#fef08a', specialCount: 3, weight: 10 },
  { id: 'dragon_master', name: 'Master Dragon', archetype: 'dragon', hp: 14, minFloor: 11, maxFloor: 99, gold: 175, radius: 35, bodyColor: '#4c1d95', accentColor: '#f472b6', eyeColor: '#38bdf8', specialCount: 4, weight: 10 },

  // BOULDERDASH / BOULDERDOOM (Multi-segment stone worms; head vulnerable, body spiked)
  { id: 'boulderdash', name: 'Boulderdash', archetype: 'boulderdash', hp: 6, minFloor: 5, maxFloor: 9, gold: 85, radius: 23, bodyColor: '#71717a', accentColor: '#fbbf24', eyeColor: '#ef4444', specialCount: 5, weight: 9 },
  { id: 'boulderdoom', name: 'Boulderdoom', archetype: 'boulderdash', hp: 14, minFloor: 8, maxFloor: 99, gold: 155, radius: 25, bodyColor: '#27272a', accentColor: '#f97316', eyeColor: '#fde047', specialCount: 7, weight: 9 },

  // FIRE WISPS (Hover and spit pairs of aimed fireballs)
  { id: 'fire_wisp', name: 'Fire Wisp', archetype: 'fireWisp', hp: 5, minFloor: 6, maxFloor: 99, gold: 78, radius: 22, bodyColor: '#f97316', accentColor: '#fef08a', eyeColor: '#ffffff', specialCount: 2, weight: 12 },

  // STONE WIZARDS (Float and summon orbiting ring of falling stones)
  { id: 'stone_wizard', name: 'Stone Wizard', archetype: 'stoneWizard', hp: 7, minFloor: 8, maxFloor: 99, gold: 115, radius: 25, bodyColor: '#4f46e5', accentColor: '#c7d2fe', eyeColor: '#38bdf8', specialCount: 5, weight: 10 },
  { id: 'stone_sorcerer', name: 'Stone Sorcerer', archetype: 'stoneWizard', hp: 14, minFloor: 11, maxFloor: 99, gold: 180, radius: 27, bodyColor: '#7e22ce', accentColor: '#f0abfc', eyeColor: '#facc15', specialCount: 6, weight: 10 },
];

export function getPoolForFloor(floor: number): EnemyVariantDef[] {
  const pool = ENEMY_VARIANTS.filter((e) => floor >= e.minFloor && floor <= e.maxFloor);
  if (pool.length > 0) return pool;
  return ENEMY_VARIANTS.filter((e) => e.minFloor <= floor);
}

export function getVariantById(id: string): EnemyVariantDef {
  const found = ENEMY_VARIANTS.find((e) => e.id === id);
  if (!found) throw new Error(`Unknown enemy variant: ${id}`);
  return found;
}
