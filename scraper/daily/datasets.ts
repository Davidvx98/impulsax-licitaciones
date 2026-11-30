/**
 * Per-date datasets and the accumulated one (I/O around scraper/daily/core.ts).
 *
 * - `export --date=D` writes data/processed/D/tenders.json (one date).
 * - `audit --date=D` checks it and records in data/processed/D/quality-checks.json the sha256
 *   of exactly the file it checked.
 * - A date is ACCEPTED when that audit has no failed error-level check and its sha256 still
 *   matches the file (a re-export after the audit is not accepted until audited again).
 * - `merge` (last step of `pipeline` and of the daily update) rebuilds
 *   data/processed/tenders.json, the file the web reads, from the accepted dates only.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { PATHS, toRepoRelative } from '../config.ts';
import { sha256, writeFileAtomic } from '../lib/fs.ts';
import { DatasetSchema, formatSchemaError, MetaSchema, type Dataset } from '../../src/lib/schema.ts';
import { mergeDatasets } from './core.ts';

const DATE_DIR_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Serialisation shared by export and merge (byte-identical files for the same data). */
export function datasetJson(dataset: Dataset): string {
  return `${JSON.stringify(dataset, null, 2)}\n`;
}

/**
 * sha256 of a dataset file as audited: line endings normalised to LF, so a Windows checkout
 * with CRLF (core.autocrlf) still matches the audit made on Linux, and the other way round.
 */
export function datasetSha256(text: string): string {
  return sha256(text.replace(/\r\n/g, '\n'));
}

/** Dates that have a per-date dataset (data/processed/<date>/tenders.json), ascending. */
export function datedDatasetDates(processedDir: string = PATHS.processed): string[] {
  if (!existsSync(processedDir)) return [];
  return readdirSync(processedDir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && DATE_DIR_RE.test(e.name) && existsSync(path.join(processedDir, e.name, 'tenders.json')))
    .map((e) => e.name)
    .sort();
}

interface QualityChecksFile {
  analysis_date?: string;
  dataset_sha256?: string;
  summary?: { failed_errors?: number };
}

/** Why a date is not accepted (null → accepted). */
export function acceptanceProblem(date: string, processedDir: string = PATHS.processed): string | null {
  const dir = path.join(processedDir, date);
  const datasetFile = path.join(dir, 'tenders.json');
  const qcFile = path.join(dir, 'quality-checks.json');
  if (!existsSync(datasetFile)) return 'no hay dataset de la fecha (falta export)';
  if (!existsSync(qcFile)) return 'falta la auditoría de la fecha (audit)';
  let qc: QualityChecksFile;
  try {
    qc = JSON.parse(readFileSync(qcFile, 'utf8')) as QualityChecksFile;
  } catch {
    return 'quality-checks.json no se puede leer';
  }
  if (!qc || typeof qc !== 'object') return 'quality-checks.json no contiene una auditoría válida';
  if (qc.analysis_date !== date) return `quality-checks.json es de otra fecha (${String(qc.analysis_date)})`;
  const failed = qc.summary?.failed_errors;
  if (typeof failed !== 'number' || !Number.isSafeInteger(failed) || failed < 0) return 'quality-checks.json no trae un recuento válido de errores';
  if (failed > 0) return `la auditoría tiene ${failed} comprobación(es) de nivel error sin superar`;
  if (qc.dataset_sha256 !== datasetSha256(readFileSync(datasetFile, 'utf8'))) return 'el dataset cambió después de la auditoría (vuelve a ejecutar audit)';
  return null;
}

/** Accepted dates, ascending. */
export function acceptedDates(processedDir: string = PATHS.processed): string[] {
  return datedDatasetDates(processedDir).filter((d) => acceptanceProblem(d, processedDir) === null);
}

/** Reads and validates one per-date dataset. */
export function loadDatedDataset(date: string, processedDir: string = PATHS.processed): Dataset {
  const file = path.join(processedDir, date, 'tenders.json');
  const parsed = DatasetSchema.safeParse(JSON.parse(readFileSync(file, 'utf8')) as unknown);
  if (!parsed.success) throw new Error(`${toRepoRelative(file)} no cumple el contrato:\n${formatSchemaError(parsed.error)}`);
  if (parsed.data.meta.analysis_date !== date || parsed.data.meta.analysis_dates !== undefined) {
    throw new Error(`${toRepoRelative(file)} no es el dataset de un solo día ${date}`);
  }
  return parsed.data;
}

export interface MergeResult {
  dates: string[];
  /** Dates with a dataset that were left out, with the reason. */
  skipped: { date: string; reason: string }[];
  /** Previously published dates that are no longer accepted; target was preserved. */
  blocked: { date: string; reason: string }[];
  changed: boolean;
  tenders: number;
  review: number;
}

/**
 * Rebuilds the accumulated dataset from the accepted dates and writes it only if its content
 * changed (idempotent). With no accepted date the current file is left as it is.
 */
export async function rebuildMainDataset(processedDir: string = PATHS.processed, target: string = PATHS.tendersJson): Promise<MergeResult> {
  const all = datedDatasetDates(processedDir);
  const skipped: { date: string; reason: string }[] = [];
  const dates: string[] = [];
  for (const d of all) {
    const problem = acceptanceProblem(d, processedDir);
    if (problem === null) dates.push(d);
    else skipped.push({ date: d, reason: problem });
  }
  // Never replace a valid published accumulation with a subset of its dates. The dates are read
  // from `meta` alone, so that a file written with a previous version of the contract (e.g.
  // before `excluded`) can still be protected and then rebuilt with the current one.
  if (existsSync(target)) {
    let published: string[];
    let counts = { tenders: 0, review: 0 };
    try {
      const raw = JSON.parse(readFileSync(target, 'utf8')) as { meta?: unknown; tenders?: unknown; review?: unknown };
      const meta = MetaSchema.parse(raw.meta);
      published = meta.analysis_dates ?? [meta.analysis_date];
      counts = { tenders: Array.isArray(raw.tenders) ? raw.tenders.length : 0, review: Array.isArray(raw.review) ? raw.review.length : 0 };
    } catch (err) {
      if (dates.length === 0) return { dates, skipped, blocked: [], changed: false, tenders: 0, review: 0 };
      throw new Error(`No se puede comprobar el acumulado publicado ${toRepoRelative(target)}: ${(err as Error).message}`);
    }
    const accepted = new Set(dates);
    const blocked = published.filter((date) => !accepted.has(date)).map((date) => ({
      date,
      reason: acceptanceProblem(date, processedDir) ?? 'la fecha publicada ya no está disponible',
    }));
    if (blocked.length > 0) {
      return { dates: published, skipped, blocked, changed: false, ...counts };
    }
  }
  if (dates.length === 0) return { dates, skipped, blocked: [], changed: false, tenders: 0, review: 0 };
  const merged = mergeDatasets(dates.map((d) => loadDatedDataset(d, processedDir)));
  const parsed = DatasetSchema.safeParse(merged);
  if (!parsed.success) throw new Error(`El dataset acumulado no cumple el contrato:\n${formatSchemaError(parsed.error, 40)}`);
  const json = datasetJson(parsed.data);
  const changed = !existsSync(target) || readFileSync(target, 'utf8') !== json;
  if (changed) await writeFileAtomic(target, json);
  return { dates, skipped, blocked: [], changed, tenders: parsed.data.tenders.length, review: parsed.data.review.length };
}
