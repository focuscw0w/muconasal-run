# Muconasal Run — Balancing & Tuning Reference

> **Source of Truth:** Every numeric value below mirrors `src/config/GameConfig.ts`. Update this file whenever gameplay tuning constants change.

## 1. Movement & Physics

| Parameter | Value | Constant |
| :--- | :--- | :--- |
| Base run speed | `340 px/s` (`~14.2 m/s`) | `BASE_RUN_SPEED` |
| Speed ramp | `+0.16 px/s` per meter | `SPEED_INCREASE_PER_METER` |
| Max base speed | `590 px/s` (`~24.6 m/s`) | `MAX_RUN_SPEED` |
| Pixels per meter | `24 px = 1m` | `PIXELS_PER_METER` |
| Gravity | `2150 px/s²` (`2.6x` on fast-fall) | `GRAVITY`, `FAST_FALL_GRAVITY_MULTIPLIER` |
| Jump initial velocity | `-640 px/s` | `JUMP_INITIAL_VELOCITY` |
| Variable jump hold lift | `-1180 px/s²` for up to `0.22s` | `JUMP_HOLD_ACCELERATION`, `JUMP_MAX_HOLD_TIME` |
| Hit invulnerability | `0.9s` | `HIT_INVULN_DURATION` |

### Speed & Jump Multipliers
- **Congested (1%–30% Air):** `0.75x` speed (`-25%`), `0.88x` jump height.
- **AC Draft:** `0.65x` speed (`-35%`) for `3.0s` (ignored during Menthol Boost / Dash).
- **Oblivious Boyfriend Bump:** `0.65x` speed for `1.5s`.
- **Closed Pharmacy Sign Stumble:** `0.72x` speed for `0.85s`.
- **Sneeze Stun (failed QTE):** `0.55x` speed for `1.15s`.
- **Muconasal Plus Menthol Boost:** `1.38x` speed for `4.0s`.
- **Double-Nostril Combo Dash:** `1.65x` speed for `2.0s` + full invincibility + smashes hazards.

---

## 2. Breathing Meter & Rebound Congestion (Tolerance)

### Drain Curve
$$\text{drain}(d, T) = \min(8.6,\; 4.4 + 0.0022 \cdot d) \times T \quad (\%/\text{sec})$$
- Frozen to `0%/s` while **Hot Tea** is active (`10.0s`).
- **Congestion Threshold:** `1%–30%` Air (`CONGESTION_THRESHOLD = 30`).
- **0% Air (Mouth-Breather):** **Instant Game Over** — reaching `0%` air immediately ends the run (trigger Desperation Shake while at `0` puffs *before* air hits `0%`).

### Spray Tiers & Tolerance (`1.0x` to `2.5x`)

| Current Air | Classification | Air Restored | Tolerance Delta |
| :--- | :--- | :--- | :--- |
| `< 35%` | **Smart Spray** | `+65%` (capped at `100%`) | `+0.0x` |
| `35% – 60%` | **Normal Spray** | `+50%` (capped at `100%`) | `+0.0x` |
| `> 60%` | **Panic Spray** | To `100%` | `+0.20x` (`+0.12x` with Premium Menthol Nozzle) |

- **Tolerance Cooldown:** After `10.0s` without spraying (`TOLERANCE_COOLDOWN_DELAY`), tolerance decays at `-0.08x/s` back toward `1.0x`.
- **Muconasal Plus:** Resets tolerance immediately to `1.0x` and restores `100%` Air.

---

## 3. Bottle Ammo, Combo & Desperation Shake

- **Default Capacity:** `6` puffs (`12` puffs with **Cargo Pants**).
- **Double-Nostril Combo:** When unlocked, tapping Spray a second time within `0.30s` spends `1` extra puff (`2` total) for a `2.0s` invincible smash dash.
- **Desperation Shake (at `0` puffs):** Mashing the vibrating `SHAKE!` button `4` times yields `+18%` Air once per empty bottle. Collecting a **Backup Bottle** refills ammo and resets the shake allowance.

---

## 4. Vacation Maps & Progression (`GameConfig.ZONES`)

Clearing a map's target distance awards its Clear Bonus and unlocks the next map. **Endless Mode** is always unlocked and transitions seamlessly from Crete into Antalya.

| Level | Biome ID | Name | Target Distance | Clear Bonus | Map Spawn Bias |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1** | `crete` | Kréta | `450m` | `+150 pts` | `30%` Pollen Clouds, `22%` AC Drafts |
| **2** | `antalya` | Antalya | `700m` | `+250 pts` | `25%` Pollen Clouds, `28%` AC Drafts |

---

## 5. Hazards, Pickups & Spawn Rates

### Hazards
| Hazard | Weight (Crete / Antalya) | Penalty | Counterplay |
| :--- | :--- | :--- | :--- |
| **Pollen Cloud** | `30%` / `25%` | `-25%` Air + `+0.55` fog burst | Duck (mid `Y=350`) or stay grounded (high `Y=295`) |
| **AC Draft** | `22%` / `28%` | `-35%` speed for `3.0s` | Jump over or use Menthol Boost |
| **Chopped Onions / Dust** | `24%` / `24%` | `1.5s` Sneeze QTE (`3` taps); fail = `-14%` Air + `1.15s` stun | Jump over, mash QTE, or auto-cancel with Tissue Pack |
| **Closed Pharmacy Sign** | `24%` / `23%` | `-30%` Air + `0.85s` stumble slow | Full-height held jump (or Double-Nostril smash) |

- **Hazard Interval:** Starts at `0.95s–1.75s`, tightening smoothly up to `1600m` down to `0.68s–1.15s`.

### Pickups & Boyfriend NPC
- **Pickup Interval:** `2.1s–3.4s`.
  - **Backup Bottle:** `25%` chance normally, boosted to `44%` when player has `≤ 2` puffs.
  - **Muconasal Plus (Rare):** `10%` of pickup spawns (high arc) + `22%` bonus chance above Closed Pharmacy Signs.
  - **Hot Tea (Uncommon):** `14%` of pickup spawns (`10s` drain freeze).
  - **Pack of Tissues (Common):** `30%` of pickup spawns (passive sneeze shield).
  - **Saline Spray (Common Decoy):** Remainder (`~21%` normal), `+3%` Air + sad squeak.
- **Golden Tissues:** Ribbon of `2–3` spawns every `2.2s–3.6s` (plus `55%` reward under duckable Pollen Clouds).
- **Boyfriend NPC:** First encounter at `80m–130m`, then repeats regularly every `140m–210m` (`58%` Helpful toss of Backup Bottle/Tissues, `42%` Oblivious phone bump) for multiple appearances on both Crete and Antalya.
- **Max Verstappen NPC (Unlockable in Shop):** First encounter at `120m–180m`, then repeats every `200m–300m` (staggered away from Boyfriend); grants **+25% Air** + **2.5s DRS Speed Boost** and clears active slows.

---

## 6. Economy, Shop Dogs, Upgrades & Skins

- **Run Earnings Formula:** $\lfloor \text{distanceMeters} / 10 \rfloor + (\text{goldenTissues} \times 15) + \text{clearBonusPoints}$.

### Immune Dog Companions (`GameConfig.DOGS`)
Both dogs can be toggled ON/OFF independently and run together simultaneously; they are 100% immune to all hazards and playfully hop over ground obstacles.

| Dog ID | Name | Breed | Cost | Offset X |
| :--- | :--- | :--- | :--- | :--- |
| `benny` | Benny | Cream Labrador | `200 pts` | `-66 px` (beside/behind) |
| `max` | Max | Black & White Spaniel | `200 pts` | `+62 px` (leading ahead) |

### Vehicles (`GameConfig.VEHICLES`)
Equipping a vehicle replaces walking with driving; active dogs ride inside with heads popping out. Tapping an equipped vehicle returns to walking (`none`).

| Vehicle ID | Slovak Name | Cost |
| :--- | :--- | :--- |
| `kiaSportage` | Zelená Kia Sportage | `350 pts` |
| `formula1` | Formula 1 (Red Bull) | `650 pts` |

### Special Track NPCs (`GameConfig.SPECIAL_NPCS`)
| NPC ID | Name | Cost | Effect |
| :--- | :--- | :--- | :--- |
| `verstappen` | Max Verstappen | `450 pts` | Periodic trackside encounter granting `+25%` Air + `2.5s` DRS Speed Boost |

### Shop Upgrades (`GameConfig.UPGRADES`)
| Upgrade ID | Name | Cost | Effect |
| :--- | :--- | :--- | :--- |
| `cargoPants` | Cargo Pants | `250 pts` | Carry up to 2 bottles (`12` puffs max) |
| `doubleNostril` | Double-Nostril Combo | `500 pts` | Double-tap Spray (2 puffs) → 2s invincible smash dash |
| `mentholNozzle` | Premium Menthol Nozzle | `800 pts` | `-40%` tolerance penalty on panic sprays (`+0.12x` vs `+0.20x`) |

### Custom Skins (`GameConfig.SKINS`)
| Skin ID | Slovak Name | Cost |
| :--- | :--- | :--- |
| `default` | Pohodlná mikina | `0 pts` (Unlocked) |
| `tesco` | Tesco uniforma | `200 pts` |
