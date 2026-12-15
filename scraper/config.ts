/**
 * Pipeline configuration: single place for the HTTP identity, rate limits and data paths.
 *
 * CLAUDE.md §4: contrataciondelestado.es has a WAF that rejects the default curl/Node
 * User-Agent ("Request Rejected"), so every request uses the browser User-Agent below.
 * HEAD requests are cut by the server: use GET with a Range header instead.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Browser User-Agent. Defined ONLY here; every HTTP request must use it. */
export const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

/** Default request headers (User-Agent is added by the HTTP client). */
export const DEFAULT_HEADERS: Readonly<Record<string, string>> = Object.freeze({
  'Accept-Language': 'es-ES,es;q=0.9',
});

export interface HttpLimits {
  /** Maximum simultaneous requests per host. */
  perHostConcurrency: number;
  /** Minimum delay between the START of two requests to the same host (ms). */
  minDelayPerHostMs: number;
  /** Timeout for a buffered request, and idle timeout between chunks for streamed downloads (ms). */
  timeoutMs: number;
  /** Number of RETRIES after the first attempt (so up to retries + 1 attempts). */
  retries: number;
  /** Base of the exponential backoff (ms): wait = random(0, min(max, base·2^attempt)) ("full jitter"). */
  backoffBaseMs: number;
  /** Upper bound of a single backoff wait (ms). */
  backoffMaxMs: number;
  /** Largest Retry-After honoured (ms); longer values are capped. */
  maxRetryAfterMs: number;
}

export const HTTP_LIMITS: Readonly<HttpLimits> = Object.freeze({
  perHostConcurrency: 3,
  minDelayPerHostMs: 400,
  timeoutMs: 60_000,
  retries: 5,
  backoffBaseMs: 1_000,
  backoffMaxMs: 30_000,
  maxRetryAfterMs: 120_000,
});

/** Statuses worth retrying (transient). Anything else in 4xx is a definitive failure. */
export const RETRYABLE_STATUSES: ReadonlySet<number> = new Set([408, 425, 429, 500, 502, 503, 504]);

/** Timezone of the analysis (dates are Europe/Madrid calendar dates). */
export const TIMEZONE = 'Europe/Madrid';

/**
 * Default limit (euros WITHOUT VAT, inclusive) for the commands where --max-budget is optional
 * (source-check, blocked-sources). D-031/D-034: small projects that one self-employed person can
 * take, up to the ceiling of a service "contrato menor" (LCSP art. 118).
 */
export const DEFAULT_MAX_BUDGET = 15000;

/** Repository root (this file lives in <root>/scraper/). */
export const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const dataDir = path.join(ROOT_DIR, 'data');

/** Data paths (absolute). Everything under data/raw and data/documents is untrusted and immutable. */
export const PATHS = Object.freeze({
  root: ROOT_DIR,
  data: dataDir,
  /** Original downloads, kept intact (gitignored). */
  raw: path.join(dataDir, 'raw'),
  /** Raw PLACSP feed pages: data/raw/placsp/<feed>/... */
  rawPlacsp: path.join(dataDir, 'raw', 'placsp'),
  /** On-disk HTTP cache bodies (keys = sha256 of the URL). */
  httpCache: path.join(dataDir, 'raw', 'http-cache'),
  /** Downloaded tender documents (PDF...). */
  documents: path.join(dataDir, 'documents'),
  /** Processed outputs: data/processed/<date>/... and data/processed/tenders.json. */
  processed: path.join(dataDir, 'processed'),
  /** Final dataset read by the web. */
  tendersJson: path.join(dataDir, 'processed', 'tenders.json'),
  /** CSV / JSON / Excel exports. */
  exports: path.join(dataDir, 'exports'),
  /** Versioned reference data (CPV list, keywords). */
  reference: path.join(dataDir, 'reference'),
  cpvJson: path.join(dataDir, 'reference', 'cpv.json'),
  keywordsJson: path.join(dataDir, 'reference', 'keywords.json'),
  /** SQLite database (cache metadata, checkpoints, audit). */
  database: path.join(dataDir, 'database.sqlite'),
  /** JSONL logs. */
  logs: path.join(ROOT_DIR, 'logs'),
});

/** data/processed/<YYYY-MM-DD>/ for a given analysis date. */
export function processedDirFor(date: string): string {
  return path.join(PATHS.processed, date);
}

/** Path relative to the repository root with forward slashes (for JSON outputs). */
export function toRepoRelative(absolutePath: string): string {
  return path.relative(ROOT_DIR, absolutePath).split(path.sep).join('/');
}
