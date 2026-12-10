import { GameConfig } from '../../config/GameConfig';
import { CANVAS_FONT_FAMILY } from '../../config/Strings';
import { Pickup } from '../base/Pickup';
import type { Player } from '../Player';

/**
 * Collectible gold coin (PENIAZE) — classic 2D cartoon coin with bold "$" emblem
 * so players immediately recognize shop currency at running speed.
 */
export class GoldenTissue extends Pickup {
  public spawn(x: number, y: number): void {
    this.spawnAt(x, y, GameConfig.GOLDEN_TISSUE_SIZE, GameConfig.GOLDEN_TISSUE_SIZE);
  }

  public override onCollect(player: Player): void {
    if (this.collected) return;
    this.collected = true;
    this.active = false;
    player.collectGoldenTissue();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const cy = this.y + this.height * 0.5;
    const r = 14;

    ctx.save();
    // Warm golden glow halo (translucent fill — zero shadowBlur)
    ctx.fillStyle = 'rgba(250, 204, 21, 0.32)';
    ctx.beginPath();
    ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
    ctx.fill();

    // Outer gold coin rim + chunky cartoon outline
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#3b2314';
    ctx.lineWidth = 2.6;
    ctx.stroke();

    // Bright inner gold coin face
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Subtle glossy shine arc on top-left
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, r - 5, Math.PI * 1.1, Math.PI * 1.55);
    ctx.stroke();

    // Bold "$" emblem right in the center
    ctx.font = `900 17px ${CANVAS_FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#78350f';
    ctx.fillText('$', cx + 0.6, cy + 1.4);
    ctx.fillStyle = '#b45309';
    ctx.fillText('$', cx, cy + 0.7);
    ctx.restore();
  }
}
