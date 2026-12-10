import { describe, expect, it, vi } from 'vitest';
import { BoyfriendNPC } from '../src/entities/BoyfriendNPC';
import { VerstappenNPC } from '../src/entities/VerstappenNPC';
import { OnionDust } from '../src/entities/hazards/OnionDust';
import { PharmacySign } from '../src/entities/hazards/PharmacySign';
import { PollenCloud } from '../src/entities/hazards/PollenCloud';
import { BackupBottle } from '../src/entities/pickups/BackupBottle';
import { SalineSpray } from '../src/entities/pickups/SalineSpray';
import { TissuePack } from '../src/entities/pickups/TissuePack';
import { Player, type PlayerEventSink } from '../src/entities/Player';
import { BottleSystem } from '../src/systems/BottleSystem';
import { BreathingSystem } from '../src/systems/BreathingSystem';
import { CollisionSystem } from '../src/systems/CollisionSystem';

function createTestPlayer(): { player: Player; sink: PlayerEventSink } {
  const breathing = new BreathingSystem();
  const bottle = new BottleSystem();
  bottle.reset({ cargoPants: false, doubleNostril: true, mentholNozzle: false });

  const sink: PlayerEventSink = {
    playSound: vi.fn(),
    spawnParticles: vi.fn(),
    showCallout: vi.fn(),
    triggerSneezeQte: vi.fn(),
    addGoldenTissue: vi.fn(),
    triggerScreenShake: vi.fn(),
    notifyDogsCelebrate: vi.fn(),
  };

  const player = new Player(breathing, bottle, sink);
  return { player, sink };
}

describe('CollisionSystem (Polymorphic Dispatch)', () => {
  it('drains 25% Air when colliding with PollenCloud', () => {
    const { player } = createTestPlayer();
    const collisions = new CollisionSystem();
    const pollen = new PollenCloud();
    pollen.active = true;
    pollen.spawn(player.x, player.y);

    collisions.checkCollisions(player, [pollen], [], []);
    expect(player.breathing.air).toBe(75);
    expect(pollen.active).toBe(false);
  });

  it('auto-cancels OnionDust sneeze QTE if player holds a TissuePack, otherwise triggers QTE', () => {
    const { player, sink } = createTestPlayer();
    const collisions = new CollisionSystem();

    // Collect a TissuePack first
    const tissues = new TissuePack();
    tissues.active = true;
    tissues.spawn(player.x, player.y);
    collisions.checkCollisions(player, [], [tissues], []);
    expect(player.tissueCount).toBe(1);

    // Hit first OnionDust -> tissue absorbs it, no QTE triggered
    const onion1 = new OnionDust();
    onion1.active = true;
    onion1.spawn(player.x, 'onion');
    collisions.checkCollisions(player, [onion1], [], []);
    expect(player.tissueCount).toBe(0);
    expect(sink.triggerSneezeQte).not.toHaveBeenCalled();

    // Clear invuln and hit second OnionDust -> triggers QTE
    player.invulnTimer = 0;
    const onion2 = new OnionDust();
    onion2.active = true;
    onion2.spawn(player.x, 'dust');
    collisions.checkCollisions(player, [onion2], [], []);
    expect(sink.triggerSneezeQte).toHaveBeenCalledTimes(1);
  });

  it('smashes through PharmacySign with zero damage during Double-Nostril invincible dash', () => {
    const { player } = createTestPlayer();
    const collisions = new CollisionSystem();
    player.activateDoubleNostrilDash();

    const sign = new PharmacySign();
    sign.active = true;
    sign.spawn(player.x);
    collisions.checkCollisions(player, [sign], [], []);

    expect(sign.active).toBe(false);
    expect(player.breathing.air).toBe(100);
  });

  it('handles BackupBottle refill, SalineSpray +3% squeak, and Oblivious Boyfriend slow', () => {
    const { player, sink } = createTestPlayer();
    const collisions = new CollisionSystem();

    player.bottle.puffs = 1;
    player.breathing.air = 50;

    const bottlePickup = new BackupBottle();
    bottlePickup.active = true;
    bottlePickup.spawnWithProp(player.x, player.y, 'purse');

    const saline = new SalineSpray();
    saline.active = true;
    saline.spawn(player.x, player.y);

    const bf = new BoyfriendNPC();
    bf.active = true;
    bf.spawn(player.x, 'oblivious', () => {});

    collisions.checkCollisions(player, [], [bottlePickup, saline], [bf]);

    expect(player.bottle.puffs).toBe(3);
    expect(player.breathing.air).toBe(53);
    expect(sink.playSound).toHaveBeenCalledWith('salineSqueak');
    expect(sink.playSound).toHaveBeenCalledWith('sorryBabe');
    expect(player.obliviousSlowTimer).toBeGreaterThan(0);
  });

  it('dispatches VerstappenNPC encounter polymorphically for DRS boost + 25% Air', () => {
    const { player, sink } = createTestPlayer();
    const collisions = new CollisionSystem();
    player.breathing.air = 50;

    const maxV = new VerstappenNPC();
    maxV.active = true;
    maxV.spawn(player.x);

    collisions.checkCollisions(player, [], [], [maxV]);

    expect(player.breathing.air).toBe(75);
    expect(player.mentholBoostTimer).toBeGreaterThan(0);
    expect(sink.playSound).toHaveBeenCalledWith('f1Zoom');
    expect(maxV.hasCheered).toBe(true);
  });
});
