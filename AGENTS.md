# Muconasal Run — Engineering & Architecture Rules

## 1. Tech Stack

- **Build Tool:** Vite
- **Language:** TypeScript (`strict: true`, no implicit `any`)
- **Rendering:** Vanilla HTML5 Canvas 2D (no heavy game frameworks like Phaser)
- **Audio:** Native Web Audio API (using `BiquadFilterNode` for real-time muffled congestion effects)
- **Persistence:** Browser `localStorage` via a typed `StorageManager`

## 2. OOP & Code Architecture

- **Class Hierarchy & Polymorphism:**
  - All world objects extend an abstract `Entity` class (`src/entities/base/Entity.ts`) implementing `IPoolable`.
  - Obstacles extend abstract `Hazard` (`onPlayerHit(player: Player): void`).
  - Collectibles extend abstract `Pickup` (`onCollect(player: Player): void`).
  - Avoid `switch` statements on entity types in `GameEngine` or `CollisionSystem`.
- **Composition Over Monoliths:**
  - Keep `Player` focused on physics, hitboxes, and animation state.
  - Delegate domain logic to composed systems: `BreathingSystem` (air/tolerance) and `BottleSystem` (ammo/desperation shake).
- **Centralized Configuration:**
  - Store all physics constants, drain rates, thresholds, and asset keys in `src/config/GameConfig.ts` as `readonly` constants. Never scatter magic numbers or magic strings across classes.

## 3. Folder Structure

```text
src/
├── main.ts                 # Bootstrap, canvas resize, orientation handling
├── config/GameConfig.ts    # Constants & asset keys
├── core/                   # GameEngine, ObjectPool<T>, InputManager, AudioManager, StorageManager
├── entities/               # base/ (Entity, Hazard, Pickup), Player, BoyfriendNPC, hazards/, pickups/
├── systems/                # BreathingSystem, BottleSystem, SpawnerSystem, CollisionSystem, ParallaxRenderer
└── ui/                     # HudRenderer, OverlayManager
```

## 4. Mobile Optimization Standards (60 FPS Target)

- **DPI Scaling:** Cap `window.devicePixelRatio` at `2` when sizing the canvas backing store.
- **Frame-Rate Independence:** All movement, timers, and drain calculations must use delta-time (`dt` in seconds) so 60Hz and 120Hz mobile screens behave identically.
- **Zero GC Stutters:** Use `ObjectPool<T>` for all hazards, pickups, and particles. Never instantiate/destroy entities every frame during gameplay.
- **Lightweight Visuals:** Never use real-time CSS `blur()` or Canvas `shadowBlur` in the render loop. Render congestion fog/vignette using a pre-baked radial gradient drawn with `globalAlpha`.
- **Touch & iOS Safari:**
  - Apply `touch-action: none` and `user-select: none` to the canvas.
  - Use `pointerdown` / `pointerup` events for zero-delay touch input.
  - Unlock the Web Audio `AudioContext` on the first user interaction ("PLAY" tap).

## Reference Docs (Read on Demand)

- `docs/assets.md` — Sprite dimensions, animation frames, and audio file keys.
- `docs/balancing.md` — Exact drain curves, spawn rates, and shop prices.
- `docs/development.md` — Development workflow, branching strategy, and release process.

## 5. Documentation Maintenance

Sync `docs/` ONLY when completing a feature, balance pass, or structural change (skip for bug fixes, formatting, or internal refactors):

- **New/changed entities, hitboxes, skins, dogs, biomes, or audio keys** → update `docs/assets.md`
- **Changes to physics, drain/tolerance math, level targets, spawn weights, or shop costs in `GameConfig.ts`** → update `docs/balancing.md`
- **New folders, scripts, test suites, or extension/release steps** → update `docs/development.md`

Keep edits concise (update existing tables/lists rather than adding long prose), and only sync docs after `npm run build` and `npm test` pass.

## 6. Language & Localization (Slovak Only)

- **All player-facing text MUST be in natural Slovak** with proper diacritics (`á, č, ď, é, í, ĺ, ľ, ň, ó, ô, ŕ, š, ť, ú, ý, ž`).
- This applies to **every** visible string across the entire game:
  - HTML/DOM UI: page `<title>`, rotate-phone prompt, menus, level selector, shop items, victory/game-over screens, and buttons (`OverlayManager`).
  - Canvas-drawn text: HUD labels, floating callouts, QTE prompts, hazard/NPC badges and speech bubbles (e.g., `"Prepáč láska!"` instead of `"SORRY BABE!"`, `"ZATVORENÉ"` instead of `"CLOSED"`, `"POTRAS!"` instead of `"SHAKE!"`).
- **Centralize all UI strings** in `src/config/GameConfig.ts` (or a dedicated `src/config/Strings.ts`)—never hardcode display text inside entity or UI classes.
- **Keep code in English:** TypeScript identifiers, filenames, types, comments, tests, and `docs/` remain in English.
- **Font safety:** Use fonts with full Latin-Extended (`latin-ext`) support so Slovak diacritics render cleanly on both DOM and HTML5 Canvas.

## 7. Git, Commits & Versioning

- **Branching:** Always branch off `main` using `feat/<name>`, `fix/<issue>`, or `balance/<area>`. Never commit directly to `main`.
- **Commit Messages (Conventional Commits):** Use `<type>(<scope>): <short imperative summary>` in English (e.g., `feat(i18n): localize HUD and menus to Slovak`, `balance(breathing): adjust tolerance decay`, `fix(ios): prevent zoom on rapid spray taps`).
  - Allowed types: `feat`, `fix`, `balance`, `refactor`, `docs`, `test`, `chore`.
- **Semantic Versioning (`package.json`):** Use `0.x.y` until v1.0 launch:
  - `PATCH` (`0.1.x`) — bug fixes, small balance tweaks, or text/asset fixes.
  - `MINOR` (`0.x.0`) — new biomes, hazards, pickups, dogs, or shop upgrades.
  - Tag releases on `main` as `vX.Y.Z` after merging.
- **Agent Git Guardrails:** Never run `git commit`, `git push`, or `git tag` unless explicitly asked. Never force-push or rewrite history. Always verify `npm run build` and `npm test` pass before proposing a commit.
