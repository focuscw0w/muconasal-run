import { GameConfig } from '../../config/GameConfig';
import { Pickup } from '../base/Pickup';
import type { Player } from '../Player';

/**
 * Muconasal Plus (Rare) — glowing blue bottle on high jump arcs.
 * Effect: 100% Air + 4s Menthol Speed Boost + resets Tolerance to 1.0x.
 */
export class MuconasalPlus extends Pickup {
  public spawn(x: number, y: number): void {
    this.spawnAt(x, y, GameConfig.PICKUP_SIZE + 4, GameConfig.PICKUP_SIZE + 8);
  }

  public override onCollect(player: Player): void {
    if (this.collected) return;
    this.collected = true;
    this.active = false;
    player.collectMuconasalPlus();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const cy = this.y + this.height * 0.5;
    const pulse = 24 + Math.sin(this.bobPhase * 1.5) * 4;

    ctx.save();
    // Glowing cyan aura (translucent circles, zero shadowBlur)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy, pulse, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
    ctx.beginPath();
    ctx.arc(cx, cy, pulse * 0.65, 0, Math.PI * 2);
    ctx.fill();

    // Premium Blue Bottle
    ctx.fillStyle = '#0284c7';
    ctx.beginPath();
    ctx.roundRect(cx - 10, cy - 6, 20, 24, 5);
    ctx.fill();

    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(cx - 7, cy - 1, 14, 13);

    // Bright '+' emblem
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(cx - 2, cy + 1, 4, 9);
    ctx.fillRect(cx - 4.5, cy + 3.5, 9, 4);

    // Silver/white precision nozzle
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 6, cy - 12, 12, 6);
    ctx.fillRect(cx - 2.5, cy - 19, 5, 7);
    ctx.restore();
  }
}
