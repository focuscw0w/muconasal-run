import { GameConfig } from '../../config/GameConfig';
import { CANVAS_FONT_FAMILY, Strings } from '../../config/Strings';
import { Hazard } from '../base/Hazard';
import type { Player } from '../Player';

/**
 * Ground AC Draft / Cold Wind gust zone.
 * Effect: Slows speed by 35% for 3 seconds. Counterplay: Jump over or use Menthol Boost.
 */
export class AcDraft extends Hazard {
  private swirlTime = 0;

  public override reset(): void {
    super.reset();
    this.width = GameConfig.AC_DRAFT_WIDTH;
    this.height = GameConfig.AC_DRAFT_HEIGHT;
    this.swirlTime = 0;
  }

  public spawn(x: number): void {
    this.x = x;
    this.width = GameConfig.AC_DRAFT_WIDTH;
    this.height = GameConfig.AC_DRAFT_HEIGHT;
    this.y = GameConfig.GROUND_Y - this.height;
    this.hasTriggered = false;
  }

  public override update(dt: number, worldSpeed: number): void {
    this.swirlTime += dt * 7;
    this.x -= worldSpeed * dt;

    if (this.x + this.width < GameConfig.DESPAWN_X) {
      this.active = false;
    }
  }

  public override onPlayerHit(player: Player): void {
    if (this.hasTriggered) return;
    this.hasTriggered = true;
    player.applyAcDraft();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    // Frosty ground mist zone
    ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
    ctx.beginPath();
    ctx.roundRect(this.x, this.y + 8, this.width, this.height - 8, 14);
    ctx.fill();

    // Animated cold wind ribbons
    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ly = this.y + 18 + i * 16;
      const shift = Math.sin(this.swirlTime + i * 1.4) * 8;
      ctx.beginPath();
      ctx.moveTo(this.x + 12 + shift, ly);
      ctx.quadraticCurveTo(
        this.x + this.width * 0.5,
        ly - 8 + (i % 2 === 0 ? 4 : -4),
        this.x + this.width - 12 + shift,
        ly
      );
      ctx.stroke();
    }

    // Small AC snowflake badge
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(this.x + this.width * 0.5 - 30, this.y - 6, 60, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#e0f2fe';
    ctx.font = `bold 10px ${CANVAS_FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText(Strings.entities.acBadge, this.x + this.width * 0.5, this.y + 6, 54);
    ctx.restore();
  }
}
