import {
  GameConfig,
  getDogConfig,
  getNextLevel,
  getSkinConfig,
  getSpecialNpcConfig,
  getUpgradeConfig,
  getVehicleConfig,
  type DogId,
  type LevelId,
  type PlayModeId,
  type PurchasableVehicleId,
  type SkinId,
  type SpecialNpcId,
  type UpgradeId,
  type VehicleId,
} from '../config/GameConfig';

export interface SaveData {
  currency: number;
  bestDistance: number;
  totalRuns: number;
  upgrades: Record<UpgradeId, boolean>;
  unlockedSkins: SkinId[];
  equippedSkin: SkinId;
  unlockedDogs: DogId[];
  activeDogs: DogId[];
  unlockedVehicles: PurchasableVehicleId[];
  equippedVehicle: VehicleId;
  unlockedNpcs: SpecialNpcId[];
  activeNpcs: SpecialNpcId[];
  unlockedLevels: LevelId[];
  completedLevels: LevelId[];
  selectedMode: PlayModeId;
  muted: boolean;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const VALID_SKINS: readonly SkinId[] = ['default', 'tesco'];
const VALID_DOGS: readonly DogId[] = ['benny', 'max'];
const VALID_VEHICLES: readonly PurchasableVehicleId[] = ['kiaSportage', 'formula1'];
const VALID_NPCS: readonly SpecialNpcId[] = ['verstappen'];
const VALID_LEVELS: readonly LevelId[] = ['crete', 'antalya'];

export function createDefaultSaveData(): SaveData {
  return {
    currency: 0,
    bestDistance: 0,
    totalRuns: 0,
    upgrades: {
      cargoPants: false,
      doubleNostril: false,
      mentholNozzle: false,
    },
    unlockedSkins: ['default'],
    equippedSkin: 'default',
    unlockedDogs: [],
    activeDogs: [],
    unlockedVehicles: [],
    equippedVehicle: 'none',
    unlockedNpcs: [],
    activeNpcs: [],
    unlockedLevels: ['crete'],
    completedLevels: [],
    selectedMode: 'crete',
    muted: false,
  };
}

export class StorageManager {
  private readonly storage: StorageLike | null;
  private data: SaveData;

  constructor(storage?: StorageLike | null) {
    if (storage !== undefined) {
      this.storage = storage;
    } else {
      this.storage = typeof window !== 'undefined' ? window.localStorage : null;
    }
    this.data = this.load();
  }

  public getData(): Readonly<SaveData> {
    return this.data;
  }

  public getCurrency(): number {
    return this.data.currency;
  }

  public getBestDistance(): number {
    return this.data.bestDistance;
  }

  public isMuted(): boolean {
    return this.data.muted;
  }

  public setMuted(muted: boolean): void {
    this.data.muted = muted;
    this.save();
  }

  public hasUpgrade(id: UpgradeId): boolean {
    return this.data.upgrades[id];
  }

  public hasSkin(id: SkinId): boolean {
    return this.data.unlockedSkins.includes(id);
  }

  public getEquippedSkin(): SkinId {
    return this.data.equippedSkin;
  }

  public hasDog(id: DogId): boolean {
    return this.data.unlockedDogs.includes(id);
  }

  public isDogActive(id: DogId): boolean {
    return this.data.activeDogs.includes(id);
  }

  public getActiveDogs(): readonly DogId[] {
    return this.data.activeDogs;
  }

  public hasVehicle(id: PurchasableVehicleId): boolean {
    return this.data.unlockedVehicles.includes(id);
  }

  public getEquippedVehicle(): VehicleId {
    return this.data.equippedVehicle;
  }

  public hasSpecialNpc(id: SpecialNpcId): boolean {
    return this.data.unlockedNpcs.includes(id);
  }

  public isSpecialNpcActive(id: SpecialNpcId): boolean {
    return this.data.activeNpcs.includes(id);
  }

  public isLevelUnlocked(id: LevelId): boolean {
    return this.data.unlockedLevels.includes(id);
  }

  public isLevelCompleted(id: LevelId): boolean {
    return this.data.completedLevels.includes(id);
  }

  public getSelectedMode(): PlayModeId {
    return this.data.selectedMode;
  }

  public setSelectedMode(mode: PlayModeId): boolean {
    if (mode !== 'endless' && !this.isLevelUnlocked(mode)) {
      return false;
    }
    this.data.selectedMode = mode;
    this.save();
    return true;
  }

  public recordRun(
    distanceMeters: number,
    goldenTissuesCollected: number,
    bonusPoints = 0
  ): {
    earnedPoints: number;
    isNewBest: boolean;
  } {
    const cleanDistance = Math.max(0, Math.floor(distanceMeters));
    const distancePoints = Math.floor(cleanDistance / GameConfig.DISTANCE_POINTS_DIVISOR);
    const tissuePoints = Math.max(0, goldenTissuesCollected) * GameConfig.GOLDEN_TISSUE_POINTS;
    const earnedPoints = distancePoints + tissuePoints + Math.max(0, Math.floor(bonusPoints));

    const isNewBest = cleanDistance > this.data.bestDistance;
    if (isNewBest) {
      this.data.bestDistance = cleanDistance;
    }
    this.data.currency += earnedPoints;
    this.data.totalRuns += 1;
    this.save();

    return { earnedPoints, isNewBest };
  }

  /**
   * Marks a level cleared and unlocks the next biome in sequence.
   */
  public completeLevel(levelId: LevelId): LevelId | null {
    if (!this.data.completedLevels.includes(levelId)) {
      this.data.completedLevels.push(levelId);
    }
    const next = getNextLevel(levelId);
    let newlyUnlocked: LevelId | null = null;
    if (next && !this.data.unlockedLevels.includes(next.id)) {
      this.data.unlockedLevels.push(next.id);
      newlyUnlocked = next.id;
    }
    this.save();
    return newlyUnlocked;
  }

  public addCurrency(amount: number): void {
    if (amount <= 0) return;
    this.data.currency += Math.floor(amount);
    this.save();
  }

  public buyUpgrade(id: UpgradeId): boolean {
    if (this.data.upgrades[id]) return false;
    const cfg = getUpgradeConfig(id);
    if (this.data.currency < cfg.cost) return false;

    this.data.currency -= cfg.cost;
    this.data.upgrades[id] = true;
    this.save();
    return true;
  }

  public buyOrEquipSkin(id: SkinId): boolean {
    if (this.hasSkin(id)) {
      this.data.equippedSkin = id;
      this.save();
      return true;
    }
    const cfg = getSkinConfig(id);
    if (this.data.currency < cfg.cost) return false;

    this.data.currency -= cfg.cost;
    this.data.unlockedSkins.push(id);
    this.data.equippedSkin = id;
    this.save();
    return true;
  }

  /**
   * Buys an immune dog companion (auto-activating it) or toggles an already-owned dog ON/OFF.
   * Both Benny and Max can be active simultaneously!
   */
  public buyOrToggleDog(id: DogId): boolean {
    if (this.hasDog(id)) {
      const idx = this.data.activeDogs.indexOf(id);
      if (idx >= 0) {
        this.data.activeDogs.splice(idx, 1);
      } else {
        this.data.activeDogs.push(id);
      }
      this.save();
      return true;
    }

    const cfg = getDogConfig(id);
    if (this.data.currency < cfg.cost) return false;

    this.data.currency -= cfg.cost;
    this.data.unlockedDogs.push(id);
    this.data.activeDogs.push(id);
    this.save();
    return true;
  }

  /**
   * Buys a vehicle (auto-equipping it) or toggles an already-owned vehicle (equip / switch back to on foot).
   */
  public buyOrToggleVehicle(id: PurchasableVehicleId): boolean {
    if (this.hasVehicle(id)) {
      this.data.equippedVehicle = this.data.equippedVehicle === id ? 'none' : id;
      this.save();
      return true;
    }

    const cfg = getVehicleConfig(id);
    if (this.data.currency < cfg.cost) return false;

    this.data.currency -= cfg.cost;
    this.data.unlockedVehicles.push(id);
    this.data.equippedVehicle = id;
    this.save();
    return true;
  }

  /**
   * Buys a special track NPC (auto-enabling it) or toggles it ON/OFF.
   */
  public buyOrToggleSpecialNpc(id: SpecialNpcId): boolean {
    if (this.hasSpecialNpc(id)) {
      const idx = this.data.activeNpcs.indexOf(id);
      if (idx >= 0) {
        this.data.activeNpcs.splice(idx, 1);
      } else {
        this.data.activeNpcs.push(id);
      }
      this.save();
      return true;
    }

    const cfg = getSpecialNpcConfig(id);
    if (this.data.currency < cfg.cost) return false;

    this.data.currency -= cfg.cost;
    this.data.unlockedNpcs.push(id);
    this.data.activeNpcs.push(id);
    this.save();
    return true;
  }

  public resetAll(): void {
    this.data = createDefaultSaveData();
    this.save();
  }

  private load(): SaveData {
    const fallback = createDefaultSaveData();
    if (!this.storage) return fallback;

    try {
      const raw = this.storage.getItem(GameConfig.STORAGE_KEY);
      if (!raw) return fallback;

      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return fallback;

      const obj = parsed as Partial<SaveData>;
      const upgradesObj = (obj.upgrades ?? {}) as Partial<Record<UpgradeId, unknown>>;

      const unlockedSkins: SkinId[] = ['default'];
      if (Array.isArray(obj.unlockedSkins)) {
        for (const s of obj.unlockedSkins) {
          if (
            typeof s === 'string' &&
            VALID_SKINS.includes(s as SkinId) &&
            !unlockedSkins.includes(s as SkinId)
          ) {
            unlockedSkins.push(s as SkinId);
          }
        }
      }

      const equippedSkin: SkinId =
        typeof obj.equippedSkin === 'string' && unlockedSkins.includes(obj.equippedSkin as SkinId)
          ? (obj.equippedSkin as SkinId)
          : 'default';

      const unlockedDogs: DogId[] = [];
      if (Array.isArray(obj.unlockedDogs)) {
        for (const d of obj.unlockedDogs) {
          if (
            typeof d === 'string' &&
            VALID_DOGS.includes(d as DogId) &&
            !unlockedDogs.includes(d as DogId)
          ) {
            unlockedDogs.push(d as DogId);
          }
        }
      }

      const activeDogs: DogId[] = [];
      if (Array.isArray(obj.activeDogs)) {
        for (const d of obj.activeDogs) {
          if (
            typeof d === 'string' &&
            unlockedDogs.includes(d as DogId) &&
            !activeDogs.includes(d as DogId)
          ) {
            activeDogs.push(d as DogId);
          }
        }
      }

      const unlockedVehicles: PurchasableVehicleId[] = [];
      if (Array.isArray(obj.unlockedVehicles)) {
        for (const v of obj.unlockedVehicles) {
          if (
            typeof v === 'string' &&
            VALID_VEHICLES.includes(v as PurchasableVehicleId) &&
            !unlockedVehicles.includes(v as PurchasableVehicleId)
          ) {
            unlockedVehicles.push(v as PurchasableVehicleId);
          }
        }
      }

      const equippedVehicle: VehicleId =
        typeof obj.equippedVehicle === 'string' &&
        unlockedVehicles.includes(obj.equippedVehicle as PurchasableVehicleId)
          ? (obj.equippedVehicle as PurchasableVehicleId)
          : 'none';

      const unlockedNpcs: SpecialNpcId[] = [];
      if (Array.isArray(obj.unlockedNpcs)) {
        for (const n of obj.unlockedNpcs) {
          if (
            typeof n === 'string' &&
            VALID_NPCS.includes(n as SpecialNpcId) &&
            !unlockedNpcs.includes(n as SpecialNpcId)
          ) {
            unlockedNpcs.push(n as SpecialNpcId);
          }
        }
      }

      const activeNpcs: SpecialNpcId[] = [];
      if (Array.isArray(obj.activeNpcs)) {
        for (const n of obj.activeNpcs) {
          if (
            typeof n === 'string' &&
            unlockedNpcs.includes(n as SpecialNpcId) &&
            !activeNpcs.includes(n as SpecialNpcId)
          ) {
            activeNpcs.push(n as SpecialNpcId);
          }
        }
      }

      const unlockedLevels: LevelId[] = ['crete'];
      if (Array.isArray(obj.unlockedLevels)) {
        for (const lv of obj.unlockedLevels) {
          if (
            typeof lv === 'string' &&
            VALID_LEVELS.includes(lv as LevelId) &&
            !unlockedLevels.includes(lv as LevelId)
          ) {
            unlockedLevels.push(lv as LevelId);
          }
        }
      }

      const completedLevels: LevelId[] = [];
      if (Array.isArray(obj.completedLevels)) {
        for (const lv of obj.completedLevels) {
          if (
            typeof lv === 'string' &&
            VALID_LEVELS.includes(lv as LevelId) &&
            !completedLevels.includes(lv as LevelId)
          ) {
            completedLevels.push(lv as LevelId);
          }
        }
      }

      const selectedMode: PlayModeId =
        obj.selectedMode === 'endless' ||
        (typeof obj.selectedMode === 'string' &&
          unlockedLevels.includes(obj.selectedMode as LevelId))
          ? obj.selectedMode
          : 'crete';

      return {
        currency:
          typeof obj.currency === 'number' && Number.isFinite(obj.currency)
            ? Math.max(0, Math.floor(obj.currency))
            : 0,
        bestDistance:
          typeof obj.bestDistance === 'number' && Number.isFinite(obj.bestDistance)
            ? Math.max(0, Math.floor(obj.bestDistance))
            : 0,
        totalRuns:
          typeof obj.totalRuns === 'number' && Number.isFinite(obj.totalRuns)
            ? Math.max(0, Math.floor(obj.totalRuns))
            : 0,
        upgrades: {
          cargoPants: Boolean(upgradesObj.cargoPants),
          doubleNostril: Boolean(upgradesObj.doubleNostril),
          mentholNozzle: Boolean(upgradesObj.mentholNozzle),
        },
        unlockedSkins,
        equippedSkin,
        unlockedDogs,
        activeDogs,
        unlockedVehicles,
        equippedVehicle,
        unlockedNpcs,
        activeNpcs,
        unlockedLevels,
        completedLevels,
        selectedMode,
        muted: Boolean(obj.muted),
      };
    } catch {
      return fallback;
    }
  }

  private save(): void {
    if (!this.storage) return;
    try {
      this.storage.setItem(GameConfig.STORAGE_KEY, JSON.stringify(this.data));
    } catch {
      // Ignore quota / private mode storage errors
    }
  }
}
