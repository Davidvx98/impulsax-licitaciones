import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { CORE_MIGRATIONS, Db } from '../../scraper/lib/db.ts';

const tmp = mkdtempSync(path.join(tmpdir(), 'impulsax-db-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('db · migraciones', () => {
  it('crea las tablas del núcleo y no repite migraciones', () => {
    const file = path.join(tmp, 'a.sqlite');
    const db = Db.open(file);
    const tables = db.sqlite
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((r) => String(r['name']));
    for (const t of ['runs', 'http_cache', 'http_requests', 'checkpoints', 'errors', 'feed_pages', 'entries', 'schema_migrations']) {
      assert.ok(tables.includes(t), `falta la tabla ${t}`);
    }
    assert.deepEqual(db.appliedMigrations(), CORE_MIGRATIONS.map((m) => m.id));
    assert.deepEqual(db.migrate(CORE_MIGRATIONS), []);
    db.close();
    const again = Db.open(file);
    assert.deepEqual(again.appliedMigrations(), CORE_MIGRATIONS.map((m) => m.id));
    again.close();
  });

  it('admite migraciones de otros módulos', () => {
    const db = Db.open(':memory:', { migrations: [{ id: 'test-001', sql: 'CREATE TABLE extra (x INTEGER);' }] });
    assert.ok(db.appliedMigrations().includes('test-001'));
    assert.throws(() => db.migrate([{ id: 'dup', sql: '' }, { id: 'dup', sql: '' }]), /duplicada/);
    db.close();
  });
});

describe('db · operaciones', () => {
  it('runs, checkpoints y errores', () => {
    const db = Db.open(':memory:');
    const run = db.startRun('scrape', ['--date=2026-11-24'], { date: '2026-11-24' });
    assert.equal(db.getRun(run)?.status, 'running');
    db.setCheckpoint('feed:643', 'last_page', { url: 'https://example.org/p2', n: 2 }, run);
    assert.deepEqual(db.getCheckpoint('feed:643', 'last_page'), { url: 'https://example.org/p2', n: 2 });
    db.setCheckpoint('feed:643', 'last_page', { n: 3 }, run);
    assert.deepEqual(db.getCheckpoint('feed:643', 'last_page'), { n: 3 });
    assert.equal(db.listCheckpoints('feed:643').length, 1);
    assert.equal(db.getCheckpoint('feed:643', 'otra'), undefined);
    db.recordError({ runId: run, stage: 'parse', ref: 'entry-1', message: 'XML inválido', detail: { line: 3 } });
    assert.equal(db.listErrors(run).length, 1);
    db.finishRun(run, 'ok', 0, { pages: 3 });
    const row = db.getRun(run);
    assert.equal(row?.status, 'ok');
    assert.equal(row?.exit_code, 0);
    db.close();
  });

  it('feed_pages y entries (upsert idempotente)', () => {
    const db = Db.open(':memory:');
    const page = {
      url: 'https://example.org/feed_20261124.atom',
      feed: '643',
      page_updated: '2026-11-24T10:00:00+01:00',
      next_url: null,
      entry_count: 81,
      min_entry_updated: null,
      max_entry_updated: null,
      raw_path: 'data/raw/placsp/643/x.atom',
      sha256: 'a'.repeat(64),
      is_head: false,
      status: 'parsed' as const,
      fetched_at: new Date().toISOString(),
      parsed_at: null,
      run_id: null,
    };
    db.upsertFeedPage(page);
    db.upsertFeedPage({ ...page, entry_count: 80 });
    const got = db.getFeedPage(page.url);
    assert.equal(got?.entry_count, 80);
    assert.equal(got?.is_head, false);
    assert.equal(db.listFeedPages('643').length, 1);
    const entry = {
      feed: '643',
      entry_id: 'https://example.org/entry/1',
      updated: '2026-11-24T10:00:00+01:00',
      page_url: page.url,
      folder_id: 'EXP-1',
      status_code: 'PUB',
      deleted: false,
      title: 'x',
      entry_sha256: null,
      data_json: null,
      run_id: null,
    };
    db.upsertEntry(entry);
    db.upsertEntry({ ...entry, status_code: 'EV' });
    db.upsertEntry({ ...entry, updated: '2026-11-25T10:00:00+01:00' });
    assert.equal(db.countEntries('643'), 2);
    db.close();
  });

  it('transacciones: rollback ante errores, también anidadas', () => {
    const db = Db.open(':memory:');
    assert.throws(() =>
      db.transaction(() => {
        db.setCheckpoint('s', 'a', 1);
        throw new Error('boom');
      }),
    );
    assert.equal(db.getCheckpoint('s', 'a'), undefined);
    db.transaction(() => {
      db.setCheckpoint('s', 'b', 1);
      assert.throws(() =>
        db.transaction(() => {
          db.setCheckpoint('s', 'c', 1);
          throw new Error('inner');
        }),
      );
    });
    assert.equal(db.getCheckpoint('s', 'b'), 1);
    assert.equal(db.getCheckpoint('s', 'c'), undefined);
    db.close();
  });
});
