import { GameConfig } from '../../config/GameConfig';
import { CANVAS_FONT_FAMILY, Strings } from '../../config/Strings';
import { Pickup } from '../base/Pickup';
import type { Player } from '../Player';

/**
 * Saline Spray (Common decoy pickup).
 * Plays a sad squeak sound and gives only +3% Air (joke item).
 */
export class SalineSpray extends Pickup {
  public spawn(x: number, y: number): void {
    this.spawnAt(x, y, GameConfig.PICKUP_SIZE, GameConfig.PICKUP_SIZE);
  }

  public override onCollect(player: Player): void {
    if (this.collected) return;
    this.collected = true;
    this.active = false;
    player.collectSalineSpray();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const cy = this.y + this.height * 0.5;

    ctx.save();
    // Pale beige/gray unimpressive squeeze bottle
    ctx.fillStyle = '#cbd5e1';
    ctx.beginPath();
    ctx.roundRect(cx - 9, cy - 6, 18, 22, 6);
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(cx - 7, cy + 1, 14, 9);

    // Tiny sad drop label
    ctx.fillStyle = '#475569';
    ctx.font = `bold 8px ${CANVAS_FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText(Strings.entities.salineLabel, cx, cy + 8, 14);

    // Cap
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(cx - 4, cy - 13, 8, 7);
    ctx.restore();
  }
}
