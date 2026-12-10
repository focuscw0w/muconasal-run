import { GameConfig } from '../../config/GameConfig';
import { Hazard } from '../base/Hazard';
import type { Player } from '../Player';

export type OnionDustVariant = 'onion' | 'dust';

/**
 * Ground Chopped Onions / Dust Bunny obstacle.
 * Effect: Triggers 1.5s Sneeze QTE ("HOLD IT IN!", 3 taps) unless cleared passively by Tissues.
 */
export class OnionDust extends Hazard {
  public variant: OnionDustVariant = 'onion';
  private fumePhase = 0;

  public override reset(): void {
    super.reset();
    this.width = GameConfig.ONION_DUST_WIDTH;
    this.height = GameConfig.ONION_DUST_HEIGHT;
    this.variant = 'onion';
    this.fumePhase = Math.random() * Math.PI * 2;
  }

  public spawn(x: number, variant: OnionDustVariant): void {
    this.x = x;
    this.variant = variant;
    this.width = GameConfig.ONION_DUST_WIDTH;
    this.height = GameConfig.ONION_DUST_HEIGHT;
    this.y = GameConfig.GROUND_Y - this.height;
    this.hasTriggered = false;
  }

  public override update(dt: number, worldSpeed: number): void {
    this.fumePhase += dt * 5;
    this.x -= worldSpeed * dt;

    if (this.x + this.width < GameConfig.DESPAWN_X) {
      this.active = false;
    }
  }

  public override onPlayerHit(player: Player): void {
    if (this.hasTriggered) return;
    this.hasTriggered = true;
    this.active = false;
    player.applyOnionDustHit();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const bottomY = this.y + this.height;

    ctx.save();
    if (this.variant === 'onion') {
      // Wooden board + chopped purple onion rings + rising tear fumes
      ctx.fillStyle = '#92400e';
      ctx.fillRect(this.x + 2, bottomY - 9, this.width - 4, 9);

      ctx.fillStyle = '#a855f7';
      ctx.beginPath();
      ctx.arc(cx - 10, bottomY - 16, 11, Math.PI, 0);
      ctx.arc(cx + 10, bottomY - 16, 12, Math.PI, 0);
      ctx.fill();

      ctx.strokeStyle = '#f3e8ff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx - 10, bottomY - 16, 6, Math.PI, 0);
      ctx.arc(cx + 10, bottomY - 16, 7, Math.PI, 0);
      ctx.stroke();

      // Wavy stinging vapor lines
      ctx.strokeStyle = 'rgba(216, 180, 254, 0.8)';
      ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        const vx = cx + i * 13;
        const wave = Math.sin(this.fumePhase + i) * 4;
        ctx.beginPath();
        ctx.moveTo(vx, bottomY - 26);
        ctx.quadraticCurveTo(vx + wave, bottomY - 36, vx - wave, bottomY - 46);
        ctx.stroke();
      }
    } else {
      // Dusty gray-brown dust bunny tumble pile
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.arc(cx - 12, bottomY - 14, 14, 0, Math.PI * 2);
      ctx.arc(cx + 10, bottomY - 15, 15, 0, Math.PI * 2);
      ctx.arc(cx, bottomY - 24, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(cx - 5, bottomY - 20, 7, 0, Math.PI * 2);
      ctx.arc(cx + 9, bottomY - 16, 6, 0, Math.PI * 2);
      ctx.fill();

      // Little grumpy cartoon dust eyes
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cx - 8, bottomY - 22, 3, 3);
      ctx.fillRect(cx + 4, bottomY - 22, 3, 3);
    }
    ctx.restore();
  }
}
