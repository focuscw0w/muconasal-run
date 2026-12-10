import { Entity } from './Entity';
import type { Player } from '../Player';

/**
 * Abstract base class for trackside NPCs (BoyfriendNPC, VerstappenNPC).
 * Allows CollisionSystem to dispatch player encounters polymorphically
 * with zero switch statements on entity types.
 */
export abstract class FriendlyNpc extends Entity {
  public abstract onPlayerEncounter(player: Player): void;
}
