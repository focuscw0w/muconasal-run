import { describe, expect, it } from 'vitest';
import { ObjectPool, type IPoolable } from '../src/core/ObjectPool';

class DummyItem implements IPoolable {
  public active = false;
  public value = 0;
  public resetCalls = 0;

  public reset(): void {
    this.value = 0;
    this.resetCalls += 1;
  }
}

describe('ObjectPool', () => {
  it('reuses pre-allocated instances without growing when released', () => {
    const pool = new ObjectPool(() => new DummyItem(), 3);
    expect(pool.capacity).toBe(3);
    expect(pool.activeCount).toBe(0);

    const a = pool.acquire();
    a.value = 42;
    const b = pool.acquire();
    expect(pool.activeCount).toBe(2);

    pool.release(a);
    expect(a.active).toBe(false);
    expect(a.value).toBe(0);
    expect(pool.activeCount).toBe(1);

    const c = pool.acquire();
    expect(c).toBe(a);
    expect(pool.capacity).toBe(3);
    expect(pool.activeCount).toBe(2);
    expect(b.active).toBe(true);
  });

  it('releases all active items cleanly', () => {
    const pool = new ObjectPool(() => new DummyItem(), 2);
    const x = pool.acquire();
    const y = pool.acquire();
    const z = pool.acquire(); // grows pool to 3
    expect(pool.capacity).toBe(3);
    expect(pool.activeCount).toBe(3);

    pool.releaseAll();
    expect(pool.activeCount).toBe(0);
    expect(x.active || y.active || z.active).toBe(false);
  });
});
