import { GameConfig, getDogConfig, type DogConfig, type DogId } from '../config/GameConfig';
import { Entity } from './base/Entity';
import type { Hazard } from './base/Hazard';

/**
 * Immune running dog companions unlocked in the Shop (matched to reference-photos/dogs.jpg):
 * - Benny: Cream/white Labrador Retriever with floppy cream ears & dark collar with red tag.
 * - Max: Black & white speckled Spaniel with big fluffy flapping black ears & spotted snout/chest.
 *
 * Completely immune to all hazards — playfully hops over approaching ground obstacles
 * and celebrates when the girlfriend sprays or grabs pickups!
 */
export class DogCompanion extends Entity {
  public readonly dogId: DogId;
  public readonly config: DogConfig;

  private isGrounded = true;
  private runCycle = 0;
  private happyTimer = 0;
  private hopCooldown = 0;

  constructor(dogId: DogId) {
    super();
    this.dogId = dogId;
    this.config = getDogConfig(dogId);
    this.active = true;
    this.reset();
  }

  public override reset(): void {
    super.reset();
    this.width = GameConfig.DOG_WIDTH;
    this.height = GameConfig.DOG_HEIGHT;
    this.x = GameConfig.PLAYER_X + this.config.offsetX;
    this.y = GameConfig.GROUND_Y - this.height;
    this.vy = 0;
    this.isGrounded = true;
    this.runCycle = this.dogId === 'benny' ? 0 : 1.7;
    this.happyTimer = 0;
    this.hopCooldown = 0;
  }

  public celebrate(): void {
    this.happyTimer = 0.9;
    if (this.isGrounded && this.hopCooldown <= 0) {
      this.vy = GameConfig.DOG_JUMP_VELOCITY * 0.62;
      this.isGrounded = false;
      this.hopCooldown = 0.45;
    }
  }

  public updateCompanion(
    dt: number,
    worldSpeed: number,
    playerX: number,
    hazards: readonly Hazard[]
  ): void {
    const targetX = playerX + this.config.offsetX;
    this.x += (targetX - this.x) * Math.min(1, dt * 8);

    if (this.happyTimer > 0) this.happyTimer = Math.max(0, this.happyTimer - dt);
    if (this.hopCooldown > 0) this.hopCooldown = Math.max(0, this.hopCooldown - dt);

    // Playfully hop over approaching low ground obstacles (still 100% immune regardless!)
    if (this.isGrounded && this.hopCooldown <= 0 && worldSpeed > 1) {
      for (let i = 0; i < hazards.length; i++) {
        const h = hazards[i]!;
        if (!h.active) continue;
        const isGroundHazard = h.y + h.height >= GameConfig.GROUND_Y - 12;
        const distAhead = h.x - (this.x + this.width);
        if (isGroundHazard && distAhead > -8 && distAhead < GameConfig.DOG_HAZARD_HOP_DISTANCE) {
          this.vy = GameConfig.DOG_JUMP_VELOCITY;
          this.isGrounded = false;
          this.hopCooldown = 0.55;
          break;
        }
      }
    }

    this.update(dt, worldSpeed);
  }

  public override update(dt: number, worldSpeed: number): void {
    if (!this.isGrounded) {
      this.vy += GameConfig.GRAVITY * dt;
      this.y += this.vy * dt;
      const floorY = GameConfig.GROUND_Y - this.height;
      if (this.y >= floorY) {
        this.y = floorY;
        this.vy = 0;
        this.isGrounded = true;
      }
    }

    if (worldSpeed > 1) {
      const strideRate = this.dogId === 'max' ? 0.046 : 0.039;
      this.runCycle += dt * (worldSpeed * strideRate);
    }
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const bottomY = this.y + this.height;
    const stride = this.isGrounded ? Math.sin(this.runCycle) * 8 : 7;
    const bounce = this.isGrounded ? Math.abs(Math.cos(this.runCycle)) * 3.5 : 0;

    ctx.save();

    // Soft ground shadow
    const shadowScale = Math.max(0.45, 1 - (GameConfig.GROUND_Y - bottomY) / 220);
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.beginPath();
    ctx.ellipse(cx, GameConfig.GROUND_Y + 3, 21 * shadowScale, 5 * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(cx, bottomY - bounce);

    if (this.dogId === 'benny') {
      this.drawBenny(ctx, stride);
    } else {
      this.drawMax(ctx, stride);
    }

    // Little pink heart when celebrating a spray or pickup
    if (this.happyTimer > 0) {
      const floatY = -44 - (0.9 - this.happyTimer) * 18;
      ctx.globalAlpha = Math.min(1, this.happyTimer * 1.4);
      ctx.fillStyle = '#fb7185';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('♥', 10, floatY);
    }

    ctx.restore();
  }

  /**
   * Benny — Cream/white Labrador Retriever with floppy ears & dark collar with red tag.
   */
  private drawBenny(ctx: CanvasRenderingContext2D, stride: number): void {
    const tailWag = Math.sin(this.runCycle * 1.8) * 6;

    // Wagging cream tail
    ctx.strokeStyle = '#efe6cf';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-17, -18);
    ctx.quadraticCurveTo(-28, -24 + tailWag * 0.5, -26, -30 + tailWag);
    ctx.stroke();

    // Legs (running stride)
    ctx.strokeStyle = '#dfd4b8';
    ctx.lineWidth = 5.5;
    ctx.beginPath();
    ctx.moveTo(-12, -12);
    ctx.lineTo(-14 - stride, -2);
    ctx.moveTo(10, -12);
    ctx.lineTo(12 + stride, -2);
    ctx.stroke();

    ctx.strokeStyle = '#f5efe0';
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.lineTo(-8 + stride * 0.85, -2);
    ctx.moveTo(14, -12);
    ctx.lineTo(14 - stride * 0.85, -2);
    ctx.stroke();

    // Cream Labrador body
    ctx.fillStyle = '#f5efe0';
    ctx.beginPath();
    ctx.roundRect(-19, -24, 36, 16, 8);
    ctx.fill();

    // Dark collar & little red tag (from reference-photos/dogs.jpg)
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(10, -24, 6, 13);
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.arc(15, -10, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Labrador head & snout
    ctx.fillStyle = '#f7f2e6';
    ctx.beginPath();
    ctx.arc(17, -26, 10.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(21, -27, 11, 8, 4);
    ctx.fill();

    // Floppy cream ear bouncing gently
    const earBounce = Math.sin(this.runCycle) * 2.5;
    ctx.fillStyle = '#e2d6b9';
    ctx.beginPath();
    ctx.ellipse(11, -22 + earBounce, 5.5, 8.5, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Dark expressive eye & dark-pinkish nose
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(21, -28, 2.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#3b2428';
    ctx.beginPath();
    ctx.arc(31, -24, 2.8, 0, Math.PI * 2);
    ctx.fill();
  }

  /**
   * Max — Black & white ticked/speckled Spaniel with big fluffy flapping black ears.
   */
  private drawMax(ctx: CanvasRenderingContext2D, stride: number): void {
    const tailWag = Math.sin(this.runCycle * 2.2) * 5;
    const earFlap = Math.sin(this.runCycle * 1.1) * 7;

    // Fluffy feathered tail
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-16, -17);
    ctx.lineTo(-26, -23 + tailWag);
    ctx.stroke();

    // Speckled paws & legs
    ctx.strokeStyle = '#1f2937';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-11, -11);
    ctx.lineTo(-13 - stride, -2);
    ctx.moveTo(9, -11);
    ctx.lineTo(11 + stride, -2);
    ctx.stroke();

    // White feathered front chest/paws
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(-7, -11);
    ctx.lineTo(-7 + stride * 0.9, -2);
    ctx.moveTo(13, -11);
    ctx.lineTo(13 - stride * 0.9, -2);
    ctx.stroke();

    // Glossy black Spaniel body with white speckled chest
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.roundRect(-18, -23, 33, 15, 7);
    ctx.fill();

    // White speckled chest ruff
    ctx.fillStyle = '#e5e7eb';
    ctx.beginPath();
    ctx.ellipse(11, -15, 6.5, 7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#334155';
    ctx.fillRect(9, -17, 2, 2);
    ctx.fillRect(13, -13, 2, 2);

    // Back fluffy black ear flying behind
    ctx.fillStyle = '#090d16';
    ctx.beginPath();
    ctx.ellipse(5, -24 + earFlap * 0.5, 11, 5.5, -0.45 - earFlap * 0.04, 0, Math.PI * 2);
    ctx.fill();

    // Head (black crown + white-and-black speckled snout)
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(16, -25, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // White speckled muzzle (signature detail from reference-photos/dogs.jpg)
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.roundRect(19, -26, 10, 7.5, 3.5);
    ctx.fill();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(21, -24, 2, 2);
    ctx.fillRect(24, -22, 2, 2);

    // Big iconic fluffy black Spaniel ear flapping dynamically!
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(10, -21 + earFlap * 0.45, 7, 11, 0.5 + earFlap * 0.05, 0, Math.PI * 2);
    ctx.fill();

    // Warm dark eyes + cute nose + happy tongue
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(20, -27, 2.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(20.5, -27, 1.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(29, -23.5, 2.4, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.ellipse(26, -18, 2.8, 1.8, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
}
