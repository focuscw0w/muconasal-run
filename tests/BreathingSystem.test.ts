import { describe, expect, it } from 'vitest';
import { GameConfig } from '../src/config/GameConfig';
import { BreathingSystem } from '../src/systems/BreathingSystem';

describe('BreathingSystem', () => {
  it('drains air over time and scales drain rate with distance', () => {
    const breathing = new BreathingSystem();
    const drainNear = breathing.getCurrentDrainRate(0);
    const drainFar = breathing.getCurrentDrainRate(1000);

    expect(drainFar).toBeGreaterThan(drainNear);
    breathing.update(1.0, 0);
    expect(breathing.air).toBeCloseTo(100 - drainNear, 5);
  });

  it('activates congestion between 1% and 30% air and triggers instant suffocation at 0%', () => {
    const breathing = new BreathingSystem();
    breathing.air = 28;
    expect(breathing.isCongested).toBe(true);
    expect(breathing.congestionIntensity).toBeGreaterThan(0);
    expect(breathing.isSuffocated).toBe(false);

    breathing.air = 0;
    expect(breathing.isSuffocated).toBe(true);
  });

  it('restores +55% Air per spray (+75% with Premium Menthol Nozzle), capped at 100%', () => {
    const breathing = new BreathingSystem();
    breathing.air = 20;

    const normal = breathing.applySpray(false);
    expect(normal.airAdded).toBe(GameConfig.SPRAY_AIR_RECOVERY);
    expect(breathing.air).toBe(75);

    breathing.air = 15;
    const upgraded = breathing.applySpray(true);
    expect(upgraded.airAdded).toBe(
      GameConfig.SPRAY_AIR_RECOVERY + GameConfig.MENTHOL_NOZZLE_AIR_BONUS
    );
    expect(breathing.air).toBe(90);

    // Capped at 100%
    breathing.air = 80;
    const capped = breathing.applySpray(false);
    expect(capped.airAdded).toBe(20);
    expect(breathing.air).toBe(100);
  });

  it('freezes drain during Hot Tea and restores 100% Air with Muconasal Plus', () => {
    const breathing = new BreathingSystem();
    breathing.air = 50;

    breathing.applyHotTeaFreeze(10);
    breathing.update(3.0, 500);
    expect(breathing.air).toBe(50);
    expect(breathing.isFrozen).toBe(true);

    breathing.applyMuconasalPlus();
    expect(breathing.air).toBe(100);
  });
});
