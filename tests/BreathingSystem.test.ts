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

  it('rewards Smart Spraying (<35%) with +65% Air and zero tolerance penalty', () => {
    const breathing = new BreathingSystem();
    breathing.air = 20;

    const outcome = breathing.applySpray(false);
    expect(outcome.quality).toBe('smart');
    expect(breathing.air).toBe(85);
    expect(breathing.tolerance).toBe(GameConfig.TOLERANCE_MIN);
    expect(outcome.toleranceAdded).toBe(0);
  });

  it('penalizes Panic Spraying (>60%) with +0.2x tolerance capped at 2.5x, reduced 40% by Menthol Nozzle', () => {
    const breathing = new BreathingSystem();
    breathing.air = 75;

    const panic1 = breathing.applySpray(false);
    expect(panic1.quality).toBe('panic');
    expect(breathing.air).toBe(100);
    expect(breathing.tolerance).toBeCloseTo(1.2, 4);

    // With Premium Menthol Nozzle (40% reduction -> +0.12x)
    breathing.air = 80;
    const panic2 = breathing.applySpray(true);
    expect(panic2.quality).toBe('panic');
    expect(panic2.toleranceAdded).toBeCloseTo(0.12, 4);
    expect(breathing.tolerance).toBeCloseTo(1.32, 4);

    // Ensure cap at 2.5x
    for (let i = 0; i < 15; i++) {
      breathing.air = 85;
      breathing.applySpray(false);
    }
    expect(breathing.tolerance).toBe(GameConfig.TOLERANCE_MAX);
  });

  it('decays tolerance back toward 1.0x after 10+ seconds without spraying', () => {
    const breathing = new BreathingSystem();
    breathing.tolerance = 1.6;
    breathing.timeSinceLastSpray = 0;

    // First 9 seconds: no decay yet
    breathing.update(9.0, 0);
    expect(breathing.tolerance).toBeCloseTo(1.6, 4);

    // After 10s threshold: tolerance begins decaying
    breathing.update(2.0, 0);
    expect(breathing.tolerance).toBeLessThan(1.6);
  });

  it('freezes drain during Hot Tea and resets tolerance with Muconasal Plus', () => {
    const breathing = new BreathingSystem();
    breathing.air = 50;
    breathing.tolerance = 1.8;

    breathing.applyHotTeaFreeze(10);
    breathing.update(3.0, 500);
    expect(breathing.air).toBe(50);
    expect(breathing.isFrozen).toBe(true);

    breathing.applyMuconasalPlus();
    expect(breathing.air).toBe(100);
    expect(breathing.tolerance).toBe(1.0);
  });
});
