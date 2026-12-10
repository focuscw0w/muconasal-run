# Muconasal Run — Development & Contribution Guide

## 1. Quick Start

### Prerequisites
- Node.js `20+` (verified on `v24.11.1`) and npm `10+`.

### Commands
```bash
npm install        # Install Vite, TypeScript, and Vitest
npm run dev        # Start local dev server (exposed on LAN for mobile phone testing via --host)
npm run build      # Strict TypeScript type-check (tsc --noEmit) + Vite production build
npm run preview    # Preview production build in dist/
npm test           # Run all Vitest unit tests once
npm run test:watch # Run Vitest in watch mode
```

---

## 2. Project Structure & Architectural Invariants

```text
src/
├── main.ts                 # Bootstrap, DPR<=2 canvas resize, orientation & visibility pause
├── style.css               # Mobile touch-action: none, portrait guard, level grid, shop/QTE/spray UI
├── config/
│   ├── GameConfig.ts       # Single source of truth for all readonly constants, biomes, dogs, skins, audio keys
│   └── Strings.ts          # Centralized Slovak player-facing strings & latin-ext CANVAS_FONT_FAMILY
├── core/                   # GameEngine, ObjectPool<T>, InputManager, AudioManager, StorageManager
├── entities/
│   ├── base/               # Abstract Entity (IPoolable), Hazard, Pickup, FriendlyNpc
│   ├── Player.ts           # Girlfriend runner + Vehicles (Kia Sportage, Red Bull F1) + pop-up dog heads
│   ├── DogCompanion.ts     # Immune running companions (Benny & Max when on foot)
│   ├── BoyfriendNPC.ts     # Photo-matched FriendlyNpc (Helpful arc-tosser / Oblivious phone blocker)
│   ├── VerstappenNPC.ts    # Unlockable FriendlyNpc (Red Bull F1 champion granting DRS boost + Air)
│   ├── Particle.ts         # Pooled FX particles
│   ├── hazards/            # PollenCloud, AcDraft, OnionDust, PharmacySign
│   └── pickups/            # BackupBottle, MuconasalPlus, HotTea, TissuePack, SalineSpray, GoldenTissue
├── systems/                # BreathingSystem, BottleSystem, SpawnerSystem, CollisionSystem, ParallaxRenderer
└── ui/                     # HudRenderer (Canvas + Level Goal bar), OverlayManager (Menu/Levels/Victory/Shop/GameOver)
tests/                      # Vitest suites (20 tests across Breathing, Bottle, ObjectPool, Collision, Storage)
docs/                       # Living reference docs (assets.md, balancing.md, development.md)
public/audio/               # Optional custom .mp3 drop-in clips
reference-photos/           # Real-life photo references used to style Girlfriend, Boyfriend, Benny & Max
```

### Key Rules (Enforced by `AGENTS.md`)
1. **Strict TypeScript:** Zero implicit `any`, `strict: true`, `noUncheckedIndexedAccess: true`.
2. **Polymorphic Dispatch Only:** Never add `switch` statements on entity types in `GameEngine` or `CollisionSystem`.
3. **Zero-GC Gameplay Loop:** Every world entity, particle, and HUD callout uses `ObjectPool<T>` and compacts active lists in-place.
4. **No Real-Time Blur:** Never use CSS `blur()` or Canvas `shadowBlur` in the render loop.
5. **Centralized Config & Slovak Localization:** Never hardcode gameplay numbers outside `src/config/GameConfig.ts` or player-facing text outside `src/config/Strings.ts`. Keep all UI/Canvas text in natural Slovak with `latin-ext` font support, while keeping code, tests, and `docs/` in English.
6. **Immune Companions:** `DogCompanion` entities are updated and rendered alongside `Player` and are intentionally excluded from `CollisionSystem` damage checks.

---

## 3. How to Extend the Game

### Adding a New Biome / Level
1. Add the new `LevelId` to `LevelId` union and `GameConfig.ZONES` in `src/config/GameConfig.ts` (including `levelNumber`, `targetMeters`, `clearBonusPoints`, and colors).
2. Add the new `LevelId` to `VALID_LEVELS` in `src/core/StorageManager.ts`.
3. Add far/mid/weather drawing logic for the biome in `src/systems/ParallaxRenderer.ts` and any biome hazard bias in `src/systems/SpawnerSystem.ts`.
4. Update `docs/assets.md` and `docs/balancing.md`.

### Adding a New Immune Dog Companion
1. Add the new `DogId` and `DogConfig` entry in `src/config/GameConfig.ts`, and add to `VALID_DOGS` in `src/core/StorageManager.ts`.
2. Add its procedural Canvas 2D renderer method in `src/entities/DogCompanion.ts`.
3. Update `docs/assets.md` and `docs/balancing.md`.

### Adding a New Hazard or Pickup
1. Add constants to `src/config/GameConfig.ts`.
2. Extend `Hazard` (`onPlayerHit(player)`) or `Pickup` (`onCollect(player)`).
3. Wire an `ObjectPool<T>` in `src/systems/SpawnerSystem.ts` and add unit test coverage in `tests/CollisionSystem.test.ts`.
4. Update `docs/assets.md` and `docs/balancing.md`.

---

## 4. Standing Documentation Rule

After every major feature, balance pass, or architectural change, update:
- `docs/assets.md` — New sprites/entities, sizes, palettes, biomes, or audio keys.
- `docs/balancing.md` — Changed curves, cooldowns, level goals, spawn weights, or prices.
- `docs/development.md` — New scripts, folders, testing workflows, or release notes (current maps: `crete`, `antalya`).

---

## 5. Branching & Release Workflow

- **Feature Branches:** Branch off `main` using `feat/<feature-name>`, `fix/<issue>`, or `balance/<area>`.
- **Pre-Merge Checklist:**
  1. `npm run build` passes with zero strict TypeScript warnings/errors.
  2. `npm test` passes 100%.
  3. Live browser check (desktop landscape + portrait orientation guard + zero console/404 errors).
  4. `docs/assets.md`, `docs/balancing.md`, and `docs/development.md` updated.
- **Release (GitHub Pages):** Pushing to `main` triggers `.github/workflows/deploy.yml`, which runs `npm ci`, `npm test`, and `npm run build` (using `base: './'`) and publishes `dist/` to GitHub Pages automatically. Enable **Settings → Pages → Source: GitHub Actions** once in the GitHub repository.
