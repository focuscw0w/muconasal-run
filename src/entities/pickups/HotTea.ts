import { GameConfig } from '../../config/GameConfig';
import { Pickup } from '../base/Pickup';
import type { Player } from '../Player';

/**
 * Hot Tea (Uncommon) — spawns on tables / benches.
 * Effect: Freezes Breathing Meter drain for 10 seconds.
 */
export class HotTea extends Pickup {
  public spawn(x: number, y: number): void {
    this.spawnAt(x, y, GameConfig.PICKUP_SIZE + 8, GameConfig.PICKUP_SIZE + 6);
  }

  public override onCollect(player: Player): void {
    if (this.collected) return;
    this.collected = true;
    this.active = false;
    player.collectHotTea();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const bottomY = this.y + this.height;

    ctx.save();
    // Small wooden bench/table top under the mug
    ctx.fillStyle = '#78350f';
    ctx.fillRect(this.x, bottomY - 7, this.width, 7);

    // Warm glow behind mug
    ctx.fillStyle = 'rgba(251, 146, 60, 0.25)';
    ctx.beginPath();
    ctx.arc(cx, bottomY - 22, 22, 0, Math.PI * 2);
    ctx.fill();

    // Ceramic mug
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.roundRect(cx - 11, bottomY - 29, 20, 22, 4);
    ctx.fill();

    // Mug handle
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(cx + 9, bottomY - 18, 6, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.stroke();

    // Tea tag
    ctx.fillStyle = '#fde047';
    ctx.fillRect(cx - 4, bottomY - 23, 6, 7);

    // Rising steam curls
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    for (let i = -1; i <= 1; i += 2) {
      const sway = Math.sin(this.bobPhase + i) * 3;
      ctx.beginPath();
      ctx.moveTo(cx + i * 4, bottomY - 31);
      ctx.quadraticCurveTo(cx + i * 4 + sway, bottomY - 39, cx + i * 4 - sway, bottomY - 46);
      ctx.stroke();
    }
    ctx.restore();
  }
}
