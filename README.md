# Knightmare Tower (Web Edition)

A faithful, zero-external-asset HTML5 Canvas 2D + TypeScript + Web Audio API recreation of the vertical launch-and-slash action game **Knightmare Tower**.

**Live Demo:** https://knightmare-tower-arcade.netlify.app

## Highlights
- **Dual Vertical Physics:** Separate tower ascent velocity (`climbSpeed`, air friction, soft/hard speed cap, extraction boost) and screen-space vertical bounce / downward dash dive.
- **Zero External Assets:** All sprites, gear tier evolutions, 4 parallax tower biomes, particles, split-enemy halves, and effects are drawn procedurally on HTML5 Canvas 2D (`540x960` DPR-scaled 9:16 arcade frame). All sound effects and dynamic chiptune background music are synthesized in real time via the Web Audio API.
- **Full Story Campaign & Survival Mode:** Rescue all **10 Princesses** (unlocking Coin Sacks, Bombs Lv.1–3, Stacking Potions, Juicy Beast, War Horns Lv.1–3, Double Life Up, and the Summit Boss Arena), battle the 3-phase **Dark Overlord**, and unlock endless **Survival Mode**.
- **9 Enemy Archetypes + 3 Legendary Horn Mini-Bosses:** Goblins, Bats, Boulders, Peepers, Spiny Imps, Dragons, Boulderdash/Boulderdoom, Fire Wisps, Stone Wizards, plus King Tryoshka, King Ribbles, and King Critters — complete with telegraphs and Smart Health Bars.
- **Royal Armory Upgrade Shop & 24 Quests:** 6-tier visual Armor/Sword/Boots/Rocket evolution with live Canvas knight preview, 4 Accessories, 7 simultaneously-stacking Potions (including the **Berserk Bison** luchador transformation), and `localStorage` persistence.

## Controls
- **Launch / Downward Dash:** Left-Click, Tap, `Space`, or `↓` / `S`
- **Move Horizontally:** Mouse / Touch tracking, `A` / `D`, or `←` / `→`
- **Pause:** `Esc` or `P`
- **Sandbox Debug Panel:** `F9` (grant gold, unlock princesses/survival, warp to Summit Boss)

## Local Development
```bash
npm install
npm run dev
npm run build
```
