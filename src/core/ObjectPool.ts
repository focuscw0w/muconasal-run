export interface IPoolable {
  active: boolean;
  reset(): void;
}

/**
 * Zero-GC generic ObjectPool<T> used for all hazards, pickups, NPCs, and particles.
 * Pre-allocates instances up front and reuses them without runtime allocations.
 */
export class ObjectPool<T extends IPoolable> {
  private readonly items: T[] = [];
  private readonly factory: () => T;

  constructor(factory: () => T, initialSize: number) {
    this.factory = factory;
    for (let i = 0; i < initialSize; i++) {
      const item = this.factory();
      item.active = false;
      this.items.push(item);
    }
  }

  public acquire(): T {
    for (let i = 0; i < this.items.length; i++) {
      const candidate = this.items[i]!;
      if (!candidate.active) {
        candidate.reset();
        candidate.active = true;
        return candidate;
      }
    }
    const created = this.factory();
    created.reset();
    created.active = true;
    this.items.push(created);
    return created;
  }

  public release(item: T): void {
    item.active = false;
    item.reset();
  }

  public releaseAll(): void {
    for (let i = 0; i < this.items.length; i++) {
      const item = this.items[i]!;
      if (item.active) {
        item.active = false;
        item.reset();
      }
    }
  }

  public get capacity(): number {
    return this.items.length;
  }

  public get activeCount(): number {
    let count = 0;
    for (let i = 0; i < this.items.length; i++) {
      if (this.items[i]!.active) {
        count++;
      }
    }
    return count;
  }
}
