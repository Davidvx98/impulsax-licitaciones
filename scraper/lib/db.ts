/**
 * SQLite persistence (node:sqlite DatabaseSync, built into Node 24): HTTP cache metadata,
 * request log, checkpoints, errors, runs, feed pages and feed entries.
 *
 * - File: data/database.sqlite (WAL mode; the -wal/-shm files are gitignored as well).
 * - Migrations are append-only and recorded in `schema_migrations`. Other modules can add
 *   their own with `Db.open(file, { migrations: [...] })` or `db.migrate([...])` using a
 *   unique id prefix (e.g. "scrape-001-..."); never edit a migration that has been applied.
 */
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import type { DatabaseSync, SQLInputValue, StatementSync } from 'node:sqlite';
import { PATHS } from '../config.ts';

const require = createRequire(import.meta.url);
type SqliteModule = typeof import('node:sqlite');
let sqliteModule: SqliteModule | null = null;

/**
 * Loads node:sqlite lazily. Node 24 prints "ExperimentalWarning: SQLite is an experimental
 * feature" on first load; only that specific warning is silenced, everything else passes.
 */
function loadSqlite(): SqliteModule {
  if (sqliteModule) return sqliteModule;
  const original = process.emitWarning;
  const filtered = function (this: NodeJS.Process, warning: string | Error, ...rest: unknown[]): void {
    const text = typeof warning === 'string' ? warning : warning.message;
    if (text.includes('SQLite is an experimental feature')) return;
    (original as (...a: unknown[]) => void).call(process, warning, ...rest);
  };
  process.emitWarning = filtered as typeof process.emitWarning;
  try {
    sqliteModule = require('node:sqlite') as SqliteModule;
  } finally {
    process.emitWarning = original;
  }
  return sqliteModule;
}

export interface Migration {
  /** Unique, stable id. Migrations run in array order; applied ids are skipped. */
  id: string;
  sql: string;
}

export const CORE_MIGRATIONS: readonly Migration[] = [
  {
    id: 'core-001-init',
    sql: `
      CREATE TABLE runs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        command TEXT NOT NULL,
        args_json TEXT NOT NULL DEFAULT '[]',
        params_json TEXT,
        status TEXT NOT NULL DEFAULT 'running'
          CHECK (status IN ('running', 'ok', 'failed', 'not_implemented', 'interrupted')),
        started_at TEXT NOT NULL,
        finished_at TEXT,
        exit_code INTEGER,
        summary_json TEXT,
        pid INTEGER
      );

      CREATE TABLE http_cache (
        cache_key TEXT PRIMARY KEY,
        url TEXT NOT NULL,
        range TEXT,
        mode TEXT NOT NULL CHECK (mode IN ('immutable', 'revalidate')),
        status INTEGER NOT NULL,
        content_type TEXT,
        etag TEXT,
        last_modified TEXT,
        body_path TEXT NOT NULL,
        body_sha256 TEXT NOT NULL,
        body_size INTEGER NOT NULL,
        fetched_at TEXT NOT NULL,
        validated_at TEXT NOT NULL
      );
      CREATE INDEX http_cache_url ON http_cache (url);

      CREATE TABLE http_requests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id INTEGER,
        ts TEXT NOT NULL,
        method TEXT NOT NULL,
        url TEXT NOT NULL,
        range TEXT,
        attempt INTEGER NOT NULL,
        outcome TEXT NOT NULL CHECK (outcome IN ('network', 'cache_hit', 'revalidated', 'error')),
        status INTEGER,
        bytes INTEGER,
        duration_ms INTEGER,
        content_type TEXT,
        error TEXT
      );
      CREATE INDEX http_requests_run ON http_requests (run_id);
      CREATE INDEX http_requests_url ON http_requests (url);

      CREATE TABLE checkpoints (
        scope TEXT NOT NULL,
        key TEXT NOT NULL,
        value_json TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        run_id INTEGER,
        PRIMARY KEY (scope, key)
      );

      CREATE TABLE errors (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        run_id INTEGER,
        ts TEXT NOT NULL,
        stage TEXT NOT NULL,
        ref TEXT,
        message TEXT NOT NULL,
        detail_json TEXT
      );
      CREATE INDEX errors_run ON errors (run_id);

      CREATE TABLE feed_pages (
        url TEXT PRIMARY KEY,
        feed TEXT NOT NULL,
        page_updated TEXT,
        next_url TEXT,
        entry_count INTEGER,
        min_entry_updated TEXT,
        max_entry_updated TEXT,
        raw_path TEXT,
        sha256 TEXT,
        is_head INTEGER NOT NULL DEFAULT 0,
        status TEXT NOT NULL DEFAULT 'fetched' CHECK (status IN ('fetched', 'parsed', 'error')),
        fetched_at TEXT NOT NULL,
        parsed_at TEXT,
        run_id INTEGER
      );
      CREATE INDEX feed_pages_feed ON feed_pages (feed, page_updated);

      CREATE TABLE entries (
        feed TEXT NOT NULL,
        entry_id TEXT NOT NULL,
        updated TEXT NOT NULL,
        page_url TEXT NOT NULL,
        folder_id TEXT,
        status_code TEXT,
        deleted INTEGER NOT NULL DEFAULT 0,
        title TEXT,
        entry_sha256 TEXT,
        data_json TEXT,
        run_id INTEGER,
        PRIMARY KEY (feed, entry_id, updated)
      );
      CREATE INDEX entries_folder ON entries (folder_id);
      CREATE INDEX entries_page ON entries (page_url);
    `,
  },
];

export type RunStatus = 'running' | 'ok' | 'failed' | 'not_implemented' | 'interrupted';

export interface RunRow {
  id: number;
  command: string;
  args_json: string;
  params_json: string | null;
  status: RunStatus;
  started_at: string;
  finished_at: string | null;
  exit_code: number | null;
  summary_json: string | null;
  pid: number | null;
}

export interface HttpCacheRow {
  cache_key: string;
  url: string;
  range: string | null;
  mode: 'immutable' | 'revalidate';
  status: number;
  content_type: string | null;
  etag: string | null;
  last_modified: string | null;
  /** Repository-relative path (forward slashes) when inside the repo, absolute otherwise. */
  body_path: string;
  body_sha256: string;
  body_size: number;
  fetched_at: string;
  validated_at: string;
}

export interface HttpRequestLog {
  run_id: number | null;
  method: string;
  url: string;
  range: string | null;
  attempt: number;
  outcome: 'network' | 'cache_hit' | 'revalidated' | 'error';
  status: number | null;
  bytes: number | null;
  duration_ms: number | null;
  content_type: string | null;
  error: string | null;
}

export interface ErrorInput {
  runId?: number | null;
  stage: string;
  ref?: string | null;
  message: string;
  detail?: unknown;
}

export interface ErrorRow {
  id: number;
  run_id: number | null;
  ts: string;
  stage: string;
  ref: string | null;
  message: string;
  detail_json: string | null;
}

export interface FeedPageRow {
  url: string;
  feed: string;
  page_updated: string | null;
  next_url: string | null;
  entry_count: number | null;
  min_entry_updated: string | null;
  max_entry_updated: string | null;
  raw_path: string | null;
  sha256: string | null;
  is_head: boolean;
  status: 'fetched' | 'parsed' | 'error';
  fetched_at: string;
  parsed_at: string | null;
  run_id: number | null;
}

export interface EntryRow {
  feed: string;
  entry_id: string;
  updated: string;
  page_url: string;
  folder_id: string | null;
  status_code: string | null;
  deleted: boolean;
  title: string | null;
  entry_sha256: string | null;
  data_json: string | null;
  run_id: number | null;
}

type Params = Record<string, SQLInputValue>;

function nowIso(): string {
  return new Date().toISOString();
}

function toParams(obj: object): Params {
  const out: Params = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) out[k] = null;
    else if (typeof v === 'boolean') out[k] = v ? 1 : 0;
    else out[k] = v as SQLInputValue;
  }
  return out;
}

export interface OpenOptions {
  /** Extra migrations to apply after the core ones. */
  migrations?: readonly Migration[];
}

export class Db {
  readonly sqlite: DatabaseSync;
  readonly file: string;
  private readonly statements = new Map<string, StatementSync>();
  private txDepth = 0;

  private constructor(sqlite: DatabaseSync, file: string) {
    this.sqlite = sqlite;
    this.file = file;
  }

  /** Opens (creating if needed) and migrates the database. Use ':memory:' for tests. */
  static open(file: string = PATHS.database, options: OpenOptions = {}): Db {
    const { DatabaseSync: Sqlite } = loadSqlite();
    if (file !== ':memory:') mkdirSync(path.dirname(file), { recursive: true });
    const sqlite = new Sqlite(file);
    sqlite.exec('PRAGMA busy_timeout = 5000;');
    if (file !== ':memory:') sqlite.exec('PRAGMA journal_mode = WAL;');
    sqlite.exec('PRAGMA synchronous = NORMAL;');
    const db = new Db(sqlite, file);
    db.migrate(CORE_MIGRATIONS);
    if (options.migrations) db.migrate(options.migrations);
    return db;
  }

  /** Applies the migrations not yet recorded. Returns the ids applied now. */
  migrate(migrations: readonly Migration[]): string[] {
    this.sqlite.exec(
      'CREATE TABLE IF NOT EXISTS schema_migrations (id TEXT PRIMARY KEY, applied_at TEXT NOT NULL);',
    );
    const ids = new Set<string>();
    for (const m of migrations) {
      if (ids.has(m.id)) throw new Error(`Migración duplicada: ${m.id}`);
      ids.add(m.id);
    }
    const applied = new Set(this.appliedMigrations());
    const done: string[] = [];
    for (const m of migrations) {
      if (applied.has(m.id)) continue;
      this.transaction(() => {
        this.sqlite.exec(m.sql);
        this.stmt('INSERT INTO schema_migrations (id, applied_at) VALUES (:id, :at)').run({ id: m.id, at: nowIso() });
      });
      done.push(m.id);
    }
    return done;
  }

  appliedMigrations(): string[] {
    return this.stmt('SELECT id FROM schema_migrations ORDER BY rowid')
      .all()
      .map((r) => String(r['id']));
  }

  /** Cached prepared statement. */
  stmt(sql: string): StatementSync {
    let s = this.statements.get(sql);
    if (!s) {
      s = this.sqlite.prepare(sql);
      this.statements.set(sql, s);
    }
    return s;
  }

  /** Runs `fn` in a transaction (nested calls use savepoints). Rolls back on exceptions. */
  transaction<T>(fn: () => T): T {
    const depth = this.txDepth;
    const savepoint = `sp_${depth}`;
    this.sqlite.exec(depth === 0 ? 'BEGIN IMMEDIATE' : `SAVEPOINT ${savepoint}`);
    this.txDepth++;
    try {
      const result = fn();
      this.txDepth--;
      this.sqlite.exec(depth === 0 ? 'COMMIT' : `RELEASE ${savepoint}`);
      return result;
    } catch (err) {
      this.txDepth--;
      this.sqlite.exec(depth === 0 ? 'ROLLBACK' : `ROLLBACK TO ${savepoint}; RELEASE ${savepoint}`);
      throw err;
    }
  }

  close(): void {
    this.statements.clear();
    if (this.sqlite.isOpen) this.sqlite.close();
  }

  // ── runs ──────────────────────────────────────────────────────────────────

  startRun(command: string, args: readonly string[], params?: Record<string, unknown>): number {
    const r = this.stmt(
      `INSERT INTO runs (command, args_json, params_json, status, started_at, pid)
       VALUES (:command, :args, :params, 'running', :at, :pid)`,
    ).run({
      command,
      args: JSON.stringify(args),
      params: params === undefined ? null : JSON.stringify(params),
      at: nowIso(),
      pid: process.pid,
    });
    return Number(r.lastInsertRowid);
  }

  finishRun(id: number, status: Exclude<RunStatus, 'running'>, exitCode: number, summary?: unknown): void {
    this.stmt(
      `UPDATE runs SET status = :status, exit_code = :code, finished_at = :at, summary_json = :summary WHERE id = :id`,
    ).run({ id, status, code: exitCode, at: nowIso(), summary: summary === undefined ? null : JSON.stringify(summary) });
  }

  getRun(id: number): RunRow | undefined {
    return this.stmt('SELECT * FROM runs WHERE id = :id').get({ id }) as RunRow | undefined;
  }

  // ── checkpoints ───────────────────────────────────────────────────────────

  getCheckpoint<T = unknown>(scope: string, key: string): T | undefined {
    const row = this.stmt('SELECT value_json FROM checkpoints WHERE scope = :scope AND key = :key').get({ scope, key });
    return row === undefined ? undefined : (JSON.parse(String(row['value_json'])) as T);
  }

  setCheckpoint(scope: string, key: string, value: unknown, runId: number | null = null): void {
    this.stmt(
      `INSERT INTO checkpoints (scope, key, value_json, updated_at, run_id) VALUES (:scope, :key, :value, :at, :run)
       ON CONFLICT (scope, key) DO UPDATE SET value_json = excluded.value_json, updated_at = excluded.updated_at, run_id = excluded.run_id`,
    ).run({ scope, key, value: JSON.stringify(value), at: nowIso(), run: runId });
  }

  deleteCheckpoint(scope: string, key: string): void {
    this.stmt('DELETE FROM checkpoints WHERE scope = :scope AND key = :key').run({ scope, key });
  }

  listCheckpoints(scope: string): { key: string; value: unknown; updated_at: string }[] {
    return this.stmt('SELECT key, value_json, updated_at FROM checkpoints WHERE scope = :scope ORDER BY key')
      .all({ scope })
      .map((r) => ({ key: String(r['key']), value: JSON.parse(String(r['value_json'])) as unknown, updated_at: String(r['updated_at']) }));
  }

  // ── errors ────────────────────────────────────────────────────────────────

  recordError(e: ErrorInput): void {
    this.stmt(
      `INSERT INTO errors (run_id, ts, stage, ref, message, detail_json) VALUES (:run, :ts, :stage, :ref, :message, :detail)`,
    ).run({
      run: e.runId ?? null,
      ts: nowIso(),
      stage: e.stage,
      ref: e.ref ?? null,
      message: e.message,
      detail: e.detail === undefined ? null : JSON.stringify(e.detail),
    });
  }

  listErrors(runId?: number): ErrorRow[] {
    const rows =
      runId === undefined
        ? this.stmt('SELECT * FROM errors ORDER BY id').all()
        : this.stmt('SELECT * FROM errors WHERE run_id = :run ORDER BY id').all({ run: runId });
    return rows as unknown as ErrorRow[];
  }

  // ── HTTP cache and request log ────────────────────────────────────────────

  getHttpCache(cacheKey: string): HttpCacheRow | undefined {
    return this.stmt('SELECT * FROM http_cache WHERE cache_key = :k').get({ k: cacheKey }) as HttpCacheRow | undefined;
  }

  putHttpCache(row: HttpCacheRow): void {
    this.stmt(
      `INSERT INTO http_cache (cache_key, url, range, mode, status, content_type, etag, last_modified, body_path, body_sha256, body_size, fetched_at, validated_at)
       VALUES (:cache_key, :url, :range, :mode, :status, :content_type, :etag, :last_modified, :body_path, :body_sha256, :body_size, :fetched_at, :validated_at)
       ON CONFLICT (cache_key) DO UPDATE SET
         url = excluded.url, range = excluded.range, mode = excluded.mode, status = excluded.status,
         content_type = excluded.content_type, etag = excluded.etag, last_modified = excluded.last_modified,
         body_path = excluded.body_path, body_sha256 = excluded.body_sha256, body_size = excluded.body_size,
         fetched_at = excluded.fetched_at, validated_at = excluded.validated_at`,
    ).run(toParams(row));
  }

  touchHttpCache(cacheKey: string): void {
    this.stmt('UPDATE http_cache SET validated_at = :at WHERE cache_key = :k').run({ k: cacheKey, at: nowIso() });
  }

  deleteHttpCache(cacheKey: string): void {
    this.stmt('DELETE FROM http_cache WHERE cache_key = :k').run({ k: cacheKey });
  }

  logHttpRequest(row: HttpRequestLog): void {
    this.stmt(
      `INSERT INTO http_requests (run_id, ts, method, url, range, attempt, outcome, status, bytes, duration_ms, content_type, error)
       VALUES (:run_id, :ts, :method, :url, :range, :attempt, :outcome, :status, :bytes, :duration_ms, :content_type, :error)`,
    ).run(toParams({ ...row, ts: nowIso() }));
  }

  /**
   * Real requests made to one URL over every run (cache hits excluded): how many, the first and
   * the last, how many got a 2xx and the distinct statuses seen. Explains how a failure was retried.
   */
  httpHistory(url: string): { requests: number; first: string | null; last: string | null; ok: number; waf: number; statuses: number[] } {
    // A WAF rejection comes with HTTP 200 but is logged as an error: it is neither "ok" nor a server status.
    const row = this.stmt(
      `SELECT COUNT(*) AS n, MIN(ts) AS first, MAX(ts) AS last,
              SUM(CASE WHEN outcome <> 'error' AND status BETWEEN 200 AND 299 THEN 1 ELSE 0 END) AS ok,
              SUM(CASE WHEN error LIKE 'waf:%' THEN 1 ELSE 0 END) AS waf
         FROM http_requests WHERE url = :url AND outcome <> 'cache_hit'`,
    ).get({ url });
    const statuses = this.stmt(
      `SELECT DISTINCT status FROM http_requests
        WHERE url = :url AND outcome <> 'cache_hit' AND status IS NOT NULL AND (error IS NULL OR error NOT LIKE 'waf:%') ORDER BY status`,
    )
      .all({ url })
      .map((r) => Number(r['status']));
    return {
      requests: Number(row?.['n'] ?? 0),
      first: row?.['first'] != null ? String(row['first']) : null,
      last: row?.['last'] != null ? String(row['last']) : null,
      ok: Number(row?.['ok'] ?? 0),
      waf: Number(row?.['waf'] ?? 0),
      statuses,
    };
  }

  /** Request counts by outcome (optionally for one run). */
  httpStats(runId?: number): Record<string, number> {
    const rows =
      runId === undefined
        ? this.stmt('SELECT outcome, COUNT(*) AS n FROM http_requests GROUP BY outcome').all()
        : this.stmt('SELECT outcome, COUNT(*) AS n FROM http_requests WHERE run_id = :run GROUP BY outcome').all({ run: runId });
    const out: Record<string, number> = {};
    for (const r of rows) out[String(r['outcome'])] = Number(r['n']);
    return out;
  }

  // ── feed pages and entries ────────────────────────────────────────────────

  upsertFeedPage(row: FeedPageRow): void {
    this.stmt(
      `INSERT INTO feed_pages (url, feed, page_updated, next_url, entry_count, min_entry_updated, max_entry_updated, raw_path, sha256, is_head, status, fetched_at, parsed_at, run_id)
       VALUES (:url, :feed, :page_updated, :next_url, :entry_count, :min_entry_updated, :max_entry_updated, :raw_path, :sha256, :is_head, :status, :fetched_at, :parsed_at, :run_id)
       ON CONFLICT (url) DO UPDATE SET
         feed = excluded.feed, page_updated = excluded.page_updated, next_url = excluded.next_url,
         entry_count = excluded.entry_count, min_entry_updated = excluded.min_entry_updated,
         max_entry_updated = excluded.max_entry_updated, raw_path = excluded.raw_path, sha256 = excluded.sha256,
         is_head = excluded.is_head, status = excluded.status, fetched_at = excluded.fetched_at,
         parsed_at = excluded.parsed_at, run_id = excluded.run_id`,
    ).run(toParams(row));
  }

  getFeedPage(url: string): FeedPageRow | undefined {
    const r = this.stmt('SELECT * FROM feed_pages WHERE url = :url').get({ url });
    return r === undefined ? undefined : ({ ...r, is_head: Number(r['is_head']) === 1 } as unknown as FeedPageRow);
  }

  listFeedPages(feed: string): FeedPageRow[] {
    return this.stmt('SELECT * FROM feed_pages WHERE feed = :feed ORDER BY page_updated DESC')
      .all({ feed })
      .map((r) => ({ ...r, is_head: Number(r['is_head']) === 1 }) as unknown as FeedPageRow);
  }

  upsertEntry(row: EntryRow): void {
    this.stmt(
      `INSERT INTO entries (feed, entry_id, updated, page_url, folder_id, status_code, deleted, title, entry_sha256, data_json, run_id)
       VALUES (:feed, :entry_id, :updated, :page_url, :folder_id, :status_code, :deleted, :title, :entry_sha256, :data_json, :run_id)
       ON CONFLICT (feed, entry_id, updated) DO UPDATE SET
         page_url = excluded.page_url, folder_id = excluded.folder_id, status_code = excluded.status_code,
         deleted = excluded.deleted, title = excluded.title, entry_sha256 = excluded.entry_sha256,
         data_json = excluded.data_json, run_id = excluded.run_id`,
    ).run(toParams(row));
  }

  countEntries(feed?: string): number {
    const r =
      feed === undefined
        ? this.stmt('SELECT COUNT(*) AS n FROM entries').get()
        : this.stmt('SELECT COUNT(*) AS n FROM entries WHERE feed = :feed').get({ feed });
    return Number(r?.['n'] ?? 0);
  }
}
