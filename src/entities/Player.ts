import {
  GameConfig,
  getSkinConfig,
  type AudioKey,
  type DogId,
  type SkinConfig,
  type SkinId,
  type VehicleId,
} from '../config/GameConfig';
import { Strings } from '../config/Strings';
import type { BreathingSystem } from '../systems/BreathingSystem';
import type { BottleSystem } from '../systems/BottleSystem';
import { Entity, type Hitbox } from './base/Entity';

export type PlayerAnimState = 'running' | 'jumping' | 'ducking' | 'spraying' | 'sneezing';

export interface PlayerEventSink {
  playSound(key: AudioKey): void;
  spawnParticles(
    x: number,
    y: number,
    count: number,
    color: string,
    speed?: number,
    gravity?: number
  ): void;
  showCallout(text: string, x: number, y: number, color?: string): void;
  triggerSneezeQte(): void;
  addGoldenTissue(): void;
  triggerScreenShake(intensity: number): void;
  notifyDogsCelebrate(): void;
}

const NOOP_SINK: PlayerEventSink = {
  playSound: () => {},
  spawnParticles: () => {},
  showCallout: () => {},
  triggerSneezeQte: () => {},
  addGoldenTissue: () => {},
  triggerScreenShake: () => {},
  notifyDogsCelebrate: () => {},
};

/**
 * The Girlfriend (Player) entity — visually matched to reference-photos/girlfriend.png
 * (long wavy dark chestnut hair, warm hazel eyes, cozy oversized black hoodie default).
 * Fixed horizontal anchor (~20% from left edge). Composes BreathingSystem & BottleSystem.
 */
export class Player extends Entity {
  public readonly breathing: BreathingSystem;
  public readonly bottle: BottleSystem;
  public events: PlayerEventSink;

  public skin: SkinConfig = getSkinConfig('default');
  public vehicle: VehicleId = 'none';
  public ridingDogs: readonly DogId[] = [];
  public isGrounded = true;
  public isDucking = false;
  public tissueCount = 0;

  // Status timers (all frame-rate independent in seconds)
  public acSlowTimer = 0;
  public obliviousSlowTimer = 0;
  public stumbleTimer = 0;
  public mentholBoostTimer = 0;
  public dashTimer = 0;
  public invulnTimer = 0;
  public sprayAnimTimer = 0;
  public sneezeAnimTimer = 0;

  private isJumpHeld = false;
  private jumpHoldTimer = 0;
  private isFastFalling = false;
  private duckHeld = false;
  private duckMinTimer = 0;
  private runCycle = 0;

  constructor(breathing: BreathingSystem, bottle: BottleSystem, events: PlayerEventSink = NOOP_SINK) {
    super();
    this.breathing = breathing;
    this.bottle = bottle;
    this.events = events;
    this.active = true;
    this.reset();
  }

  public setSkin(skinId: SkinId): void {
    this.skin = getSkinConfig(skinId);
  }

  public setVehicle(vehicleId: VehicleId, activeDogs: readonly DogId[]): void {
    this.vehicle = vehicleId;
    this.ridingDogs = activeDogs;
  }

  public override reset(): void {
    super.reset();
    this.width = GameConfig.PLAYER_WIDTH;
    this.height = GameConfig.PLAYER_STAND_HEIGHT;
    this.x = GameConfig.PLAYER_X;
    this.y = GameConfig.GROUND_Y - this.height;
    this.vy = 0;
    this.isGrounded = true;
    this.isDucking = false;
    this.isJumpHeld = false;
    this.jumpHoldTimer = 0;
    this.isFastFalling = false;
    this.duckHeld = false;
    this.duckMinTimer = 0;
    this.tissueCount = 0;

    this.acSlowTimer = 0;
    this.obliviousSlowTimer = 0;
    this.stumbleTimer = 0;
    this.mentholBoostTimer = 0;
    this.dashTimer = 0;
    this.invulnTimer = 0;
    this.sprayAnimTimer = 0;
    this.sneezeAnimTimer = 0;
    this.runCycle = 0;
  }

  public get isInvincibleDash(): boolean {
    return this.dashTimer > 0;
  }

  public get hasMentholBoost(): boolean {
    return this.mentholBoostTimer > 0 || this.dashTimer > 0;
  }

  public get isVulnerable(): boolean {
    return this.invulnTimer <= 0 && this.dashTimer <= 0;
  }

  public get animState(): PlayerAnimState {
    if (this.sneezeAnimTimer > 0) return 'sneezing';
    if (this.sprayAnimTimer > 0) return 'spraying';
    if (this.isDucking) return 'ducking';
    if (!this.isGrounded) return 'jumping';
    return 'running';
  }

  public getSpeedMultiplier(): number {
    if (this.breathing.air <= 0) return 0;
    if (this.dashTimer > 0) return GameConfig.DOUBLE_NOSTRIL_SPEED_MULTIPLIER;

    let mult = 1.0;
    if (this.mentholBoostTimer > 0) {
      mult *= GameConfig.MENTHOL_BOOST_SPEED_MULTIPLIER;
    } else {
      if (this.acSlowTimer > 0) mult *= GameConfig.AC_DRAFT_SPEED_MULTIPLIER;
      if (this.obliviousSlowTimer > 0) mult *= GameConfig.OBLIVIOUS_BF_SPEED_MULTIPLIER;
      if (this.stumbleTimer > 0) mult *= GameConfig.STUMBLE_SPEED_MULTIPLIER;
      if (this.sneezeAnimTimer > 0) mult *= 0.55;
    }

    if (this.breathing.isCongested) {
      mult *= GameConfig.CONGESTED_SPEED_MULTIPLIER;
    }
    return mult;
  }

  public startJump(): void {
    if (this.breathing.air <= 0 || this.sneezeAnimTimer > 0) return;

    if (this.isGrounded) {
      if (this.isDucking) {
        this.standUp();
      }
      const jumpScale = this.breathing.isCongested ? GameConfig.CONGESTED_JUMP_MULTIPLIER : 1.0;
      this.vy = GameConfig.JUMP_INITIAL_VELOCITY * jumpScale;
      this.isGrounded = false;
      this.isJumpHeld = true;
      this.jumpHoldTimer = 0;
      this.isFastFalling = false;
      this.events.playSound('jump');
      this.events.spawnParticles(this.x + this.width * 0.4, GameConfig.GROUND_Y, 5, '#e2e8f0', 95, 220);
    }
  }

  public releaseJump(): void {
    this.isJumpHeld = false;
  }

  public startDuck(): void {
    this.duckHeld = true;
    this.duckMinTimer = GameConfig.DUCK_DURATION_DEFAULT;
    if (!this.isGrounded) {
      this.isFastFalling = true;
      this.isJumpHeld = false;
    } else if (!this.isDucking) {
      this.enterDuck();
    }
  }

  public endDuck(): void {
    this.duckHeld = false;
    this.isFastFalling = false;
    if (this.isGrounded && this.isDucking) {
      this.standUp();
    }
  }

  public triggerSprayAnim(): void {
    this.sprayAnimTimer = GameConfig.SPRAY_ANIM_DURATION;
    this.events.spawnParticles(this.x + this.width + 4, this.y + 20, 10, '#5eead4', 180, -40);
    this.events.notifyDogsCelebrate();
  }

  public activateDoubleNostrilDash(): void {
    this.dashTimer = GameConfig.DOUBLE_NOSTRIL_DURATION;
    this.sprayAnimTimer = GameConfig.DOUBLE_NOSTRIL_DURATION;
    this.acSlowTimer = 0;
    this.obliviousSlowTimer = 0;
    this.stumbleTimer = 0;
    this.sneezeAnimTimer = 0;
    this.events.playSound('dash');
    this.events.triggerScreenShake(7);
    this.events.showCallout(Strings.callouts.doubleNostrilDash, this.x + 20, this.y - 16, '#38bdf8');
    this.events.spawnParticles(this.x + this.width, this.y + this.height * 0.4, 18, '#38bdf8', 260, 0);
    this.events.notifyDogsCelebrate();
  }

  // --- Domain Effect Methods called polymorphically by Hazards, Pickups, & BoyfriendNPC ---

  public applyPollenHit(): void {
    if (!this.isVulnerable) return;
    this.breathing.drainAir(GameConfig.POLLEN_AIR_DRAIN, GameConfig.POLLEN_FOG_BURST);
    this.invulnTimer = GameConfig.HIT_INVULN_DURATION;
    this.events.playSound('hit');
    this.events.triggerScreenShake(5);
    this.events.showCallout(Strings.callouts.pollenHit, this.x + 12, this.y - 12, '#fde047');
    this.events.spawnParticles(this.x + 20, this.y + 22, 12, '#fde047', 140, 80);
  }

  public applyAcDraft(): void {
    if (this.hasMentholBoost) {
      this.events.showCallout(Strings.callouts.mentholImmune, this.x + 12, this.y - 10, '#5eead4');
      return;
    }
    this.acSlowTimer = GameConfig.AC_DRAFT_DURATION;
    this.events.playSound('sniff');
    this.events.showCallout(Strings.callouts.acChill, this.x + 12, this.y - 12, '#7dd3fc');
    this.events.spawnParticles(this.x + 16, this.y + 30, 8, '#bae6fd', 120, 40);
  }

  public applyOnionDustHit(): void {
    if (!this.isVulnerable) return;

    if (this.tissueCount > 0) {
      this.tissueCount -= 1;
      this.invulnTimer = 0.5;
      this.events.playSound('sniff');
      this.events.showCallout(
        Strings.callouts.tissueBlockedSneeze,
        this.x + 12,
        this.y - 14,
        '#f8fafc'
      );
      this.events.spawnParticles(this.x + 24, this.y + 26, 10, '#ffffff', 160, 120);
      return;
    }

    this.invulnTimer = 0.5;
    this.events.triggerSneezeQte();
  }

  public applySneezeFailure(): void {
    this.sneezeAnimTimer = GameConfig.SNEEZE_STUN_DURATION;
    this.breathing.drainAir(GameConfig.SNEEZE_FAIL_AIR_PENALTY, 0.25);
    this.events.playSound('sneeze');
    this.events.triggerScreenShake(8);
    this.events.showCallout(Strings.callouts.sneezeFail, this.x + 12, this.y - 16, '#fb7185');
    this.events.spawnParticles(this.x + this.width, this.y + 22, 14, '#fecdd3', 220, 90);
  }

  public applyPharmacySignHit(): void {
    if (!this.isVulnerable) return;
    this.breathing.drainAir(GameConfig.PHARMACY_SIGN_AIR_PENALTY, 0.2);
    this.stumbleTimer = GameConfig.STUMBLE_DURATION;
    this.invulnTimer = GameConfig.HIT_INVULN_DURATION;
    this.events.playSound('hit');
    this.events.triggerScreenShake(8);
    this.events.showCallout(Strings.callouts.pharmacyClosedHit, this.x + 10, this.y - 16, '#f43f5e');
    this.events.spawnParticles(this.x + this.width, this.y + 36, 12, '#fda4af', 190, 260);
  }

  public applyObliviousBoyfriendBump(): void {
    if (this.dashTimer > 0) return;
    this.obliviousSlowTimer = GameConfig.BOYFRIEND_OBLIVIOUS_SLOW_DURATION;
    this.events.playSound('sorryBabe');
    this.events.showCallout(Strings.callouts.sorryBabeQuote, this.x + 10, this.y - 22, '#fbbf24');
    this.events.spawnParticles(this.x + 24, this.y + 30, 8, '#fde68a', 120, 90);
  }

  public applyVerstappenBoost(): void {
    this.breathing.addAir(GameConfig.VERSTAPPEN_AIR_RECOVERY);
    this.mentholBoostTimer = Math.max(this.mentholBoostTimer, GameConfig.VERSTAPPEN_BOOST_DURATION);
    this.acSlowTimer = 0;
    this.obliviousSlowTimer = 0;
    this.stumbleTimer = 0;
    this.events.playSound('f1Zoom');
    this.events.triggerScreenShake(5);
    this.events.showCallout(Strings.callouts.verstappenBoost, this.x + 16, this.y - 24, '#facc15');
    this.events.spawnParticles(this.x + 24, this.y + 24, 14, '#dc2626', 240, 40);
    this.events.spawnParticles(this.x + 24, this.y + 24, 10, '#facc15', 220, 40);
    this.events.notifyDogsCelebrate();
  }

  public notifyHazardSmashed(hx: number, hy: number): void {
    this.events.playSound('hit');
    this.events.triggerScreenShake(5);
    this.events.spawnParticles(hx, hy, 14, '#38bdf8', 260, 240);
    this.events.showCallout(Strings.callouts.hazardSmashed, hx - 20, hy - 20, '#38bdf8');
  }

  public collectBackupBottle(): void {
    this.bottle.refill();
    this.events.playSound('pickup');
    this.events.showCallout(
      Strings.callouts.bottleRefill(this.bottle.maxPuffs),
      this.x + 10,
      this.y - 14,
      '#5eead4'
    );
    this.events.spawnParticles(this.x + 24, this.y + 24, 12, '#2dd4bf', 150, -30);
    this.events.notifyDogsCelebrate();
  }

  public collectMuconasalPlus(): void {
    this.breathing.applyMuconasalPlus();
    this.mentholBoostTimer = GameConfig.MUCONASAL_PLUS_BOOST_DURATION;
    this.acSlowTimer = 0;
    this.obliviousSlowTimer = 0;
    this.stumbleTimer = 0;
    this.events.playSound('muconasalPlus');
    this.events.showCallout(Strings.callouts.muconasalPlus, this.x - 10, this.y - 18, '#38bdf8');
    this.events.spawnParticles(this.x + 24, this.y + 24, 20, '#38bdf8', 220, -40);
    this.events.notifyDogsCelebrate();
  }

  public collectHotTea(): void {
    this.breathing.applyHotTeaFreeze(GameConfig.HOT_TEA_FREEZE_DURATION);
    this.events.playSound('tea');
    this.events.showCallout(Strings.callouts.hotTea, this.x, this.y - 16, '#fdba74');
    this.events.spawnParticles(this.x + 24, this.y + 20, 12, '#fed7aa', 110, -80);
  }

  public collectTissuePack(): void {
    this.tissueCount += 1;
    this.events.playSound('pickup');
    this.events.showCallout(
      Strings.callouts.tissuePack(this.tissueCount),
      this.x + 10,
      this.y - 14,
      '#f8fafc'
    );
    this.events.spawnParticles(this.x + 24, this.y + 24, 8, '#ffffff', 130, 40);
  }

  public collectSalineSpray(): void {
    this.breathing.addAir(GameConfig.SALINE_AIR_RECOVERY);
    this.events.playSound('salineSqueak');
    this.events.showCallout(Strings.callouts.salineSpray, this.x - 6, this.y - 14, '#cbd5e1');
    this.events.spawnParticles(this.x + 24, this.y + 24, 6, '#cbd5e1', 90, 80);
  }

  public collectGoldenTissue(): void {
    this.events.addGoldenTissue();
    this.events.playSound('goldenTissue');
    this.events.showCallout(
      Strings.callouts.goldenTissue(GameConfig.GOLDEN_TISSUE_POINTS),
      this.x + 10,
      this.y - 14,
      '#fbbf24'
    );
    this.events.spawnParticles(this.x + 24, this.y + 24, 10, '#fbbf24', 160, 40);
  }

  public override getHitbox(): Readonly<Hitbox> {
    this.hitbox.x = this.x + 6;
    this.hitbox.y = this.y + 4;
    this.hitbox.width = this.width - 12;
    this.hitbox.height = this.height - 6;
    return this.hitbox;
  }

  public override update(dt: number, worldSpeed: number): void {
    if (this.acSlowTimer > 0) this.acSlowTimer = Math.max(0, this.acSlowTimer - dt);
    if (this.obliviousSlowTimer > 0) this.obliviousSlowTimer = Math.max(0, this.obliviousSlowTimer - dt);
    if (this.stumbleTimer > 0) this.stumbleTimer = Math.max(0, this.stumbleTimer - dt);
    if (this.mentholBoostTimer > 0) this.mentholBoostTimer = Math.max(0, this.mentholBoostTimer - dt);
    if (this.dashTimer > 0) this.dashTimer = Math.max(0, this.dashTimer - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.sprayAnimTimer > 0) this.sprayAnimTimer = Math.max(0, this.sprayAnimTimer - dt);
    if (this.sneezeAnimTimer > 0) this.sneezeAnimTimer = Math.max(0, this.sneezeAnimTimer - dt);

    if (!this.isGrounded) {
      if (this.isJumpHeld && this.jumpHoldTimer < GameConfig.JUMP_MAX_HOLD_TIME && this.vy < 0) {
        const jumpScale = this.breathing.isCongested ? GameConfig.CONGESTED_JUMP_MULTIPLIER : 1.0;
        this.vy += GameConfig.JUMP_HOLD_ACCELERATION * jumpScale * dt;
        this.jumpHoldTimer += dt;
      }

      const gravMult = this.isFastFalling ? GameConfig.FAST_FALL_GRAVITY_MULTIPLIER : 1.0;
      this.vy += GameConfig.GRAVITY * gravMult * dt;
      this.y += this.vy * dt;

      const floorY = GameConfig.GROUND_Y - this.height;
      if (this.y >= floorY) {
        this.y = floorY;
        this.vy = 0;
        this.isGrounded = true;
        this.isFastFalling = false;

        if (this.duckHeld || this.duckMinTimer > 0) {
          this.enterDuck();
        }
      }
    } else if (this.isDucking) {
      if (this.duckMinTimer > 0) {
        this.duckMinTimer = Math.max(0, this.duckMinTimer - dt);
      }
      if (!this.duckHeld && this.duckMinTimer <= 0) {
        this.standUp();
      }
    }

    if (this.isGrounded && worldSpeed > 1) {
      this.runCycle += dt * (worldSpeed * 0.036);
    }

    if (this.dashTimer > 0 && Math.random() < dt * 28) {
      this.events.spawnParticles(this.x + 6, this.y + this.height * 0.45, 1, '#38bdf8', 70, 0);
    } else if (this.mentholBoostTimer > 0 && Math.random() < dt * 16) {
      this.events.spawnParticles(this.x + 6, this.y + this.height * 0.5, 1, '#5eead4', 60, 0);
    }
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    // Only blink invulnerability while alive (prevents flashing behind Game Over modal)
    if (
      this.breathing.air > 0 &&
      this.invulnTimer > 0 &&
      Math.floor(this.invulnTimer * 18) % 2 === 0 &&
      this.dashTimer <= 0
    ) {
      ctx.save();
      ctx.globalAlpha = 0.55;
      this.drawCharacter(ctx);
      ctx.restore();
      return;
    }

    this.drawCharacter(ctx);
  }

  private drawCharacter(ctx: CanvasRenderingContext2D): void {
    const state = this.animState;
    const cx = this.x + this.width * 0.5;
    const bottomY = this.y + this.height;

    ctx.save();

    // Ground shadow
    const shadowScale = Math.max(0.45, 1 - (GameConfig.GROUND_Y - bottomY) / 260);
    const shadowW = this.vehicle === 'formula1' ? 66 : this.vehicle === 'kiaSportage' ? 58 : 22;
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(cx, GameConfig.GROUND_Y + 3, shadowW * shadowScale, 6 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    // Menthol Glow / Invincible Dash Aura (zero shadowBlur)
    const auraRx = this.vehicle === 'none' ? 42 : 76;
    if (this.dashTimer > 0) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.34)';
      ctx.beginPath();
      ctx.ellipse(cx + 4, this.y + this.height * 0.5, auraRx, 46, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#7dd3fc';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (state === 'spraying' || this.mentholBoostTimer > 0) {
      ctx.fillStyle = 'rgba(45, 212, 191, 0.28)';
      ctx.beginPath();
      ctx.ellipse(cx + 2, this.y + this.height * 0.48, auraRx - 6, 42, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (this.vehicle === 'formula1') {
      this.drawFormula1Vehicle(ctx, cx, bottomY, state);
    } else if (this.vehicle === 'kiaSportage') {
      this.drawKiaSportageVehicle(ctx, cx, bottomY, state);
    } else if (state === 'ducking') {
      this.drawDuckingPose(ctx, cx, bottomY);
    } else {
      this.drawUprightPose(ctx, cx, bottomY, state);
    }

    ctx.restore();
  }

  /**
   * Green Kia Sportage SUV — girlfriend driving + Benny & Max popping heads out of roof/rear window!
   */
  private drawKiaSportageVehicle(
    ctx: CanvasRenderingContext2D,
    cx: number,
    bottomY: number,
    state: PlayerAnimState
  ): void {
    const isDucking = state === 'ducking';
    const suspensionBounce = this.isGrounded ? Math.sin(this.runCycle * 2) * 1.4 : 0;
    const tilt = !this.isGrounded ? Math.max(-0.14, Math.min(0.14, this.vy * 0.00022)) : 0;
    const wheelAngle = this.runCycle * 1.8;

    ctx.save();
    ctx.translate(cx, bottomY - suspensionBounce);
    ctx.rotate(tilt);

    // 1. Dark SUV interior cabin backing
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-42, -56, 74, 24, [12, 16, 4, 4]);
    ctx.fill();

    // 2. Girlfriend driving in the front seat (head + flowing hair visible through open window!)
    const driverY = isDucking ? -36 : -47;
    this.drawFlowingBackHair(ctx, 11, driverY, isDucking);
    // Outfit shoulder peeking in seat
    ctx.fillStyle = this.skin.topColor;
    ctx.beginPath();
    ctx.roundRect(1, driverY + 9, 18, 16, 5);
    ctx.fill();
    this.drawHead(ctx, 12, driverY, state);

    // Spray bottle out window when spraying
    if (state === 'spraying') {
      ctx.fillStyle = '#0d9488';
      ctx.fillRect(24, driverY - 2, 7, 11);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(26, driverY - 6, 3, 4);
    }

    // 3. Forest-green Kia Sportage SUV body & roof frame
    // Roof pillars & sleek green roof line
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-43, -34);
    ctx.lineTo(-36, -55);
    ctx.lineTo(18, -55);
    ctx.lineTo(36, -34);
    ctx.stroke();

    // 4. Pop-up dog heads layered cleanly popping out of the open sunroof & rear window!
    if (this.ridingDogs.length > 0) {
      const dogDuckShift = isDucking ? 8 : 0;
      const hasBenny = this.ridingDogs.includes('benny');
      const hasMax = this.ridingDogs.includes('max');
      if (hasBenny && hasMax) {
        this.drawPopUpDogHead(ctx, -35, -63 + dogDuckShift, 'benny');
        this.drawPopUpDogHead(ctx, -14, -65 + dogDuckShift, 'max');
      } else if (hasBenny) {
        this.drawPopUpDogHead(ctx, -24, -64 + dogDuckShift, 'benny');
      } else if (hasMax) {
        this.drawPopUpDogHead(ctx, -24, -64 + dogDuckShift, 'max');
      }
    }

    // Tinted front windshield gloss
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.55)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(20, -52);
    ctx.lineTo(34, -36);
    ctx.stroke();

    // Main lower metallic forest-green SUV body
    ctx.fillStyle = '#15803d';
    ctx.beginPath();
    ctx.roundRect(-54, -36, 112, 26, [8, 12, 6, 6]);
    ctx.fill();

    // Upper sculpted body highlight & lower dark SUV cladding
    ctx.fillStyle = '#22c55e';
    ctx.fillRect(-48, -33, 98, 4);
    ctx.fillStyle = '#14532d';
    ctx.fillRect(-52, -16, 108, 6);

    // Kia Sportage signature boomerang LED headlight + rear taillight
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(48, -32);
    ctx.lineTo(56, -28);
    ctx.lineTo(50, -22);
    ctx.stroke();

    ctx.fillStyle = '#ef4444';
    ctx.fillRect(-54, -31, 6, 9);

    // Silver door handle & sporty roof rail
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(-2, -29, 9, 2.5);
    ctx.fillRect(-26, -29, 8, 2.5);

    // 5. Spinning SUV alloy wheels
    this.drawWheel(ctx, -32, -10, 12, '#94a3b8', wheelAngle, false);
    this.drawWheel(ctx, 34, -10, 12, '#94a3b8', wheelAngle, false);

    ctx.restore();
  }

  /**
   * Red Bull Racing Formula 1 car — matched to reference-photos/formula.jpg
   * (midnight navy chassis, bright yellow nose & airbox with crimson bull, Pirelli white-wall tires,
   * girlfriend in open cockpit + Benny & Max popping heads out happily when active!).
   */
  private drawFormula1Vehicle(
    ctx: CanvasRenderingContext2D,
    cx: number,
    bottomY: number,
    state: PlayerAnimState
  ): void {
    const isDucking = state === 'ducking';
    const vib = this.isGrounded ? Math.sin(this.runCycle * 3) * 0.9 : 0;
    const tilt = !this.isGrounded ? Math.max(-0.15, Math.min(0.15, this.vy * 0.00022)) : 0;
    const wheelAngle = this.runCycle * 2.4;

    ctx.save();
    ctx.translate(cx, bottomY - vib);
    ctx.rotate(tilt);

    // 1. Rear Wing (tall dark carbon + red/white endplate matching formula.jpg)
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-64, -44, 15, 22, 3);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-62, -37, 11, 3);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-62, -41, 10, 2);

    // 2. Yellow airbox & engine cover with crimson charging bull (signature RB20 look)
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(-14, -44);
    ctx.lineTo(-42, -32);
    ctx.lineTo(-42, -24);
    ctx.lineTo(-6, -24);
    ctx.lineTo(-6, -44);
    ctx.closePath();
    ctx.fill();

    // T-cam antenna on top of airbox
    ctx.fillStyle = '#111827';
    ctx.fillRect(-13, -50, 9, 3);
    ctx.fillRect(-10, -47, 3, 4);

    // Crimson charging bull emblem on engine cover
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.ellipse(-22, -35, 9, 4.5, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-15, -38, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // 3. Pop-up dog heads layered cleanly above the Red Bull engine cover & sidepod!
    if (this.ridingDogs.length > 0) {
      const dogDuckShift = isDucking ? 7 : 0;
      const hasBenny = this.ridingDogs.includes('benny');
      const hasMax = this.ridingDogs.includes('max');
      if (hasBenny && hasMax) {
        this.drawPopUpDogHead(ctx, -38, -50 + dogDuckShift, 'benny');
        this.drawPopUpDogHead(ctx, -18, -56 + dogDuckShift, 'max');
      } else if (hasBenny) {
        this.drawPopUpDogHead(ctx, -28, -53 + dogDuckShift, 'benny');
      } else if (hasMax) {
        this.drawPopUpDogHead(ctx, -28, -53 + dogDuckShift, 'max');
      }
    }

    // 4. Girlfriend inside the open F1 cockpit (head + flowing waves)
    const driverY = isDucking ? -28 : -40;
    this.drawFlowingBackHair(ctx, 5, driverY, isDucking);
    this.drawHead(ctx, 6, driverY, state);

    // Spray bottle raised over cockpit when spraying
    if (state === 'spraying') {
      ctx.fillStyle = '#0d9488';
      ctx.fillRect(19, driverY - 4, 7, 11);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(21, driverY - 8, 3, 4);
    }

    // 5. Sleek Midnight Navy F1 Monocoque Chassis & Sidepod
    ctx.fillStyle = '#141d38';
    ctx.beginPath();
    ctx.moveTo(-54, -14);
    ctx.lineTo(-46, -32);
    ctx.lineTo(-4, -30);
    ctx.lineTo(24, -27);
    ctx.lineTo(68, -14);
    ctx.lineTo(68, -8);
    ctx.lineTo(-54, -8);
    ctx.closePath();
    ctx.fill();

    // Carbon floor & diffuser edge
    ctx.fillStyle = '#090d16';
    ctx.fillRect(-52, -10, 108, 4);

    // Bright Yellow Nosecone Tip & Carbon Front Wing (matching formula.jpg)
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(46, -21);
    ctx.lineTo(72, -13);
    ctx.lineTo(54, -13);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(52, -14, 22, 7, 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(55, -9, 15, 2);

    // Crisp white & red sidepod livery accents (ORACLE / Red Bull look)
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-16, -22, 26, 3.5);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-34, -25, 14, 3);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(16, -15, 10, 3);

    // Carbon Halo Bar arching over cockpit
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-4, -32);
    ctx.quadraticCurveTo(10, -40, 23, -27);
    ctx.stroke();

    // 6. Wide Black Pirelli Slick Tires with Iconic White Sidewall Rings!
    this.drawWheel(ctx, -40, -13, 13.5, '#f8fafc', wheelAngle, true);
    this.drawWheel(ctx, 40, -13, 13, '#f8fafc', wheelAngle, true);

    ctx.restore();
  }

  /**
   * Draws an animated dog head (Benny or Max) popping happily out of the car window/cockpit
   * with bouncing/flapping ears!
   */
  private drawPopUpDogHead(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    dogId: DogId
  ): void {
    const bob = Math.sin(this.runCycle * 1.4 + (dogId === 'max' ? 1.5 : 0)) * 2;
    const earFlap = Math.sin(this.runCycle * 1.6) * 5;

    ctx.save();
    ctx.translate(x, y + bob);

    if (dogId === 'benny') {
      // Benny — Cream Labrador head + dark collar with red tag + floppy cream ear
      ctx.fillStyle = '#f5efe0';
      ctx.beginPath();
      ctx.roundRect(-7, 4, 14, 10, 4);
      ctx.fill();

      // Collar + red tag
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-6, 7, 12, 3.5);
      ctx.fillStyle = '#e11d48';
      ctx.beginPath();
      ctx.arc(4, 11, 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Cream head & snout
      ctx.fillStyle = '#f7f2e6';
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(4, -1, 10, 7, 3.5);
      ctx.fill();

      // Floppy ear blowing back in the breeze
      ctx.fillStyle = '#e2d6b9';
      ctx.beginPath();
      ctx.ellipse(-6, 2 + earFlap * 0.25, 5, 8, 0.45 + earFlap * 0.04, 0, Math.PI * 2);
      ctx.fill();

      // Dark eye & nose
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(4, -2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3b2428';
      ctx.beginPath();
      ctx.arc(13, 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Max — Black & white speckled Spaniel head + huge flapping black ears + happy tongue!
      ctx.fillStyle = '#e5e7eb';
      ctx.beginPath();
      ctx.roundRect(-6, 4, 12, 10, 4);
      ctx.fill();

      // Back flapping ear streaming behind in the wind!
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.ellipse(-10, 0 + earFlap * 0.45, 9.5, 5, -0.35 - earFlap * 0.05, 0, Math.PI * 2);
      ctx.fill();

      // Black Spaniel head
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(0, 0, 8.8, 0, Math.PI * 2);
      ctx.fill();

      // Speckled white muzzle
      ctx.fillStyle = '#f1f5f9';
      ctx.beginPath();
      ctx.roundRect(3, -1, 9, 6.8, 3);
      ctx.fill();
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(5, 1, 1.8, 1.8);
      ctx.fillRect(8, 3, 1.8, 1.8);

      // Front big fluffy black ear
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(-5, 3 + earFlap * 0.35, 6, 9.5, 0.5 + earFlap * 0.04, 0, Math.PI * 2);
      ctx.fill();

      // Expressive eye, nose & pink tongue
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(4, -2, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(4.5, -2, 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(11.5, 1.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.ellipse(9, 6.5, 2.6, 1.6, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawWheel(
    ctx: CanvasRenderingContext2D,
    wx: number,
    wy: number,
    radius: number,
    rimColor: string,
    angle: number,
    isF1Pirelli: boolean
  ): void {
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(angle);

    // Tire rubber
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();

    if (isF1Pirelli) {
      // Iconic white Pirelli sidewall ring + matte wheel cover
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, radius - 2.8, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#1f2937';
      ctx.beginPath();
      ctx.arc(0, 0, radius - 5.2, 0, Math.PI * 2);
      ctx.fill();

      // Subtle rotation marker on white wall
      ctx.fillStyle = '#111827';
      ctx.fillRect(-1.5, -radius + 1.5, 3, 3.5);
      ctx.fillRect(-1.5, radius - 5, 3, 3.5);
    } else {
      // Alloy SUV spokes
      ctx.fillStyle = rimColor;
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.56, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * radius * 0.54, Math.sin(a) * radius * 0.54);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  private drawDuckingPose(ctx: CanvasRenderingContext2D, cx: number, bottomY: number): void {
    // Flowing dark wavy hair streaming behind while ducking
    this.drawFlowingBackHair(ctx, cx + 10, bottomY - 32, true);

    // Legs tucked
    ctx.fillStyle = this.skin.bottomColor;
    ctx.fillRect(cx - 20, bottomY - 14, 34, 10);
    ctx.fillStyle = this.skin.shoeColor;
    ctx.fillRect(cx - 24, bottomY - 12, 12, 8);

    // Torso leaned forward
    ctx.fillStyle = this.skin.topColor;
    ctx.beginPath();
    ctx.roundRect(cx - 16, bottomY - 32, 34, 20, 8);
    ctx.fill();

    // Collar / hoodie accent
    ctx.fillStyle = this.skin.scarfColor;
    ctx.fillRect(cx - 14, bottomY - 31, 14, 6);

    // Head tucked forward
    this.drawHead(ctx, cx + 12, bottomY - 32, 'ducking');
  }

  private drawUprightPose(
    ctx: CanvasRenderingContext2D,
    cx: number,
    bottomY: number,
    state: PlayerAnimState
  ): void {
    const legSwing = this.isGrounded ? Math.sin(this.runCycle) * 11 : 8;
    const bob = this.isGrounded ? Math.abs(Math.cos(this.runCycle)) * 3 : 0;
    const lean = state === 'sneezing' ? -0.18 : this.dashTimer > 0 ? 0.22 : 0.08;

    ctx.translate(cx, bottomY - bob);
    ctx.rotate(lean);

    // Long wavy dark chestnut hair flowing behind her shoulders (matched to girlfriend.png)
    this.drawFlowingBackHair(ctx, 2, -65, false);

    // Back leg
    ctx.strokeStyle = this.skin.bottomColor;
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -24);
    ctx.lineTo(-4 - legSwing, -5);
    ctx.stroke();
    ctx.fillStyle = this.skin.shoeColor;
    ctx.fillRect(-9 - legSwing, -7, 13, 6);

    // Front leg
    ctx.beginPath();
    ctx.moveTo(2, -24);
    ctx.lineTo(4 + legSwing, -5);
    ctx.stroke();
    ctx.fillStyle = this.skin.shoeColor;
    ctx.fillRect(legSwing, -7, 13, 6);

    // Torso / outfit
    ctx.fillStyle = this.skin.topColor;
    ctx.beginPath();
    ctx.roundRect(-14, -52, 28, 30, 8);
    ctx.fill();

    if (this.skin.id === 'default') {
      // Cozy oversized black hoodie hood + subtle front pocket + white graphic accent
      ctx.fillStyle = '#2c303a';
      ctx.beginPath();
      ctx.roundRect(-14, -54, 16, 10, 5);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      ctx.fillRect(0, -40, 7, 2);
      ctx.fillRect(2, -36, 5, 2);
    } else if (this.skin.id === 'tesco') {
      // Tesco employee uniform: royal blue polo/gilet, signature red collar & stripe, white name badge
      ctx.fillStyle = '#ee1c2e';
      ctx.fillRect(-13, -52, 26, 4.5); // Red polo collar trim
      ctx.fillRect(-14, -31, 28, 3.5); // Signature Tesco red horizontal stripe
      // Crisp white employee name tag on chest
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.roundRect(1, -45, 10, 6.5, 1.5);
      ctx.fill();
      ctx.fillStyle = '#00539f';
      ctx.fillRect(2.5, -43, 7, 1.5);
      ctx.fillStyle = '#ee1c2e';
      ctx.fillRect(2.5, -40.5, 5, 1.2);
    }

    // Arm (holding bottle when spraying)
    ctx.strokeStyle = this.skin.topColor;
    ctx.lineWidth = 6.5;
    ctx.beginPath();
    if (state === 'spraying') {
      ctx.moveTo(6, -46);
      ctx.lineTo(19, -56);
    } else if (state === 'sneezing') {
      ctx.moveTo(6, -46);
      ctx.lineTo(15, -58);
    } else {
      ctx.moveTo(2, -45);
      ctx.lineTo(4 - legSwing * 0.7, -30);
    }
    ctx.stroke();

    // Nasal spray bottle in hand when spraying
    if (state === 'spraying') {
      ctx.fillStyle = '#0d9488';
      ctx.fillRect(16, -63, 8, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(18, -68, 4, 5);
    }

    // Head + face-framing front wavy hair strands
    this.drawHead(ctx, 2, -65, state);
  }

  private drawFlowingBackHair(
    ctx: CanvasRenderingContext2D,
    hx: number,
    hy: number,
    isDucking: boolean
  ): void {
    const wave = Math.sin(this.runCycle * 1.15) * 3.5;
    const wave2 = Math.cos(this.runCycle * 1.15) * 2.5;

    ctx.save();
    // Lush, soft wavy dark chestnut hair flowing past shoulders (rounded S-waves, no sharp triangle)
    ctx.fillStyle = this.skin.hairColor;
    ctx.beginPath();
    if (isDucking) {
      ctx.moveTo(hx - 2, hy - 12);
      ctx.bezierCurveTo(hx - 14, hy - 12, hx - 24, hy - 2 + wave * 0.5, hx - 34, hy + 4 + wave);
      ctx.bezierCurveTo(hx - 36, hy + 13 + wave, hx - 24, hy + 16 + wave2, hx - 14, hy + 12);
      ctx.bezierCurveTo(hx - 6, hy + 12, hx + 2, hy + 6, hx + 4, hy - 6);
    } else {
      ctx.moveTo(hx + 2, hy - 13);
      ctx.bezierCurveTo(hx - 14, hy - 13, hx - 20, hy + 2 + wave * 0.4, hx - 26, hy + 18 + wave);
      ctx.bezierCurveTo(hx - 28, hy + 28 + wave, hx - 16, hy + 32 + wave2, hx - 10, hy + 24 + wave * 0.4);
      ctx.bezierCurveTo(hx - 4, hy + 30 + wave2, hx + 4, hy + 22, hx + 4, hy + 6);
    }
    ctx.closePath();
    ctx.fill();

    // Soft rounded lower hair wave curl
    ctx.beginPath();
    ctx.arc(
      isDucking ? hx - 27 : hx - 18,
      (isDucking ? hy + 8 : hy + 23) + wave * 0.8,
      isDucking ? 6.5 : 7,
      0,
      Math.PI * 2
    );
    ctx.fill();

    // Warm chestnut highlight ribbon following the waves
    ctx.strokeStyle = this.skin.hairHighlight;
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy - 7);
    ctx.bezierCurveTo(
      hx - 14,
      hy + 1,
      hx - (isDucking ? 18 : 14),
      hy + (isDucking ? 6 : 12) + wave * 0.4,
      hx - (isDucking ? 26 : 19),
      hy + (isDucking ? 7 : 22) + wave * 0.7
    );
    ctx.stroke();
    ctx.restore();
  }

  private drawHead(
    ctx: CanvasRenderingContext2D,
    hx: number,
    hy: number,
    state: PlayerAnimState
  ): void {
    // Subtle neck connecting head smoothly into hoodie/collar
    ctx.fillStyle = '#f2cfb5';
    ctx.fillRect(hx - 3.5, hy + 9, 7, 7);

    // Soft rounded 3/4-profile face
    ctx.fillStyle = '#fce3cf';
    ctx.beginPath();
    ctx.ellipse(hx + 1, hy, 12, 12.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft rosy cheek blush
    ctx.fillStyle = 'rgba(244, 114, 140, 0.25)';
    ctx.beginPath();
    ctx.ellipse(hx + 5.5, hy + 3.5, 3.6, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Natural high hair crown & sweeping side-parted hair (leaves forehead & eye open!)
    ctx.fillStyle = this.skin.hairColor;
    // Upper crown volume
    ctx.beginPath();
    ctx.ellipse(hx - 1.5, hy - 9, 12.2, 6.8, -0.15, 0, Math.PI * 2);
    ctx.fill();

    // Sweeping back-of-head & side lock tucking neatly behind the cheek
    ctx.beginPath();
    ctx.moveTo(hx - 11.5, hy - 8);
    ctx.quadraticCurveTo(hx - 14, hy + 4, hx - 9, hy + 16);
    ctx.quadraticCurveTo(hx - 3, hy + 13, hx - 4.5, hy - 1);
    ctx.quadraticCurveTo(hx + 2, hy - 8, hx + 11, hy - 6.5);
    ctx.quadraticCurveTo(hx + 8, hy - 14, hx - 2, hy - 14.5);
    ctx.closePath();
    ctx.fill();

    // Soft chestnut highlight arc on the crown
    ctx.strokeStyle = this.skin.hairHighlight;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(hx - 1, hy - 7.5, 8.5, Math.PI * 1.15, Math.PI * 1.72);
    ctx.stroke();

    // Expressive eyebrow + hazel-green eye with white catchlight
    if (state === 'sneezing') {
      ctx.strokeStyle = '#2d1c14';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx + 2.5, hy - 3);
      ctx.lineTo(hx + 7.5, hy - 1);
      ctx.lineTo(hx + 2.5, hy + 1);
      ctx.stroke();
    } else {
      // Soft arched dark-brown brow
      ctx.strokeStyle = '#3b2015';
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx + 2.5, hy - 5.2);
      ctx.quadraticCurveTo(hx + 6, hy - 6.8, hx + 9.2, hy - 5);
      ctx.stroke();

      // White sclera
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(hx + 6, hy - 1.2, 3.1, 2.7, 0, 0, Math.PI * 2);
      ctx.fill();

      // Warm hazel-green iris + pupil
      ctx.fillStyle = '#657336';
      ctx.beginPath();
      ctx.arc(hx + 6.5, hy - 1.1, 2.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath();
      ctx.arc(hx + 6.8, hy - 1.1, 1.1, 0, Math.PI * 2);
      ctx.fill();

      // Tiny white eye sparkle
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(hx + 5.7, hy - 2.0, 0.75, 0, Math.PI * 2);
      ctx.fill();

      // Subtle winged upper lash line
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(hx + 2.8, hy - 2.6);
      ctx.quadraticCurveTo(hx + 6.2, hy - 4.3, hx + 9.8, hy - 2.9);
      ctx.stroke();
    }

    // Subtle nose (cute red button nose when congested or sneezing)
    const noseRed = this.breathing.isCongested || state === 'sneezing' || this.breathing.air <= 0;
    if (noseRed) {
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath();
      ctx.arc(hx + 12.2, hy + 1.5, 2.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#dfb597';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx + 11.4, hy - 0.5);
      ctx.quadraticCurveTo(hx + 13.4, hy + 1.3, hx + 11.4, hy + 2.4);
      ctx.stroke();
    }

    // Natural rosy smile / expression
    if (this.breathing.air <= 0 || state === 'sneezing') {
      ctx.fillStyle = '#9f1239';
      ctx.beginPath();
      ctx.ellipse(hx + 7.5, hy + 6.5, 2.8, 3.2, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.hasMentholBoost || state === 'spraying') {
      ctx.strokeStyle = '#be5c68';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(hx + 6.5, hy + 4.8, 3.2, 0.15, Math.PI * 0.85);
      ctx.stroke();
    } else {
      ctx.strokeStyle = '#c46874';
      ctx.lineWidth = 1.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(hx + 4.8, hy + 6.1);
      ctx.quadraticCurveTo(hx + 7.2, hy + 7.6, hx + 9.4, hy + 5.9);
      ctx.stroke();
    }
  }

  private enterDuck(): void {
    if (this.isDucking) return;
    this.isDucking = true;
    const diff = GameConfig.PLAYER_STAND_HEIGHT - GameConfig.PLAYER_DUCK_HEIGHT;
    this.height = GameConfig.PLAYER_DUCK_HEIGHT;
    this.y += diff;
  }

  private standUp(): void {
    if (!this.isDucking) return;
    this.isDucking = false;
    const diff = GameConfig.PLAYER_STAND_HEIGHT - GameConfig.PLAYER_DUCK_HEIGHT;
    this.height = GameConfig.PLAYER_STAND_HEIGHT;
    this.y -= diff;
  }
}
