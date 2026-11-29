/**
 * Access to PLACSP feed pages (SOURCES.md §3, §8, §12.1).
 *
 * The chain is always walked the same way: start at the LIVE page over HTTP and follow
 * rel="next" (older pages) until a page's oldest entry is earlier than the stop instant.
 * Monthly ZIPs act as a PAGE STORE: when a page of the chain is inside a downloaded ZIP
 * (same file name, SOURCES.md §3.3), it is read from the ZIP instead of being requested.
 * Pages are never guessed: archived names are unpredictable and only come from rel="next".
 *
 * Originals are kept unmodified: ZIPs under data/raw/placsp/<feed>/zip/, pages fetched over
 * HTTP under data/raw/placsp/<feed>/pages/<sha12>_<name> (content-addressed, immutable).
 */
import { existsSync } from 'node:fs';
import path from 'node:path';
import type { Readable } from 'node:stream';
import yauzl from 'yauzl';
import { PATHS, toRepoRelative } from '../config.ts';
import { sha256, writeFileAtomic } from '../lib/fs.ts';
import { EXPECT, type HttpClient } from '../lib/http.ts';
import type { Logger } from '../lib/log.ts';
import { parseFeedPage } from '../parsers/codice.ts';
import type { ParsedPage } from '../types.ts';
import { pageFileName, zipUrlFor, type FeedDefinition } from './feeds.ts';

/** Largest uncompressed page accepted from a ZIP (live pages are ≈18 MB). */
const MAX_PAGE_BYTES = 128 * 1024 * 1024;
const SAFE_MEMBER_RE = /^[\w.-]+\.atom$/;

export interface ZipInfo {
  url: string;
  /** Repository-relative path of the original ZIP. */
  path: string;
  sha256: string;
  bytes: number;
  members: number;
  fromCache: boolean;
}

/** Read-only index of the .atom members of a monthly ZIP. */
export class ZipPageStore {
  private constructor(
    readonly info: ZipInfo,
    private readonly zip: yauzl.ZipFile,
    private readonly members: ReadonlyMap<string, yauzl.Entry>,
  ) {}

  static async open(file: string, info: Omit<ZipInfo, 'members'>): Promise<ZipPageStore> {
    const zip = await yauzl.openPromise(file, { lazyEntries: true, autoClose: false, validateEntrySizes: true, strictFileNames: true });
    const members = new Map<string, yauzl.Entry>();
    for await (const entry of zip.eachEntry()) {
      // Only flat .atom names are indexed; anything else in the archive is ignored.
      if (SAFE_MEMBER_RE.test(entry.fileName)) members.set(entry.fileName, entry);
    }
    return new ZipPageStore({ ...info, members: members.size }, zip, members);
  }

  has(name: string): boolean {
    return this.members.has(name);
  }

  memberNames(): string[] {
    return [...this.members.keys()];
  }

  async read(name: string): Promise<Buffer> {
    const entry = this.members.get(name);
    if (!entry) throw new Error(`El ZIP ${this.info.path} no contiene ${name}`);
    if (entry.uncompressedSize > MAX_PAGE_BYTES) throw new Error(`${name} supera el tamaño máximo admitido (${entry.uncompressedSize} B)`);
    const stream: Readable = await this.zip.openReadStreamPromise(entry);
    const chunks: Buffer[] = [];
    for await (const chunk of stream) chunks.push(chunk as Buffer);
    return Buffer.concat(chunks);
  }

  close(): void {
    this.zip.close();
  }
}

export interface PageSourceInfo {
  /** Official URL of the page (also for pages read from a ZIP: same file name). */
  url: string;
  name: string;
  origin: 'http' | 'zip';
  is_head: boolean;
  sha256: string;
  bytes: number;
  /** Original kept on disk (repository-relative): the page copy or the ZIP that contains it. */
  raw_path: string;
  zip_url: string | null;
  zip_member: string | null;
  fetched_at: string;
  from_cache: boolean;
}

export interface WalkedPage {
  source: PageSourceInfo;
  parsed: ParsedPage;
  min_updated: string | null;
  max_updated: string | null;
}

/** Year-month strings (YYYYMM) from the month of `fromDate` to the month of `toDate`, inclusive. */
export function monthsBetween(fromDate: string, toDate: string): string[] {
  const out: string[] = [];
  let y = Number(fromDate.slice(0, 4));
  let m = Number(fromDate.slice(5, 7));
  const ey = Number(toDate.slice(0, 4));
  const em = Number(toDate.slice(5, 7));
  while (y < ey || (y === ey && m <= em)) {
    out.push(`${y}${String(m).padStart(2, '0')}`);
    m++;
    if (m > 12) {
      m = 1;
      y++;
    }
  }
  return out;
}

export interface PageFetcherOptions {
  feed: FeedDefinition;
  http: HttpClient;
  log: Logger;
  zips?: ZipPageStore[];
  /** Live page: serve the cached copy without a request if validated less than this ago. */
  headMaxAgeMs?: number;
  /** --offline: every page (head included) comes from the local cache; nothing is requested. */
  offline?: boolean;
}

/** Resolves a page URL to its bytes: ZIP store first (archived pages), HTTP otherwise. */
export class PageFetcher {
  private readonly zips: ZipPageStore[];
  constructor(private readonly opts: PageFetcherOptions) {
    this.zips = opts.zips ?? [];
  }

  async fetch(url: string, isHead: boolean): Promise<{ source: PageSourceInfo; xml: string }> {
    const name = pageFileName(url);
    if (!isHead) {
      const store = this.zips.find((z) => z.has(name));
      if (store) {
        const body = await store.read(name);
        assertXml(body, `${store.info.path}!${name}`);
        return {
          source: {
            url,
            name,
            origin: 'zip',
            is_head: false,
            sha256: sha256(body),
            bytes: body.length,
            raw_path: store.info.path,
            zip_url: store.info.url,
            zip_member: name,
            fetched_at: new Date().toISOString(),
            from_cache: true,
          },
          xml: body.toString('utf8'),
        };
      }
    }
    const res = await this.opts.http.get(url, {
      cache: isHead ? 'revalidate' : 'immutable',
      ...(isHead ? { maxAgeMs: this.opts.headMaxAgeMs ?? 15 * 60_000 } : {}),
      ...(this.opts.offline === true ? { offline: true } : {}),
      expect: EXPECT.atom,
      timeoutMs: 300_000,
    });
    assertXml(res.body, url);
    const rawFile = path.join(PATHS.rawPlacsp, this.opts.feed.id, 'pages', `${res.sha256.slice(0, 12)}_${name}`);
    if (!existsSync(rawFile)) await writeFileAtomic(rawFile, res.body);
    return {
      source: {
        url,
        name,
        origin: 'http',
        is_head: isHead,
        sha256: res.sha256,
        bytes: res.bytes,
        raw_path: toRepoRelative(rawFile),
        zip_url: null,
        zip_member: null,
        fetched_at: res.fetchedAt,
        from_cache: res.fromCache,
      },
      xml: res.body.toString('utf8'),
    };
  }
}

function assertXml(body: Buffer, where: string): void {
  const head = body.subarray(0, 512).toString('utf8').replace(/^﻿/, '').trimStart();
  if (!head.startsWith('<?xml') && !head.startsWith('<feed')) {
    throw new Error(`${where}: el contenido no es XML (¿respuesta de error del servidor?)`);
  }
}

function updatedRange(parsed: ParsedPage): { min: string | null; max: string | null; minMs: number | null } {
  let min: string | null = null;
  let max: string | null = null;
  let minMs: number | null = null;
  let maxMs: number | null = null;
  for (const e of parsed.entries) {
    const ms = Date.parse(e.updated);
    if (!Number.isFinite(ms)) continue;
    if (minMs === null || ms < minMs) {
      minMs = ms;
      min = e.updated;
    }
    if (maxMs === null || ms > maxMs) {
      maxMs = ms;
      max = e.updated;
    }
  }
  return { min, max, minMs };
}

export interface WalkOptions {
  /** Stop after the first page whose oldest entry is earlier than this instant. */
  stopBefore: Date;
  maxPages: number;
}

/**
 * Walks the rel="next" chain from the live page. Yields every page (parsed). Throws on a
 * loop, on exceeding maxPages, or when a page cannot be obtained (the caller records the
 * feed as partial: coverage is never declared complete after a failure).
 */
export async function* walkChain(fetcher: PageFetcher, headUrl: string, opts: WalkOptions, feedId: FeedDefinition['id']): AsyncGenerator<WalkedPage> {
  const seen = new Set<string>();
  let url: string | null = headUrl;
  let isHead = true;
  let count = 0;
  while (url !== null) {
    if (seen.has(url)) throw new Error(`Bucle en la cadena rel="next": ${url}`);
    seen.add(url);
    if (count >= opts.maxPages) throw new Error(`Se alcanzó el máximo de ${opts.maxPages} páginas sin llegar a la fecha de corte`);
    const { source, xml } = await fetcher.fetch(url, isHead);
    const parsed = parseFeedPage(xml, feedId);
    const range = updatedRange(parsed);
    count++;
    yield { source, parsed, min_updated: range.min, max_updated: range.max };
    if (range.minMs !== null && range.minMs < opts.stopBefore.getTime()) return;
    url = parsed.next === null ? null : new URL(parsed.next, url).href;
    isHead = false;
  }
}

/**
 * Downloads (or reuses) the monthly ZIP of a feed and opens it as a page store.
 * Closed months are immutable; the current month is regenerated daily by PLACSP (≈05:00),
 * so it is stored per download day and revalidated (ETag / Last-Modified).
 */
export async function openMonthlyZip(
  feed: FeedDefinition,
  yyyymm: string,
  currentMonth: string,
  downloadDay: string,
  http: HttpClient,
  offline = false,
): Promise<ZipPageStore> {
  const url = zipUrlFor(feed, yyyymm);
  const isCurrent = yyyymm >= currentMonth;
  const fileName = isCurrent ? `${feed.base}_${yyyymm}@${downloadDay.replaceAll('-', '')}.zip` : `${feed.base}_${yyyymm}.zip`;
  const dest = path.join(PATHS.rawPlacsp, feed.id, 'zip', fileName);
  const res = await http.download(url, dest, {
    cache: isCurrent ? 'revalidate' : 'immutable',
    ...(isCurrent ? { maxAgeMs: 12 * 3_600_000 } : {}),
    ...(offline ? { offline: true } : {}),
    expect: EXPECT.zip,
    timeoutMs: 120_000,
  });
  return ZipPageStore.open(res.path, {
    url,
    path: toRepoRelative(res.path),
    sha256: res.sha256,
    bytes: res.bytes,
    fromCache: res.fromCache,
  });
}
