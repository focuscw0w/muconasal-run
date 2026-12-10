import { GameConfig } from '../config/GameConfig';

export interface SprayOutcome {
  readonly airAdded: number;
}

/**
 * Manages the 0-100% Breathing Meter, distance-scaled air drain,
 * congestion threshold (1%-30%), instant loss at 0% Air, and Hot Tea drain freeze.
 */
export class BreathingSystem {
  public air: number = GameConfig.AIR_START;
  public freezeTimer = 0;
  public fogBurstAlpha = 0;

  public reset(): void {
    this.air = GameConfig.AIR_START;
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
    return Math.min(
      GameConfig.AIR_MAX_BASE_DRAIN_PER_SEC,
      GameConfig.AIR_BASE_DRAIN_PER_SEC + distanceMeters * GameConfig.AIR_DRAIN_SCALE_PER_METER
    );
  }

  public update(dt: number, distanceMeters: number): void {
    if (this.fogBurstAlpha > 0) {
      this.fogBurstAlpha = Math.max(0, this.fogBurstAlpha - dt * 0.25);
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
   * Clean nasal spray recovery: +55% Air (+75% with Premium Menthol Nozzle), capped at 100%.
   */
  public applySpray(hasMentholNozzle: boolean): SprayOutcome {
    const prevAir = this.air;
    const recovery = hasMentholNozzle
      ? GameConfig.SPRAY_AIR_RECOVERY + GameConfig.MENTHOL_NOZZLE_AIR_BONUS
      : GameConfig.SPRAY_AIR_RECOVERY;
    this.air = Math.min(GameConfig.AIR_MAX, prevAir + recovery);
    return {
      airAdded: Math.round(this.air - prevAir),
    };
  }

  /**
   * Desperation Shake sputter (+18% Air) when bottle is empty.
   */
  public applyDesperationSputter(): void {
    this.addAir(GameConfig.SHAKE_AIR_RECOVERY);
  }

  /**
   * Muconasal Plus pickup: restores 100% Air and clears fog.
   */
  public applyMuconasalPlus(): void {
    this.air = GameConfig.AIR_MAX;
    this.fogBurstAlpha = 0;
  }

  /**
   * Hot Tea pickup: freezes Breathing Meter drain for 10 seconds.
   */
  public applyHotTeaFreeze(duration: number = GameConfig.HOT_TEA_FREEZE_DURATION): void {
    this.freezeTimer = Math.max(this.freezeTimer, duration);
  }
}
