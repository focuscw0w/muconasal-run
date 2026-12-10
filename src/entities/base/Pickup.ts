import { GameConfig } from '../../config/GameConfig';
import { Entity } from './Entity';
import type { Player } from '../Player';

/**
 * Abstract base class for all collectibles and power-ups.
 * Supports optional parabolic toss physics (used by Boyfriend helpful toss & pocket pop-outs).
 */
export abstract class Pickup extends Entity {
  public collected = false;
  public bobPhase = 0;
  public useGravity = false;
  public baseY = 0;

  public override reset(): void {
    super.reset();
    this.collected = false;
    this.bobPhase = Math.random() * Math.PI * 2;
    this.useGravity = false;
    this.baseY = 0;
  }

  public spawnAt(x: number, y: number, width: number, height: number): void {
    this.x = x;
    this.y = y;
    this.baseY = y;
    this.width = width;
    this.height = height;
    this.vx = 0;
    this.vy = 0;
    this.useGravity = false;
    this.collected = false;
  }

  public launchArc(x: number, y: number, vx: number, vy: number, width: number, height: number): void {
    this.x = x;
    this.y = y;
    this.baseY = y;
    this.vx = vx;
    this.vy = vy;
    this.width = width;
    this.height = height;
    this.useGravity = true;
    this.collected = false;
  }

  public override update(dt: number, worldSpeed: number): void {
    this.bobPhase += dt * 4.5;

    if (this.useGravity) {
      this.x += (this.vx - worldSpeed * 0.55) * dt;
      this.vy += GameConfig.BOYFRIEND_TOSS_GRAVITY * dt;
      this.y += this.vy * dt;

      const floorY = GameConfig.GROUND_Y - this.height - 6;
      if (this.y >= floorY) {
        this.y = floorY;
        this.baseY = floorY;
        this.vy = 0;
        this.vx = 0;
        this.useGravity = false;
      }
    } else {
      this.x -= worldSpeed * dt;
      this.y = this.baseY + Math.sin(this.bobPhase) * 5;
    }

    if (this.x + this.width < GameConfig.DESPAWN_X) {
      this.active = false;
    }
  }

  public abstract onCollect(player: Player): void;
}
