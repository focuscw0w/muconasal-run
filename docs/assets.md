# Muconasal Run — Assets, Dimensions & Audio Keys

> **Source of Truth:** All dimensions, skin palettes, dog companions, zone colors, and audio keys are centralized in `src/config/GameConfig.ts`. Keep this document synchronized after every visual or audio change.

## 1. Virtual Canvas & Rendering Pipeline

- **Logical Resolution:** `960 × 540` (16:9 landscape), letterboxed/scaled cleanly to viewport.
- **Backing Store DPR Cap:** `Math.min(window.devicePixelRatio || 1, 2)` (`GameConfig.MAX_DPR = 2`).
- **Ground Plane:** `Y = 446` (`GameConfig.GROUND_Y`).
- **Art Pipeline:** Procedural HTML5 Canvas 2D vector/shape rendering matched to real-life photos in `reference-photos/`, with **zero** real-time CSS `blur()` or Canvas `shadowBlur`.
- **Typography & Localization:** `Baloo 2` (display) + `Nunito` (body/HUD, `latin-ext`) → `Segoe UI` / system-ui fallback (`CANVAS_FONT_FAMILY` in `src/config/Strings.ts`) styled in a classic 2014 2D cartoon arcade parchment-and-wood aesthetic. All player-facing strings live in `src/config/Strings.ts`.
- **Congestion Vignette:** Pre-baked radial gradient offscreen canvas (`960 × 540`) created once in `ParallaxRenderer.bakeFogTexture()` and drawn via `ctx.globalAlpha`.

---

## 2. Entity Logical Dimensions & Hitboxes

| Entity | File | Logical Size (`W × H`) | Visual / Photo Reference Notes |
| :--- | :--- | :--- | :--- |
| **Player (Standing)** | `src/entities/Player.ts` | `46 × 78` | Matched to `reference-photos/girlfriend.png`: long flowing dark chestnut wavy hair (`#422217` / `#6b3a27`), hazel eyes with subtle winged liner, Cozy Hoodie default. |
| **Player (Ducking)** | `src/entities/Player.ts` | `46 × 44` | Slides safely under mid-height Pollen Clouds (`Y = 350`) with flowing hair streaming behind. |
| **Dog Companion (Benny & Max)** | `src/entities/DogCompanion.ts` | `52 × 36` | Immune companions matched to `reference-photos/dogs.jpg`: **Benny** (cream Labrador, dark collar + red tag, offset `-66px`) and **Max** (black & white speckled Spaniel, flapping fluffy black ears, offset `+62px`). |
| **Boyfriend NPC** | `src/entities/BoyfriendNPC.ts` | `52 × 84` | Matched to `reference-photos/boyfriend-with-girlfriend.png`: short light-brown hair, trimmed beard, cream-and-navy diamond-patterned shirt. Modes: `helpful` (`"CHYŤ!"`) & `oblivious` (`"Prepáč láska!"`). |
| **Max Verstappen NPC** | `src/entities/VerstappenNPC.ts` | `54 × 86` | Unlockable Shop NPC (`FriendlyNpc`): navy Red Bull Racing overalls with red stripes, `#1` cap, waving checkered F1 flag, `"MAX #1"` → `"Simply lovely!"` bubble. |
| **Pollen Cloud** | `src/entities/hazards/PollenCloud.ts` | `76 × 48` | Floating at `Y = 350` (mid) or `Y = 295` (high) with vertical bob (`±6px`). |
| **AC Draft** | `src/entities/hazards/AcDraft.ts` | `112 × 62` | Ground frost zone with animated wind ribbons and `❄ KLÍMA` badge. |
| **Onion / Dust** | `src/entities/hazards/OnionDust.ts` | `54 × 42` | Variants: `'onion'` (chopping board + purple rings + fumes) and `'dust'` (dust bunny). |
| **Closed Pharmacy Sign** | `src/entities/hazards/PharmacySign.ts` | `56 × 92` | Tall A-frame barrier with crossed-out green cross & red `ZATVORENÉ` banner. |
| **Backup Bottle** | `src/entities/pickups/BackupBottle.ts` | `46 × 46` | Prop variants: `'pocket'`, `'purse'`, `'cushion'`, `'tossed'`. |
| **Muconasal Plus** | `src/entities/pickups/MuconasalPlus.ts` | `44 × 48` | Pulsing cyan concentric halo + blue premium bottle. |
| **Hot Tea** | `src/entities/pickups/HotTea.ts` | `48 × 46` | Orange mug with animated steam on wooden bench top. |
| **Pack of Tissues** | `src/entities/pickups/TissuePack.ts` | `40 × 40` | Sky-blue pocket pack with peeking white tissue. |
| **Saline Spray** | `src/entities/pickups/SalineSpray.ts` | `40 × 40` | Muted gray squeeze bottle labeled `NaCl`. |
| **Golden Coin** | `src/entities/pickups/GoldenTissue.ts` | `32 × 32` | Chunky cartoon gold coin with dark outline, glossy rim, and centered `$` emblem. |

---

## 3. Player Animation States & Skins

### Animation States (`PlayerAnimState`)
1. `running` — Alternating sinusoidal leg swing (`runCycle`), vertical stride bob, animated flowing chestnut waves.
2. `jumping` / `ducking` — Mid-air tucked stride (`jumping`) or low crouched slide (`ducking`).
3. `spraying` — Raised arm holding nasal spray bottle + translucent teal menthol aura (cyan aura during Double-Nostril Dash).
4. `sneezing` — Leaned-back recoil, squinting eyes, open mouth, red nose highlight.

*(When `breathing.isCongested` or `air <= 0`, the runner's nose turns bright red. Character stops completely behind Game Over / Victory modals with zero shaking.)*

### Unlockable Skin Palettes (`GameConfig.SKINS`)

| Skin ID | Display Name | Top | Bottom | Accent / Scarf | Hair (`Base / Highlight`) | Shoes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `default` | Pohodlná mikina | `#1e2028` | `#111827` | `#334155` | `#422217` / `#6b3a27` | `#f8fafc` |
| `tesco` | Tesco uniforma | `#00539f` (red collar/stripe + white badge) | `#0f172a` | `#ee1c2e` | `#422217` / `#6b3a27` | `#f8fafc` |

### Unlockable Vehicles (`GameConfig.VEHICLES`, rendered in `Player.ts`)
When driving any vehicle, active dogs (`benny`, `max`, or both) ride inside with animated pop-up heads and flapping ears instead of running separately on the ground.

| Vehicle ID | Slovak Name | Visual Style |
| :--- | :--- | :--- |
| `kiaSportage` | Zelená Kia Sportage | Forest-green SUV (`#15803d`), boomerang LED headlights, alloy wheels, open sunroof/windows with Benny & Max popping out |
| `formula1` | Formula 1 (Red Bull) | Matched to `reference-photos/formula.jpg`: midnight navy chassis (`#141d38`), yellow nose & airbox with crimson bull, halo, white-wall Pirelli slicks, Benny & Max peeking out |

---

## 4. Vacation Maps & Visual Layers (`GameConfig.ZONES`)

Parallax layer speeds relative to `worldSpeed`: Far `0.14x`, Mid `0.42x`, Ground `1.0x`. Each map can be played individually as a dedicated Level or chained sequentially in Endless Mode (crossfading over `85m`).

| Level | Zone ID | Display Name | Endless Start | Midground Props / Weather |
| :--- | :--- | :--- | :--- | :--- |
| **1** | `crete` | Kréta | `0m` | Sunlit Greek sky, turquoise Aegean sea, whitewashed blue-domed houses, bougainvillea, olive trees, soaring seagulls |
| **2** | `antalya` | Antalya | `400m` | Golden-hour sunset over the bay, Taurus Mountains, swaying palm trees, Kaleiçi terracotta villas, striped parasols |

---

## 5. Audio Keys & Drop-In Custom Pack (`GameConfig.AUDIO_ASSETS`)

All audio routes through a master `BiquadFilterNode` (`type = 'lowpass'`, `20000 Hz` clear → `620 Hz` congested). Drop custom `.mp3` files into `public/audio/` matching the paths below to override the built-in procedural Web Audio synth:

| `AudioKey` | Drop-in Path | Built-in Synth Fallback |
| :--- | :--- | :--- |
| `spray` | `public/audio/spray.mp3` | High-pass noise burst (`psst`) + menthol chime |
| `sniff` | `public/audio/sniff.mp3` | Band-pass inhale noise + rising triangle |
| `sneeze` | `public/audio/sneeze.mp3` | Rising inhale + explosive band-pass burst |
| `sorryBabe` | `public/audio/sorry-babe.mp3` | Two-syllable playful descending cadence |
| `rattle` | `public/audio/rattle.mp3` | Double high-band plastic click bursts |
| `salineSqueak` | `public/audio/saline-squeak.mp3` | Comedic up-then-down rubber sine squeak |
| `jump` | `public/audio/jump.mp3` | Crisp upward sine sweep |
| `dash` | `public/audio/dash.mp3` | Band-pass jet whoosh + rising sawtooth |
| `pickup` | `public/audio/pickup.mp3` | Two-note ascending triangle arpeggio |
| `hit` | `public/audio/hit.mp3` | Low sawtooth impact thud + low-pass noise |
| `tea` | `public/audio/tea.mp3` | Warm soothing sine chord sweep |
| `muconasalPlus` | `public/audio/muconasal-plus.mp3` | Three-note bright power-up fanfare |
| `goldenTissue` | `public/audio/golden-tissue.mp3` | High sparkle chime |
| `gameOver` | `public/audio/game-over.mp3` | Three-step descending wind-down tone |
| `bark` | `public/audio/bark.mp3` | Cheerful playful double dog bark (Benny & Max) |
| `levelComplete` | `public/audio/level-complete.mp3` | Major chord arpeggio victory fanfare |
| `f1Zoom` | `public/audio/f1-zoom.mp3` | High-revving Formula 1 flyby & DRS turbo whoosh (Max Verstappen) |
