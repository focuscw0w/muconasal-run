import { describe, expect, it } from 'vitest';
import { StorageManager, type StorageLike } from '../src/core/StorageManager';

class MemoryStorage implements StorageLike {
  private readonly map = new Map<string, string>();
  public getItem(key: string): string | null {
    return this.map.get(key) ?? null;
  }
  public setItem(key: string, value: string): void {
    this.map.set(key, value);
  }
}

describe('StorageManager', () => {
  it('persists currency, best distance, upgrades, and equipped skins across instances', () => {
    const backing = new MemoryStorage();
    const store1 = new StorageManager(backing);

    const run = store1.recordRun(500, 10); // 50 distance pts + 150 golden tissue pts = 200 pts
    expect(run.earnedPoints).toBe(200);
    expect(run.isNewBest).toBe(true);

    // Cannot buy 250pt Cargo Pants yet
    expect(store1.buyUpgrade('cargoPants')).toBe(false);

    // Add more currency and buy Cargo Pants (250) + Tesco uniform skin (200)
    store1.addCurrency(300); // total 500
    expect(store1.buyUpgrade('cargoPants')).toBe(true); // 250 left
    expect(store1.buyOrEquipSkin('tesco')).toBe(true); // 50 left

    // Reload from backing storage
    const store2 = new StorageManager(backing);
    expect(store2.getBestDistance()).toBe(500);
    expect(store2.getCurrency()).toBe(50);
    expect(store2.hasUpgrade('cargoPants')).toBe(true);
    expect(store2.hasSkin('tesco')).toBe(true);
    expect(store2.getEquippedSkin()).toBe('tesco');
  });

  it('supports unlocking Crete -> Antalya and buying/toggling both Benny and Max simultaneously', () => {
    const backing = new MemoryStorage();
    const store = new StorageManager(backing);

    expect(store.isLevelUnlocked('crete')).toBe(true);
    expect(store.isLevelUnlocked('antalya')).toBe(false);
    expect(store.setSelectedMode('antalya')).toBe(false);

    const unlocked = store.completeLevel('crete');
    expect(unlocked).toBe('antalya');
    expect(store.isLevelCompleted('crete')).toBe(true);
    expect(store.isLevelUnlocked('antalya')).toBe(true);
    expect(store.setSelectedMode('antalya')).toBe(true);

    // Buy both Benny (200) and Max (200) and verify both run together
    store.addCurrency(500);
    expect(store.buyOrToggleDog('benny')).toBe(true);
    expect(store.buyOrToggleDog('max')).toBe(true);
    expect(store.getCurrency()).toBe(100);
    expect(store.getActiveDogs()).toEqual(['benny', 'max']);

    // Toggle Benny off while keeping Max active, then verify persistence
    expect(store.buyOrToggleDog('benny')).toBe(true);
    expect(store.getActiveDogs()).toEqual(['max']);

    const reloaded = new StorageManager(backing);
    expect(reloaded.hasDog('benny')).toBe(true);
    expect(reloaded.hasDog('max')).toBe(true);
    expect(reloaded.getActiveDogs()).toEqual(['max']);
    expect(reloaded.getSelectedMode()).toBe('antalya');
  });

  it('supports buying/toggling vehicles (Kia Sportage, Formula 1) and Max Verstappen NPC', () => {
    const backing = new MemoryStorage();
    const store = new StorageManager(backing);
    store.addCurrency(1500);

    expect(store.getEquippedVehicle()).toBe('none');
    expect(store.buyOrToggleVehicle('kiaSportage')).toBe(true); // -350 -> 1150
    expect(store.getEquippedVehicle()).toBe('kiaSportage');

    expect(store.buyOrToggleVehicle('formula1')).toBe(true); // -650 -> 500
    expect(store.getEquippedVehicle()).toBe('formula1');

    // Tapping already-equipped vehicle returns to walking ('none')
    expect(store.buyOrToggleVehicle('formula1')).toBe(true);
    expect(store.getEquippedVehicle()).toBe('none');

    // Re-equip Kia Sportage (free since already owned) and unlock Max Verstappen (-450 -> 50)
    expect(store.buyOrToggleVehicle('kiaSportage')).toBe(true);
    expect(store.buyOrToggleSpecialNpc('verstappen')).toBe(true);
    expect(store.getCurrency()).toBe(50);
    expect(store.isSpecialNpcActive('verstappen')).toBe(true);

    const reloaded = new StorageManager(backing);
    expect(reloaded.hasVehicle('kiaSportage')).toBe(true);
    expect(reloaded.hasVehicle('formula1')).toBe(true);
    expect(reloaded.getEquippedVehicle()).toBe('kiaSportage');
    expect(reloaded.hasSpecialNpc('verstappen')).toBe(true);
    expect(reloaded.isSpecialNpcActive('verstappen')).toBe(true);
  });

  it('falls back safely when stored JSON is corrupted', () => {
    const backing = new MemoryStorage();
    backing.setItem('muconasal_run_save_v1', '{not-valid-json');

    const store = new StorageManager(backing);
    expect(store.getCurrency()).toBe(0);
    expect(store.getEquippedSkin()).toBe('default');
    expect(store.hasUpgrade('doubleNostril')).toBe(false);
  });
});
