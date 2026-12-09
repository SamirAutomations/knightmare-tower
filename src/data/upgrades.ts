export type UpgradeCategory = 'armory' | 'accessories';

export type ArmoryKey = 'armor' | 'sword' | 'boots' | 'rocket';
export type AccessoryKey = 'luck' | 'extraction' | 'oil' | 'speedBonus';
export type PotionKey = 'haste' | 'leech' | 'levitate' | 'enchant' | 'harden' | 'ghost' | 'bison';

export interface TierUpgradeDef {
  key: ArmoryKey | AccessoryKey;
  category: UpgradeCategory;
  name: string;
  description: string;
  tierNames: string[];
  /** Cost for buying tier 1, 2, 3, 4, 5 (6 total tiers: index 0 is starter) */
  costs: number[];
  /** Stat values indexed by tier 0..5 */
  values: number[];
  statLabel: (val: number) => string;
}

export interface PotionUpgradeDef {
  key: PotionKey;
  name: string;
  cost: number;
  color: string;
  accent: string;
  shortTag: string;
  description: string;
}

export const ARMORY_UPGRADES: TierUpgradeDef[] = [
  {
    key: 'armor',
    category: 'armory',
    name: 'Armor',
    description: 'Increases max Hearts and upgrades your knight plate.',
    tierNames: [
      'Rusty Tin',
      'Iron Plate',
      'Steel Knight',
      'Golden Paladin',
      'Crimson Dark Knight',
      'Mythic Dragonplate',
    ],
    costs: [120, 450, 1400, 4200, 12000],
    values: [3, 4, 5, 6, 7, 8],
    statLabel: (v) => `${v} Hearts`,
  },
  {
    key: 'sword',
    category: 'armory',
    name: 'Sword',
    description: 'Increases slash damage and widens crescent arc.',
    tierNames: [
      'Chipped Shortsword',
      'Knight Broadsword',
      'Templar Claymore',
      'Sunfire Greatsword',
      'Obsidian Runeblade',
      'Starforged Excalibur',
    ],
    costs: [150, 550, 1800, 5200, 15000],
    values: [1, 2, 4, 7, 11, 16],
    statLabel: (v) => `${v} DMG`,
  },
  {
    key: 'boots',
    category: 'armory',
    name: 'Boots',
    description: 'Faster horizontal steering and snappier dash response.',
    tierNames: [
      'Leather Sandals',
      'Iron Greaves',
      'Winged Sabatons',
      'Gale Striders',
      'Thunder Treads',
      'Astral Comet Boots',
    ],
    costs: [100, 380, 1200, 3600, 10500],
    values: [1.0, 1.22, 1.45, 1.72, 2.0, 2.35],
    statLabel: (v) => `${Math.round(v * 100)}% Agil`,
  },
  {
    key: 'rocket',
    category: 'armory',
    name: 'Rocket',
    description: 'Stronger launch blast & less speed lost on rocket rescues.',
    tierNames: [
      'Firecracker Keg',
      'Iron Booster',
      'Twin Brass Thruster',
      'Dragonfire Mk.IV',
      'Crimson Nova Core',
      'Tri-Star Sovereign',
    ],
    costs: [140, 500, 1650, 4800, 14000],
    values: [1.0, 1.22, 1.46, 1.72, 2.0, 2.32],
    statLabel: (v) => `${Math.round(v * 100)}% Thrust`,
  },
];

export const ACCESSORY_UPGRADES: TierUpgradeDef[] = [
  {
    key: 'luck',
    category: 'accessories',
    name: 'Luck Charm',
    description: 'Boosts gold drop values and rare potion/sack chances.',
    tierNames: ['Copper Coin', 'Lucky Clover', 'Gilded Horseshoe', 'Merchant Ring', 'Crown Relic', 'Fortune Idol'],
    costs: [180, 620, 2000, 5800, 16000],
    values: [1.0, 1.25, 1.55, 1.9, 2.35, 2.9],
    statLabel: (v) => `x${v.toFixed(2)} Gold`,
  },
  {
    key: 'extraction',
    category: 'accessories',
    name: 'Extraction Power',
    description: 'Gain more upward tower speed from every slain monster.',
    tierNames: ['Basic Gauntlets', 'Soul Siphon', 'Momentum Bracers', 'Kinetic Vambraces', 'Vortex Grips', 'Ascension Core'],
    costs: [160, 540, 1750, 5000, 14500],
    values: [1.0, 1.22, 1.46, 1.72, 2.0, 2.32],
    statLabel: (v) => `+${Math.round((v - 1) * 100)}% Boost`,
  },
  {
    key: 'oil',
    category: 'accessories',
    name: 'Armor Oil',
    description: 'Reduces air friction decay so you keep climbing faster.',
    tierNames: ['Dry Joints', 'Tallow Grease', 'Refined Oil', 'Sylph Balm', 'Quicksilver Coat', 'Zero-Drag Sheen'],
    costs: [160, 560, 1800, 5200, 15000],
    values: [1.0, 0.86, 0.73, 0.61, 0.5, 0.38],
    statLabel: (v) => `-${Math.round((1 - v) * 100)}% Drag`,
  },
  {
    key: 'speedBonus',
    category: 'accessories',
    name: 'Speed Bonus',
    description: 'Expands max speed cap & raises high-speed gold bonus.',
    tierNames: ['Wooden Gauge', 'Brass Tach', 'Storm Dial', 'Mach Compass', 'Hyper Regulator', 'Overdrive Crest'],
    costs: [200, 700, 2200, 6500, 18000],
    values: [820, 960, 1120, 1290, 1480, 1700],
    statLabel: (v) => `${Math.round(v / 10)} Max Spd`,
  },
];

export const POTION_UPGRADES: PotionUpgradeDef[] = [
  {
    key: 'haste',
    name: 'Haste Potion',
    cost: 1000,
    color: '#38bdf8',
    accent: '#bae6fd',
    shortTag: 'HST',
    description: 'Surges horizontal speed and rapid slash responsiveness.',
  },
  {
    key: 'leech',
    name: 'Leech Potion',
    cost: 3000,
    color: '#22c55e',
    accent: '#bbf7d0',
    shortTag: 'LCH',
    description: 'Greatly amplifies upward speed extraction on every kill.',
  },
  {
    key: 'levitate',
    name: 'Levitate Potion',
    cost: 7000,
    color: '#facc15',
    accent: '#fef08a',
    shortTag: 'LEV',
    description: 'Radiant wings prevent falling off the bottom of the screen.',
  },
  {
    key: 'enchant',
    name: 'Enchant Potion',
    cost: 15000,
    color: '#a855f7',
    accent: '#e9d5ff',
    shortTag: 'ENC',
    description: 'Doubles sword attack damage with arcane purple-gold arcs.',
  },
  {
    key: 'harden',
    name: 'Harden Potion',
    cost: 31000,
    color: '#94a3b8',
    accent: '#f1f5f9',
    shortTag: 'HRD',
    description: 'Metallic invincibility barrier blocks all spikes & projectiles.',
  },
  {
    key: 'ghost',
    name: 'Ghost Potion',
    cost: 63000,
    color: '#2dd4bf',
    accent: '#ccfbf1',
    shortTag: 'GHO',
    description: 'Spectral form eliminates air friction decay completely.',
  },
  {
    key: 'bison',
    name: '??? (Berserk Bison)',
    cost: 200000,
    color: '#ef4444',
    accent: '#fde047',
    shortTag: 'BSN',
    description: 'Transform into a raging masked luchador beast! Every hit erupts an AoE shockwave.',
  },
];

export const ALL_TIER_UPGRADES: TierUpgradeDef[] = [...ARMORY_UPGRADES, ...ACCESSORY_UPGRADES];

export function getUpgradeDef(key: ArmoryKey | AccessoryKey): TierUpgradeDef {
  const found = ALL_TIER_UPGRADES.find((u) => u.key === key);
  if (!found) throw new Error(`Unknown upgrade key: ${key}`);
  return found;
}
