import { GameConfig } from '../config/GameConfig';
import type { BreathingSystem, SprayOutcome } from './BreathingSystem';

export type BottleActionResult =
  | { readonly type: 'spray'; readonly outcome: SprayOutcome }
  | { readonly type: 'doubleNostrilCombo' }
  | { readonly type: 'shakeProgress'; readonly taps: number; readonly required: number }
  | { readonly type: 'desperationSputter' }
  | { readonly type: 'emptySpent' };

export interface BottleUpgradeState {
  readonly cargoPants: boolean;
  readonly doubleNostril: boolean;
  readonly mentholNozzle: boolean;
}

/**
 * Manages nasal spray puffs (6 standard / 12 with Cargo Pants),
 * Double-Nostril Combo double-tap detection (2 puffs total -> 2s invincible dash),
 * and Empty-Bottle Desperation Shake (4 mashes -> +18% Air once per empty bottle).
 */
export class BottleSystem {
  public maxPuffs: number = GameConfig.DEFAULT_MAX_PUFFS;
  public puffs: number = GameConfig.DEFAULT_MAX_PUFFS;
  public shakeTapCount = 0;
  public desperationUsedForCurrentBottle = false;

  private doubleTapWindowTimer = 0;
  private upgrades: BottleUpgradeState = {
    cargoPants: false,
    doubleNostril: false,
    mentholNozzle: false,
  };

  public reset(upgrades: BottleUpgradeState): void {
    this.upgrades = upgrades;
    this.maxPuffs = upgrades.cargoPants
      ? GameConfig.CARGO_PANTS_MAX_PUFFS
      : GameConfig.DEFAULT_MAX_PUFFS;
    this.puffs = this.maxPuffs;
    this.shakeTapCount = 0;
    this.desperationUsedForCurrentBottle = false;
    this.doubleTapWindowTimer = 0;
  }

  public update(dt: number): void {
    if (this.doubleTapWindowTimer > 0) {
      this.doubleTapWindowTimer = Math.max(0, this.doubleTapWindowTimer - dt);
    }
  }

  public get isEmpty(): boolean {
    return this.puffs <= 0;
  }

  public get canShake(): boolean {
    return this.puffs <= 0 && !this.desperationUsedForCurrentBottle;
  }

  public get isDoubleTapArmed(): boolean {
    return this.upgrades.doubleNostril && this.doubleTapWindowTimer > 0 && this.puffs >= 1;
  }

  public get liquidRatio(): number {
    return this.maxPuffs > 0 ? this.puffs / this.maxPuffs : 0;
  }

  public triggerPress(breathing: BreathingSystem): BottleActionResult {
    // Case 1: Bottle still has ammo
    if (this.puffs > 0) {
      // Second tap inside window upgrades the first puff into a Double-Nostril Combo (1 + 1 = 2 puffs total)
      if (this.upgrades.doubleNostril && this.doubleTapWindowTimer > 0) {
        this.puffs -= 1;
        this.doubleTapWindowTimer = 0;
        return { type: 'doubleNostrilCombo' };
      }

      // Standard single puff
      this.puffs -= 1;
      const outcome = breathing.applySpray(this.upgrades.mentholNozzle);

      // Arm double-tap window if Double-Nostril is unlocked and at least 1 puff remains
      if (this.upgrades.doubleNostril && this.puffs >= 1) {
        this.doubleTapWindowTimer = GameConfig.DOUBLE_TAP_WINDOW_SECONDS;
      } else {
        this.doubleTapWindowTimer = 0;
      }

      return { type: 'spray', outcome };
    }

    // Case 2: Bottle is empty -> Desperation Shake
    if (!this.desperationUsedForCurrentBottle) {
      this.shakeTapCount += 1;
      if (this.shakeTapCount >= GameConfig.SHAKE_REQUIRED_TAPS) {
        this.desperationUsedForCurrentBottle = true;
        this.shakeTapCount = 0;
        breathing.applyDesperationSputter();
        return { type: 'desperationSputter' };
      }
      return {
        type: 'shakeProgress',
        taps: this.shakeTapCount,
        required: GameConfig.SHAKE_REQUIRED_TAPS,
      };
    }

    return { type: 'emptySpent' };
  }

  /**
   * Refills bottle ammo to max capacity (6 or 12) and re-enables Desperation Shake for the fresh bottle.
   */
  public refill(): void {
    this.puffs = this.maxPuffs;
    this.shakeTapCount = 0;
    this.desperationUsedForCurrentBottle = false;
    this.doubleTapWindowTimer = 0;
  }
}
