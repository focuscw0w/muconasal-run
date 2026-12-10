import { GameConfig, type LevelId } from '../config/GameConfig';
import { ObjectPool } from '../core/ObjectPool';
import type { Entity } from '../entities/base/Entity';
import type { FriendlyNpc } from '../entities/base/FriendlyNpc';
import type { Hazard } from '../entities/base/Hazard';
import type { Pickup } from '../entities/base/Pickup';
import { BoyfriendNPC, type BoyfriendMode } from '../entities/BoyfriendNPC';
import { Particle } from '../entities/Particle';
import { VerstappenNPC } from '../entities/VerstappenNPC';
import { AcDraft } from '../entities/hazards/AcDraft';
import { OnionDust, type OnionDustVariant } from '../entities/hazards/OnionDust';
import { PharmacySign } from '../entities/hazards/PharmacySign';
import { PollenCloud } from '../entities/hazards/PollenCloud';
import { BackupBottle, type BottlePropType } from '../entities/pickups/BackupBottle';
import { GoldenTissue } from '../entities/pickups/GoldenTissue';
import { HotTea } from '../entities/pickups/HotTea';
import { MuconasalPlus } from '../entities/pickups/MuconasalPlus';
import { SalineSpray } from '../entities/pickups/SalineSpray';
import { TissuePack } from '../entities/pickups/TissuePack';

const BOTTLE_PROPS: readonly BottlePropType[] = ['pocket', 'purse', 'cushion'];

/**
 * Manages object-pooled spawning & zero-GC in-place recycling for all
 * hazards, pickups, Boyfriend NPC encounters, and particles.
 */
export class SpawnerSystem {
  private readonly pollenPool = new ObjectPool(() => new PollenCloud(), GameConfig.POOL_SIZE_HAZARDS);
  private readonly acPool = new ObjectPool(() => new AcDraft(), GameConfig.POOL_SIZE_HAZARDS);
  private readonly onionPool = new ObjectPool(() => new OnionDust(), GameConfig.POOL_SIZE_HAZARDS);
  private readonly pharmacyPool = new ObjectPool(() => new PharmacySign(), GameConfig.POOL_SIZE_HAZARDS);

  private readonly backupBottlePool = new ObjectPool(() => new BackupBottle(), GameConfig.POOL_SIZE_PICKUPS);
  private readonly muconasalPlusPool = new ObjectPool(() => new MuconasalPlus(), 4);
  private readonly hotTeaPool = new ObjectPool(() => new HotTea(), 4);
  private readonly tissuePackPool = new ObjectPool(() => new TissuePack(), GameConfig.POOL_SIZE_PICKUPS);
  private readonly salinePool = new ObjectPool(() => new SalineSpray(), GameConfig.POOL_SIZE_PICKUPS);
  private readonly goldenTissuePool = new ObjectPool(() => new GoldenTissue(), GameConfig.POOL_SIZE_PICKUPS);

  private readonly boyfriendPool = new ObjectPool(() => new BoyfriendNPC(), GameConfig.POOL_SIZE_BF);
  private readonly verstappenPool = new ObjectPool(
    () => new VerstappenNPC(),
    GameConfig.POOL_SIZE_VERSTAPPEN
  );
  private readonly particlePool = new ObjectPool(() => new Particle(), GameConfig.POOL_SIZE_PARTICLES);

  public readonly activeHazards: Hazard[] = [];
  public readonly activePickups: Pickup[] = [];
  public readonly activeNpcs: FriendlyNpc[] = [];
  public readonly activeParticles: Particle[] = [];

  private hazardTimer: number = GameConfig.INITIAL_SPAWN_COOLDOWN;
  private pickupTimer = 2.0;
  private goldenTimer: number = GameConfig.GOLDEN_TISSUE_INTERVAL_SEC;
  private nextBoyfriendMeters: number = GameConfig.BOYFRIEND_FIRST_SPAWN_MIN_METERS;
  private nextVerstappenMeters: number = GameConfig.VERSTAPPEN_FIRST_SPAWN_MIN_METERS;

  public reset(): void {
    this.pollenPool.releaseAll();
    this.acPool.releaseAll();
    this.onionPool.releaseAll();
    this.pharmacyPool.releaseAll();

    this.backupBottlePool.releaseAll();
    this.muconasalPlusPool.releaseAll();
    this.hotTeaPool.releaseAll();
    this.tissuePackPool.releaseAll();
    this.salinePool.releaseAll();
    this.goldenTissuePool.releaseAll();

    this.boyfriendPool.releaseAll();
    this.verstappenPool.releaseAll();
    this.particlePool.releaseAll();

    this.activeHazards.length = 0;
    this.activePickups.length = 0;
    this.activeNpcs.length = 0;
    this.activeParticles.length = 0;

    this.hazardTimer = GameConfig.INITIAL_SPAWN_COOLDOWN;
    this.pickupTimer = 2.1;
    this.goldenTimer = GameConfig.GOLDEN_TISSUE_INTERVAL_SEC;
    this.nextBoyfriendMeters = this.randomRange(
      GameConfig.BOYFRIEND_FIRST_SPAWN_MIN_METERS,
      GameConfig.BOYFRIEND_FIRST_SPAWN_MAX_METERS
    );
    this.nextVerstappenMeters = this.randomRange(
      GameConfig.VERSTAPPEN_FIRST_SPAWN_MIN_METERS,
      GameConfig.VERSTAPPEN_FIRST_SPAWN_MAX_METERS
    );
  }

  public update(
    dt: number,
    worldSpeed: number,
    distanceMeters: number,
    currentPuffs: number,
    activeZoneId: LevelId,
    verstappenEnabled = false
  ): void {
    // 1. Update active entities and compact inactive ones in-place (zero allocation)
    this.updateList(this.activeHazards, dt, worldSpeed);
    this.updateList(this.activePickups, dt, worldSpeed);
    this.updateList(this.activeNpcs, dt, worldSpeed);
    this.updateList(this.activeParticles, dt, worldSpeed);

    if (worldSpeed <= 0) return;

    // 2. Boyfriend NPC encounter
    if (distanceMeters >= this.nextBoyfriendMeters) {
      this.spawnBoyfriend();
      this.nextBoyfriendMeters =
        distanceMeters +
        this.randomRange(
          GameConfig.BOYFRIEND_MIN_INTERVAL_METERS,
          GameConfig.BOYFRIEND_MAX_INTERVAL_METERS
        );
      this.hazardTimer = Math.max(this.hazardTimer, 1.35);
      // Avoid overlapping Verstappen on the exact same spot
      if (this.nextVerstappenMeters - distanceMeters < 45) {
        this.nextVerstappenMeters = distanceMeters + 55;
      }
    }

    // 2b. Unlockable Max Verstappen NPC encounter
    if (verstappenEnabled && distanceMeters >= this.nextVerstappenMeters) {
      this.spawnVerstappen();
      this.nextVerstappenMeters =
        distanceMeters +
        this.randomRange(
          GameConfig.VERSTAPPEN_MIN_INTERVAL_METERS,
          GameConfig.VERSTAPPEN_MAX_INTERVAL_METERS
        );
      this.hazardTimer = Math.max(this.hazardTimer, 1.25);
    }

    // 3. Hazard cadence (scales tighter with distance)
    this.hazardTimer -= dt;
    if (this.hazardTimer <= 0) {
      this.spawnHazardPattern(activeZoneId);
      const difficulty = Math.min(1, distanceMeters / 1600);
      const minGap = GameConfig.MIN_HAZARD_INTERVAL_SEC - difficulty * 0.2;
      const maxGap = GameConfig.MAX_HAZARD_INTERVAL_SEC - difficulty * 0.35;
      this.hazardTimer = this.randomRange(Math.max(0.68, minGap), Math.max(1.15, maxGap));
    }

    // 4. Pickups & power-ups cadence
    this.pickupTimer -= dt;
    if (this.pickupTimer <= 0) {
      this.spawnPickup(currentPuffs);
      this.pickupTimer = this.randomRange(
        GameConfig.PICKUP_INTERVAL_MIN_SEC,
        GameConfig.PICKUP_INTERVAL_MAX_SEC
      );
    }

    // 5. Golden Tissues currency trail
    this.goldenTimer -= dt;
    if (this.goldenTimer <= 0) {
      this.spawnGoldenTissueRibbon();
      this.goldenTimer = this.randomRange(2.2, 3.6);
    }
  }

  public spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    speed = 150,
    gravity = 160
  ): void {
    for (let i = 0; i < count; i++) {
      const p = this.particlePool.acquire();
      const angle = Math.random() * Math.PI * 2;
      const mag = speed * (0.35 + Math.random() * 0.75);
      p.spawn(
        x,
        y,
        Math.cos(angle) * mag,
        Math.sin(angle) * mag - 25,
        2.5 + Math.random() * 3.5,
        color,
        0.28 + Math.random() * 0.34,
        gravity
      );
      this.activeParticles.push(p);
    }
  }

  private spawnHazardPattern(activeZoneId: LevelId): void {
    const x = GameConfig.SPAWN_X;
    const isAntalya = activeZoneId === 'antalya';
    const roll = Math.random();

    // Crete: sunny olive pollen & coastal breeze; Antalya: slightly livelier resort AC drafts & obstacles
    const pollenChance = isAntalya ? 0.25 : 0.3;
    const acChance = pollenChance + (isAntalya ? 0.28 : 0.22);
    const onionChance = acChance + 0.24;

    if (roll < pollenChance) {
      const cloud = this.pollenPool.acquire();
      // Mid height forces ducking; high height lets grounded player run safely under
      const y = Math.random() < 0.65 ? GameConfig.POLLEN_FLOAT_Y_MID : GameConfig.POLLEN_FLOAT_Y_HIGH;
      cloud.spawn(x, y);
      this.activeHazards.push(cloud);

      // Reward ducking under mid pollen with a Golden Tissue on the ground
      if (y === GameConfig.POLLEN_FLOAT_Y_MID && Math.random() < 0.55) {
        const gt = this.goldenTissuePool.acquire();
        gt.spawn(x + 22, GameConfig.GROUND_Y - 38);
        this.activePickups.push(gt);
      }
      return;
    }

    if (roll < acChance) {
      const ac = this.acPool.acquire();
      ac.spawn(x);
      this.activeHazards.push(ac);
      return;
    }

    if (roll < onionChance) {
      const onion = this.onionPool.acquire();
      const variant: OnionDustVariant = Math.random() < 0.5 ? 'onion' : 'dust';
      onion.spawn(x, variant);
      this.activeHazards.push(onion);
      return;
    }

    // Closed Pharmacy Sign (tall ground barrier forcing a full-height jump)
    const sign = this.pharmacyPool.acquire();
    sign.spawn(x);
    this.activeHazards.push(sign);

    // Rare Muconasal Plus floating on the high jump arc above the Pharmacy Sign
    if (Math.random() < 0.22) {
      const plus = this.muconasalPlusPool.acquire();
      plus.spawn(x + 6, GameConfig.GROUND_Y - GameConfig.PHARMACY_SIGN_HEIGHT - 108);
      this.activePickups.push(plus);
    }
  }

  private spawnPickup(currentPuffs: number): void {
    const x = GameConfig.SPAWN_X + 60;
    const roll = Math.random();

    // Help players running low on bottle puffs (<=1 puff) find a Backup Bottle reliably
    const bottleChance = currentPuffs <= 1 ? 0.44 : 0.28;

    if (roll < bottleChance) {
      const bottle = this.backupBottlePool.acquire();
      const prop = BOTTLE_PROPS[Math.floor(Math.random() * BOTTLE_PROPS.length)] ?? 'pocket';
      bottle.spawnWithProp(x, GameConfig.GROUND_Y - 62, prop);
      this.activePickups.push(bottle);
      return;
    }

    if (roll < bottleChance + 0.1) {
      // Rare Muconasal Plus on a high jump arc
      const plus = this.muconasalPlusPool.acquire();
      plus.spawn(x, GameConfig.GROUND_Y - 195);
      this.activePickups.push(plus);
      return;
    }

    if (roll < bottleChance + 0.24) {
      // Uncommon Hot Tea sitting on a table/bench
      const tea = this.hotTeaPool.acquire();
      tea.spawn(x, GameConfig.GROUND_Y - 56);
      this.activePickups.push(tea);
      return;
    }

    if (roll < bottleChance + 0.54) {
      // Common Pack of Tissues in easy lane
      const tissues = this.tissuePackPool.acquire();
      tissues.spawn(x, GameConfig.GROUND_Y - 88);
      this.activePickups.push(tissues);
      return;
    }

    // Common Decoy Saline Spray
    const saline = this.salinePool.acquire();
    saline.spawn(x, GameConfig.GROUND_Y - 72);
    this.activePickups.push(saline);
  }

  private spawnGoldenTissueRibbon(): void {
    const count = 2 + Math.floor(Math.random() * 2);
    const highArc = Math.random() < 0.45;
    for (let i = 0; i < count; i++) {
      const gt = this.goldenTissuePool.acquire();
      const arcOffset = highArc ? Math.sin(((i + 0.5) / count) * Math.PI) * 90 : 0;
      gt.spawn(GameConfig.SPAWN_X + i * 48, GameConfig.GROUND_Y - 56 - arcOffset);
      this.activePickups.push(gt);
    }
  }

  private spawnBoyfriend(): void {
    const bf = this.boyfriendPool.acquire();
    const mode: BoyfriendMode = Math.random() < 0.58 ? 'helpful' : 'oblivious';
    bf.spawn(GameConfig.SPAWN_X + 40, mode, (originX, originY) => {
      this.launchBoyfriendGift(originX, originY);
    });
    this.activeNpcs.push(bf);
  }

  private spawnVerstappen(): void {
    const maxV = this.verstappenPool.acquire();
    maxV.spawn(GameConfig.SPAWN_X + 40);
    this.activeNpcs.push(maxV);
  }

  private launchBoyfriendGift(originX: number, originY: number): void {
    if (Math.random() < 0.55) {
      const bottle = this.backupBottlePool.acquire();
      bottle.propType = 'tossed';
      bottle.launchArc(
        originX,
        originY,
        GameConfig.BOYFRIEND_TOSS_VX,
        GameConfig.BOYFRIEND_TOSS_VY,
        GameConfig.BACKUP_BOTTLE_WIDTH,
        GameConfig.BACKUP_BOTTLE_HEIGHT
      );
      this.activePickups.push(bottle);
    } else {
      const tissues = this.tissuePackPool.acquire();
      tissues.launchArc(
        originX,
        originY,
        GameConfig.BOYFRIEND_TOSS_VX,
        GameConfig.BOYFRIEND_TOSS_VY,
        GameConfig.PICKUP_SIZE,
        GameConfig.PICKUP_SIZE
      );
      this.activePickups.push(tissues);
    }
    this.spawnParticles(originX, originY, 8, '#34d399', 120, 80);
  }

  private updateList<T extends Entity>(list: T[], dt: number, worldSpeed: number): void {
    let writeIdx = 0;
    for (let i = 0; i < list.length; i++) {
      const item = list[i]!;
      if (item.active) {
        item.update(dt, worldSpeed);
      }
      if (item.active) {
        list[writeIdx] = item;
        writeIdx++;
      } else {
        item.reset();
      }
    }
    list.length = writeIdx;
  }

  private randomRange(min: number, max: number): number {
    return min + Math.random() * (max - min);
  }
}
