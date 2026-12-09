import { getPoolForFloor, getVariantById } from '../data/enemies';
import { getFloorForAltitude, PRINCESSES } from '../data/princesses';
import { SHAFT_LEFT, SHAFT_RIGHT } from '../engine/Physics';
import type { SaveManager } from '../engine/SaveManager';
import { Enemy } from '../entities/Enemy';
import { Pickup, type PickupKind } from '../entities/Pickup';
import { PrincessCage } from '../entities/PrincessCage';

export class Spawner {
  private distSinceEnemy = 0;
  private distSinceSpecial = 0;
  private spawnedPrincessIds: Set<number> = new Set();

  public reset(): void {
    this.distSinceEnemy = 0;
    this.distSinceSpecial = 0;
    this.spawnedPrincessIds.clear();
  }

  public update(
    scrollDeltaPx: number,
    altitude: number,
    survivalMode: boolean,
    inBossArena: boolean,
    save: SaveManager,
    enemies: Enemy[],
    pickups: Pickup[],
    cages: PrincessCage[],
    hasActiveMiniBoss: boolean,
  ): void {
    if (inBossArena) return;

    // 1. Check Princess Cages in Story Mode
    if (!survivalMode) {
      for (const p of PRINCESSES) {
        if (
          !save.data.rescuedPrincesses.includes(p.id) &&
          !this.spawnedPrincessIds.has(p.id) &&
          altitude >= p.altitude - 14
        ) {
          this.spawnedPrincessIds.add(p.id);
          cages.push(new PrincessCage(p));
        }
      }
    }

    // 2. Altitude-driven wave spawning (ensures plenty of bounce fuel!)
    const floor = survivalMode ? Math.max(4, getFloorForAltitude(altitude) + 2) : getFloorForAltitude(altitude);
    this.distSinceEnemy += scrollDeltaPx;
    const spawnInterval = Math.max(76, 138 - floor * 4.5);

    if (this.distSinceEnemy >= spawnInterval && enemies.length < 18) {
      this.distSinceEnemy = 0;
      const count = Math.random() < 0.35 + floor * 0.025 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        this.spawnWeightedEnemy(floor, enemies, i);
      }
    }

    // Ensure player is never stranded without bounce targets
    if (enemies.length < 3 && scrollDeltaPx > 1) {
      this.spawnBounceFodder(floor, enemies);
    }

    // 3. Special World Drops (Bombs, Potions, Hearts, Horns, Juicy Beast)
    this.distSinceSpecial += scrollDeltaPx;
    const specialInterval = 490;
    if (this.distSinceSpecial >= specialInterval) {
      this.distSinceSpecial = 0;
      this.spawnSpecialWorldPickup(save, pickups, hasActiveMiniBoss, floor);
    }
  }

  private spawnBounceFodder(floor: number, enemies: Enemy[]): void {
    const id = floor >= 8 ? 'goblin_red' : floor >= 4 ? 'goblin_purple' : floor >= 2 ? 'goblin_blue' : 'goblin_yellow';
    const def = getVariantById(id);
    const x = SHAFT_LEFT + 44 + Math.random() * (SHAFT_RIGHT - SHAFT_LEFT - 88);
    enemies.push(new Enemy(def, x, -35 - Math.random() * 50));
  }

  private spawnWeightedEnemy(floor: number, enemies: Enemy[], indexOffset: number): void {
    const pool = getPoolForFloor(floor);
    const totalWeight = pool.reduce((s, e) => s + e.weight, 0);
    let r = Math.random() * totalWeight;
    let chosen = pool[0];
    for (const def of pool) {
      r -= def.weight;
      if (r <= 0) {
        chosen = def;
        break;
      }
    }

    const pad = chosen.radius + 14;
    const x = SHAFT_LEFT + pad + Math.random() * (SHAFT_RIGHT - SHAFT_LEFT - pad * 2);
    const y = -45 - indexOffset * 68 - Math.random() * 40;
    enemies.push(new Enemy(chosen, x, y));
  }

  private spawnSpecialWorldPickup(
    save: SaveManager,
    pickups: Pickup[],
    hasActiveMiniBoss: boolean,
    floor: number,
  ): void {
    const roll = Math.random();
    const x = SHAFT_LEFT + 55 + Math.random() * (SHAFT_RIGHT - SHAFT_LEFT - 110);
    const y = -40;
    const luckBonus = (save.getLuckMultiplier() - 1) * 0.08;

    // Juicy Beast (rare zipping treasure beast)
    if (save.hasUnlock('juicyBeast') && roll < 0.09 + luckBonus * 0.5) {
      pickups.push(new Pickup('juicyBeast', x, y, 250 + floor * 60));
      return;
    }

    // War Horns (if no mini-boss active)
    if (!hasActiveMiniBoss && roll < 0.22) {
      const horns: PickupKind[] = [];
      if (save.hasUnlock('horn1')) horns.push('horn1');
      if (save.hasUnlock('horn2')) horns.push('horn2');
      if (save.hasUnlock('horn3')) horns.push('horn3');
      if (horns.length > 0) {
        const pick = horns[Math.floor(Math.random() * horns.length)];
        pickups.push(new Pickup(pick, x, y, 0));
        return;
      }
    }

    // Potions
    if (save.hasUnlock('potions') && roll < 0.42 + luckBonus) {
      pickups.push(new Pickup('potion', x, y, 0));
      return;
    }

    // Bombs
    if (save.hasUnlock('bomb1') && roll < 0.62) {
      const bombKind: PickupKind = save.hasUnlock('bomb3_summit')
        ? 'bomb3'
        : save.hasUnlock('bomb2')
          ? 'bomb2'
          : 'bomb1';
      pickups.push(new Pickup(bombKind, x, y, 0));
      return;
    }

    // Life Up / Double Life Up
    if (roll < 0.84) {
      const heartKind: PickupKind = save.hasUnlock('doubleLife') && Math.random() < 0.45 ? 'doubleHeart' : 'heart';
      pickups.push(new Pickup(heartKind, x, y, 0));
      return;
    }

    // Coin Sack if unlocked
    if (save.hasUnlock('sacks')) {
      pickups.push(this.createRandomSack(x, y, floor, save));
    }
  }

  public createRandomSack(x: number, y: number, floor: number, save: SaveManager): Pickup {
    const r = Math.random();
    const mult = save.getLuckMultiplier() * (1 + floor * 0.14);
    if (r < 0.48) return new Pickup('sack_small', x, y, Math.round(35 * mult));
    if (r < 0.78) return new Pickup('sack_medium', x, y, Math.round(75 * mult));
    if (r < 0.94) return new Pickup('sack_large', x, y, Math.round(145 * mult));
    return new Pickup('sack_huge', x, y, Math.round(280 * mult));
  }

  public spawnEnemyDrops(enemy: Enemy, floor: number, save: SaveManager, pickups: Pickup[]): void {
    const luck = save.getLuckMultiplier();
    const goldVal = Math.max(4, Math.round(enemy.def.gold * luck));
    const coinCount = Math.min(5, Math.max(1, Math.ceil(enemy.def.hp / 2)));
    const each = Math.max(3, Math.round(goldVal / coinCount));
    for (let i = 0; i < coinCount; i++) {
      pickups.push(new Pickup('coin', enemy.x, enemy.y, each));
    }

    // Bonus unlocked drops
    const r = Math.random();
    if (save.hasUnlock('sacks') && r < 0.14 * luck) {
      pickups.push(this.createRandomSack(enemy.x, enemy.y, floor, save));
    } else if (save.hasUnlock('potions') && r < 0.19 * luck) {
      pickups.push(new Pickup('potion', enemy.x, enemy.y, 0));
    } else if (r < 0.22) {
      pickups.push(new Pickup('heart', enemy.x, enemy.y, 0));
    }
  }
}
