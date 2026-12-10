---
trigger: always_on
description: "Complete game design specification for Muconasal Run: Endless Commute mechanics, breathing meter, rebound tolerance math, bottle ammo, hazards, pickups, boyfriend NPC, progression, and mobile touch controls."
---

# Muconasal Run: The Endless Commute

## 1. Game Overview & Mobile Controls

- **Genre:** 2D Side-Scrolling Endless Runner
- **Orientation:** Landscape (16:9) for horizontal sightlines. Show a lightweight "Rotate your phone" overlay if opened in portrait.

### Two-Thumb Touch Controls

- **Left Half of Screen (Tap / Hold):** Jump. Short tap = hop, longer hold = higher jump. Swipe down = fast-fall / duck under airborne pollen clouds.
- **Bottom-Right Button (`SPRAY`):** Triggers one puff (_psst_).
  - _Double-Tap (when unlocked):_ **Double-Nostril Combo** (uses 2 puffs for a 2-second invincible speed dash that smashes through obstacles).
  - _Rapid-Tap at 0 Ammo:_ **Desperation Shake** (mashing 4 times shakes the empty bottle for a sputtering emergency half-puff).
- **Sneeze QTE Overlay:** When hit by onions or dust, a pulsing **"HOLD IT IN!"** button flashes near the right thumb for 1.5 seconds. Tapping it 3 times cancels the stun.

## 2. Core Mechanics & Systems

### A. The Breathing Meter (0–100%)

- Constantly drains over time, scaling slightly faster as distance increases.
- **Above 30% (Normal):** Full running speed, crisp visuals, normal audio.
- **1% to 30% (Congested):** Movement speed drops by 25%, jump height shrinks slightly, soft white fog/vignette closes in around screen edges, and audio passes through a muffled low-pass filter.
- **0% (Mouth-Breather / Game Over):** Player stops running and gasps for air, ending the run (unless a Desperation Shake is triggered within a 1-second grace window).

### B. Rebound Congestion (Tolerance System)

- Hidden **Tolerance Stat** starts at `1.0x` (normal drain rate).
- **Smart Spraying (under 35% Air):** Restores +65% Air with **no tolerance penalty**.
- **Panic Spraying (above 60% Air):** Restores Air to 100%, but increases Tolerance by `+0.2x` (capped at `2.5x`), making the meter drain faster.
- **Cooldown:** Tolerance slowly decays back toward `1.0x` after 10+ seconds without spraying.

### C. Bottle Ammo & Desperation Shake

- Standard bottle holds **6 puffs** (visualized as liquid level inside a bottle icon).
- At **0 puffs**, the `SPRAY` button becomes a vibrating `SHAKE!` button. Mashing it 4 times grants a weak **+18% Air** sputter—once per empty bottle.

## 3. Game Objects (Entities)

### Player & Boyfriend NPC

- **The Girlfriend (Player):** Fixed horizontal position (~20% from left edge) with 4 animation states: _Running_, _Jumping/Ducking_, _Spraying (Menthol Glow)_, and _Sneezing_.
- **The Boyfriend (Special NPC):** Spawns randomly every 400–600 meters in one of two modes:
  - **Helpful Mode (Green Aura / Waving):** Tosses a **Spare Bottle** or **Pack of Tissues** in a high arc toward her.
  - **Oblivious Mode (Staring at Phone):** Stands in the middle of the lane. Bumping into him doesn't kill her, but triggers a _"Sorry babe!"_ voice line and slows her down for 1.5 seconds.

### Hazards

| Object                    | Placement           | Effect on Hit                             | Counterplay                      |
| :------------------------ | :------------------ | :---------------------------------------- | :------------------------------- |
| **Pollen Cloud**          | Floating (mid/high) | Drains 25% Air instantly + adds fog       | Duck / stay grounded             |
| **AC Draft / Cold Wind**  | Ground gust zone    | Slows speed by 35% for 3 seconds          | Jump over or use Menthol Boost   |
| **Chopped Onions / Dust** | Ground obstacle     | Triggers **Sneeze QTE** (stuns if failed) | Jump over, or clear with Tissues |
| **Closed Pharmacy Sign**  | Tall ground barrier | Blocks the lower lane (forces high path)  | Full-height jump                 |

### Pickups & Power-Ups

| Object              | Spawn Style                                         | Rarity   | Effect                                                  |
| :------------------ | :-------------------------------------------------- | :------- | :------------------------------------------------------ |
| **Backup Bottle**   | Pops out of coat pockets, purses, or couch cushions | Medium   | Refills bottle to 6 puffs                               |
| **Muconasal Plus**  | Glowing blue bottle on high jump arcs               | Rare     | 100% Air + 4s Menthol Speed Boost + resets Tolerance    |
| **Hot Tea**         | On tables / benches                                 | Uncommon | Freezes Breathing Meter drain for 10 seconds            |
| **Pack of Tissues** | Floating in easy lanes                              | Common   | Held passively; auto-cancels the next Sneeze stun       |
| **Saline Spray**    | Common decoy pickup                                 | Common   | Plays a sad squeak sound, gives **+3% Air** (joke item) |

## 4. Progression, Audio & Unlockables

- **Dynamic Commute Zones:** Background parallax shifts smoothly with distance: _Apartment Hallway → Rainy Street / Bus Stop → Dusty Office / Metro → Spring Park (Pollen Hell)_.
- **Currency:** Collect **Golden Tissues** or earn points from distance to spend in the shop between runs (saved in `localStorage`).
- **Unlockables:**
  - **Cargo Pants (250 pts):** Carry up to 2 bottles (12 puffs max).
  - **Double-Nostril Combo (500 pts):** Double-tap Spray to burn 2 puffs for a 2-second invincible dash.
  - **Premium Menthol Nozzle (800 pts):** Reduces Tolerance buildup from panic spraying by 40%.
  - **Custom Skins:** Pajamas, Winter Coat, Gym Outfit.
- **Custom Audio Pack:** Short recorded clips (`psst-psst`, sniff, dramatic sneeze, _"Sorry babe!"_, empty bottle rattle, saline squeak) mapped to gameplay events.
