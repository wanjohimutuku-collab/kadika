export class QueueFullError extends Error {
  constructor(message = 'Card render queue is full') {
    super(message);
    this.name = 'QueueFullError';
  }
}

export interface RenderQueueOptions {
  maxConcurrent?: number;
  maxQueued?: number;
  maxCacheEntries?: number;
  maxCacheBytes?: number;
  yieldMs?: number;
}

interface Deferred<T> {
  promise: Promise<T>;
  resolve: (value: T) => void;
  reject: (err: unknown) => void;
}

interface PendingJob {
  cacheKey: string;
  renderFn: () => Promise<Uint8Array>;
  deferred: Deferred<Uint8Array>;
  waiters: number;
  started: boolean;
}

function makeDeferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (err: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function createAbortError(): Error {
  const err = new Error('Aborted');
  err.name = 'AbortError';
  return err;
}

function awaitWithAbort<T>(
  promise: Promise<T>,
  signal: AbortSignal | undefined,
  onAbort?: () => void,
): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) {
    onAbort?.();
    return Promise.reject(createAbortError());
  }
  return new Promise<T>((resolve, reject) => {
    const handleAbort = () => {
      onAbort?.();
      reject(createAbortError());
    };
    signal.addEventListener('abort', handleAbort, { once: true });
    promise.then(
      (value) => {
        signal.removeEventListener('abort', handleAbort);
        resolve(value);
      },
      (err) => {
        signal.removeEventListener('abort', handleAbort);
        reject(err);
      },
    );
  });
}

/**
 * Bounded concurrency queue + in-memory LRU cache for expensive Satori/Resvg card renders.
 * Serializes renders by default so concurrent requests cannot OOM the web container, skips work
 * for clients that disconnect before execution starts, and yields briefly between renders so
 * healthchecks and page requests stay responsive.
 */
export function createRenderQueue(opts: RenderQueueOptions = {}) {
  const maxConcurrent = Math.max(1, opts.maxConcurrent ?? 1);
  const maxQueued = Math.max(0, opts.maxQueued ?? 24);
  const maxCacheEntries = Math.max(0, opts.maxCacheEntries ?? 32);
  const maxCacheBytes = Math.max(0, opts.maxCacheBytes ?? 4 * 1024 * 1024);
  const yieldMs = Math.max(0, opts.yieldMs ?? 10);

  const cache = new Map<string, Uint8Array>();
  let cacheBytes = 0;

  const inFlight = new Map<string, PendingJob>();
  const pending: PendingJob[] = [];
  let activeCount = 0;

  const touchCache = (key: string): Uint8Array | undefined => {
    const hit = cache.get(key);
    if (!hit) return undefined;
    cache.delete(key);
    cache.set(key, hit);
    return hit;
  };

  const setCache = (key: string, bytes: Uint8Array) => {
    if (maxCacheEntries <= 0 || bytes.byteLength > maxCacheBytes) return;
    const prev = cache.get(key);
    if (prev) {
      cacheBytes -= prev.byteLength;
      cache.delete(key);
    }
    cache.set(key, bytes);
    cacheBytes += bytes.byteLength;
    while (cache.size > maxCacheEntries || cacheBytes > maxCacheBytes) {
      const oldestKey = cache.keys().next().value;
      if (oldestKey === undefined) break;
      const oldest = cache.get(oldestKey);
      cache.delete(oldestKey);
      if (oldest) cacheBytes -= oldest.byteLength;
    }
  };

  const pump = () => {
    while (activeCount < maxConcurrent && pending.length > 0) {
      const job = pending.shift()!;
      if (job.waiters <= 0) {
        inFlight.delete(job.cacheKey);
        job.deferred.reject(createAbortError());
        continue;
      }
      job.started = true;
      activeCount++;
      void execute(job);
    }
  };

  const execute = async (job: PendingJob) => {
    try {
      const bytes = await job.renderFn();
      setCache(job.cacheKey, bytes);
      inFlight.delete(job.cacheKey);
      job.deferred.resolve(bytes);
    } catch (err) {
      inFlight.delete(job.cacheKey);
      job.deferred.reject(err);
    } finally {
      if (yieldMs > 0) {
        await new Promise((r) => setTimeout(r, yieldMs));
      }
      activeCount--;
      pump();
    }
  };

  const cancelWaiter = (job: PendingJob) => {
    job.waiters = Math.max(0, job.waiters - 1);
    if (!job.started && job.waiters === 0) {
      const idx = pending.indexOf(job);
      if (idx !== -1) pending.splice(idx, 1);
      inFlight.delete(job.cacheKey);
      job.deferred.reject(createAbortError());
    }
  };

  const run = async (
    cacheKey: string,
    renderFn: () => Promise<Uint8Array>,
    signal?: AbortSignal,
  ): Promise<Uint8Array> => {
    if (signal?.aborted) throw createAbortError();

    const cached = touchCache(cacheKey);
    if (cached) return cached;

    const existing = inFlight.get(cacheKey);
    if (existing) {
      existing.waiters++;
      return awaitWithAbort(existing.deferred.promise, signal, () => cancelWaiter(existing));
    }

    if (pending.length >= maxQueued) {
      throw new QueueFullError();
    }

    const job: PendingJob = {
      cacheKey,
      renderFn,
      deferred: makeDeferred<Uint8Array>(),
      waiters: 1,
      started: false,
    };
    // Prevent unhandled rejection warnings if a queued job aborts cleanly with no remaining waiters.
    job.deferred.promise.catch(() => {});
    inFlight.set(cacheKey, job);
    pending.push(job);
    pump();

    return awaitWithAbort(job.deferred.promise, signal, () => cancelWaiter(job));
  };

  const clear = () => {
    cache.clear();
    cacheBytes = 0;
  };

  return { run, clear };
}

export const cardImageRenderQueue = createRenderQueue({
  maxConcurrent: 1,
  maxQueued: 24,
  maxCacheEntries: 32,
  maxCacheBytes: 4 * 1024 * 1024,
  yieldMs: 10,
});
