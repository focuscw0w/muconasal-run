import { GameConfig } from '../../config/GameConfig';
import { Pickup } from '../base/Pickup';
import type { Player } from '../Player';

export type BottlePropType = 'pocket' | 'purse' | 'cushion' | 'tossed';

/**
 * Backup Bottle pickup — pops out of coat pockets, purses, or couch cushions (or tossed by Boyfriend).
 * Refills bottle ammo to max puffs (6 or 12 with Cargo Pants).
 */
export class BackupBottle extends Pickup {
  public propType: BottlePropType = 'pocket';

  public override reset(): void {
    super.reset();
    this.propType = 'pocket';
  }

  public spawnWithProp(x: number, y: number, propType: BottlePropType): void {
    this.propType = propType;
    this.spawnAt(x, y, GameConfig.BACKUP_BOTTLE_WIDTH, GameConfig.BACKUP_BOTTLE_HEIGHT);
  }

  public override onCollect(player: Player): void {
    if (this.collected) return;
    this.collected = true;
    this.active = false;
    player.collectBackupBottle();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const cy = this.y + this.height * 0.5;

    ctx.save();
    // Subtle prop backdrop when not airborne from Boyfriend toss
    if (this.propType === 'purse') {
      ctx.fillStyle = '#9d174d';
      ctx.beginPath();
      ctx.roundRect(this.x + 4, this.y + 18, this.width - 8, 22, 6);
      ctx.fill();
    } else if (this.propType === 'cushion') {
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.roundRect(this.x + 2, this.y + 20, this.width - 4, 20, 8);
      ctx.fill();
    } else if (this.propType === 'pocket') {
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.roundRect(this.x + 6, this.y + 18, this.width - 12, 22, 5);
      ctx.fill();
    }

    // Mint halo
    ctx.fillStyle = 'rgba(45, 212, 191, 0.28)';
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 22, 0, Math.PI * 2);
    ctx.fill();

    // Nasal spray bottle icon
    ctx.fillStyle = '#0d9488';
    ctx.beginPath();
    ctx.roundRect(cx - 9, cy - 6, 18, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 6, cy - 1, 12, 11);
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(cx - 2, cy + 1, 4, 7);
    ctx.fillRect(cx - 4, cy + 3, 8, 3);

    // Nozzle cap
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(cx - 5, cy - 12, 10, 6);
    ctx.fillRect(cx - 2, cy - 18, 4, 6);
    ctx.restore();
  }
}
