import { Strings } from './Strings';

export type UpgradeId = 'cargoPants' | 'doubleNostril' | 'mentholNozzle';
export type SkinId = 'default' | 'tesco';
export type DogId = 'benny' | 'max';
export type VehicleId = 'none' | 'kiaSportage' | 'formula1';
export type PurchasableVehicleId = Exclude<VehicleId, 'none'>;
export type SpecialNpcId = 'verstappen';
export type LevelId = 'crete' | 'antalya';
export type PlayModeId = LevelId | 'endless';

export type AudioKey =
  | 'spray'
  | 'sniff'
  | 'sneeze'
  | 'sorryBabe'
  | 'rattle'
  | 'salineSqueak'
  | 'jump'
  | 'dash'
  | 'pickup'
  | 'hit'
  | 'tea'
  | 'muconasalPlus'
  | 'goldenTissue'
  | 'gameOver'
  | 'bark'
  | 'levelComplete'
  | 'f1Zoom';

export interface UpgradeConfig {
  readonly id: UpgradeId;
  readonly name: string;
  readonly description: string;
  readonly cost: number;
}

export interface SkinConfig {
  readonly id: SkinId;
  readonly name: string;
  readonly description: string;
  readonly cost: number;
  readonly swatch: string;
  readonly topColor: string;
  readonly bottomColor: string;
  readonly scarfColor: string;
  readonly hairColor: string;
  readonly hairHighlight: string;
  readonly shoeColor: string;
}

export interface DogConfig {
  readonly id: DogId;
  readonly name: string;
  readonly breed: string;
  readonly description: string;
  readonly cost: number;
  readonly swatch: string;
  readonly offsetX: number; // Horizontal offset relative to player X
}

export interface VehicleConfig {
  readonly id: PurchasableVehicleId;
  readonly name: string;
  readonly description: string;
  readonly cost: number;
  readonly swatch: string;
}

export interface SpecialNpcConfig {
  readonly id: SpecialNpcId;
  readonly name: string;
  readonly description: string;
  readonly cost: number;
  readonly swatch: string;
}

export interface ZoneConfig {
  readonly id: LevelId;
  readonly levelNumber: number;
  readonly name: string;
  readonly shortName: string;
  readonly startMeters: number; // Used in Endless Commute mode
  readonly targetMeters: number; // Finish goal when played as a Level
  readonly clearBonusPoints: number;
  readonly skyTop: string;
  readonly skyBottom: string;
  readonly farColor: string;
  readonly midColor: string;
  readonly groundTop: string;
  readonly groundBottom: string;
  readonly accentColor: string;
}

export const GameConfig = {
  // Virtual 16:9 Canvas & Frame Timing
  CANVAS_WIDTH: 960,
  CANVAS_HEIGHT: 540,
  MAX_DPR: 2,
  MAX_DT: 0.05,
  GROUND_Y: 446,

  // World & Distance Scaling
  PIXELS_PER_METER: 24,
  BASE_RUN_SPEED: 340, // px/sec
  MAX_RUN_SPEED: 590, // px/sec
  SPEED_INCREASE_PER_METER: 0.16, // px/sec per meter
  CONGESTED_SPEED_MULTIPLIER: 0.75, // -25% speed when 1-30% Air
  AC_DRAFT_SPEED_MULTIPLIER: 0.65, // -35% speed for 3s
  OBLIVIOUS_BF_SPEED_MULTIPLIER: 0.65, // slow for 1.5s
  STUMBLE_SPEED_MULTIPLIER: 0.72,
  MENTHOL_BOOST_SPEED_MULTIPLIER: 1.38,
  DOUBLE_NOSTRIL_SPEED_MULTIPLIER: 1.65,

  // Player Physics & Dimensions
  PLAYER_X: 192, // 20% of 960px
  PLAYER_WIDTH: 46,
  PLAYER_STAND_HEIGHT: 78,
  PLAYER_DUCK_HEIGHT: 44,
  GRAVITY: 2150, // px/sec^2
  FAST_FALL_GRAVITY_MULTIPLIER: 2.6,
  JUMP_INITIAL_VELOCITY: -640, // px/sec (short hop)
  JUMP_HOLD_ACCELERATION: -1180, // extra upward lift while holding jump
  JUMP_MAX_HOLD_TIME: 0.22, // seconds
  CONGESTED_JUMP_MULTIPLIER: 0.88,
  DUCK_DURATION_DEFAULT: 0.45,
  SWIPE_DOWN_THRESHOLD_PX: 28,
  HIT_INVULN_DURATION: 0.9,
  SPRAY_ANIM_DURATION: 0.42,
  SNEEZE_STUN_DURATION: 1.15,
  STUMBLE_DURATION: 0.85,

  // Immune Dog Companion Dimensions & Physics
  DOG_WIDTH: 52,
  DOG_HEIGHT: 36,
  DOG_JUMP_VELOCITY: -540,
  DOG_HAZARD_HOP_DISTANCE: 105,

  // Breathing Meter (0-100%) — Instant Game Over at 0%
  AIR_MAX: 100,
  AIR_START: 100,
  CONGESTION_THRESHOLD: 30, // 1% to 30% = Congested
  AIR_BASE_DRAIN_PER_SEC: 4.4,
  AIR_DRAIN_SCALE_PER_METER: 0.0022,
  AIR_MAX_BASE_DRAIN_PER_SEC: 8.6,

  // Rebound Congestion (Tolerance System)
  TOLERANCE_MIN: 1.0,
  TOLERANCE_MAX: 2.5,
  SMART_SPRAY_THRESHOLD: 35, // under 35% Air
  SMART_SPRAY_RECOVERY: 65, // +65% Air, 0 tolerance penalty
  MID_SPRAY_RECOVERY: 50, // 35%-60% Air, 0 tolerance penalty
  PANIC_SPRAY_THRESHOLD: 60, // above 60% Air -> Air to 100% + penalty
  PANIC_TOLERANCE_PENALTY: 0.2,
  MENTHOL_NOZZLE_PENALTY_REDUCTION: 0.4, // 40% reduction -> +0.12x
  TOLERANCE_COOLDOWN_DELAY: 10.0, // 10+ seconds without spraying
  TOLERANCE_DECAY_PER_SEC: 0.08,

  // Bottle Ammo, Double-Nostril Combo & Desperation Shake
  DEFAULT_MAX_PUFFS: 6,
  CARGO_PANTS_MAX_PUFFS: 12,
  DOUBLE_TAP_WINDOW_SECONDS: 0.3,
  DOUBLE_NOSTRIL_COST: 2,
  DOUBLE_NOSTRIL_DURATION: 2.0,
  SHAKE_REQUIRED_TAPS: 4,
  SHAKE_AIR_RECOVERY: 18, // +18% Air once per empty bottle

  // Hazards
  POLLEN_AIR_DRAIN: 25,
  POLLEN_FOG_BURST: 0.55,
  POLLEN_WIDTH: 76,
  POLLEN_HEIGHT: 48,
  POLLEN_FLOAT_Y_MID: 350, // must duck or stay grounded underneath
  POLLEN_FLOAT_Y_HIGH: 295,

  AC_DRAFT_DURATION: 3.0,
  AC_DRAFT_WIDTH: 112,
  AC_DRAFT_HEIGHT: 62,

  ONION_DUST_WIDTH: 54,
  ONION_DUST_HEIGHT: 42,
  SNEEZE_QTE_DURATION: 1.5,
  SNEEZE_QTE_REQUIRED_TAPS: 3,
  SNEEZE_FAIL_AIR_PENALTY: 14,

  PHARMACY_SIGN_WIDTH: 56,
  PHARMACY_SIGN_HEIGHT: 92,
  PHARMACY_SIGN_AIR_PENALTY: 30,

  // Pickups
  PICKUP_SIZE: 40,
  BACKUP_BOTTLE_WIDTH: 46,
  BACKUP_BOTTLE_HEIGHT: 46,
  MUCONASAL_PLUS_BOOST_DURATION: 4.0,
  HOT_TEA_FREEZE_DURATION: 10.0,
  SALINE_AIR_RECOVERY: 3,
  GOLDEN_TISSUE_SIZE: 32,
  GOLDEN_TISSUE_POINTS: 15,
  DISTANCE_POINTS_DIVISOR: 10, // 1 shop point per 10 meters run

  // Boyfriend NPC (frequent vacation appearances!)
  BOYFRIEND_WIDTH: 52,
  BOYFRIEND_HEIGHT: 84,
  BOYFRIEND_FIRST_SPAWN_MIN_METERS: 80,
  BOYFRIEND_FIRST_SPAWN_MAX_METERS: 130,
  BOYFRIEND_MIN_INTERVAL_METERS: 140,
  BOYFRIEND_MAX_INTERVAL_METERS: 210,
  BOYFRIEND_TOSS_TRIGGER_X: 730,
  BOYFRIEND_OBLIVIOUS_SLOW_DURATION: 1.5,
  BOYFRIEND_TOSS_GRAVITY: 1180,
  BOYFRIEND_TOSS_VY: -560,
  BOYFRIEND_TOSS_VX: -135,

  // Max Verstappen NPC (unlockable in Shop — grants DRS Turbo Boost + Air)
  VERSTAPPEN_WIDTH: 54,
  VERSTAPPEN_HEIGHT: 86,
  VERSTAPPEN_FIRST_SPAWN_MIN_METERS: 120,
  VERSTAPPEN_FIRST_SPAWN_MAX_METERS: 180,
  VERSTAPPEN_MIN_INTERVAL_METERS: 200,
  VERSTAPPEN_MAX_INTERVAL_METERS: 300,
  VERSTAPPEN_BOOST_DURATION: 2.5,
  VERSTAPPEN_AIR_RECOVERY: 25,
  POOL_SIZE_VERSTAPPEN: 2,

  // Spawner & Pool Sizes
  SPAWN_X: 1040,
  DESPAWN_X: -180,
  INITIAL_SPAWN_COOLDOWN: 1.35,
  MIN_HAZARD_INTERVAL_SEC: 0.95,
  MAX_HAZARD_INTERVAL_SEC: 1.75,
  PICKUP_INTERVAL_MIN_SEC: 2.1,
  PICKUP_INTERVAL_MAX_SEC: 3.4,
  GOLDEN_TISSUE_INTERVAL_SEC: 1.9,
  POOL_SIZE_HAZARDS: 8,
  POOL_SIZE_PICKUPS: 10,
  POOL_SIZE_PARTICLES: 96,
  POOL_SIZE_BF: 2,
  POOL_SIZE_CALLOUTS: 16,

  // Audio Low-Pass Filter (BiquadFilterNode)
  AUDIO_FILTER_CLEAR_HZ: 20000,
  AUDIO_FILTER_CONGESTED_HZ: 620,
  AUDIO_FILTER_RAMP_TIME: 0.14,
  AUDIO_MASTER_GAIN: 0.72,
  AUDIO_ASSETS: {
    spray: './audio/spray.mp3',
    sniff: './audio/sniff.mp3',
    sneeze: './audio/sneeze.mp3',
    sorryBabe: './audio/sorry-babe.mp3',
    rattle: './audio/rattle.mp3',
    salineSqueak: './audio/saline-squeak.mp3',
    jump: './audio/jump.mp3',
    dash: './audio/dash.mp3',
    pickup: './audio/pickup.mp3',
    hit: './audio/hit.mp3',
    tea: './audio/tea.mp3',
    muconasalPlus: './audio/muconasal-plus.mp3',
    goldenTissue: './audio/golden-tissue.mp3',
    gameOver: './audio/game-over.mp3',
    bark: './audio/bark.mp3',
    levelComplete: './audio/level-complete.mp3',
    f1Zoom: './audio/f1-zoom.mp3',
  } as const satisfies Record<AudioKey, string>,

  // Storage
  STORAGE_KEY: 'muconasal_run_save_v1',

  // 2 Vacation Maps / Levels (also chained in Endless Mode)
  ZONES: [
    {
      id: 'crete',
      levelNumber: 1,
      name: Strings.zones.crete.name,
      shortName: Strings.zones.crete.shortName,
      startMeters: 0,
      targetMeters: 450,
      clearBonusPoints: 150,
      skyTop: '#1d70b8',
      skyBottom: '#9ad8f8',
      farColor: '#22a6b3',
      midColor: '#f8fafc',
      groundTop: '#e7d3b1',
      groundBottom: '#b89463',
      accentColor: '#2563eb',
    },
    {
      id: 'antalya',
      levelNumber: 2,
      name: Strings.zones.antalya.name,
      shortName: Strings.zones.antalya.shortName,
      startMeters: 400,
      targetMeters: 700,
      clearBonusPoints: 250,
      skyTop: '#4c1d59',
      skyBottom: '#fb923c',
      farColor: '#6d3b6e',
      midColor: '#2b1b3d',
      groundTop: '#d6a77a',
      groundBottom: '#8c5a3c',
      accentColor: '#fde047',
    },
  ] as readonly ZoneConfig[],

  // Shop Upgrades
  UPGRADES: [
    {
      id: 'cargoPants',
      name: Strings.upgrades.cargoPants.name,
      description: Strings.upgrades.cargoPants.description,
      cost: 250,
    },
    {
      id: 'doubleNostril',
      name: Strings.upgrades.doubleNostril.name,
      description: Strings.upgrades.doubleNostril.description,
      cost: 500,
    },
    {
      id: 'mentholNozzle',
      name: Strings.upgrades.mentholNozzle.name,
      description: Strings.upgrades.mentholNozzle.description,
      cost: 800,
    },
  ] as readonly UpgradeConfig[],

  // Immune Running Dog Companions (matched to reference-photos/dogs.jpg)
  DOGS: [
    {
      id: 'benny',
      name: Strings.dogs.benny.name,
      breed: Strings.dogs.benny.breed,
      description: Strings.dogs.benny.description,
      cost: 200,
      swatch: '#f3ecd8',
      offsetX: -66,
    },
    {
      id: 'max',
      name: Strings.dogs.max.name,
      breed: Strings.dogs.max.breed,
      description: Strings.dogs.max.description,
      cost: 200,
      swatch: '#1e293b',
      offsetX: 62,
    },
  ] as readonly DogConfig[],

  // Unlockable Skins (default matched to reference-photos/girlfriend.png + Tesco employee uniform)
  SKINS: [
    {
      id: 'default',
      name: Strings.skins.default.name,
      description: Strings.skins.default.description,
      cost: 0,
      swatch: '#1e2028',
      topColor: '#1e2028',
      bottomColor: '#111827',
      scarfColor: '#334155',
      hairColor: '#422217',
      hairHighlight: '#6b3a27',
      shoeColor: '#f8fafc',
    },
    {
      id: 'tesco',
      name: Strings.skins.tesco.name,
      description: Strings.skins.tesco.description,
      cost: 200,
      swatch: '#00539f',
      topColor: '#00539f',
      bottomColor: '#0f172a',
      scarfColor: '#ee1c2e',
      hairColor: '#422217',
      hairHighlight: '#6b3a27',
      shoeColor: '#f8fafc',
    },
  ] as readonly SkinConfig[],

  // Unlockable Vehicles (girlfriend drives; active dogs pop their heads out!)
  VEHICLES: [
    {
      id: 'kiaSportage',
      name: Strings.vehicles.kiaSportage.name,
      description: Strings.vehicles.kiaSportage.description,
      cost: 350,
      swatch: '#15803d',
    },
    {
      id: 'formula1',
      name: Strings.vehicles.formula1.name,
      description: Strings.vehicles.formula1.description,
      cost: 650,
      swatch: '#172554',
    },
  ] as readonly VehicleConfig[],

  // Unlockable Special Track NPCs
  SPECIAL_NPCS: [
    {
      id: 'verstappen',
      name: Strings.npcs.verstappen.name,
      description: Strings.npcs.verstappen.description,
      cost: 450,
      swatch: '#dc2626',
    },
  ] as readonly SpecialNpcConfig[],
} as const;

export function getSkinConfig(skinId: SkinId): SkinConfig {
  const found = GameConfig.SKINS.find((s) => s.id === skinId);
  return found ?? GameConfig.SKINS[0]!;
}

export function getUpgradeConfig(upgradeId: UpgradeId): UpgradeConfig {
  const found = GameConfig.UPGRADES.find((u) => u.id === upgradeId);
  return found ?? GameConfig.UPGRADES[0]!;
}

export function getDogConfig(dogId: DogId): DogConfig {
  const found = GameConfig.DOGS.find((d) => d.id === dogId);
  return found ?? GameConfig.DOGS[0]!;
}

export function getVehicleConfig(vehicleId: PurchasableVehicleId): VehicleConfig {
  const found = GameConfig.VEHICLES.find((v) => v.id === vehicleId);
  return found ?? GameConfig.VEHICLES[0]!;
}

export function getSpecialNpcConfig(npcId: SpecialNpcId): SpecialNpcConfig {
  const found = GameConfig.SPECIAL_NPCS.find((n) => n.id === npcId);
  return found ?? GameConfig.SPECIAL_NPCS[0]!;
}

export function getZoneById(zoneId: LevelId): ZoneConfig {
  const found = GameConfig.ZONES.find((z) => z.id === zoneId);
  return found ?? GameConfig.ZONES[0]!;
}

export function getNextLevel(currentId: LevelId): ZoneConfig | null {
  const idx = GameConfig.ZONES.findIndex((z) => z.id === currentId);
  if (idx < 0 || idx >= GameConfig.ZONES.length - 1) return null;
  return GameConfig.ZONES[idx + 1] ?? null;
}
