import { GameConfig } from '../config/GameConfig';
import { CANVAS_FONT_FAMILY, Strings } from '../config/Strings';
import { FriendlyNpc } from './base/FriendlyNpc';
import type { Player } from './Player';

export type BoyfriendMode = 'helpful' | 'oblivious';

export type BoyfriendTossCallback = (originX: number, originY: number) => void;

/**
 * The Boyfriend (Special NPC) — visually matched to reference-photos/boyfriend-with-girlfriend.png
 * (short light-brown textured hair, trimmed light-brown beard, and signature cream-and-navy
 * diamond-patterned button-up shirt).
 *
 * Spawns every 400-600m in one of two modes:
 * - Helpful Mode (Green Aura / Waving): tosses a Spare Bottle or Pack of Tissues in a high arc.
 * - Oblivious Mode (Staring at Phone): stands in the lane; bumping him triggers "Sorry babe!" + 1.5s slow.
 */
export class BoyfriendNPC extends FriendlyNpc {
  public mode: BoyfriendMode = 'helpful';
  public hasTossed = false;
  public hasBumped = false;
  public animTime = 0;

  private onToss: BoyfriendTossCallback | null = null;

  public override reset(): void {
    super.reset();
    this.width = GameConfig.BOYFRIEND_WIDTH;
    this.height = GameConfig.BOYFRIEND_HEIGHT;
    this.mode = 'helpful';
    this.hasTossed = false;
    this.hasBumped = false;
    this.animTime = 0;
    this.onToss = null;
  }

  public spawn(x: number, mode: BoyfriendMode, onToss: BoyfriendTossCallback): void {
    this.x = x;
    this.width = GameConfig.BOYFRIEND_WIDTH;
    this.height = GameConfig.BOYFRIEND_HEIGHT;
    this.y = GameConfig.GROUND_Y - this.height;
    this.mode = mode;
    this.hasTossed = false;
    this.hasBumped = false;
    this.animTime = 0;
    this.onToss = onToss;
  }

  public override update(dt: number, worldSpeed: number): void {
    this.animTime += dt;
    this.x -= worldSpeed * dt;

    if (
      this.mode === 'helpful' &&
      !this.hasTossed &&
      this.x <= GameConfig.BOYFRIEND_TOSS_TRIGGER_X
    ) {
      this.hasTossed = true;
      this.onToss?.(this.x + 12, this.y + 18);
    }

    if (this.x + this.width < GameConfig.DESPAWN_X) {
      this.active = false;
    }
  }

  public onPlayerEncounter(player: Player): void {
    if (this.mode !== 'oblivious' || this.hasBumped) return;
    this.hasBumped = true;
    player.applyObliviousBoyfriendBump();
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const cx = this.x + this.width * 0.5;
    const bottomY = this.y + this.height;

    ctx.save();

    // Mode aura / floor indicator
    if (this.mode === 'helpful') {
      const pulse = 0.22 + Math.sin(this.animTime * 6) * 0.08;
      ctx.fillStyle = `rgba(52, 211, 153, ${pulse})`;
      ctx.beginPath();
      ctx.ellipse(cx, this.y + this.height * 0.5, 42, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(251, 191, 36, 0.24)';
      ctx.beginPath();
      ctx.ellipse(cx, bottomY + 2, 28, 8, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Legs & sneakers
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(cx - 12, bottomY - 26, 9, 22);
    ctx.fillRect(cx + 3, bottomY - 26, 9, 22);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 14, bottomY - 6, 12, 6);
    ctx.fillRect(cx + 2, bottomY - 6, 12, 6);

    // Signature Cream-and-Navy Diamond-Patterned Button-Up Shirt
    ctx.fillStyle = '#f4f0e6';
    ctx.beginPath();
    ctx.roundRect(cx - 16, bottomY - 58, 32, 34, 7);
    ctx.fill();

    // Navy diamond geometric motifs across shirt
    ctx.fillStyle = '#1e3a5f';
    const diamonds: readonly [number, number][] = [
      [-9, -50],
      [1, -50],
      [10, -50],
      [-4, -41],
      [6, -41],
      [-9, -32],
      [1, -32],
      [10, -32],
    ];
    for (let i = 0; i < diamonds.length; i++) {
      const [dx, dy] = diamonds[i]!;
      ctx.beginPath();
      ctx.moveTo(cx + dx, bottomY + dy - 3.5);
      ctx.lineTo(cx + dx + 3.5, bottomY + dy);
      ctx.lineTo(cx + dx, bottomY + dy + 3.5);
      ctx.lineTo(cx + dx - 3.5, bottomY + dy);
      ctx.closePath();
      ctx.fill();
    }

    // Open shirt collar V
    ctx.fillStyle = '#f3ceb0';
    ctx.beginPath();
    ctx.moveTo(cx - 5, bottomY - 58);
    ctx.lineTo(cx + 5, bottomY - 58);
    ctx.lineTo(cx, bottomY - 50);
    ctx.closePath();
    ctx.fill();

    // Head
    ctx.fillStyle = '#f3ceb0';
    ctx.beginPath();
    ctx.arc(cx, bottomY - 70, 12.5, 0, Math.PI * 2);
    ctx.fill();

    // Trimmed light-brown beard & mustache along lower jaw
    ctx.fillStyle = '#8b6f52';
    ctx.beginPath();
    ctx.arc(cx, bottomY - 68, 12, 0.22, Math.PI - 0.22);
    ctx.fill();
    // Mouth peeking warmly through beard
    ctx.fillStyle = '#d4847a';
    ctx.fillRect(cx - 3.5, bottomY - 64.5, 7, 2.2);

    // Short textured light-brown hair (buzz/crop)
    ctx.fillStyle = '#755c44';
    ctx.beginPath();
    ctx.arc(cx, bottomY - 73, 12.5, Math.PI * 0.96, Math.PI * 2.04);
    ctx.fill();
    // Subtle spiky texture tufts
    ctx.fillRect(cx - 9, bottomY - 86, 4, 4);
    ctx.fillRect(cx - 2, bottomY - 87, 5, 4);
    ctx.fillRect(cx + 5, bottomY - 85, 4, 4);

    // Expressive dark eyebrows & eyes
    ctx.fillStyle = '#2d2118';
    ctx.fillRect(cx - 8, bottomY - 75, 5, 2);
    ctx.fillRect(cx + 2, bottomY - 75, 5, 2);
    ctx.fillRect(cx - 6, bottomY - 71.5, 2.5, 2.5);
    ctx.fillRect(cx + 3.5, bottomY - 71.5, 2.5, 2.5);

    if (this.mode === 'helpful') {
      // Waving arm raised high in patterned sleeve
      const wave = Math.sin(this.animTime * 11) * 7;
      ctx.strokeStyle = '#f4f0e6';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 13, bottomY - 50);
      ctx.lineTo(cx - 24 + wave, bottomY - 74);
      ctx.stroke();

      // Label badge
      ctx.fillStyle = '#065f46';
      ctx.beginPath();
      ctx.roundRect(cx - 28, this.y - 26, 56, 18, 6);
      ctx.fill();
      ctx.fillStyle = '#a7f3d0';
      ctx.font = `bold 10px ${CANVAS_FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.fillText(Strings.entities.boyfriendCatch, cx, this.y - 14, 50);
    } else {
      // Staring down at glowing phone
      ctx.strokeStyle = '#f4f0e6';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 11, bottomY - 46);
      ctx.lineTo(cx - 19, bottomY - 38);
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.fillRect(cx - 25, bottomY - 47, 8, 13);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(cx - 24, bottomY - 45, 6, 9);

      ctx.fillStyle = this.hasBumped ? '#fbbf24' : 'rgba(15,23,42,0.85)';
      ctx.beginPath();
      ctx.roundRect(cx - 44, this.y - 28, 88, 19, 6);
      ctx.fill();
      ctx.fillStyle = this.hasBumped ? '#1e293b' : '#e2e8f0';
      ctx.font = `bold 10px ${CANVAS_FONT_FAMILY}`;
      ctx.textAlign = 'center';
      ctx.fillText(
        this.hasBumped ? Strings.entities.boyfriendSorry : Strings.entities.boyfriendPhone,
        cx,
        this.y - 15,
        80
      );
    }

    ctx.restore();
  }
}
