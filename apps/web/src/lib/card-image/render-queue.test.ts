import { describe, it, expect, vi } from 'vitest';
import { createRenderQueue, QueueFullError } from './render-queue';

describe('card-image render queue', () => {
  it('serializes renders when maxConcurrent is 1', async () => {
    const queue = createRenderQueue({ maxConcurrent: 1, yieldMs: 0 });
    let active = 0;
    let peak = 0;

    const makeRender = (byte: number) => async () => {
      active++;
      peak = Math.max(peak, active);
      await new Promise((r) => setTimeout(r, 15));
      active--;
      return new Uint8Array([byte]);
    };

    const results = await Promise.all([
      queue.run('k1', makeRender(1)),
      queue.run('k2', makeRender(2)),
      queue.run('k3', makeRender(3)),
    ]);

    expect(peak).toBe(1);
    expect(results.map((r) => r[0])).toEqual([1, 2, 3]);
  });

  it('caches hits by key and evicts least-recently-used entries', async () => {
    const queue = createRenderQueue({
      maxConcurrent: 1,
      maxCacheEntries: 2,
      maxCacheBytes: 8,
      yieldMs: 0,
    });

    const fnA = vi.fn(async () => new Uint8Array([1, 2, 3]));
    const fnB = vi.fn(async () => new Uint8Array([4, 5, 6]));
    const fnC = vi.fn(async () => new Uint8Array([7, 8, 9]));

    expect(await queue.run('a', fnA)).toEqual(new Uint8Array([1, 2, 3]));
    expect(await queue.run('a', fnA)).toEqual(new Uint8Array([1, 2, 3]));
    expect(fnA).toHaveBeenCalledTimes(1);

    await queue.run('b', fnB);
    // Touch 'a' so 'b' becomes least-recently-used.
    await queue.run('a', fnA);
    expect(fnA).toHaveBeenCalledTimes(1);

    // Adding 'c' exceeds both 2 entries and 8 bytes, evicting 'b'.
    await queue.run('c', fnC);

    await queue.run('a', fnA);
    expect(fnA).toHaveBeenCalledTimes(1);

    await queue.run('b', fnB);
    expect(fnB).toHaveBeenCalledTimes(2);
  });

  it('deduplicates concurrent in-flight requests with the same cacheKey', async () => {
    const queue = createRenderQueue({ maxConcurrent: 1, yieldMs: 0 });
    const renderFn = vi.fn(async () => {
      await new Promise((r) => setTimeout(r, 20));
      return new Uint8Array([42]);
    });

    const [r1, r2] = await Promise.all([queue.run('same', renderFn), queue.run('same', renderFn)]);
    expect(renderFn).toHaveBeenCalledTimes(1);
    expect(r1).toEqual(new Uint8Array([42]));
    expect(r2).toEqual(new Uint8Array([42]));
  });

  it('skips queued work when all waiters abort before execution starts', async () => {
    const queue = createRenderQueue({ maxConcurrent: 1, yieldMs: 0 });
    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((r) => {
      releaseFirst = r;
    });

    const first = queue.run('first', async () => {
      await firstGate;
      return new Uint8Array([1]);
    });

    const ac = new AbortController();
    const skippedFn = vi.fn(async () => new Uint8Array([2]));
    const second = queue.run('second', skippedFn, ac.signal);

    ac.abort();
    await expect(second).rejects.toMatchObject({ name: 'AbortError' });

    releaseFirst();
    await expect(first).resolves.toEqual(new Uint8Array([1]));
    expect(skippedFn).not.toHaveBeenCalled();
  });

  it('rejects queued overflow with QueueFullError', async () => {
    const queue = createRenderQueue({ maxConcurrent: 1, maxQueued: 1, yieldMs: 0 });
    let releaseFirst!: () => void;
    const gate = new Promise<void>((r) => {
      releaseFirst = r;
    });

    const p1 = queue.run('p1', async () => {
      await gate;
      return new Uint8Array([1]);
    });
    const p2 = queue.run('p2', async () => new Uint8Array([2]));
    await expect(queue.run('p3', async () => new Uint8Array([3]))).rejects.toBeInstanceOf(
      QueueFullError,
    );

    releaseFirst();
    await expect(Promise.all([p1, p2])).resolves.toEqual([
      new Uint8Array([1]),
      new Uint8Array([2]),
    ]);
  });
});
