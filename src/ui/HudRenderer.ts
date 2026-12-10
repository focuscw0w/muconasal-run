import { GameConfig } from '../config/GameConfig';
import { CANVAS_FONT_FAMILY, Strings } from '../config/Strings';
import { ObjectPool, type IPoolable } from '../core/ObjectPool';
import type { Player } from '../entities/Player';

const INK = '#3b2314';
const PARCHMENT = '#fff6dc';
const PARCHMENT_DEEP = '#f1dbb0';

class FloatingCallout implements IPoolable {
  public active = false;
  public text = '';
  public x = 0;
  public y = 0;
  public color = '#ffffff';
  public life = 0;
  public maxLife = 1.0;

  public reset(): void {
    this.text = '';
    this.x = 0;
    this.y = 0;
    this.color = '#ffffff';
    this.life = 0;
    this.maxLife = 1.0;
  }

  public init(text: string, x: number, y: number, color: string): void {
    this.text = text;
    this.x = x;
    this.y = y;
    this.color = color;
    this.life = 1.05;
    this.maxLife = 1.05;
  }
}

/**
 * Renders classic 2014 2D arcade-style HUD directly onto the 2D canvas
 * (chunky dark-chocolate outlines, warm parchment plaques, glossy meter bars, zero blur).
 */
export class HudRenderer {
  private readonly calloutPool = new ObjectPool(
    () => new FloatingCallout(),
    GameConfig.POOL_SIZE_CALLOUTS
  );
  private readonly activeCallouts: FloatingCallout[] = [];
  private zoneBannerText = '';
  private zoneBannerTimer = 0;

  public reset(): void {
    this.calloutPool.releaseAll();
    this.activeCallouts.length = 0;
    this.zoneBannerText = '';
    this.zoneBannerTimer = 0;
  }

  public showCallout(text: string, x: number, y: number, color = '#ffffff'): void {
    const c = this.calloutPool.acquire();
    c.init(text, x, y, color);
    this.activeCallouts.push(c);
  }

  public showZoneBanner(zoneName: string): void {
    this.zoneBannerText = zoneName;
    this.zoneBannerTimer = 2.6;
  }

  public update(dt: number): void {
    if (this.zoneBannerTimer > 0) {
      this.zoneBannerTimer = Math.max(0, this.zoneBannerTimer - dt);
    }

    let writeIdx = 0;
    for (let i = 0; i < this.activeCallouts.length; i++) {
      const c = this.activeCallouts[i]!;
      c.life -= dt;
      c.y -= 42 * dt;
      if (c.life > 0) {
        this.activeCallouts[writeIdx] = c;
        writeIdx++;
      } else {
        c.active = false;
        c.reset();
      }
    }
    this.activeCallouts.length = writeIdx;
  }

  public render(
    ctx: CanvasRenderingContext2D,
    player: Player,
    distanceMeters: number,
    goldenTissues: number,
    zoneName: string,
    targetMeters: number | null
  ): void {
    ctx.save();

    this.drawBreathingMeter(ctx, player);
    this.drawBottleIcon(ctx, player);
    if (targetMeters !== null) {
      this.drawLevelProgress(ctx, distanceMeters, targetMeters);
    }
    this.drawBuffBadges(ctx, player);
    this.drawDistanceAndScore(ctx, distanceMeters, goldenTissues, zoneName, targetMeters);
    this.drawZoneBanner(ctx);
    this.drawCallouts(ctx);

    ctx.restore();
  }

  private drawArcadePlaque(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    radius = 12,
    fill = PARCHMENT
  ): void {
    // Hard cartoon drop shadow
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.roundRect(x, y + 4, w, h, radius);
    ctx.fill();

    // Parchment face + thick ink outline
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  private drawBreathingMeter(ctx: CanvasRenderingContext2D, player: Player): void {
    const x = 22;
    const y = 18;
    const w = 236;
    const h = 24;
    const airRatio = Math.max(0, Math.min(1, player.breathing.air / GameConfig.AIR_MAX));

    this.drawArcadePlaque(ctx, x - 7, y - 6, w + 14, h + 30, 13);

    // Meter recessed track
    ctx.fillStyle = '#d6c198';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();

    let fill = '#16a34a';
    if (player.breathing.isFrozen) {
      fill = '#ea580c';
    } else if (player.breathing.air <= GameConfig.CONGESTION_THRESHOLD) {
      fill = '#dc2626';
    } else if (player.breathing.air <= 55) {
      fill = '#0d9488';
    }

    if (airRatio > 0) {
      const fillW = Math.max(10, w * airRatio);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.roundRect(x, y, fillW, h, 8);
      ctx.fill();

      // Classic 2D glossy top highlight stripe
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      ctx.roundRect(x + 3, y + 3, Math.max(4, fillW - 6), 7, 4);
      ctx.fill();
    }

    // Thick ink meter outline
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.stroke();

    // Smart Spray (35%) and Panic (60%) ticks
    const smartX = x + w * (GameConfig.SMART_SPRAY_THRESHOLD / 100);
    const panicX = x + w * (GameConfig.PANIC_SPRAY_THRESHOLD / 100);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillRect(smartX, y + 2, 2.5, h - 4);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(panicX, y + 2, 2.5, h - 4);

    // Outlined readable bar text
    ctx.font = `900 12px ${CANVAS_FONT_FAMILY}`;
    ctx.textAlign = 'left';
    const pct = Math.ceil(player.breathing.air);
    const statusLabel = player.breathing.isFrozen
      ? Strings.hud.teaFrozen(Math.ceil(player.breathing.freezeTimer))
      : player.breathing.isCongested
        ? Strings.hud.congested(pct)
        : Strings.hud.air(pct);
    ctx.fillStyle = INK;
    ctx.fillText(statusLabel, x + 9, y + 17, w - 14);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(statusLabel, x + 8, y + 16, w - 14);

    const tol = player.breathing.tolerance;
    ctx.font = `800 10px ${CANVAS_FONT_FAMILY}`;
    ctx.fillStyle = tol > 1.35 ? '#b91c1c' : '#6b442a';
    const tolText =
      tol > 1.05 ? Strings.hud.reboundDrain(tol.toFixed(1)) : Strings.hud.smartSprayTip;
    ctx.fillText(tolText, x + 4, y + h + 16, w);
  }

  private drawBottleIcon(ctx: CanvasRenderingContext2D, player: Player): void {
    const bx = 278;
    const by = 16;
    const bw = 34;
    const bh = 42;
    const ratio = player.bottle.liquidRatio;

    this.drawArcadePlaque(ctx, bx - 6, by - 4, 88, 54, 13);

    // Nozzle
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.fillRect(bx + 12, by, 10, 6);
    ctx.strokeRect(bx + 12, by, 10, 6);
    ctx.fillRect(bx + 15, by - 4, 4, 5);

    // Bottle glass body
    ctx.fillStyle = PARCHMENT_DEEP;
    ctx.beginPath();
    ctx.roundRect(bx + 4, by + 7, bw - 8, bh - 7, 6);
    ctx.fill();

    if (ratio > 0) {
      const innerH = bh - 11;
      const fillH = Math.max(4, innerH * ratio);
      ctx.fillStyle = player.bottle.puffs <= 1 ? '#dc2626' : '#0d9488';
      ctx.beginPath();
      ctx.roundRect(bx + 6, by + 9 + (innerH - fillH), bw - 12, fillH, 4);
      ctx.fill();
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(bx + 4, by + 7, bw - 8, bh - 7, 6);
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = `900 14px ${CANVAS_FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.fillText(`${player.bottle.puffs}/${player.bottle.maxPuffs}`, bx + 36, by + 24);
    ctx.fillStyle = player.bottle.isEmpty ? '#b91c1c' : '#6b442a';
    ctx.font = `900 9px ${CANVAS_FONT_FAMILY}`;
    ctx.fillText(
      player.bottle.isEmpty ? Strings.hud.bottleShake : Strings.hud.bottlePuffs,
      bx + 36,
      by + 37,
      44
    );
  }

  private drawLevelProgress(
    ctx: CanvasRenderingContext2D,
    distanceMeters: number,
    targetMeters: number
  ): void {
    const px = 382;
    const py = 16;
    const pw = 224;
    const ratio = Math.max(0, Math.min(1, distanceMeters / targetMeters));

    this.drawArcadePlaque(ctx, px - 8, py - 4, pw + 16, 42, 13);

    ctx.fillStyle = '#d6c198';
    ctx.beginPath();
    ctx.roundRect(px, py + 15, pw, 12, 6);
    ctx.fill();

    if (ratio > 0) {
      const fw = Math.max(10, pw * ratio);
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.roundRect(px, py + 15, fw, 12, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(px + 3, py + 17, Math.max(4, fw - 6), 4);
    }

    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(px, py + 15, pw, 12, 6);
    ctx.stroke();

    ctx.fillStyle = INK;
    ctx.font = `900 10px ${CANVAS_FONT_FAMILY}`;
    ctx.textAlign = 'left';
    ctx.fillText(
      Strings.hud.goalProgress(Math.min(Math.floor(distanceMeters), targetMeters), targetMeters),
      px,
      py + 10,
      pw - 20
    );
    ctx.textAlign = 'right';
    ctx.fillText('🏁', px + pw, py + 11);
  }

  private drawBuffBadges(ctx: CanvasRenderingContext2D, player: Player): void {
    let bx = 22;
    const by = 78;

    const drawChip = (label: string, bg: string, fg: string): void => {
      ctx.font = `900 11px ${CANVAS_FONT_FAMILY}`;
      const tw = ctx.measureText(label).width;
      const cw = tw + 18;
      this.drawArcadePlaque(ctx, bx, by, cw, 23, 8, bg);
      ctx.fillStyle = fg;
      ctx.textAlign = 'left';
      ctx.fillText(label, bx + 9, by + 16);
      bx += cw + 8;
    };

    if (player.tissueCount > 0) {
      drawChip(Strings.hud.buffTissues(player.tissueCount), '#fffdf5', INK);
    }
    if (player.dashTimer > 0) {
      drawChip(Strings.hud.buffDash(player.dashTimer.toFixed(1)), '#fde047', INK);
    }
    if (player.mentholBoostTimer > 0) {
      drawChip(Strings.hud.buffMenthol(player.mentholBoostTimer.toFixed(1)), '#4ade80', INK);
    }
    if (player.acSlowTimer > 0) {
      drawChip(Strings.hud.buffChill(player.acSlowTimer.toFixed(1)), '#bae6fd', INK);
    }
  }

  private drawDistanceAndScore(
    ctx: CanvasRenderingContext2D,
    distanceMeters: number,
    goldenTissues: number,
    zoneName: string,
    targetMeters: number | null
  ): void {
    const rightX = GameConfig.CANVAS_WIDTH - 116;

    this.drawArcadePlaque(ctx, rightX - 224, 12, 220, 54, 13);

    ctx.textAlign = 'right';
    if (targetMeters !== null) {
      // Level mode: distance lives exclusively in the center Goal bar; top-right shows Golden Tissues + Map
      ctx.fillStyle = '#b45309';
      ctx.font = `900 19px ${CANVAS_FONT_FAMILY}`;
      ctx.fillText(`✦ ${goldenTissues}`, rightX - 14, 36);

      ctx.fillStyle = INK;
      ctx.font = `800 12px ${CANVAS_FONT_FAMILY}`;
      ctx.fillText(zoneName, rightX - 14, 55, 200);
    } else {
      // Endless mode: no Goal bar exists, so show distance once here alongside Golden Tissues + Map
      ctx.fillStyle = INK;
      ctx.font = `900 20px ${CANVAS_FONT_FAMILY}`;
      ctx.fillText(Strings.units.meters(Math.floor(distanceMeters)), rightX - 14, 36);

      ctx.fillStyle = '#b45309';
      ctx.font = `900 12px ${CANVAS_FONT_FAMILY}`;
      ctx.fillText(`✦ ${goldenTissues}  •  ${zoneName}`, rightX - 14, 55, 200);
    }
  }

  private drawZoneBanner(ctx: CanvasRenderingContext2D): void {
    if (this.zoneBannerTimer <= 0 || !this.zoneBannerText) return;
    const alpha = Math.min(1, this.zoneBannerTimer * 1.2);
    ctx.save();
    ctx.globalAlpha = alpha;
    const cx = GameConfig.CANVAS_WIDTH * 0.5;
    this.drawArcadePlaque(ctx, cx - 185, 72, 370, 36, 14, '#fde047');

    ctx.fillStyle = INK;
    ctx.font = `900 13px ${CANVAS_FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.fillText(this.zoneBannerText.toUpperCase(), cx, 95, 348);
    ctx.restore();
  }

  private drawCallouts(ctx: CanvasRenderingContext2D): void {
    ctx.textAlign = 'center';
    ctx.font = `900 15px ${CANVAS_FONT_FAMILY}`;
    ctx.lineJoin = 'round';
    for (let i = 0; i < this.activeCallouts.length; i++) {
      const c = this.activeCallouts[i]!;
      const alpha = Math.max(0, Math.min(1, c.life / c.maxLife));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 4;
      ctx.strokeText(c.text, c.x, c.y);
      ctx.fillStyle = c.color;
      ctx.fillText(c.text, c.x, c.y);
      ctx.restore();
    }
  }
}
