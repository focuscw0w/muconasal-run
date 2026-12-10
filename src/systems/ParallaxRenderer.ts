import { GameConfig, getZoneById, type LevelId, type ZoneConfig } from '../config/GameConfig';

interface RGB {
  r: number;
  g: number;
  b: number;
}

function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function lerpColor(a: string, b: string, t: number): string {
  const ca = hexToRgb(a);
  const cb = hexToRgb(b);
  const r = Math.round(ca.r + (cb.r - ca.r) * t);
  const g = Math.round(ca.g + (cb.g - ca.g) * t);
  const bl = Math.round(ca.b + (cb.b - ca.b) * t);
  return `rgb(${r},${g},${bl})`;
}

/**
 * Renders 2 custom Mediterranean vacation maps:
 * 1. Crete — Our First Vacation (sunlit Greek sky, turquoise Aegean sea, whitewashed blue-dome village, olive trees)
 * 2. Antalya — Turkish Riviera (golden-hour sunset, Taurus Mountains over the bay, swaying palm trees & Kaleiçi villas)
 *
 * Supports locking to a single Level map or smoothly crossfading in Endless mode.
 * Congestion fog uses a pre-baked offscreen radial gradient (zero CSS blur / shadowBlur).
 */
export class ParallaxRenderer {
  private farScroll = 0;
  private midScroll = 0;
  private groundScroll = 0;
  private weatherTime = 0;
  private fogCanvas: HTMLCanvasElement | null = null;

  constructor() {
    this.bakeFogTexture();
  }

  public reset(): void {
    this.farScroll = 0;
    this.midScroll = 0;
    this.groundScroll = 0;
    this.weatherTime = 0;
  }

  public getZoneAtDistance(distanceMeters: number, lockedLevelId: LevelId | null = null): ZoneConfig {
    if (lockedLevelId) {
      return getZoneById(lockedLevelId);
    }
    const zones = GameConfig.ZONES;
    let current = zones[0]!;
    for (let i = 0; i < zones.length; i++) {
      if (distanceMeters >= zones[i]!.startMeters) {
        current = zones[i]!;
      }
    }
    return current;
  }

  public update(dt: number, worldSpeed: number): void {
    this.farScroll = (this.farScroll + worldSpeed * 0.14 * dt) % 320;
    this.midScroll = (this.midScroll + worldSpeed * 0.42 * dt) % 280;
    this.groundScroll = (this.groundScroll + worldSpeed * dt) % 80;
    this.weatherTime += dt;
  }

  public renderBackground(
    ctx: CanvasRenderingContext2D,
    distanceMeters: number,
    lockedLevelId: LevelId | null = null
  ): void {
    const W = GameConfig.CANVAS_WIDTH;
    const H = GameConfig.CANVAS_HEIGHT;
    const groundY = GameConfig.GROUND_Y;

    const { current, next, blend } = this.getZoneBlend(distanceMeters, lockedLevelId);

    // 1. Sky backdrop gradient
    const skyTop = blend > 0 ? lerpColor(current.skyTop, next.skyTop, blend) : current.skyTop;
    const skyBottom = blend > 0 ? lerpColor(current.skyBottom, next.skyBottom, blend) : current.skyBottom;
    const skyGrad = ctx.createLinearGradient(0, 0, 0, groundY);
    skyGrad.addColorStop(0, skyTop);
    skyGrad.addColorStop(1, skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, groundY);

    // 2. Sun & Sky details (sunlit Greek sun vs Antalya golden sunset)
    this.drawSkyBackdrop(ctx, current.id, W, groundY);

    // 3. Far parallax mountains/hills & Mediterranean sea horizon
    const farColor = blend > 0 ? lerpColor(current.farColor, next.farColor, blend) : current.farColor;
    for (let x = -this.farScroll; x < W + 320; x += 320) {
      this.drawFarLayerSegment(ctx, x, groundY, current.id, farColor);
    }

    // 4. Shimmering sea strip right behind the seaside promenade
    this.drawSeaHorizon(ctx, current.id, W, groundY);

    // 5. Midground landmarks (Crete blue-dome villas & olive trees / Antalya palms & Kaleiçi rooftops)
    const midColor = blend > 0 ? lerpColor(current.midColor, next.midColor, blend) : current.midColor;
    const accentColor = blend > 0 ? lerpColor(current.accentColor, next.accentColor, blend) : current.accentColor;
    for (let x = -this.midScroll; x < W + 280; x += 280) {
      this.drawMidLayerSegment(ctx, x, groundY, current.id, midColor, accentColor);
    }

    // 6. Lightweight coastal atmosphere (distant seagulls / warm breeze motes)
    this.drawAmbientWeather(ctx, current.id, W, groundY);

    // 7. Scrolling Mediterranean promenade ground
    const gTop = blend > 0 ? lerpColor(current.groundTop, next.groundTop, blend) : current.groundTop;
    const gBot = blend > 0 ? lerpColor(current.groundBottom, next.groundBottom, blend) : current.groundBottom;
    const groundGrad = ctx.createLinearGradient(0, groundY, 0, H);
    groundGrad.addColorStop(0, gTop);
    groundGrad.addColorStop(1, gBot);
    ctx.fillStyle = groundGrad;
    ctx.fillRect(0, groundY, W, H - groundY);

    // Seaside stone curb
    ctx.fillStyle = current.id === 'crete' ? 'rgba(255,255,255,0.65)' : 'rgba(254,215,170,0.45)';
    ctx.fillRect(0, groundY, W, 5);

    // Cobblestone / boardwalk tiles
    ctx.fillStyle = current.id === 'crete' ? 'rgba(120, 86, 46, 0.22)' : 'rgba(67, 36, 20, 0.24)';
    for (let x = -this.groundScroll; x < W + 80; x += 80) {
      ctx.fillRect(x, groundY + 18, 44, 6);
      ctx.fillRect(x + 22, groundY + 46, 28, 4);
    }
  }

  public renderCongestionFog(ctx: CanvasRenderingContext2D, intensity: number): void {
    if (intensity <= 0.01 || !this.fogCanvas) return;
    ctx.save();
    ctx.globalAlpha = Math.min(0.88, intensity * 0.85);
    ctx.drawImage(this.fogCanvas, 0, 0, GameConfig.CANVAS_WIDTH, GameConfig.CANVAS_HEIGHT);
    ctx.restore();
  }

  private getZoneBlend(
    distanceMeters: number,
    lockedLevelId: LevelId | null
  ): {
    current: ZoneConfig;
    next: ZoneConfig;
    blend: number;
  } {
    if (lockedLevelId) {
      const z = getZoneById(lockedLevelId);
      return { current: z, next: z, blend: 0 };
    }

    const zones = GameConfig.ZONES;
    let idx = 0;
    for (let i = 0; i < zones.length; i++) {
      if (distanceMeters >= zones[i]!.startMeters) {
        idx = i;
      }
    }
    const current = zones[idx]!;
    const next = zones[Math.min(idx + 1, zones.length - 1)]!;
    if (idx === zones.length - 1) {
      return { current, next, blend: 0 };
    }
    const transitionSpan = 85;
    const distToNext = next.startMeters - distanceMeters;
    const blend =
      distToNext < transitionSpan ? Math.max(0, Math.min(1, 1 - distToNext / transitionSpan)) : 0;
    return { current, next, blend };
  }

  private drawSkyBackdrop(
    ctx: CanvasRenderingContext2D,
    zoneId: LevelId,
    width: number,
    groundY: number
  ): void {
    if (zoneId === 'crete') {
      // Bright Mediterranean sun + translucent sunlit rings (no shadowBlur)
      const sx = width * 0.8;
      const sy = 104;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.22)';
      ctx.beginPath();
      ctx.arc(sx, sy, 58, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(sx, sy, 32, 0, Math.PI * 2);
      ctx.fill();

      // Soft drifting summer clouds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
      for (let i = 0; i < 3; i++) {
        const cx = (((i * 340 - this.weatherTime * 14) % (width + 180)) + width + 180) % (width + 180) - 90;
        const cy = 88 + i * 32;
        ctx.beginPath();
        ctx.arc(cx, cy, 20, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 6, 24, 0, Math.PI * 2);
        ctx.arc(cx + 46, cy, 18, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    // Antalya: Dramatic golden sunset sun descending toward the Mediterranean bay
    const sx = width * 0.72;
    const sy = groundY - 115;
    ctx.fillStyle = 'rgba(253, 224, 71, 0.16)';
    ctx.beginPath();
    ctx.arc(sx, sy, 92, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.28)';
    ctx.beginPath();
    ctx.arc(sx, sy, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(sx, sy, 38, 0, Math.PI * 2);
    ctx.fill();
  }

  private drawFarLayerSegment(
    ctx: CanvasRenderingContext2D,
    x: number,
    groundY: number,
    zoneId: LevelId,
    farColor: string
  ): void {
    const seaTop = groundY - 82;

    if (zoneId === 'crete') {
      // Sun-kissed Cretan coastal hills rising behind the turquoise Aegean
      ctx.fillStyle = '#6da392';
      ctx.beginPath();
      ctx.moveTo(x, seaTop);
      ctx.quadraticCurveTo(x + 90, seaTop - 95, x + 190, seaTop);
      ctx.quadraticCurveTo(x + 260, seaTop - 70, x + 320, seaTop);
      ctx.closePath();
      ctx.fill();

      // Tiny whitewashed hilltop chapel silhouette
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x + 84, seaTop - 62, 16, 12);
      ctx.fillStyle = '#2563eb';
      ctx.beginPath();
      ctx.arc(x + 92, seaTop - 62, 7, Math.PI, 0);
      ctx.fill();
      return;
    }

    // Antalya: Majestic jagged Taurus Mountain range towering over the Turkish Riviera
    ctx.fillStyle = farColor;
    ctx.beginPath();
    ctx.moveTo(x, seaTop);
    ctx.lineTo(x + 58, seaTop - 135);
    ctx.lineTo(x + 128, seaTop - 72);
    ctx.lineTo(x + 205, seaTop - 165);
    ctx.lineTo(x + 275, seaTop - 88);
    ctx.lineTo(x + 320, seaTop);
    ctx.closePath();
    ctx.fill();

    // Warm sunset ridge highlight on mountain peaks
    ctx.fillStyle = 'rgba(251, 146, 60, 0.25)';
    ctx.beginPath();
    ctx.moveTo(x + 205, seaTop - 165);
    ctx.lineTo(x + 245, seaTop - 115);
    ctx.lineTo(x + 210, seaTop - 110);
    ctx.closePath();
    ctx.fill();
  }

  private drawSeaHorizon(
    ctx: CanvasRenderingContext2D,
    zoneId: LevelId,
    width: number,
    groundY: number
  ): void {
    const seaTop = groundY - 82;
    const seaGrad = ctx.createLinearGradient(0, seaTop, 0, groundY);

    if (zoneId === 'crete') {
      // Crystal-clear Cretan turquoise sea
      seaGrad.addColorStop(0, '#0284c7');
      seaGrad.addColorStop(0.5, '#06b6d4');
      seaGrad.addColorStop(1, '#67e8f9');
    } else {
      // Antalya sunset-reflecting Mediterranean bay
      seaGrad.addColorStop(0, '#7c2d62');
      seaGrad.addColorStop(0.5, '#c2410c');
      seaGrad.addColorStop(1, '#f59e0b');
    }

    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, seaTop, width, 82);

    // Shimmering wave highlights
    ctx.fillStyle =
      zoneId === 'crete' ? 'rgba(255, 255, 255, 0.45)' : 'rgba(254, 240, 138, 0.42)';
    for (let i = 0; i < 14; i++) {
      const wx =
        (((i * 92 - this.farScroll * 1.4) % (width + 60)) + width + 60) % (width + 60) - 30;
      const wy = seaTop + 12 + (i % 4) * 14;
      ctx.fillRect(wx, wy, 26 + (i % 3) * 10, 3);
    }
  }

  private drawMidLayerSegment(
    ctx: CanvasRenderingContext2D,
    x: number,
    groundY: number,
    zoneId: LevelId,
    midColor: string,
    accentColor: string
  ): void {
    if (zoneId === 'crete') {
      // Iconic whitewashed Greek coastal building with cobalt-blue dome & arched doorway
      ctx.fillStyle = midColor; // crisp whitewash
      ctx.fillRect(x + 26, groundY - 122, 84, 122);
      ctx.fillRect(x + 110, groundY - 88, 52, 88);

      // Blue dome roof
      ctx.fillStyle = accentColor;
      ctx.beginPath();
      ctx.arc(x + 68, groundY - 122, 32, Math.PI, 0);
      ctx.fill();
      // Little white cross / finial on dome
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(x + 66, groundY - 162, 4, 10);
      ctx.fillRect(x + 63, groundY - 159, 10, 3);

      // Cobalt-blue shutters & arched door
      ctx.fillStyle = accentColor;
      ctx.fillRect(x + 38, groundY - 96, 16, 22);
      ctx.fillRect(x + 80, groundY - 96, 16, 22);
      ctx.beginPath();
      ctx.roundRect(x + 124, groundY - 56, 24, 56, [12, 12, 0, 0]);
      ctx.fill();

      // Vibrant pink Bougainvillea cluster climbing the white wall
      ctx.fillStyle = '#ec4899';
      ctx.beginPath();
      ctx.arc(x + 110, groundY - 86, 10, 0, Math.PI * 2);
      ctx.arc(x + 122, groundY - 82, 8, 0, Math.PI * 2);
      ctx.arc(x + 104, groundY - 74, 8, 0, Math.PI * 2);
      ctx.fill();

      // Silvery-green Cretan olive tree
      ctx.fillStyle = '#6b4f35';
      ctx.fillRect(x + 204, groundY - 68, 10, 68);
      ctx.fillStyle = '#4d7c4f';
      ctx.beginPath();
      ctx.arc(x + 209, groundY - 84, 28, 0, Math.PI * 2);
      ctx.arc(x + 190, groundY - 74, 18, 0, Math.PI * 2);
      ctx.arc(x + 228, groundY - 74, 18, 0, Math.PI * 2);
      ctx.fill();
      return;
    }

    // Antalya: Swaying silhouetted Palm Tree + Kaleiçi terracotta-roofed villa + beach parasol
    const sway = Math.sin(this.weatherTime * 2.2 + x * 0.01) * 5;

    // Kaleiçi coastal cliff villa with terracotta roof
    ctx.fillStyle = '#432842';
    ctx.fillRect(x + 132, groundY - 96, 78, 96);
    ctx.fillStyle = '#c2410c';
    ctx.beginPath();
    ctx.moveTo(x + 124, groundY - 96);
    ctx.lineTo(x + 171, groundY - 126);
    ctx.lineTo(x + 218, groundY - 96);
    ctx.closePath();
    ctx.fill();
    // Warm lit windows
    ctx.fillStyle = accentColor;
    ctx.fillRect(x + 146, groundY - 76, 14, 18);
    ctx.fillRect(x + 178, groundY - 76, 14, 18);

    // Tall curving Antalya Palm Tree
    ctx.strokeStyle = midColor;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x + 58, groundY);
    ctx.quadraticCurveTo(x + 48, groundY - 90, x + 68 + sway, groundY - 168);
    ctx.stroke();

    // Palm fronds fanning from crown
    const px = x + 68 + sway;
    const py = groundY - 168;
    ctx.strokeStyle = '#1e1b33';
    ctx.lineWidth = 5;
    const fronds: readonly [number, number][] = [
      [-46, -10],
      [-36, -30],
      [-10, -38],
      [24, -34],
      [48, -14],
      [38, 12],
      [-34, 14],
    ];
    for (let i = 0; i < fronds.length; i++) {
      const [fx, fy] = fronds[i]!;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + fx * 0.5, py + fy - 12, px + fx, py + fy);
      ctx.stroke();
    }

    // Striped seaside parasol
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(x + 244, groundY - 52, 4, 52);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(x + 246, groundY - 48, 22, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x + 246, groundY - 48, 10, Math.PI, 0);
    ctx.fill();
  }

  private drawAmbientWeather(
    ctx: CanvasRenderingContext2D,
    zoneId: LevelId,
    width: number,
    groundY: number
  ): void {
    if (zoneId === 'crete') {
      // Gentle soaring white Mediterranean seagulls in the upper sky
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const gx =
          (((i * 250 - this.weatherTime * 42) % (width + 80)) + width + 80) % (width + 80) - 40;
        const gy = 74 + i * 28 + Math.sin(this.weatherTime * 3 + i) * 6;
        const flap = Math.sin(this.weatherTime * 6 + i * 2) * 3;
        ctx.beginPath();
        ctx.moveTo(gx - 9, gy - flap);
        ctx.quadraticCurveTo(gx - 4, gy - 5, gx, gy);
        ctx.quadraticCurveTo(gx + 4, gy - 5, gx + 9, gy - flap);
        ctx.stroke();
      }
      return;
    }

    // Antalya: Warm floating golden sunset sparkles drifting on the sea breeze
    ctx.fillStyle = 'rgba(254, 240, 138, 0.55)';
    for (let i = 0; i < 18; i++) {
      const sx =
        (((i * 83 - this.weatherTime * 68) % (width + 40)) + width + 40) % (width + 40) - 20;
      const sy = 90 + ((i * 49 + Math.sin(this.weatherTime * 2 + i) * 18) % (groundY - 120));
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 2), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  private bakeFogTexture(): void {
    if (typeof document === 'undefined') return;
    const canvas = document.createElement('canvas');
    canvas.width = GameConfig.CANVAS_WIDTH;
    canvas.height = GameConfig.CANVAS_HEIGHT;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const cx = canvas.width * 0.5;
    const cy = canvas.height * 0.5;
    const innerR = canvas.height * 0.24;
    const outerR = canvas.width * 0.62;

    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR);
    grad.addColorStop(0, 'rgba(241, 245, 249, 0)');
    grad.addColorStop(0.55, 'rgba(241, 245, 249, 0.28)');
    grad.addColorStop(0.85, 'rgba(226, 232, 240, 0.72)');
    grad.addColorStop(1, 'rgba(248, 250, 252, 0.96)');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    this.fogCanvas = canvas;
  }
}
