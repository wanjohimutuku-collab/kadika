import { describe, expect, it } from 'vitest';
import { createDb, DEFAULT_POOL_OPTIONS, poolOptionsFromEnv, poolStats } from './client';

describe('poolOptionsFromEnv', () => {
  it('uses the defaults when nothing is set', () => {
    expect(poolOptionsFromEnv({})).toEqual(DEFAULT_POOL_OPTIONS);
    expect(poolOptionsFromEnv({ DB_POOL_MAX: '  ' }).max).toBe(10);
  });

  it('reads every variable', () => {
    expect(
      poolOptionsFromEnv(
        {
          DB_POOL_MAX: '20',
          DB_POOL_IDLE_MS: '10000',
          DB_POOL_CONNECT_TIMEOUT_MS: '3000',
          DB_STATEMENT_TIMEOUT_MS: '0',
        },
        'kadisasa-api',
      ),
    ).toEqual({
      max: 20,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 3_000,
      statementTimeoutMillis: 0,
      applicationName: 'kadisasa-api',
    });
  });

  it('refuses a bad value and names the variable', () => {
    expect(() => poolOptionsFromEnv({ DB_POOL_MAX: '0' })).toThrow(/DB_POOL_MAX/);
    expect(() => poolOptionsFromEnv({ DB_POOL_MAX: '500' })).toThrow(/DB_POOL_MAX/);
    expect(() => poolOptionsFromEnv({ DB_POOL_MAX: 'ten' })).toThrow(/DB_POOL_MAX/);
    expect(() => poolOptionsFromEnv({ DB_POOL_CONNECT_TIMEOUT_MS: '1.5' })).toThrow(
      /DB_POOL_CONNECT_TIMEOUT_MS/,
    );
  });
});

describe('createDb', () => {
  it('builds one bounded pool without connecting', async () => {
    const { pool, poolOptions } = createDb('postgres://u:p@127.0.0.1:1/x', { max: 4 });
    expect(poolOptions.max).toBe(4);
    expect(pool.options.max).toBe(4);
    expect(pool.options.connectionTimeoutMillis).toBe(5_000);
    expect(pool.listenerCount('error')).toBe(1);
    expect(poolStats(pool, poolOptions.max)).toEqual({ total: 0, idle: 0, waiting: 0, max: 4 });
    await pool.end();
  });

  it('fails fast when the database cannot be reached', async () => {
    const { pool } = createDb('postgres://u:p@127.0.0.1:1/x', { connectionTimeoutMillis: 500 });
    await expect(pool.query('select 1')).rejects.toBeTruthy();
    await pool.end();
  });
});
