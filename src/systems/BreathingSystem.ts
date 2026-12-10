import { GameConfig } from '../config/GameConfig';

export type SprayQuality = 'smart' | 'normal' | 'panic';

export interface SprayOutcome {
  readonly quality: SprayQuality;
  readonly airAdded: number;
  readonly toleranceAdded: number;
}

/**
 * Manages the 0-100% Breathing Meter, distance-scaled air drain,
 * congestion threshold (1%-30%), instant loss at 0% Air, Hot Tea drain freeze,
 * and Rebound Congestion (Tolerance 1.0x - 2.5x).
 */
export class BreathingSystem {
  public air: number = GameConfig.AIR_START;
  public tolerance: number = GameConfig.TOLERANCE_MIN;
  public timeSinceLastSpray = 0;
  public freezeTimer = 0;
  public fogBurstAlpha = 0;

  public reset(): void {
    this.air = GameConfig.AIR_START;
    this.tolerance = GameConfig.TOLERANCE_MIN;
    this.timeSinceLastSpray = 0;
    this.freezeTimer = 0;
    this.fogBurstAlpha = 0;
  }

  public get isCongested(): boolean {
    return this.air > 0 && this.air <= GameConfig.CONGESTION_THRESHOLD;
  }

  public get isFrozen(): boolean {
    return this.freezeTimer > 0;
  }

  /**
   * Instant Game Over as soon as air hits 0%.
   */
  public get isSuffocated(): boolean {
    return this.air <= 0;
  }

  /**
   * 0 = completely clear, 1 = maximum congestion fog & audio muffling.
   */
  public get congestionIntensity(): number {
    let base = 0;
    if (this.air <= 0) {
      base = 1;
    } else if (this.air <= GameConfig.CONGESTION_THRESHOLD) {
      base = 1 - this.air / GameConfig.CONGESTION_THRESHOLD;
    }
    return Math.min(1, Math.max(base, this.fogBurstAlpha));
  }

  public getCurrentDrainRate(distanceMeters: number): number {
    if (this.freezeTimer > 0) return 0;
    const baseDrain = Math.min(
      GameConfig.AIR_MAX_BASE_DRAIN_PER_SEC,
      GameConfig.AIR_BASE_DRAIN_PER_SEC + distanceMeters * GameConfig.AIR_DRAIN_SCALE_PER_METER
    );
    return baseDrain * this.tolerance;
  }

  public update(dt: number, distanceMeters: number): void {
    this.timeSinceLastSpray += dt;

    if (this.fogBurstAlpha > 0) {
      this.fogBurstAlpha = Math.max(0, this.fogBurstAlpha - dt * 0.25);
    }

    // Tolerance slowly decays back toward 1.0x after 10+ seconds without spraying
    if (
      this.timeSinceLastSpray >= GameConfig.TOLERANCE_COOLDOWN_DELAY &&
      this.tolerance > GameConfig.TOLERANCE_MIN
    ) {
      this.tolerance = Math.max(
        GameConfig.TOLERANCE_MIN,
        this.tolerance - GameConfig.TOLERANCE_DECAY_PER_SEC * dt
      );
    }

    if (this.freezeTimer > 0) {
      this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    } else if (this.air > 0) {
      const drain = this.getCurrentDrainRate(distanceMeters) * dt;
      this.air = Math.max(0, this.air - drain);
    }
  }

  public drainAir(amount: number, extraFog = 0): void {
    if (amount > 0) {
      this.air = Math.max(0, this.air - amount);
    }
    if (extraFog > 0) {
      this.fogBurstAlpha = Math.min(1, Math.max(this.fogBurstAlpha, extraFog));
    }
  }

  public addAir(amount: number): void {
    if (amount <= 0) return;
    this.air = Math.min(GameConfig.AIR_MAX, this.air + amount);
  }

  /**
   * Smart Spraying (<35% Air): +65% Air, 0 tolerance penalty.
   * Normal Spraying (35%-60% Air): +50% Air, 0 tolerance penalty.
   * Panic Spraying (>60% Air): Air to 100%, +0.2x tolerance (reduced by 40% with Menthol Nozzle).
   */
  public applySpray(hasMentholNozzle: boolean): SprayOutcome {
    const prevAir = this.air;
    this.timeSinceLastSpray = 0;

    if (prevAir < GameConfig.SMART_SPRAY_THRESHOLD) {
      this.air = Math.min(GameConfig.AIR_MAX, prevAir + GameConfig.SMART_SPRAY_RECOVERY);
      return {
        quality: 'smart',
        airAdded: Math.round(this.air - prevAir),
        toleranceAdded: 0,
      };
    }

    if (prevAir > GameConfig.PANIC_SPRAY_THRESHOLD) {
      this.air = GameConfig.AIR_MAX;

      const rawPenalty = GameConfig.PANIC_TOLERANCE_PENALTY;
      const actualPenalty = hasMentholNozzle
        ? rawPenalty * (1 - GameConfig.MENTHOL_NOZZLE_PENALTY_REDUCTION)
        : rawPenalty;
      const prevTol = this.tolerance;
      this.tolerance = Math.min(
        GameConfig.TOLERANCE_MAX,
        Number((this.tolerance + actualPenalty).toFixed(4))
      );

      return {
        quality: 'panic',
        airAdded: Math.round(this.air - prevAir),
        toleranceAdded: Number((this.tolerance - prevTol).toFixed(4)),
      };
    }

    this.air = Math.min(GameConfig.AIR_MAX, prevAir + GameConfig.MID_SPRAY_RECOVERY);
    return {
      quality: 'normal',
      airAdded: Math.round(this.air - prevAir),
      toleranceAdded: 0,
    };
  }

  /**
   * Desperation Shake sputter (+18% Air), used before air drops to 0%.
   */
  public applyDesperationSputter(): void {
    this.addAir(GameConfig.SHAKE_AIR_RECOVERY);
  }

  /**
   * Muconasal Plus pickup: 100% Air + resets rebound tolerance to 1.0x.
   */
  public applyMuconasalPlus(): void {
    this.air = GameConfig.AIR_MAX;
    this.tolerance = GameConfig.TOLERANCE_MIN;
    this.timeSinceLastSpray = 0;
    this.fogBurstAlpha = 0;
  }

  /**
   * Hot Tea pickup: freezes Breathing Meter drain for 10 seconds.
   */
  public applyHotTeaFreeze(duration: number = GameConfig.HOT_TEA_FREEZE_DURATION): void {
    this.freezeTimer = Math.max(this.freezeTimer, duration);
  }
}
