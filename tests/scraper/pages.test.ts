/**
 * Page access: rel="next" chain walking, stop condition, loop detection and the monthly ZIP
 * page store (with a STORED zip built in the test; no network).
 */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { crc32 } from 'node:zlib';
import { pageFileName } from '../../scraper/sources/feeds.ts';
import { monthsBetween, walkChain, ZipPageStore, type PageFetcher, type PageSourceInfo } from '../../scraper/sources/pages.ts';

const BASE = 'https://contrataciondelestado.es/sindicacion/sindicacion_643/';

function atomPage(next: string | null, updates: string[]): string {
  const entries = updates
    .map((u, i) => `<entry><id>https://contrataciondelestado.es/sindicacion/licitacionesPerfilContratante/${1000 + i}</id><updated>${u}</updated></entry>`)
    .join('');
  return `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom">${next ? `<link rel="next" href="${next}"/>` : ''}<updated>${updates[0] ?? ''}</updated>${entries}</feed>`;
}

/** Fake fetcher over an in-memory set of pages (same interface as PageFetcher.fetch). */
function fakeFetcher(pages: Record<string, string>): { fetcher: PageFetcher; calls: string[] } {
  const calls: string[] = [];
  const fetcher = {
    async fetch(url: string, isHead: boolean): Promise<{ source: PageSourceInfo; xml: string }> {
      calls.push(url);
      const xml = pages[url];
      if (xml === undefined) throw new Error(`404 ${url}`);
      const source: PageSourceInfo = {
        url,
        name: pageFileName(url),
        origin: 'http',
        is_head: isHead,
        sha256: '0'.repeat(64),
        bytes: xml.length,
        raw_path: 'x',
        zip_url: null,
        zip_member: null,
        fetched_at: '2026-11-29T00:00:00Z',
        from_cache: false,
      };
      return { source, xml };
    },
  } as unknown as PageFetcher;
  return { fetcher, calls };
}

describe('pages · cadena rel="next"', () => {
  const head = `${BASE}feed.atom`;
  const p2 = `${BASE}feed_20261126_030048.atom`;
  const p3 = `feed_20261125_030048.atom`; // relative, as inside a ZIP
  const pages = {
    [head]: atomPage(p2, ['2026-11-28T10:00:00+01:00', '2026-11-27T10:00:00+01:00']),
    [p2]: atomPage(p3, ['2026-11-26T10:00:00+01:00', '2026-11-24T08:00:00+01:00']),
    [`${BASE}${p3}`]: atomPage(`${BASE}feed_20261123.atom`, ['2026-11-24T05:00:00+01:00', '2026-11-23T22:00:00+01:00']),
  };

  it('sigue next (absoluto o relativo) y para tras la primera página con entradas anteriores al corte', async () => {
    const { fetcher, calls } = fakeFetcher(pages);
    const seen: string[] = [];
    for await (const p of walkChain(fetcher, head, { stopBefore: new Date('2026-11-24T00:00:00+01:00'), maxPages: 10 }, '643')) {
      seen.push(p.source.url);
    }
    assert.deepEqual(seen, [head, p2, `${BASE}${p3}`]);
    assert.equal(calls.length, 3, 'no pide la página siguiente a la de corte');
  });

  it('detecta bucles y el máximo de páginas', async () => {
    const loop = { [head]: atomPage(head, ['2026-11-28T10:00:00+01:00']) };
    const { fetcher } = fakeFetcher(loop);
    await assert.rejects(async () => {
      for await (const _ of walkChain(fetcher, head, { stopBefore: new Date('2026-11-24T00:00:00+01:00'), maxPages: 10 }, '643')) void _;
    }, /Bucle/);
    const { fetcher: f2 } = fakeFetcher(pages);
    await assert.rejects(async () => {
      for await (const _ of walkChain(f2, head, { stopBefore: new Date('2026-01-01T00:00:00+01:00'), maxPages: 2 }, '643')) void _;
    }, /máximo de 2 páginas/);
  });

  it('meses entre dos fechas (ZIP mensuales necesarios)', () => {
    assert.deepEqual(monthsBetween('2026-11-24', '2026-11-29'), ['202611']);
    assert.deepEqual(monthsBetween('2026-11-30', '2027-01-02'), ['202611', '202612', '202701']);
  });
});

/** Minimal STORED (uncompressed) ZIP writer for the test. */
function storedZip(files: Record<string, string>): Buffer {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content, 'utf8');
    const nameBuf = Buffer.from(name, 'utf8');
    const crc = crc32(data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6); // UTF-8 names
    local.writeUInt16LE(0, 8);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(data.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    locals.push(local, nameBuf, data);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(data.length, 20);
    central.writeUInt32LE(data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt32LE(offset, 42);
    centrals.push(central, nameBuf);
    offset += 30 + nameBuf.length + data.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(Object.keys(files).length, 8);
  end.writeUInt16LE(Object.keys(files).length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}

describe('pages · ZIP mensual como almacén de páginas', () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'impulsax-zip-'));
  after(() => rmSync(dir, { recursive: true, force: true }));

  it('indexa solo los .atom planos y los lee', async () => {
    const file = path.join(dir, 'm.zip');
    const page = atomPage(null, ['2026-11-24T10:00:00+01:00']);
    writeFileSync(file, storedZip({ 'feed_20261125_030048.atom': page, 'otro.txt': 'x', 'sub/feed.atom': page }));
    const store = await ZipPageStore.open(file, { url: 'https://example.org/m.zip', path: 'm.zip', sha256: '0'.repeat(64), bytes: 1, fromCache: true });
    try {
      assert.deepEqual(store.memberNames(), ['feed_20261125_030048.atom']);
      assert.equal(store.has('sub/feed.atom'), false);
      assert.equal((await store.read('feed_20261125_030048.atom')).toString('utf8'), page);
      await assert.rejects(() => store.read('no.atom'), /no contiene/);
    } finally {
      store.close();
    }
  });
});
