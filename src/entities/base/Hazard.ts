import { Entity } from './Entity';
import type { Player } from '../Player';

/**
 * Abstract base class for all obstacles/hazards.
 * CollisionSystem dispatches collisions polymorphically via onPlayerHit / onSmashed
 * with zero switch statements on entity types.
 */
export abstract class Hazard extends Entity {
  public hasTriggered = false;

  public override reset(): void {
    super.reset();
    this.hasTriggered = false;
  }

  public abstract onPlayerHit(player: Player): void;

  /**
   * Called when the player smashes through this hazard using the invincible Double-Nostril Combo dash.
   */
  public onSmashed(player: Player): void {
    this.hasTriggered = true;
    this.active = false;
    player.notifyHazardSmashed(this.x + this.width * 0.5, this.y + this.height * 0.5);
  }
}
