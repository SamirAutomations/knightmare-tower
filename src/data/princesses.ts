export type UnlockType =
  | 'sacks'
  | 'bomb1'
  | 'potions'
  | 'juicyBeast'
  | 'horn1'
  | 'bomb2'
  | 'horn2'
  | 'doubleLife'
  | 'horn3'
  | 'bomb3_summit';

export interface PrincessDef {
  id: number; // 1..10
  name: string;
  floor: number; // 1..10
  altitude: number; // meters
  dressColor: string;
  hairColor: string;
  unlockKey: UnlockType;
  unlockTitle: string;
  unlockDescription: string;
  rescueGold: number;
}

export const SUMMIT_ALTITUDE = 2550;

export const PRINCESSES: PrincessDef[] = [
  {
    id: 1,
    name: 'Princess Aurelia',
    floor: 1,
    altitude: 160,
    dressColor: '#f472b6',
    hairColor: '#fde047',
    unlockKey: 'sacks',
    unlockTitle: 'Sacks of Coins Unlocked!',
    unlockDescription: 'Monsters now drop Small, Medium, Large & Huge Coin Sacks.',
    rescueGold: 150,
  },
  {
    id: 2,
    name: 'Princess Beatrice',
    floor: 2,
    altitude: 330,
    dressColor: '#38bdf8',
    hairColor: '#fb923c',
    unlockKey: 'bomb1',
    unlockTitle: 'Level 1 Bomb Unlocked!',
    unlockDescription: 'Slash floating Bombs to blast every enemy on screen.',
    rescueGold: 260,
  },
  {
    id: 3,
    name: 'Princess Celeste',
    floor: 3,
    altitude: 520,
    dressColor: '#a78bfa',
    hairColor: '#fef08a',
    unlockKey: 'potions',
    unlockTitle: 'Potions & Potion Shop Unlocked!',
    unlockDescription: 'Monsters drop Potions; buy permanent stacking effects in the Shop!',
    rescueGold: 420,
  },
  {
    id: 4,
    name: 'Princess Daphne',
    floor: 4,
    altitude: 730,
    dressColor: '#34d399',
    hairColor: '#7c2d12',
    unlockKey: 'juicyBeast',
    unlockTitle: 'Juicy Beast Unlocked!',
    unlockDescription: 'Catch the rare zipping Juicy Beast for a massive loot shower!',
    rescueGold: 620,
  },
  {
    id: 5,
    name: 'Princess Evelyn',
    floor: 5,
    altitude: 960,
    dressColor: '#fb7185',
    hairColor: '#1e1b4b',
    unlockKey: 'horn1',
    unlockTitle: 'Level 1 War Horn Unlocked!',
    unlockDescription: 'Summons legendary mini-boss King Tryoshka for huge bounties.',
    rescueGold: 880,
  },
  {
    id: 6,
    name: 'Princess Fiona',
    floor: 6,
    altitude: 1210,
    dressColor: '#facc15',
    hairColor: '#dc2626',
    unlockKey: 'bomb2',
    unlockTitle: 'Level 2 Bomb Unlocked!',
    unlockDescription: 'Upgraded Bombs deal heavy full-screen blast damage.',
    rescueGold: 1200,
  },
  {
    id: 7,
    name: 'Princess Gwendolyn',
    floor: 7,
    altitude: 1480,
    dressColor: '#2dd4bf',
    hairColor: '#f8fafc',
    unlockKey: 'horn2',
    unlockTitle: 'Level 2 War Horn Unlocked!',
    unlockDescription: 'Summons twin frog-knights King Ribbles for massive loot.',
    rescueGold: 1650,
  },
  {
    id: 8,
    name: 'Princess Helena',
    floor: 8,
    altitude: 1770,
    dressColor: '#f97316',
    hairColor: '#451a03',
    unlockKey: 'doubleLife',
    unlockTitle: 'Double Life Up Unlocked!',
    unlockDescription: 'Double Heart drops now appear to restore 2 Hearts at once.',
    rescueGold: 2200,
  },
  {
    id: 9,
    name: 'Princess Isolde',
    floor: 9,
    altitude: 2080,
    dressColor: '#c084fc',
    hairColor: '#fde68a',
    unlockKey: 'horn3',
    unlockTitle: 'Level 3 War Horn Unlocked!',
    unlockDescription: 'Summons the chaotic trio King Critters for legendary treasure.',
    rescueGold: 3000,
  },
  {
    id: 10,
    name: 'Princess Juliet',
    floor: 10,
    altitude: 2400,
    dressColor: '#f43f5e',
    hairColor: '#fcd34d',
    unlockKey: 'bomb3_summit',
    unlockTitle: 'Lv.3 Bomb + Summit Arena Opened!',
    unlockDescription: 'Ascend to the Summit at 2,550m to defeat the Dark Overlord!',
    rescueGold: 4500,
  },
];

export function getFloorForAltitude(altitude: number): number {
  for (let i = 0; i < PRINCESSES.length; i++) {
    if (altitude < PRINCESSES[i].altitude) {
      return i + 1;
    }
  }
  return 11;
}
