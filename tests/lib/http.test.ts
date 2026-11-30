/**
 * HttpClient against a real local HTTP server (127.0.0.1, random port): retries, cache modes,
 * conditional requests, ranges, validation, WAF detection, per-host limit and SQLite logging.
 */
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, describe, it } from 'node:test';
import { USER_AGENT } from '../../scraper/config.ts';
import { Db } from '../../scraper/lib/db.ts';
import { HostLimiter, HttpClient, HttpError, EXPECT, backoffDelay, cacheKeyFor, checkMagic, parseRetryAfter } from '../../scraper/lib/http.ts';

const tmp = mkdtempSync(path.join(tmpdir(), 'impulsax-http-'));
const hits = new Map<string, number>();
const userAgents: string[] = [];
let inFlight = 0;
let maxInFlight = 0;
let base = '';

const XML = '<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>t</title></feed>';
const BIG = Buffer.alloc(300_000, 7);
BIG.write('PK\u0003\u0004', 0, 'latin1');

function handler(req: IncomingMessage, res: ServerResponse): void {
  const url = req.url ?? '/';
  hits.set(url, (hits.get(url) ?? 0) + 1);
  userAgents.push(String(req.headers['user-agent']));
  const n = hits.get(url) ?? 0;
  switch (url) {
    case '/feed.atom': {
      if (req.headers['if-none-match'] === '"v1"') {
        res.writeHead(304, { ETag: '"v1"' }).end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/atom+xml', ETag: '"v1"', 'Last-Modified': 'Sat, 28 Nov 2026 19:02:46 GMT' }).end(XML);
      return;
    }
    case '/flaky.xml':
      if (n <= 2) res.writeHead(503).end('busy');
      else res.writeHead(200, { 'Content-Type': 'text/xml; charset=utf-8' }).end(XML);
      return;
    case '/retry-after.xml':
      if (n === 1) res.writeHead(429, { 'Retry-After': '0' }).end();
      else res.writeHead(200, { 'Content-Type': 'application/xml' }).end(XML);
      return;
    case '/missing':
      res.writeHead(404).end('no');
      return;
    case '/npe':
      // Same answer as the platform for a link to a document it no longer has (P-005).
      res.writeHead(500, { 'Content-Type': 'text/html;charset=ISO-8859-1' }).end('Error 500: java.lang.NullPointerException\n');
      return;
    case '/binary-500':
      res.writeHead(500, { 'Content-Type': 'application/octet-stream' }).end(Buffer.from([1, 2, 3]));
      return;
    case '/doc.pdf':
      res.writeHead(200, { 'Content-Type': 'application/pdf' }).end('%PDF-1.7\n%âãÏÓ\n1 0 obj\n');
      return;
    case '/fake.pdf':
      res.writeHead(200, { 'Content-Type': 'application/pdf' }).end('<html>no es un pdf</html>');
      return;
    case '/wrong-type.xml':
      res.writeHead(200, { 'Content-Type': 'image/png' }).end(XML);
      return;
    case '/waf':
      res.writeHead(200, { 'Content-Type': 'text/html' }).end('<html><head><title>Request Rejected</title></head><body>Request Rejected</body></html>');
      return;
    case '/ignore-range':
      res.writeHead(200, { 'Content-Type': 'application/octet-stream' }).end(Buffer.alloc(5000, 65));
      return;
    case '/honor-range': {
      const m = /bytes=(\d+)-(\d*)/.exec(String(req.headers['range'] ?? ''));
      const body = Buffer.from('0123456789abcdefghij');
      if (!m) {
        res.writeHead(200, { 'Content-Type': 'text/plain' }).end(body);
        return;
      }
      const start = Number(m[1]);
      const end = m[2] ? Number(m[2]) : body.length - 1;
      res.writeHead(206, { 'Content-Type': 'text/plain', 'Content-Range': `bytes ${start}-${end}/${body.length}` }).end(body.subarray(start, end + 1));
      return;
    }
    case '/big.zip':
      res.writeHead(200, { 'Content-Type': 'application/zip', 'Content-Length': String(BIG.length) });
      res.end(BIG);
      return;
    default:
      if (url.startsWith('/slow/')) {
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        setTimeout(() => {
          inFlight--;
          res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
        }, 60);
        return;
      }
      res.writeHead(500).end();
  }
}

const server = createServer(handler);
let db: Db;

function client(extra: Partial<ConstructorParameters<typeof HttpClient>[0]> = {}): HttpClient {
  return new HttpClient({
    db,
    cacheDir: path.join(tmp, 'cache'),
    limits: { retries: 3, backoffBaseMs: 1, backoffMaxMs: 5, minDelayPerHostMs: 0, timeoutMs: 5000 },
    limiter: new HostLimiter(3, 0),
    runId: 42,
    ...extra,
  });
}

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  db = Db.open(path.join(tmp, 'test.sqlite'));
});

after(async () => {
  db.close();
  await new Promise<void>((resolve) => server.close(() => resolve()));
  rmSync(tmp, { recursive: true, force: true });
});

describe('http · utilidades', () => {
  it('firmas de archivo', () => {
    assert.equal(checkMagic(Buffer.from('%PDF-1.4'), 'pdf'), true);
    assert.equal(checkMagic(Buffer.from('basura%PDF-1.4'), 'pdf'), true);
    assert.equal(checkMagic(Buffer.from('<html>'), 'pdf'), false);
    assert.equal(checkMagic(Buffer.from([0x50, 0x4b, 0x03, 0x04]), 'zip'), true);
    assert.equal(checkMagic(Buffer.from('﻿  <?xml version="1.0"?>'), 'xml'), true);
    assert.equal(checkMagic(Buffer.from('{"a":1}'), 'xml'), false);
  });

  it('Retry-After, backoff y clave de caché', () => {
    assert.equal(parseRetryAfter('3'), 3000);
    assert.equal(parseRetryAfter(null), null);
    assert.equal(parseRetryAfter('Sun, 29 Nov 2026 12:00:10 GMT', Date.parse('Sun, 29 Nov 2026 12:00:00 GMT')), 10_000);
    const limits = { backoffBaseMs: 1000, backoffMaxMs: 30_000 };
    assert.equal(backoffDelay(0, limits, () => 0), 500);
    assert.equal(backoffDelay(3, limits, () => 1), 8000);
    assert.equal(backoffDelay(10, limits, () => 1), 30_000);
    const key = cacheKeyFor('https://example.org/a');
    assert.equal(key, createHash('sha256').update('https://example.org/a').digest('hex'));
    assert.notEqual(cacheKeyFor('https://example.org/a', { start: 0, end: 10 }), key);
  });
});

describe('http · peticiones', () => {
  it('envía siempre el User-Agent de config.ts, aunque se intente sobrescribir', async () => {
    userAgents.length = 0;
    await client().get(`${base}/doc.pdf`, { cache: 'no-store', headers: { 'user-agent': 'curl/8' } });
    assert.deepEqual(userAgents, [USER_AGENT]);
  });

  it('revalidate: primera descarga, después 304 sirve la copia en disco', async () => {
    const c = client();
    const first = await c.get(`${base}/feed.atom`, { cache: 'revalidate', expect: EXPECT.atom });
    assert.equal(first.fromCache, false);
    assert.equal(first.body.toString(), XML);
    assert.ok(first.cachePath && readFileSync(first.cachePath).equals(first.body));
    const second = await c.get(`${base}/feed.atom`, { cache: 'revalidate', expect: EXPECT.atom });
    assert.equal(second.fromCache, true);
    assert.equal(second.revalidated, true);
    assert.equal(second.body.toString(), XML);
    assert.equal(second.sha256, first.sha256);
    assert.equal(hits.get('/feed.atom'), 2);
    const third = await c.get(`${base}/feed.atom`, { cache: 'revalidate', maxAgeMs: 60_000 });
    assert.equal(third.fromCache, true);
    assert.equal(hits.get('/feed.atom'), 2, 'maxAgeMs evita la petición');
  });

  it('offline: sirve la copia en caché aunque sea antigua y, sin copia, falla sin pedir nada', async () => {
    const c = client();
    await c.get(`${base}/feed.atom`, { cache: 'revalidate', expect: EXPECT.atom });
    const before = hits.get('/feed.atom');
    // maxAgeMs: 0 would force a request; offline wins and serves the cached copy.
    const r = await c.get(`${base}/feed.atom`, { cache: 'revalidate', maxAgeMs: 0, offline: true, expect: EXPECT.atom });
    assert.equal(r.fromCache, true);
    assert.equal(r.body.toString(), XML);
    assert.equal(hits.get('/feed.atom'), before, 'offline no hace ninguna petición');
    await assert.rejects(
      c.get(`${base}/never-fetched.xml`, { offline: true }),
      (e: unknown) => e instanceof HttpError && e.kind === 'offline' && !e.retryable,
    );
    assert.equal(hits.get('/never-fetched.xml'), undefined);
  });

  it('immutable: la segunda vez no hay petición de red', async () => {
    const c = client();
    await c.get(`${base}/doc.pdf`, { cache: 'immutable', expect: EXPECT.pdf });
    const before = hits.get('/doc.pdf');
    const again = await c.get(`${base}/doc.pdf`, { cache: 'immutable', expect: EXPECT.pdf });
    assert.equal(again.fromCache, true);
    assert.equal(again.attempts, 0);
    assert.equal(hits.get('/doc.pdf'), before);
  });

  it('reintenta 503 con espera y acaba bien', async () => {
    const c = client();
    const r = await c.get(`${base}/flaky.xml`, { cache: 'no-store', expect: EXPECT.xml });
    assert.equal(r.status, 200);
    assert.equal(r.attempts, 3);
    assert.equal(c.stats.retries, 2);
  });

  it('respeta Retry-After en 429', async () => {
    const r = await client().get(`${base}/retry-after.xml`, { cache: 'no-store' });
    assert.equal(r.attempts, 2);
  });

  it('404 no se reintenta y queda registrado como error', async () => {
    await assert.rejects(client().get(`${base}/missing`, { cache: 'no-store' }), (err: unknown) => {
      assert.ok(err instanceof HttpError);
      assert.equal(err.kind, 'status');
      assert.equal(err.status, 404);
      assert.equal(err.attempts, 1);
      return true;
    });
    assert.equal(hits.get('/missing'), 1);
    assert.ok(db.listErrors(42).some((e) => e.ref === `${base}/missing`));
  });

  it('guarda el texto de la página de error del servidor (solo texto, sin binarios)', async () => {
    await assert.rejects(client().get(`${base}/npe`, { cache: 'no-store', retries: 0 }), (err: unknown) => {
      assert.ok(err instanceof HttpError);
      assert.equal(err.status, 500);
      assert.equal(err.serverMessage, 'Error 500: java.lang.NullPointerException');
      return true;
    });
    await assert.rejects(client().get(`${base}/binary-500`, { cache: 'no-store', retries: 0 }), (err: unknown) => err instanceof HttpError && err.serverMessage === null);
  });

  it('valida content-type y firma (sin reintentar)', async () => {
    await assert.rejects(client().get(`${base}/fake.pdf`, { cache: 'no-store', expect: EXPECT.pdf }), /no parece PDF/);
    await assert.rejects(client().get(`${base}/wrong-type.xml`, { cache: 'no-store', expect: EXPECT.xml }), /Content-Type inesperado/);
    assert.equal(hits.get('/fake.pdf'), 1);
  });

  it('detecta el rechazo del WAF y lo reintenta', async () => {
    await assert.rejects(client().get(`${base}/waf`, { cache: 'no-store', retries: 2 }), (err: unknown) => {
      assert.ok(err instanceof HttpError);
      assert.equal(err.kind, 'waf');
      assert.equal(err.attempts, 3);
      return true;
    });
  });

  it('Range respetado (206) e ignorado (200 → se corta en la longitud pedida)', async () => {
    const c = client();
    const ok = await c.get(`${base}/honor-range`, { cache: 'no-store', range: { start: 5, end: 9 } });
    assert.equal(ok.status, 206);
    assert.equal(ok.body.toString(), '56789');
    assert.equal(ok.rangeHonored, true);
    const ignored = await c.get(`${base}/ignore-range`, { cache: 'no-store', range: { start: 0, end: 99 } });
    assert.equal(ignored.status, 200);
    assert.equal(ignored.bytes, 100);
    assert.equal(ignored.rangeHonored, false);
    await assert.rejects(c.get(`${base}/ignore-range`, { cache: 'no-store', range: { start: 10, end: 20 } }), /ignoró el rango/);
  });

  it('download: streaming a archivo, sha256 y reutilización sin red', async () => {
    const c = client();
    const dest = path.join(tmp, 'docs', 'big.zip');
    const r = await c.download(`${base}/big.zip`, dest, { expect: EXPECT.zip });
    assert.equal(r.bytes, BIG.length);
    assert.equal(r.sha256, createHash('sha256').update(BIG).digest('hex'));
    assert.ok(readFileSync(dest).equals(BIG));
    const hitsBefore = hits.get('/big.zip');
    const copy = path.join(tmp, 'docs', 'copia.zip');
    const again = await c.download(`${base}/big.zip`, copy, { expect: EXPECT.zip });
    assert.equal(again.fromCache, true);
    assert.equal(hits.get('/big.zip'), hitsBefore);
    assert.ok(readFileSync(copy).equals(BIG));
  });

  it('limita la concurrencia por host', async () => {
    const c = new HttpClient({ db, cacheDir: path.join(tmp, 'cache'), limiter: new HostLimiter(2, 0), limits: { retries: 0 } });
    maxInFlight = 0;
    await Promise.all(Array.from({ length: 6 }, (_, i) => c.get(`${base}/slow/${i}`, { cache: 'no-store' })));
    assert.ok(maxInFlight <= 2, `máximo simultáneo ${maxInFlight}`);
    assert.ok(maxInFlight >= 1);
  });

  it('respeta el retardo mínimo entre peticiones al mismo host', async () => {
    const limiter = new HostLimiter(3, 50);
    const starts: number[] = [];
    await Promise.all(
      Array.from({ length: 3 }, async () => {
        const release = await limiter.acquire('h');
        starts.push(Date.now());
        release();
      }),
    );
    starts.sort((a, b) => a - b);
    assert.ok((starts[2] as number) - (starts[0] as number) >= 95, `separación ${starts.join(',')}`);
  });

  it('registra cada petición en SQLite', () => {
    const stats = db.httpStats(42);
    assert.ok((stats['network'] ?? 0) > 0);
    assert.ok((stats['cache_hit'] ?? 0) > 0);
    assert.ok((stats['revalidated'] ?? 0) > 0);
    assert.ok((stats['error'] ?? 0) > 0);
  });
});
