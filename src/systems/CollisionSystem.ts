import type { Hitbox } from '../entities/base/Entity';
import type { FriendlyNpc } from '../entities/base/FriendlyNpc';
import type { Hazard } from '../entities/base/Hazard';
import type { Pickup } from '../entities/base/Pickup';
import type { Player } from '../entities/Player';

export function intersectsAABB(a: Readonly<Hitbox>, b: Readonly<Hitbox>): boolean {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

/**
 * Zero-allocation polymorphic collision dispatcher.
 * Never switches on entity type tags — delegates directly to Hazard, Pickup, and BoyfriendNPC methods.
 */
export class CollisionSystem {
  public checkCollisions(
    player: Player,
    hazards: readonly Hazard[],
    pickups: readonly Pickup[],
    npcs: readonly FriendlyNpc[]
  ): void {
    const pBox = player.getHitbox();

    for (let i = 0; i < hazards.length; i++) {
      const hazard = hazards[i]!;
      if (!hazard.active || hazard.hasTriggered) continue;
      if (intersectsAABB(pBox, hazard.getHitbox())) {
        if (player.isInvincibleDash) {
          hazard.onSmashed(player);
        } else {
          hazard.onPlayerHit(player);
        }
      }
    }

    for (let i = 0; i < pickups.length; i++) {
      const pickup = pickups[i]!;
      if (!pickup.active || pickup.collected) continue;
      if (intersectsAABB(pBox, pickup.getHitbox())) {
        pickup.onCollect(player);
      }
    }

    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i]!;
      if (!npc.active) continue;
      if (intersectsAABB(pBox, npc.getHitbox())) {
        npc.onPlayerEncounter(player);
      }
    }
  }
}
