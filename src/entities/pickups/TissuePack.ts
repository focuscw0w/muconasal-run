import { GameConfig } from '../../config/GameConfig';
import { Pickup } from '../base/Pickup';
import type { Player } from '../Player';

/**
 * Pack of Tissues (Common) — floating in easy lanes or tossed by Boyfriend.
 * Held passively; auto-cancels the next Sneeze stun.
 */
export class TissuePack extends Pickup {
  public spawn(x: number, y: number): void {
    this.spawnAt(x, y, GameConfig.PICKUP_SIZE, GameConfig.PICKUP_SIZE);
  }

  public override onCollect(player: Player): void {
    if (this.collected) return;
    this.collected = true;
    this.active = false;
    player.collectTissuePack();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const cy = this.y + this.height * 0.5;

    ctx.save();
    // Pocket tissue pouch
    ctx.fillStyle = '#38bdf8';
    ctx.beginPath();
    ctx.roundRect(cx - 16, cy - 10, 32, 22, 6);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Puffing white tissue peeking out the top
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx - 7, cy - 8);
    ctx.quadraticCurveTo(cx - 4, cy - 22, cx + 2, cy - 16);
    ctx.quadraticCurveTo(cx + 9, cy - 24, cx + 9, cy - 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
