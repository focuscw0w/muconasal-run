import { GameConfig } from '../config/GameConfig';
import { CANVAS_FONT_FAMILY, Strings } from '../config/Strings';
import { FriendlyNpc } from './base/FriendlyNpc';
import type { Player } from './Player';

/**
 * Unlockable Special Track NPC — Max Verstappen (#1 Red Bull Racing).
 * When unlocked & enabled in the Shop, appears periodically in his navy/red
 * race suit & #1 cap waving a checkered flag, granting a DRS Turbo Boost + 25% Air!
 */
export class VerstappenNPC extends FriendlyNpc {
  public hasCheered = false;
  public animTime = 0;

  public override reset(): void {
    super.reset();
    this.width = GameConfig.VERSTAPPEN_WIDTH;
    this.height = GameConfig.VERSTAPPEN_HEIGHT;
    this.hasCheered = false;
    this.animTime = 0;
  }

  public spawn(x: number): void {
    this.x = x;
    this.width = GameConfig.VERSTAPPEN_WIDTH;
    this.height = GameConfig.VERSTAPPEN_HEIGHT;
    this.y = GameConfig.GROUND_Y - this.height;
    this.hasCheered = false;
    this.animTime = 0;
  }

  public override update(dt: number, worldSpeed: number): void {
    this.animTime += dt;
    this.x -= worldSpeed * dt;
    if (this.x + this.width < GameConfig.DESPAWN_X) {
      this.active = false;
    }
  }

  public override onPlayerEncounter(player: Player): void {
    if (this.hasCheered) return;
    this.hasCheered = true;
    player.applyVerstappenBoost();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const bottomY = this.y + this.height;

    ctx.save();

    // Red Bull racing aura (translucent fill — zero shadowBlur)
    const pulse = 0.22 + Math.sin(this.animTime * 7) * 0.08;
    ctx.fillStyle = `rgba(220, 38, 38, ${pulse})`;
    ctx.beginPath();
    ctx.ellipse(cx, this.y + this.height * 0.5, 42, 48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Racing boots & navy race suit legs
    ctx.fillStyle = '#172554';
    ctx.fillRect(cx - 12, bottomY - 27, 9, 22);
    ctx.fillRect(cx + 3, bottomY - 27, 9, 22);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - 14, bottomY - 7, 12, 7);
    ctx.fillRect(cx + 2, bottomY - 7, 12, 7);

    // Red Bull Racing navy fireproof overalls torso
    ctx.fillStyle = '#172554';
    ctx.beginPath();
    ctx.roundRect(cx - 16, bottomY - 59, 32, 34, 7);
    ctx.fill();

    // Crimson racing side stripes
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - 16, bottomY - 56, 4, 28);
    ctx.fillRect(cx + 12, bottomY - 56, 4, 28);

    // Yellow sun + red bull chest insignia & white stripe
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(cx, bottomY - 46, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - 7, bottomY - 47, 14, 3);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 9, bottomY - 36, 18, 3);

    // Head
    ctx.fillStyle = '#f5d0b5';
    ctx.beginPath();
    ctx.arc(cx, bottomY - 71, 12, 0, Math.PI * 2);
    ctx.fill();

    // Light brown hair peeking under cap + eyes + confident grin
    ctx.fillStyle = '#8b6f47';
    ctx.fillRect(cx - 11, bottomY - 76, 4, 6);
    ctx.fillRect(cx + 7, bottomY - 76, 4, 6);
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 5.5, bottomY - 72, 2.5, 2.5);
    ctx.fillRect(cx + 3, bottomY - 72, 2.5, 2.5);
    ctx.strokeStyle = '#9f4a45';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(cx, bottomY - 67.5, 4, 0.15, Math.PI - 0.15);
    ctx.stroke();

    // Iconic Navy Red Bull Racing Cap with red brim & gold #1 badge
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(cx, bottomY - 75, 12.5, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(cx - 15, bottomY - 76, 22, 4); // forward brim facing player
    ctx.fillStyle = '#facc15';
    ctx.font = `bold 8px ${CANVAS_FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText('1', cx - 1, bottomY - 78);

    // Waving arm holding a checkered F1 flag!
    const wave = Math.sin(this.animTime * 11) * 6;
    ctx.strokeStyle = '#172554';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 13, bottomY - 50);
    ctx.lineTo(cx - 24, bottomY - 68 + wave * 0.4);
    ctx.stroke();

    // Checkered flag pole & waving flag
    const fx = cx - 25;
    const fy = bottomY - 68 + wave * 0.4;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 4);
    ctx.lineTo(fx - 4, fy - 24);
    ctx.stroke();

    // 4x2 mini checkered pattern
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 4; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
        ctx.fillRect(fx - 4 + c * 5, fy - 24 + r * 5 + (c % 2) * (wave * 0.15), 5, 5);
      }
    }

    // Speech bubble (MAX #1 -> "Jednoducho nádhera!")
    const bubbleW = this.hasCheered ? 118 : 66;
    ctx.fillStyle = this.hasCheered ? '#facc15' : '#172554';
    ctx.beginPath();
    ctx.roundRect(cx - bubbleW * 0.5, this.y - 28, bubbleW, 19, 6);
    ctx.fill();
    ctx.strokeStyle = '#dc2626';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = this.hasCheered ? '#0f172a' : '#fef08a';
    ctx.font = `bold 10px ${CANVAS_FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText(
      this.hasCheered ? Strings.entities.verstappenCheer : Strings.entities.verstappenTag,
      cx,
      this.y - 15,
      bubbleW - 8
    );

    ctx.restore();
  }
}
