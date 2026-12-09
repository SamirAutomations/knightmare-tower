import {
  ACCESSORY_UPGRADES,
  ARMORY_UPGRADES,
  POTION_UPGRADES,
  type AccessoryKey,
  type ArmoryKey,
  type PotionKey,
} from '../data/upgrades';
import { PRINCESSES, type UnlockType } from '../data/princesses';

export interface SaveData {
  version: number;
  gold: number;
  upgrades: Record<ArmoryKey | AccessoryKey, number>; // 0..5
  potions: Record<PotionKey, boolean>;
  rescuedPrincesses: number[]; // 1..10
  completedQuests: string[];
  storyCompleted: boolean;
  bestAltitudeStory: number;
  bestAltitudeSurvival: number;
  bestScoreSurvival: number;
  totalRuns: number;
  totalKills: number;
  muted: boolean;
  bgmMuted: boolean;
}

const STORAGE_KEY = 'knightmare_tower_save_v1';

export function createDefaultSave(): SaveData {
  return {
    version: 1,
    gold: 0,
    upgrades: {
      armor: 0,
      sword: 0,
      boots: 0,
      rocket: 0,
      luck: 0,
      extraction: 0,
      oil: 0,
      speedBonus: 0,
    },
    potions: {
      haste: false,
      leech: false,
      levitate: false,
      enchant: false,
      harden: false,
      ghost: false,
      bison: false,
    },
    rescuedPrincesses: [],
    completedQuests: [],
    storyCompleted: false,
    bestAltitudeStory: 0,
    bestAltitudeSurvival: 0,
    bestScoreSurvival: 0,
    totalRuns: 0,
    totalKills: 0,
    muted: false,
    bgmMuted: false,
  };
}

export class SaveManager {
  public data: SaveData;

  constructor() {
    this.data = this.load();
  }

  public load(): SaveData {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDefaultSave();
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      const def = createDefaultSave();
      return {
        ...def,
        ...parsed,
        upgrades: { ...def.upgrades, ...(parsed.upgrades ?? {}) },
        potions: { ...def.potions, ...(parsed.potions ?? {}) },
        rescuedPrincesses: Array.isArray(parsed.rescuedPrincesses) ? parsed.rescuedPrincesses : [],
        completedQuests: Array.isArray(parsed.completedQuests) ? parsed.completedQuests : [],
      };
    } catch {
      return createDefaultSave();
    }
  }

  public save(): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }

  public reset(): void {
    this.data = createDefaultSave();
    this.save();
  }

  public hasUnlock(unlock: UnlockType): boolean {
    const princess = PRINCESSES.find((p) => p.unlockKey === unlock);
    if (!princess) return false;
    return this.data.rescuedPrincesses.includes(princess.id);
  }

  public getMaxHearts(): number {
    const def = ARMORY_UPGRADES.find((u) => u.key === 'armor')!;
    return def.values[Math.min(5, this.data.upgrades.armor)];
  }

  public getSwordDamage(): number {
    const def = ARMORY_UPGRADES.find((u) => u.key === 'sword')!;
    return def.values[Math.min(5, this.data.upgrades.sword)];
  }

  public getBootsAgility(): number {
    const def = ARMORY_UPGRADES.find((u) => u.key === 'boots')!;
    return def.values[Math.min(5, this.data.upgrades.boots)];
  }

  public getRocketPower(): number {
    const def = ARMORY_UPGRADES.find((u) => u.key === 'rocket')!;
    return def.values[Math.min(5, this.data.upgrades.rocket)];
  }

  public getLuckMultiplier(): number {
    const def = ACCESSORY_UPGRADES.find((u) => u.key === 'luck')!;
    return def.values[Math.min(5, this.data.upgrades.luck)];
  }

  public getExtractionMultiplier(): number {
    const def = ACCESSORY_UPGRADES.find((u) => u.key === 'extraction')!;
    return def.values[Math.min(5, this.data.upgrades.extraction)];
  }

  public getOilFrictionMultiplier(): number {
    const def = ACCESSORY_UPGRADES.find((u) => u.key === 'oil')!;
    return def.values[Math.min(5, this.data.upgrades.oil)];
  }

  public getMaxClimbSpeed(): number {
    const def = ACCESSORY_UPGRADES.find((u) => u.key === 'speedBonus')!;
    return def.values[Math.min(5, this.data.upgrades.speedBonus)];
  }

  public buyTierUpgrade(key: ArmoryKey | AccessoryKey): boolean {
    const all = [...ARMORY_UPGRADES, ...ACCESSORY_UPGRADES];
    const def = all.find((u) => u.key === key);
    if (!def) return false;
    const tier = this.data.upgrades[key];
    if (tier >= 5) return false;
    const cost = def.costs[tier];
    if (this.data.gold < cost) return false;
    this.data.gold -= cost;
    this.data.upgrades[key] = tier + 1;
    this.save();
    return true;
  }

  public buyPotion(key: PotionKey): boolean {
    if (!this.hasUnlock('potions')) return false;
    const def = POTION_UPGRADES.find((p) => p.key === key);
    if (!def || this.data.potions[key]) return false;
    if (this.data.gold < def.cost) return false;
    this.data.gold -= def.cost;
    this.data.potions[key] = true;
    this.save();
    return true;
  }

  public getUnlockedPotions(): PotionKey[] {
    return (Object.keys(this.data.potions) as PotionKey[]).filter((k) => this.data.potions[k]);
  }
}
