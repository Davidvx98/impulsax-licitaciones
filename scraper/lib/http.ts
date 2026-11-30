/**
 * HTTP client for the pipeline:
 * - browser User-Agent from scraper/config.ts (the PLACSP WAF rejects curl/Node defaults);
 * - per-host concurrency limit + minimum delay between request starts (shared by all clients
 *   in the process that use the same limits);
 * - retries with exponential backoff and jitter on network errors, timeouts, WAF rejections
 *   and transient statuses (408/425/429/5xx), honouring Retry-After;
 * - on-disk cache, key = sha256(url) (or sha256(url + "#range=a-b") for ranges), metadata in
 *   SQLite (http_cache):
 *     · `immutable`  → served from disk without any request (historic ATOM pages, PDFs, ZIPs);
 *     · `revalidate` → conditional GET with If-None-Match / If-Modified-Since, 304 serves the
 *                      cached body (feed head). Verified on 2026-11-29: the PLACSP feed head
 *                      sends ETag + Last-Modified and answers 304 to both conditionals;
 *     · `no-store`   → always downloads, nothing cached;
 * - Range support. NOTE (verified 2026-11-29): PLACSP ignored `Range: bytes=0-200` on the
 *   feed head and answered 200 with the whole 2.3 MB body. When a server ignores a range that
 *   starts at 0, the client stops reading at the requested length; for other starts it fails;
 * - content-type and magic-byte validation (pdf / zip / xml / html);
 * - every request (network, cache hit, revalidation, error) logged in SQLite (http_requests).
 */
import { createHash } from 'node:crypto';
import { copyFile, mkdir, open, readFile, rm, stat } from 'node:fs/promises';
import path from 'node:path';
import { DEFAULT_HEADERS, HTTP_LIMITS, PATHS, RETRYABLE_STATUSES, ROOT_DIR, USER_AGENT, type HttpLimits } from '../config.ts';
import type { Db, HttpCacheRow } from './db.ts';
import { renameWithRetry, sha256, sha256File, siblingTempPath, writeFileAtomic } from './fs.ts';
import type { Logger } from './log.ts';

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

export type CacheMode = 'immutable' | 'revalidate' | 'no-store';
export type MagicKind = 'pdf' | 'zip' | 'xml' | 'html';

export interface Expectation {
  /** Accepted media types (parameters ignored, case-insensitive). `text/*` style wildcards allowed. */
  contentTypes?: readonly string[];
  /** Required signature of the body (skipped for ranges that do not start at byte 0). */
  magic?: MagicKind;
}

/** Ready-made expectations. */
export const EXPECT = {
  atom: { contentTypes: ['application/atom+xml', 'application/xml', 'text/xml'], magic: 'xml' },
  xml: { contentTypes: ['application/xml', 'text/xml', 'application/atom+xml'], magic: 'xml' },
  pdf: { contentTypes: ['application/pdf', 'application/x-pdf', 'application/octet-stream', 'binary/octet-stream'], magic: 'pdf' },
  zip: { contentTypes: ['application/zip', 'application/x-zip-compressed', 'application/octet-stream'], magic: 'zip' },
  html: { contentTypes: ['text/html', 'application/xhtml+xml'], magic: 'html' },
} as const satisfies Record<string, Expectation>;

export interface ByteRange {
  start: number;
  /** Inclusive end. Omit for "until the end". */
  end?: number;
}

export interface RequestOptions {
  /** Default `revalidate`. */
  cache?: CacheMode;
  /** `revalidate` only: serve the cached copy without any request if validated less than this ago. */
  maxAgeMs?: number;
  /** Never touch the network: serve the cached copy whatever its age, or fail with kind `offline`. */
  offline?: boolean;
  range?: ByteRange;
  expect?: Expectation;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /** Overrides HTTP_LIMITS.timeoutMs (whole request when buffered; idle time when streaming). */
  timeoutMs?: number;
  /** Overrides HTTP_LIMITS.retries. */
  retries?: number;
  /** Buffered requests: fail if the body is larger than this. Default 512 MiB. */
  maxBytes?: number;
}

export interface DownloadOptions extends RequestOptions {
  /** Immutable cache hit: recompute the file's sha256 and compare (default true). */
  verifyCached?: boolean;
}

export interface HttpResultBase {
  url: string;
  finalUrl: string;
  status: number;
  headers: Record<string, string>;
  contentType: string | null;
  sha256: string;
  bytes: number;
  fromCache: boolean;
  /** True when a 304 confirmed the cached copy. */
  revalidated: boolean;
  /** False when a range was requested but the server sent the whole resource (truncated to the range). */
  rangeHonored: boolean | null;
  cacheKey: string;
  fetchedAt: string;
  /** Network attempts made (0 for a pure cache hit). */
  attempts: number;
}

export interface HttpResult extends HttpResultBase {
  body: Buffer;
  /** Absolute path of the cached body, when cached. */
  cachePath: string | null;
}

export interface DownloadResult extends HttpResultBase {
  /** Absolute path of the downloaded file. */
  path: string;
}

export type HttpErrorKind = 'network' | 'timeout' | 'status' | 'validation' | 'waf' | 'too_large' | 'range' | 'aborted' | 'truncated' | 'offline';

export class HttpError extends Error {
  readonly url: string;
  readonly kind: HttpErrorKind;
  readonly status: number | null;
  readonly retryable: boolean;
  /** Text of the error page the server sent (tags removed, at most 200 chars), when it had one. */
  readonly serverMessage: string | null;
  attempts = 0;

  constructor(url: string, kind: HttpErrorKind, message: string, options: { status?: number | null; retryable?: boolean; cause?: unknown; serverMessage?: string | null } = {}) {
    super(message, options.cause !== undefined ? { cause: options.cause } : undefined);
    this.name = 'HttpError';
    this.url = url;
    this.kind = kind;
    this.status = options.status ?? null;
    this.retryable = options.retryable ?? false;
    this.serverMessage = options.serverMessage ?? null;
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Validation helpers (exported for tests and parsers)
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Readable text of an error response (e.g. "Error 500: java.lang.NullPointerException"), so a
 * failure can be explained to people: at most 2 KiB are read, tags are removed and the result is
 * cut to 200 characters. Binary or empty bodies give null. The body is untrusted: it is only kept
 * as plain text, never interpreted.
 */
export async function readErrorSnippet(response: Response): Promise<string | null> {
  const type = mediaType(response.headers.get('content-type'));
  if (response.body === null || type === null || !/^text\/|html|xml|json/.test(type)) {
    void response.body?.cancel().catch(() => undefined);
    return null;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (total < 2048) {
      const { done, value } = await reader.read();
      if (done || value === undefined) break;
      chunks.push(value);
      total += value.length;
    }
  } catch {
    return null;
  } finally {
    void reader.cancel().catch(() => undefined);
  }
  const text = new TextDecoder('latin1')
    .decode(Buffer.concat(chunks).subarray(0, 2048))
    .replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return text === '' ? null : text.slice(0, 200);
}

/** Media type without parameters, lower-case (`text/xml; charset=utf-8` → `text/xml`). */
export function mediaType(contentType: string | null | undefined): string | null {
  if (!contentType) return null;
  const t = contentType.split(';')[0]?.trim().toLowerCase();
  return t ? t : null;
}

export function contentTypeMatches(contentType: string | null, accepted: readonly string[]): boolean {
  const t = mediaType(contentType);
  if (t === null) return false;
  return accepted.some((a) => {
    const pattern = a.toLowerCase();
    return pattern.endsWith('/*') ? t.startsWith(pattern.slice(0, -1)) : t === pattern;
  });
}

function firstNonWhitespace(bytes: Uint8Array): number {
  let i = 0;
  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) i = 3; // UTF-8 BOM
  else if ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff)) return -2; // UTF-16 BOM
  while (i < bytes.length) {
    const b = bytes[i] as number;
    if (b !== 0x20 && b !== 0x09 && b !== 0x0a && b !== 0x0d) return i;
    i++;
  }
  return -1;
}

/** Checks the signature of the first bytes of a body. */
export function checkMagic(head: Uint8Array, kind: MagicKind): boolean {
  switch (kind) {
    case 'pdf': {
      // The PDF header may be preceded by junk within the first 1024 bytes.
      const text = Buffer.from(head.subarray(0, 1024)).toString('latin1');
      return text.includes('%PDF-');
    }
    case 'zip':
      return (
        head.length >= 4 &&
        head[0] === 0x50 &&
        head[1] === 0x4b &&
        ((head[2] === 0x03 && head[3] === 0x04) || (head[2] === 0x05 && head[3] === 0x06) || (head[2] === 0x07 && head[3] === 0x08))
      );
    case 'xml':
    case 'html': {
      const i = firstNonWhitespace(head);
      if (i === -2) return true; // UTF-16 with BOM: accept, the parser will decide
      return i >= 0 && head[i] === 0x3c; // '<'
    }
  }
}

/** Detects the PLACSP WAF rejection page ("Request Rejected"). */
export function isWafRejection(contentType: string | null, body: Uint8Array): boolean {
  const t = mediaType(contentType);
  if (t !== null && t !== 'text/html' && t !== 'text/plain') return false;
  if (body.length > 20_000) return false;
  return Buffer.from(body).toString('latin1').includes('Request Rejected');
}

function rangeHeader(range: ByteRange): string {
  if (!Number.isInteger(range.start) || range.start < 0) throw new Error(`Rango no válido: ${JSON.stringify(range)}`);
  if (range.end !== undefined && (!Number.isInteger(range.end) || range.end < range.start)) {
    throw new Error(`Rango no válido: ${JSON.stringify(range)}`);
  }
  return `bytes=${range.start}-${range.end ?? ''}`;
}

/** Cache key: sha256 of the URL, plus the range when there is one. */
export function cacheKeyFor(url: string, range?: ByteRange): string {
  return sha256(range ? `${url}#range=${range.start}-${range.end ?? ''}` : url);
}

/** Parses Retry-After (seconds or HTTP date) into ms, or null. */
export function parseRetryAfter(value: string | null, now = Date.now()): number | null {
  if (value === null) return null;
  const v = value.trim();
  if (/^\d+$/.test(v)) return Number(v) * 1000;
  const date = Date.parse(v);
  return Number.isNaN(date) ? null : Math.max(0, date - now);
}

/** "Equal jitter" exponential backoff: cap/2 + random·cap/2, cap = min(max, base·2^attempt). */
export function backoffDelay(attempt: number, limits: Pick<HttpLimits, 'backoffBaseMs' | 'backoffMaxMs'>, random: () => number = Math.random): number {
  const cap = Math.min(limits.backoffMaxMs, limits.backoffBaseMs * 2 ** attempt);
  return Math.round(cap / 2 + random() * (cap / 2));
}

// ─────────────────────────────────────────────────────────────────────────────
// Per-host limiter
// ─────────────────────────────────────────────────────────────────────────────

interface HostState {
  active: number;
  queue: (() => void)[];
  nextStart: number;
}

export class HostLimiter {
  private readonly hosts = new Map<string, HostState>();

  constructor(
    readonly concurrency: number,
    readonly minDelayMs: number,
  ) {
    if (concurrency < 1) throw new Error('La concurrencia por host debe ser ≥ 1');
  }

  /** Waits for a slot on `host`; returns the release function (idempotent). */
  async acquire(host: string): Promise<() => void> {
    let s = this.hosts.get(host);
    if (!s) {
      s = { active: 0, queue: [], nextStart: 0 };
      this.hosts.set(host, s);
    }
    const state = s;
    if (state.active >= this.concurrency) {
      await new Promise<void>((resolve) => state.queue.push(resolve)); // slot handed over by release()
    } else {
      state.active++;
    }
    const now = Date.now();
    const startAt = Math.max(now, state.nextStart);
    state.nextStart = startAt + this.minDelayMs;
    if (startAt > now) await sleep(startAt - now);
    let released = false;
    return () => {
      if (released) return;
      released = true;
      const next = state.queue.shift();
      if (next) next();
      else state.active--;
    };
  }

  /** Requests in flight for a host (tests/diagnostics). */
  activeFor(host: string): number {
    return this.hosts.get(host)?.active ?? 0;
  }
}

const sharedLimiters = new Map<string, HostLimiter>();

/** Process-wide limiter for a given configuration. */
export function sharedHostLimiter(concurrency: number, minDelayMs: number): HostLimiter {
  const key = `${concurrency}:${minDelayMs}`;
  let l = sharedLimiters.get(key);
  if (!l) {
    l = new HostLimiter(concurrency, minDelayMs);
    sharedLimiters.set(key, l);
  }
  return l;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }
    const t = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = (): void => {
      clearTimeout(t);
      reject(signal?.reason);
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Client
// ─────────────────────────────────────────────────────────────────────────────

export interface HttpClientOptions {
  db: Db;
  /** Directory of cached bodies. Default PATHS.httpCache (data/raw/http-cache). */
  cacheDir?: string;
  limits?: Partial<HttpLimits>;
  logger?: Logger;
  /** runs.id to attach to each logged request. */
  runId?: number | null;
  /** Limiter override (tests). Default: process-wide limiter for these limits. */
  limiter?: HostLimiter;
  /** fetch override (tests). */
  fetchImpl?: typeof fetch;
  random?: () => number;
}

export interface HttpStats {
  network: number;
  cacheHits: number;
  revalidated: number;
  errors: number;
  retries: number;
  bytesDownloaded: number;
}

interface AttemptOutcome {
  response: Response;
  finalUrl: string;
}

const DEFAULT_MAX_BYTES = 512 * 1024 * 1024;

/** Reads one body chunk, turning mid-body failures into retryable HttpErrors. */
async function readChunk(
  url: string,
  reader: ReadableStreamDefaultReader<Uint8Array>,
  own: AbortSignal,
  external?: AbortSignal,
): Promise<ReadableStreamReadResult<Uint8Array>> {
  try {
    return await reader.read();
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (external?.aborted) throw new HttpError(url, 'aborted', 'Petición cancelada', { cause: err });
    if (own.aborted && own.reason instanceof HttpError) throw own.reason;
    throw new HttpError(url, 'network', `Conexión interrumpida durante la descarga: ${(err as Error).message}`, { retryable: true, cause: err });
  }
}

function headersToObject(h: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  h.forEach((value, key) => {
    out[key] = value;
  });
  return out;
}

function toStoredPath(abs: string): string {
  const rel = path.relative(ROOT_DIR, abs);
  return rel.startsWith('..') || path.isAbsolute(rel) ? abs : rel.split(path.sep).join('/');
}

function fromStoredPath(stored: string): string {
  return path.isAbsolute(stored) ? stored : path.join(ROOT_DIR, ...stored.split('/'));
}

export class HttpClient {
  readonly limits: HttpLimits;
  readonly cacheDir: string;
  readonly stats: HttpStats = { network: 0, cacheHits: 0, revalidated: 0, errors: 0, retries: 0, bytesDownloaded: 0 };
  private readonly db: Db;
  private readonly logger: Logger | undefined;
  private readonly runId: number | null;
  private readonly limiter: HostLimiter;
  private readonly fetchImpl: typeof fetch;
  private readonly random: () => number;

  constructor(options: HttpClientOptions) {
    this.db = options.db;
    this.limits = { ...HTTP_LIMITS, ...(options.limits ?? {}) };
    this.cacheDir = options.cacheDir ?? PATHS.httpCache;
    this.logger = options.logger;
    this.runId = options.runId ?? null;
    this.limiter = options.limiter ?? sharedHostLimiter(this.limits.perHostConcurrency, this.limits.minDelayPerHostMs);
    this.fetchImpl = options.fetchImpl ?? fetch;
    this.random = options.random ?? Math.random;
  }

  /** Absolute path where the body for a cache key is stored (buffered requests). */
  cachePathFor(key: string): string {
    return path.join(this.cacheDir, key.slice(0, 2), `${key}.bin`);
  }

  /** Buffered GET (body in memory). */
  async get(url: string, options: RequestOptions = {}): Promise<HttpResult> {
    const mode = options.cache ?? 'revalidate';
    const key = cacheKeyFor(url, options.range);
    const rangeText = options.range ? rangeHeader(options.range) : null;
    const cached = mode === 'no-store' ? null : await this.readCached(key);

    if (cached) {
      const fresh = options.offline === true || mode === 'immutable' || (options.maxAgeMs !== undefined && Date.now() - Date.parse(cached.row.validated_at) < options.maxAgeMs);
      if (fresh) {
        this.stats.cacheHits++;
        this.log({ url, range: rangeText, attempt: 0, outcome: 'cache_hit', status: cached.row.status, bytes: cached.body.length, duration_ms: 0, content_type: cached.row.content_type, error: null });
        return this.resultFromCache(url, key, cached.row, cached.body, false);
      }
    }

    if (options.offline === true) {
      throw new HttpError(url, 'offline', 'Sin copia en la caché local y el modo --offline no permite peticiones', { retryable: false });
    }

    const conditional: Record<string, string> = {};
    if (cached && mode === 'revalidate') {
      if (cached.row.etag) conditional['If-None-Match'] = cached.row.etag;
      if (cached.row.last_modified) conditional['If-Modified-Since'] = cached.row.last_modified;
    }

    return this.withRetries(url, options, rangeText, async (attempt) => {
      const started = Date.now();
      const release = await this.limiter.acquire(new URL(url).host);
      const controller = new AbortController();
      const timeoutMs = options.timeoutMs ?? this.limits.timeoutMs;
      const timer = setTimeout(() => controller.abort(new HttpError(url, 'timeout', `Tiempo de espera agotado (${timeoutMs} ms)`, { retryable: true })), timeoutMs);
      try {
        const { response, finalUrl } = await this.send(url, options, rangeText, conditional, controller.signal);
        const contentType = response.headers.get('content-type');

        if (response.status === 304 && cached) {
          await response.body?.cancel();
          this.db.touchHttpCache(key);
          this.stats.revalidated++;
          this.log({ url, range: rangeText, attempt, outcome: 'revalidated', status: 304, bytes: 0, duration_ms: Date.now() - started, content_type: cached.row.content_type, error: null });
          return this.resultFromCache(url, key, cached.row, cached.body, true, attempt);
        }

        await this.assertStatus(url, response, rangeText);
        const { body, rangeHonored } = await this.readBody(url, response, options, controller.signal);
        this.stats.bytesDownloaded += body.length;
        if (isWafRejection(contentType, body)) {
          throw new HttpError(url, 'waf', 'El WAF rechazó la petición ("Request Rejected")', { status: response.status, retryable: true });
        }
        this.validate(url, contentType, body.subarray(0, 1024), options);
        this.stats.network++;
        this.log({ url, range: rangeText, attempt, outcome: 'network', status: response.status, bytes: body.length, duration_ms: Date.now() - started, content_type: contentType, error: null });

        const hash = sha256(body);
        const fetchedAt = new Date().toISOString();
        let cachePath: string | null = null;
        if (mode !== 'no-store') {
          cachePath = this.cachePathFor(key);
          await writeFileAtomic(cachePath, body);
          this.db.putHttpCache({
            cache_key: key,
            url,
            range: rangeText,
            mode,
            status: response.status,
            content_type: contentType,
            etag: response.headers.get('etag'),
            last_modified: response.headers.get('last-modified'),
            body_path: toStoredPath(cachePath),
            body_sha256: hash,
            body_size: body.length,
            fetched_at: fetchedAt,
            validated_at: fetchedAt,
          });
        }
        return {
          url,
          finalUrl,
          status: response.status,
          headers: headersToObject(response.headers),
          contentType,
          body,
          sha256: hash,
          bytes: body.length,
          fromCache: false,
          revalidated: false,
          rangeHonored,
          cacheKey: key,
          cachePath,
          fetchedAt,
          attempts: attempt + 1,
        };
      } finally {
        clearTimeout(timer);
        release();
      }
    });
  }

  /**
   * Streams a resource to `destPath` (atomic: temp file + rename). Suitable for large files
   * (monthly ZIPs, PDFs). With `immutable`, a previous download registered in http_cache is
   * reused (copied to destPath if it lives elsewhere) without any request.
   */
  async download(url: string, destPath: string, options: DownloadOptions = {}): Promise<DownloadResult> {
    const mode = options.cache ?? 'immutable';
    const key = cacheKeyFor(url, options.range);
    const rangeText = options.range ? rangeHeader(options.range) : null;
    const dest = path.resolve(destPath);
    const row = mode === 'no-store' ? undefined : this.db.getHttpCache(key);
    const existing = row ? await this.existingFile(row, options.verifyCached ?? true) : null;

    if (row && existing) {
      const fresh = options.offline === true || mode === 'immutable' || (options.maxAgeMs !== undefined && Date.now() - Date.parse(row.validated_at) < options.maxAgeMs);
      if (fresh) {
        await this.placeFile(existing, dest);
        this.stats.cacheHits++;
        this.log({ url, range: rangeText, attempt: 0, outcome: 'cache_hit', status: row.status, bytes: row.body_size, duration_ms: 0, content_type: row.content_type, error: null });
        return this.downloadResultFromCache(url, key, row, dest, false, 0);
      }
    }

    if (options.offline === true) {
      throw new HttpError(url, 'offline', 'Sin copia en la caché local y el modo --offline no permite peticiones', { retryable: false });
    }

    const conditional: Record<string, string> = {};
    if (row && existing && mode === 'revalidate') {
      if (row.etag) conditional['If-None-Match'] = row.etag;
      if (row.last_modified) conditional['If-Modified-Since'] = row.last_modified;
    }

    return this.withRetries(url, options, rangeText, async (attempt) => {
      const started = Date.now();
      const release = await this.limiter.acquire(new URL(url).host);
      const controller = new AbortController();
      const idleMs = options.timeoutMs ?? this.limits.timeoutMs;
      let timer: NodeJS.Timeout | undefined;
      const arm = (): void => {
        clearTimeout(timer);
        timer = setTimeout(() => controller.abort(new HttpError(url, 'timeout', `Sin datos durante ${idleMs} ms`, { retryable: true })), idleMs);
      };
      arm();
      const tmp = siblingTempPath(dest);
      try {
        const { response, finalUrl } = await this.send(url, options, rangeText, conditional, controller.signal);
        const contentType = response.headers.get('content-type');

        if (response.status === 304 && row && existing) {
          await response.body?.cancel();
          this.db.touchHttpCache(key);
          await this.placeFile(existing, dest);
          this.stats.revalidated++;
          this.log({ url, range: rangeText, attempt, outcome: 'revalidated', status: 304, bytes: 0, duration_ms: Date.now() - started, content_type: row.content_type, error: null });
          return this.downloadResultFromCache(url, key, row, dest, true, attempt + 1);
        }

        await this.assertStatus(url, response, rangeText);
        const limit = this.rangeLimit(url, response, options.range);
        await mkdir(path.dirname(dest), { recursive: true });
        const hash = createHash('sha256');
        const handle = await open(tmp, 'w');
        let bytes = 0;
        let head = Buffer.alloc(0);
        let truncatedByUs = false;
        try {
          const reader = response.body?.getReader();
          if (reader) {
            for (;;) {
              const { done, value } = await readChunk(url, reader, controller.signal, options.signal);
              if (done) break;
              arm();
              let chunk = Buffer.from(value);
              if (limit !== null && bytes + chunk.length >= limit) {
                chunk = chunk.subarray(0, limit - bytes);
                truncatedByUs = true;
              }
              if (head.length < 1024) {
                head = Buffer.concat([head, chunk.subarray(0, 1024 - head.length)]);
                if (head.length >= 1024 || truncatedByUs) this.precheck(url, response, contentType, head, options);
              }
              hash.update(chunk);
              await handle.write(chunk);
              bytes += chunk.length;
              if (truncatedByUs) {
                await reader.cancel();
                break;
              }
            }
          }
          await handle.sync();
        } finally {
          await handle.close();
        }
        if (head.length < 1024) this.precheck(url, response, contentType, head, options);

        const declared = response.headers.get('content-length');
        if (!truncatedByUs && declared !== null && !response.headers.get('content-encoding') && Number(declared) !== bytes) {
          throw new HttpError(url, 'truncated', `Descarga incompleta: ${bytes} de ${declared} bytes`, { status: response.status, retryable: true });
        }
        await renameWithRetry(tmp, dest);
        this.stats.network++;
        this.stats.bytesDownloaded += bytes;
        this.log({ url, range: rangeText, attempt, outcome: 'network', status: response.status, bytes, duration_ms: Date.now() - started, content_type: contentType, error: null });

        const digest = hash.digest('hex');
        const fetchedAt = new Date().toISOString();
        if (mode !== 'no-store') {
          this.db.putHttpCache({
            cache_key: key,
            url,
            range: rangeText,
            mode,
            status: response.status,
            content_type: contentType,
            etag: response.headers.get('etag'),
            last_modified: response.headers.get('last-modified'),
            body_path: toStoredPath(dest),
            body_sha256: digest,
            body_size: bytes,
            fetched_at: fetchedAt,
            validated_at: fetchedAt,
          });
        }
        return {
          url,
          finalUrl,
          status: response.status,
          headers: headersToObject(response.headers),
          contentType,
          sha256: digest,
          bytes,
          fromCache: false,
          revalidated: false,
          rangeHonored: options.range ? response.status === 206 : null,
          cacheKey: key,
          fetchedAt,
          attempts: attempt + 1,
          path: dest,
        };
      } catch (err) {
        await rm(tmp, { force: true }).catch(() => undefined);
        throw err;
      } finally {
        clearTimeout(timer);
        release();
      }
    });
  }

  // ── internals ───────────────────────────────────────────────────────────────

  private async send(
    url: string,
    options: RequestOptions,
    rangeText: string | null,
    conditional: Record<string, string>,
    signal: AbortSignal,
  ): Promise<AttemptOutcome> {
    const extra = Object.fromEntries(Object.entries(options.headers ?? {}).filter(([k]) => k.toLowerCase() !== 'user-agent'));
    // The User-Agent always comes from scraper/config.ts (single definition).
    const headers: Record<string, string> = { ...DEFAULT_HEADERS, ...extra, ...conditional, 'User-Agent': USER_AGENT };
    if (rangeText) headers['Range'] = rangeText;
    const signals = options.signal ? AbortSignal.any([signal, options.signal]) : signal;
    try {
      const response = await this.fetchImpl(url, { method: 'GET', headers, redirect: 'follow', signal: signals });
      return { response, finalUrl: response.url || url };
    } catch (err) {
      throw this.wrapFetchError(url, err, signal, options.signal);
    }
  }

  private wrapFetchError(url: string, err: unknown, own: AbortSignal, external?: AbortSignal): HttpError {
    if (err instanceof HttpError) return err;
    if (external?.aborted) return new HttpError(url, 'aborted', 'Petición cancelada', { cause: err });
    if (own.aborted && own.reason instanceof HttpError) return own.reason;
    return new HttpError(url, 'network', `Error de red: ${(err as Error).message}`, { retryable: true, cause: err });
  }

  private async assertStatus(url: string, response: Response, rangeText: string | null): Promise<void> {
    const s = response.status;
    if (s === 200 || (s === 206 && rangeText !== null)) return;
    const serverMessage = await readErrorSnippet(response);
    const retryable = RETRYABLE_STATUSES.has(s);
    const err = new HttpError(url, 'status', `HTTP ${s} ${response.statusText}`.trim(), { status: s, retryable, serverMessage });
    const retryAfter = parseRetryAfter(response.headers.get('retry-after'));
    if (retryAfter !== null) (err as HttpError & { retryAfterMs?: number }).retryAfterMs = retryAfter;
    throw err;
  }

  /** Max bytes to read when a range starting at 0 was ignored by the server (200 instead of 206). */
  private rangeLimit(url: string, response: Response, range?: ByteRange): number | null {
    if (!range || response.status === 206) return null;
    if (range.start !== 0) {
      void response.body?.cancel().catch(() => undefined);
      throw new HttpError(url, 'range', `El servidor ignoró el rango (HTTP ${response.status}) y el rango no empieza en 0`, { status: response.status });
    }
    return range.end === undefined ? null : range.end + 1;
  }

  private async readBody(
    url: string,
    response: Response,
    options: RequestOptions,
    signal: AbortSignal,
  ): Promise<{ body: Buffer; rangeHonored: boolean | null }> {
    const limit = this.rangeLimit(url, response, options.range);
    const maxBytes = options.maxBytes ?? DEFAULT_MAX_BYTES;
    const chunks: Buffer[] = [];
    let total = 0;
    const reader = response.body?.getReader();
    if (reader) {
      for (;;) {
        const { done, value } = await readChunk(url, reader, signal, options.signal);
        if (done) break;
        let chunk = Buffer.from(value);
        if (limit !== null && total + chunk.length >= limit) {
          chunk = chunk.subarray(0, limit - total);
          chunks.push(chunk);
          total += chunk.length;
          await reader.cancel();
          break;
        }
        total += chunk.length;
        if (total > maxBytes) {
          await reader.cancel();
          throw new HttpError(url, 'too_large', `Respuesta mayor de ${maxBytes} bytes`, { status: response.status });
        }
        chunks.push(chunk);
      }
    }
    return { body: Buffer.concat(chunks, total), rangeHonored: options.range ? response.status === 206 : null };
  }

  /** Streaming downloads: WAF + content-type + magic check on the first bytes. */
  private precheck(url: string, response: Response, contentType: string | null, head: Buffer, options: RequestOptions): void {
    if (isWafRejection(contentType, head)) {
      throw new HttpError(url, 'waf', 'El WAF rechazó la petición ("Request Rejected")', { status: response.status, retryable: true });
    }
    this.validate(url, contentType, head, options);
  }

  private validate(url: string, contentType: string | null, head: Uint8Array, options: RequestOptions): void {
    const expect = options.expect;
    if (!expect) return;
    if (expect.contentTypes && !contentTypeMatches(contentType, expect.contentTypes)) {
      throw new HttpError(url, 'validation', `Content-Type inesperado: ${contentType ?? '(ninguno)'} (se esperaba ${expect.contentTypes.join(', ')})`);
    }
    const startsAtZero = !options.range || options.range.start === 0;
    if (expect.magic && startsAtZero && !checkMagic(head, expect.magic)) {
      throw new HttpError(url, 'validation', `El contenido no parece ${expect.magic.toUpperCase()} (firma inicial no válida)`);
    }
  }

  private async withRetries<T>(url: string, options: RequestOptions, rangeText: string | null, attemptFn: (attempt: number) => Promise<T>): Promise<T> {
    const retries = options.retries ?? this.limits.retries;
    let lastError: HttpError | null = null;
    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        return await attemptFn(attempt);
      } catch (raw) {
        const err = raw instanceof HttpError ? raw : new HttpError(url, 'network', (raw as Error).message, { retryable: false, cause: raw });
        err.attempts = attempt + 1;
        lastError = err;
        this.log({ url, range: rangeText, attempt, outcome: 'error', status: err.status, bytes: null, duration_ms: null, content_type: null, error: `${err.kind}: ${err.message}` });
        if (!err.retryable || attempt === retries || options.signal?.aborted) break;
        const retryAfter = (err as HttpError & { retryAfterMs?: number }).retryAfterMs;
        const wait = retryAfter !== undefined ? Math.min(this.limits.maxRetryAfterMs, retryAfter) : backoffDelay(attempt, this.limits, this.random);
        this.stats.retries++;
        this.logger?.warn('Reintento HTTP', { url, attempt: attempt + 1, of: retries, wait_ms: wait, reason: `${err.kind}: ${err.message}` });
        await sleep(wait, options.signal);
      }
    }
    const final = lastError ?? new HttpError(url, 'network', 'Fallo desconocido');
    this.stats.errors++;
    this.db.recordError({ runId: this.runId, stage: 'http', ref: url, message: `${final.kind}: ${final.message}`, detail: { status: final.status, attempts: final.attempts } });
    this.logger?.error('Petición HTTP fallida', { url, kind: final.kind, status: final.status, attempts: final.attempts, message: final.message });
    throw final;
  }

  private async readCached(key: string): Promise<{ row: HttpCacheRow; body: Buffer } | null> {
    const row = this.db.getHttpCache(key);
    if (!row) return null;
    try {
      const body = await readFile(fromStoredPath(row.body_path));
      if (body.length !== row.body_size || sha256(body) !== row.body_sha256) {
        this.logger?.warn('Caché HTTP corrupta: se descarta', { url: row.url, path: row.body_path });
        this.db.deleteHttpCache(key);
        return null;
      }
      return { row, body };
    } catch {
      this.db.deleteHttpCache(key);
      return null;
    }
  }

  private async existingFile(row: HttpCacheRow, verify: boolean): Promise<string | null> {
    const file = fromStoredPath(row.body_path);
    try {
      const st = await stat(file);
      if (st.size !== row.body_size) return null;
      if (verify && (await sha256File(file)) !== row.body_sha256) return null;
      return file;
    } catch {
      return null;
    }
  }

  private async placeFile(source: string, dest: string): Promise<void> {
    if (path.resolve(source) === path.resolve(dest)) return;
    await mkdir(path.dirname(dest), { recursive: true });
    const tmp = siblingTempPath(dest);
    try {
      await copyFile(source, tmp);
      await renameWithRetry(tmp, dest);
    } catch (err) {
      await rm(tmp, { force: true }).catch(() => undefined);
      throw err;
    }
  }

  private resultFromCache(url: string, key: string, row: HttpCacheRow, body: Buffer, revalidated: boolean, attempt = -1): HttpResult {
    return {
      url,
      finalUrl: url,
      status: row.status,
      headers: {},
      contentType: row.content_type,
      body,
      sha256: row.body_sha256,
      bytes: row.body_size,
      fromCache: true,
      revalidated,
      rangeHonored: row.range === null ? null : row.status === 206,
      cacheKey: key,
      cachePath: fromStoredPath(row.body_path),
      fetchedAt: row.fetched_at,
      attempts: attempt + 1,
    };
  }

  private downloadResultFromCache(url: string, key: string, row: HttpCacheRow, dest: string, revalidated: boolean, attempts: number): DownloadResult {
    return {
      url,
      finalUrl: url,
      status: row.status,
      headers: {},
      contentType: row.content_type,
      sha256: row.body_sha256,
      bytes: row.body_size,
      fromCache: true,
      revalidated,
      rangeHonored: row.range === null ? null : row.status === 206,
      cacheKey: key,
      fetchedAt: row.fetched_at,
      attempts,
      path: dest,
    };
  }

  private log(entry: Omit<Parameters<Db['logHttpRequest']>[0], 'run_id' | 'method'>): void {
    try {
      this.db.logHttpRequest({ ...entry, run_id: this.runId, method: 'GET' });
    } catch (err) {
      this.logger?.warn('No se pudo registrar la petición en SQLite', { error: (err as Error).message });
    }
    this.logger?.debug(`HTTP ${entry.outcome}`, { url: entry.url, status: entry.status, bytes: entry.bytes, attempt: entry.attempt, ms: entry.duration_ms, error: entry.error });
  }
}
