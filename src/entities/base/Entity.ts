import type { IPoolable } from '../../core/ObjectPool';

export interface Hitbox {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Abstract base class for all world objects. Implements IPoolable so every
 * entity can be acquired and recycled through ObjectPool<T> with zero GC stutters.
 */
export abstract class Entity implements IPoolable {
  public x = 0;
  public y = 0;
  public width = 0;
  public height = 0;
  public vx = 0;
  public vy = 0;
  public active = false;

  protected readonly hitbox: Hitbox = { x: 0, y: 0, width: 0, height: 0 };

  public reset(): void {
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
  }

  /**
   * Returns a reusable mutable Hitbox object (zero per-frame allocation).
   */
  public getHitbox(): Readonly<Hitbox> {
    this.hitbox.x = this.x;
    this.hitbox.y = this.y;
    this.hitbox.width = this.width;
    this.hitbox.height = this.height;
    return this.hitbox;
  }

  public abstract update(dt: number, worldSpeed: number): void;
  public abstract render(ctx: CanvasRenderingContext2D): void;
}
