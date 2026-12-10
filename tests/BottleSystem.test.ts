import { describe, expect, it } from 'vitest';
import { GameConfig } from '../src/config/GameConfig';
import { BottleSystem } from '../src/systems/BottleSystem';
import { BreathingSystem } from '../src/systems/BreathingSystem';

describe('BottleSystem', () => {
  it('supports 6 standard puffs and 12 puffs with Cargo Pants upgrade', () => {
    const bottle = new BottleSystem();
    bottle.reset({ cargoPants: false, doubleNostril: false, mentholNozzle: false });
    expect(bottle.maxPuffs).toBe(GameConfig.DEFAULT_MAX_PUFFS);
    expect(bottle.puffs).toBe(6);

    bottle.reset({ cargoPants: true, doubleNostril: false, mentholNozzle: false });
    expect(bottle.maxPuffs).toBe(GameConfig.CARGO_PANTS_MAX_PUFFS);
    expect(bottle.puffs).toBe(12);
  });

  it('triggers Double-Nostril Combo on double-tap when unlocked, spending 2 puffs total', () => {
    const breathing = new BreathingSystem();
    const bottle = new BottleSystem();
    bottle.reset({ cargoPants: false, doubleNostril: true, mentholNozzle: false });
    breathing.air = 30;

    const first = bottle.triggerPress(breathing);
    expect(first.type).toBe('spray');
    expect(bottle.puffs).toBe(5);
    expect(bottle.isDoubleTapArmed).toBe(true);

    // Second tap inside double-tap window upgrades into combo dash
    bottle.update(0.1);
    const second = bottle.triggerPress(breathing);
    expect(second.type).toBe('doubleNostrilCombo');
    expect(bottle.puffs).toBe(4);
    expect(bottle.isDoubleTapArmed).toBe(false);
  });

  it('grants +18% Air once per empty bottle after 4 Desperation Shake mashes, and resets on refill', () => {
    const breathing = new BreathingSystem();
    const bottle = new BottleSystem();
    bottle.reset({ cargoPants: false, doubleNostril: false, mentholNozzle: false });
    bottle.puffs = 0;
    breathing.air = 0;

    expect(bottle.triggerPress(breathing)).toEqual({ type: 'shakeProgress', taps: 1, required: 4 });
    expect(bottle.triggerPress(breathing)).toEqual({ type: 'shakeProgress', taps: 2, required: 4 });
    expect(bottle.triggerPress(breathing)).toEqual({ type: 'shakeProgress', taps: 3, required: 4 });

    const sputter = bottle.triggerPress(breathing);
    expect(sputter.type).toBe('desperationSputter');
    expect(breathing.air).toBe(GameConfig.SHAKE_AIR_RECOVERY);
    expect(breathing.isSuffocated).toBe(false);

    // Cannot shake a second time on the same empty bottle
    const spent = bottle.triggerPress(breathing);
    expect(spent.type).toBe('emptySpent');

    // Refilling re-enables full capacity and desperation shake
    bottle.refill();
    expect(bottle.puffs).toBe(6);
    expect(bottle.desperationUsedForCurrentBottle).toBe(false);
  });
});
