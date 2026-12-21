# 065 — One bounded database connection pool, with timeouts

Date: 2026-12-21 · Status: accepted

## Context

Apps that grow to thousands of users often stop on the database first: every request opens its own
connection, Postgres runs out (100 by default), and new requests hang. Serverless hosts make this worse,
because each running copy of a function opens its own connections.

Kadi Sasa runs as one long-lived API process on Coolify, with one `pg.Pool` from `createDb`, so requests
already share connections. But the pool used the node-postgres defaults:

- **No wait limit.** When all 10 connections were busy, a request waited for one forever, so a slow
  query or a burst of guests opening cards (RSVP links, gate scans) made the API hang instead of fail.
- **No error listener.** An idle connection that broke (Postgres restart, network blip) emitted an
  `error` event nobody listened to, which throws and stops the whole API process.
- **No query limit.** One runaway query could hold a connection without end.
- **Not closed on shutdown**, and no way to see how busy the pool is.

## Decision

- `createDb(url, options)` builds the pool with explicit limits, read from the environment by
  `poolOptionsFromEnv` (a bad value stops startup and names the variable):

  | Variable                     | Default | Meaning                                                                 |
  | ---------------------------- | ------- | ----------------------------------------------------------------------- |
  | `DB_POOL_MAX`                | 10      | Most connections this API opens (1 to 90)                               |
  | `DB_POOL_IDLE_MS`            | 30000   | Close a connection idle this long                                       |
  | `DB_POOL_CONNECT_TIMEOUT_MS` | 5000    | Give up waiting for a connection; the request gets an error, not a hang |
  | `DB_STATEMENT_TIMEOUT_MS`    | 60000   | Postgres cancels a single query after this; 0 = no limit                |

- The pool has an `error` listener: the broken connection is logged (and reported to Sentry) and the
  pool replaces it; the process keeps running.
- Connections carry `application_name=kadisasa-api`, so they are easy to find in `pg_stat_activity`.
- `GET /ready` adds `pool: { total, idle, waiting, max }`. The API logs a warning, at most once a minute,
  while requests are waiting for a connection.
- On SIGTERM the API closes the pool after the worker, so Postgres is not left with dead connections.
- Migrations keep their own short-lived pool (`runMigrations`), unchanged.

## Not now: PgBouncer

A separate pooler (PgBouncer, or Supavisor as on Supabase) is for many processes sharing one database,
such as serverless functions or several API replicas. The stack runs one API replica (the migrator takes
no lock), so the in-process pool is enough. Add PgBouncer in transaction mode when the API runs more
than one replica or `replicas × DB_POOL_MAX` nears Postgres's `max_connections`.

## Consequences

- Under overload, requests fail after 5 s with a 500 instead of hanging; the busy-pool warning and
  `/ready` show when to raise `DB_POOL_MAX` (Postgres has 1 GB here; 20 is still a safe value).
- A legitimate query longer than 60 s is cancelled. None is known; raise `DB_STATEMENT_TIMEOUT_MS` if
  one appears.
