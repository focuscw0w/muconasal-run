import { GameConfig } from '../../config/GameConfig';
import { CANVAS_FONT_FAMILY, Strings } from '../../config/Strings';
import { Hazard } from '../base/Hazard';
import type { Player } from '../Player';

/**
 * Tall Closed Pharmacy Sign ground barrier.
 * Forces a full-height jump; colliding deals -30% Air + brief stumble & speed drop.
 */
export class PharmacySign extends Hazard {
  public override reset(): void {
    super.reset();
    this.width = GameConfig.PHARMACY_SIGN_WIDTH;
    this.height = GameConfig.PHARMACY_SIGN_HEIGHT;
  }

  public spawn(x: number): void {
    this.x = x;
    this.width = GameConfig.PHARMACY_SIGN_WIDTH;
    this.height = GameConfig.PHARMACY_SIGN_HEIGHT;
    this.y = GameConfig.GROUND_Y - this.height;
    this.hasTriggered = false;
  }

  public override update(dt: number, worldSpeed: number): void {
    this.x -= worldSpeed * dt;
    if (this.x + this.width < GameConfig.DESPAWN_X) {
      this.active = false;
    }
  }

  public override onPlayerHit(player: Player): void {
    if (this.hasTriggered) return;
    this.hasTriggered = true;
    player.applyPharmacySignHit();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const bottomY = this.y + this.height;

    ctx.save();
    // Metal A-frame legs
    ctx.fillStyle = '#334155';
    ctx.fillRect(this.x + 6, bottomY - 14, 6, 14);
    ctx.fillRect(this.x + this.width - 12, bottomY - 14, 6, 14);

    // Sign board body
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(this.x + 2, this.y + 2, this.width - 4, this.height - 16, 8);
    ctx.fill();
    ctx.stroke();

    // Red Pharmacy cross (crossed out)
    ctx.fillStyle = '#10b981';
    ctx.fillRect(cx - 5, this.y + 14, 10, 26);
    ctx.fillRect(cx - 13, this.y + 22, 26, 10);

    // Red diagonal slash
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx - 15, this.y + 13);
    ctx.lineTo(cx + 15, this.y + 41);
    ctx.stroke();

    // Closed red ribbon banner
    ctx.fillStyle = '#e11d48';
    ctx.fillRect(this.x + 4, this.y + 50, this.width - 8, 18);
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 8.5px ${CANVAS_FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText(Strings.entities.pharmacyClosed, cx, this.y + 62, this.width - 12);
    ctx.restore();
  }
}
