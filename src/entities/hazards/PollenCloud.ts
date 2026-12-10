import { GameConfig } from '../../config/GameConfig';
import { Hazard } from '../base/Hazard';
import type { Player } from '../Player';

/**
 * Floating mid/high Pollen Cloud hazard.
 * Effect: Drains 25% Air instantly + adds congestion fog. Counterplay: Duck / stay grounded.
 */
export class PollenCloud extends Hazard {
  private floatPhase = 0;
  private baseY: number = GameConfig.POLLEN_FLOAT_Y_MID;

  public override reset(): void {
    super.reset();
    this.width = GameConfig.POLLEN_WIDTH;
    this.height = GameConfig.POLLEN_HEIGHT;
    this.floatPhase = Math.random() * Math.PI * 2;
    this.baseY = GameConfig.POLLEN_FLOAT_Y_MID;
  }

  public spawn(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.baseY = y;
    this.width = GameConfig.POLLEN_WIDTH;
    this.height = GameConfig.POLLEN_HEIGHT;
    this.hasTriggered = false;
  }

  public override update(dt: number, worldSpeed: number): void {
    this.floatPhase += dt * 3.8;
    this.x -= worldSpeed * 1.05 * dt;
    this.y = this.baseY + Math.sin(this.floatPhase) * 6;

    if (this.x + this.width < GameConfig.DESPAWN_X) {
      this.active = false;
    }
  }

  public override onPlayerHit(player: Player): void {
    if (this.hasTriggered) return;
    this.hasTriggered = true;
    this.active = false;
    player.applyPollenHit();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const cy = this.y + this.height * 0.5;

    ctx.save();
    // Fluffy translucent yellow-green pollen puffs (no shadowBlur)
    ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.beginPath();
    ctx.ellipse(cx, cy, this.width * 0.56, this.height * 0.58, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#eab308';
    ctx.beginPath();
    ctx.arc(cx - 20, cy + 4, 16, 0, Math.PI * 2);
    ctx.arc(cx - 2, cy - 6, 20, 0, Math.PI * 2);
    ctx.arc(cx + 18, cy + 2, 17, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx - 12, cy - 2, 10, 0, Math.PI * 2);
    ctx.arc(cx + 9, cy - 4, 11, 0, Math.PI * 2);
    ctx.fill();

    // Floating pollen spores
    ctx.fillStyle = '#fde047';
    for (let i = 0; i < 5; i++) {
      const ox = Math.cos(this.floatPhase + i * 1.3) * 28;
      const oy = Math.sin(this.floatPhase * 1.2 + i) * 18;
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
