import { drizzle } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import pg from 'pg';
import * as schema from './schema';

/** Driver-agnostic database type: node-postgres in production, PGlite in tests. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * Connection pool limits (ADR 065). One API process shares one pool, so the number of Postgres
 * connections stays at `max` however many requests arrive; extra requests wait for a free one.
 */
export interface PoolOptions {
  /** Most connections this process opens at once. Postgres allows 100 in total by default. */
  max: number;
  /** Close a connection that has been idle this long (ms). */
  idleTimeoutMillis: number;
  /** Give up waiting for a free (or new) connection after this long (ms): a request fails fast instead of hanging. */
  connectionTimeoutMillis: number;
  /** Postgres cancels any single statement that runs longer than this (ms); 0 turns it off. */
  statementTimeoutMillis: number;
  /** Shown in pg_stat_activity, to tell this process's connections apart. */
  applicationName: string;
}

export const DEFAULT_POOL_OPTIONS: PoolOptions = {
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
  statementTimeoutMillis: 60_000,
  applicationName: 'kadisasa',
};

/** Reads the DB_POOL_* variables; a bad value stops startup and names the variable. */
export function poolOptionsFromEnv(
  env: Record<string, string | undefined>,
  applicationName = DEFAULT_POOL_OPTIONS.applicationName,
): PoolOptions {
  const read = (name: string, fallback: number, min: number, max: number) => {
    const raw = env[name];
    if (raw === undefined || raw.trim() === '') return fallback;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < min || n > max)
      throw new Error(`${name} must be a whole number from ${min} to ${max}, got "${raw}"`);
    return n;
  };
  const d = DEFAULT_POOL_OPTIONS;
  return {
    max: read('DB_POOL_MAX', d.max, 1, 90),
    idleTimeoutMillis: read('DB_POOL_IDLE_MS', d.idleTimeoutMillis, 1_000, 3_600_000),
    connectionTimeoutMillis: read(
      'DB_POOL_CONNECT_TIMEOUT_MS',
      d.connectionTimeoutMillis,
      500,
      120_000,
    ),
    statementTimeoutMillis: read('DB_STATEMENT_TIMEOUT_MS', d.statementTimeoutMillis, 0, 3_600_000),
    applicationName,
  };
}

export interface CreateDbOptions extends Partial<PoolOptions> {
  /**
   * Called when an idle pooled connection breaks (e.g. Postgres restarted). Without a listener
   * node-postgres throws, which stops the whole process; the pool replaces the connection itself.
   */
  onPoolError?: (err: Error) => void;
}

export function createDb(connectionString: string, options: CreateDbOptions = {}) {
  const { onPoolError, ...limits } = options;
  const poolOptions: PoolOptions = { ...DEFAULT_POOL_OPTIONS, ...limits };
  const pool = new pg.Pool({
    connectionString,
    max: poolOptions.max,
    idleTimeoutMillis: poolOptions.idleTimeoutMillis,
    connectionTimeoutMillis: poolOptions.connectionTimeoutMillis,
    application_name: poolOptions.applicationName,
    ...(poolOptions.statementTimeoutMillis > 0
      ? { statement_timeout: poolOptions.statementTimeoutMillis }
      : {}),
  });
  pool.on('error', (err) => {
    if (onPoolError) onPoolError(err);
    else console.error(JSON.stringify({ level: 'error', msg: 'idle database connection failed' }));
  });
  const db: Db = drizzle(pool, { schema });
  return { db, pool, poolOptions };
}

/** Pool numbers for /ready and logs: open connections, idle ones, and queries waiting for one. */
export interface PoolStats {
  total: number;
  idle: number;
  waiting: number;
  max: number;
}

export function poolStats(pool: pg.Pool, max: number): PoolStats {
  return { total: pool.totalCount, idle: pool.idleCount, waiting: pool.waitingCount, max };
}
