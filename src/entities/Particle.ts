import { Entity } from './base/Entity';

/**
 * Lightweight pooled particle for menthol spray mist, sneeze puffs,
 * golden tissue sparkles, and Double-Nostril obstacle smash debris.
 */
export class Particle extends Entity {
  public color = '#5eead4';
  public radius = 4;
  public life = 0;
  public maxLife = 0.5;
  public gravity = 0;

  public override reset(): void {
    super.reset();
    this.color = '#5eead4';
    this.radius = 4;
    this.life = 0;
    this.maxLife = 0.5;
    this.gravity = 0;
  }

  public spawn(
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    color: string,
    maxLife: number,
    gravity = 0
  ): void {
    this.x = x;
    this.y = y;
    this.vx = vx;
    this.vy = vy;
    this.radius = radius;
    this.color = color;
    this.life = maxLife;
    this.maxLife = maxLife;
    this.gravity = gravity;
  }

  public override update(dt: number, worldSpeed: number): void {
    this.life -= dt;
    if (this.life <= 0) {
      this.active = false;
      return;
    }
    this.vy += this.gravity * dt;
    this.x += (this.vx - worldSpeed * 0.25) * dt;
    this.y += this.vy * dt;
  }

  public override render(ctx: CanvasRenderingContext2D): void {
    const ratio = Math.max(0, this.life / this.maxLife);
    ctx.save();
    ctx.globalAlpha = ratio;
    ctx.fillStyle = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * (0.5 + 0.5 * ratio), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
