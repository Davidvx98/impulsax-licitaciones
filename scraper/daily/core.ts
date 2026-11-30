/**
 * Daily update (GitHub Actions cron at 08:00 Europe/Madrid, `.github/workflows/daily-update.yml`).
 * Pure logic, no I/O, so it can be unit-tested:
 * - planDates: which publication dates this run processes (yesterday plus any missed day);
 * - mergeDatasets: the accumulated dataset (data/processed/tenders.json) built from the
 *   per-date ones (data/processed/<date>/tenders.json);
 * - dateResult / runOutcome / nextStatus: what data/processed/daily-status.json (and the
 *   header panel of the web) reports.
 */
import { addDays } from '../lib/dates.ts';
import type { Audit, DailyDateResult, DailyRunOutcome, DailyStatus, Dataset, ExcludedTender, Tender } from '../../src/lib/schema.ts';

/** Local time of the cron (the workflow uses the same value with `timezone: Europe/Madrid`). */
export const DAILY_LOCAL_TIME = '08:00';
export const DAILY_TIMEZONE = 'Europe/Madrid';
export const DAILY_WORKFLOW = '.github/workflows/daily-update.yml';
/** Day the automatic update was set up (shown in the header). */
export const DAILY_ENABLED_SINCE = '2026-11-30';
/** First publication date the daily update covers: the day after the original analysis (24/11). */
export const DAILY_SINCE = '2026-11-25';
/** A missed day is retried for at most this many days back from yesterday. */
export const DAILY_LOOKBACK_DAYS = 10;
/** Dates processed per run (the oldest missed days wait for the next runs). */
export const DAILY_MAX_DATES = 3;

export interface PlanOptions {
  /** Calendar date of the run in Europe/Madrid. */
  today: string;
  /** Dates that already have a complete per-date dataset. */
  processed: readonly string[];
  since?: string;
  lookbackDays?: number;
  maxDates?: number;
  /** --date: process exactly this date, even if it was already processed. */
  explicit?: string;
}

/**
 * Dates to process, oldest first. Yesterday is the target (a full day of publications by
 * 08:00); missed days inside the lookback window are retried, the most recent first, up to
 * `maxDates` per run. Today is never included: its publications are not complete yet.
 */
export function planDates(o: PlanOptions): string[] {
  if (o.explicit !== undefined) {
    if (o.explicit >= o.today) throw new Error('La actualización diaria requiere una fecha de publicación ya terminada en Madrid');
    return [o.explicit];
  }
  const since = o.since ?? DAILY_SINCE;
  const lookback = o.lookbackDays ?? DAILY_LOOKBACK_DAYS;
  const max = o.maxDates ?? DAILY_MAX_DATES;
  if (lookback < 1 || max < 1) return [];
  const yesterday = addDays(o.today, -1);
  const windowStart = addDays(yesterday, -(lookback - 1));
  const floor = since > windowStart ? since : windowStart;
  const done = new Set(o.processed);
  const missing: string[] = [];
  for (let d = yesterday; d >= floor && missing.length < max; d = addDays(d, -1)) {
    if (!done.has(d)) missing.push(d);
  }
  return missing.sort();
}

/** dd/mm/aaaa for messages shown in the web. */
export function shortDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Placeholder path shown when the dataset joins several dates (one discarded log per date). */
export const MERGED_DISCARDED_LOG_PATH = 'data/processed/AAAA-MM-DD/discarded.json';

/**
 * Accumulated dataset from the per-date datasets.
 * - One dataset → returned unchanged (the single-date contract stays byte-identical).
 * - Several → `meta.analysis_dates` lists them and `meta.analysis_date` is the latest.
 * - A tender present on several dates (e.g. a rectification published later) keeps the
 *   version, and the section, of the most recent date; the coverage notes say so.
 * - Audit counters are summed, and sources, errors and limitations are tagged with their date.
 * The caller validates the result with DatasetSchema.
 */
export function mergeDatasets(datasets: readonly Dataset[]): Dataset {
  if (datasets.length === 0) throw new Error('No hay ningún dataset por fecha que fusionar');
  const sorted = [...datasets].sort((a, b) => a.meta.analysis_date.localeCompare(b.meta.analysis_date));
  const dates = sorted.map((d) => d.meta.analysis_date);
  const repeated = dates.find((d, i) => dates.indexOf(d) !== i);
  if (repeated !== undefined) throw new Error(`Hay dos datasets de la misma fecha: ${repeated}`);
  if (sorted.length === 1) return sorted[0]!;

  const budgets = new Set(sorted.map((d) => d.meta.max_budget));
  if (budgets.size > 1) {
    throw new Error(`Los datasets por fecha usan límites de presupuesto distintos (${[...budgets].join(', ')} €): no se pueden juntar en una sola lista`);
  }

  // One entry per id across the three sections: the most recent date wins (a record excluded on
  // one date and kept on a later one, or the other way round, shows only its latest state).
  type Entry = { section: 'tenders' | 'review'; tender: Tender } | { section: 'excluded'; excluded: ExcludedTender };
  const byId = new Map<string, Entry>();
  const repeatedIds: string[] = [];
  const put = (id: string, entry: Entry): void => {
    if (byId.delete(id)) repeatedIds.push(id);
    byId.set(id, entry);
  };
  for (const d of sorted) {
    for (const tender of d.tenders) put(tender.basic.id, { section: 'tenders', tender });
    for (const tender of d.review) put(tender.basic.id, { section: 'review', tender });
    for (const excluded of d.excluded) put(excluded.id, { section: 'excluded', excluded });
  }
  const entries = [...byId.values()];
  const tenders = entries.flatMap((e) => (e.section === 'tenders' ? [e.tender] : []));
  const review = entries.flatMap((e) => (e.section === 'review' ? [e.tender] : []));
  const excluded = entries.flatMap((e) => (e.section === 'excluded' ? [e.excluded] : [])).sort((a, b) => a.id.localeCompare(b.id));

  const sum = (pick: (a: Audit) => number): number => sorted.reduce((acc, d) => acc + pick(d.audit), 0);
  const reasons = new Map<string, number>();
  for (const d of sorted) for (const r of d.audit.discard_reasons) reasons.set(r.reason, (reasons.get(r.reason) ?? 0) + r.count);

  const limitations = sorted.flatMap((d) => d.audit.coverage_limitations.map((l) => `${shortDate(d.meta.analysis_date)}: ${l}`));
  if (repeatedIds.length > 0) {
    limitations.push(
      `${repeatedIds.length} expediente(s) aparecen en más de una fecha (por ejemplo, por una rectificación publicada después); se muestra la versión de la fecha más reciente: ${repeatedIds.join(', ')}.`,
    );
  }

  const latest = sorted[sorted.length - 1]!;
  const generatedAt = sorted.map((d) => d.meta.generated_at).reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a));
  return {
    meta: { ...latest.meta, generated_at: generatedAt, analysis_date: latest.meta.analysis_date, analysis_dates: dates },
    audit: {
      sources: sorted.flatMap((d) => d.audit.sources.map((s) => ({ ...s, name: `${s.name} (${shortDate(d.meta.analysis_date)})` }))),
      unique_records: sum((a) => a.unique_records),
      duplicates_removed: sum((a) => a.duplicates_removed) + repeatedIds.length,
      discarded_count: sum((a) => a.discarded_count),
      discard_reasons: [...reasons].map(([reason, count]) => ({ reason, count })),
      selected_count: tenders.length,
      documents_downloaded: sum((a) => a.documents_downloaded),
      documents_analyzed: sum((a) => a.documents_analyzed),
      documents_unavailable: sum((a) => a.documents_unavailable),
      extraction_errors: sorted.flatMap((d) => d.audit.extraction_errors.map((e) => ({ ...e, message: `${shortDate(d.meta.analysis_date)}: ${e.message}` }))),
      pending_review_count: review.length,
      coverage_limitations: limitations,
    },
    tenders,
    review,
    excluded,
    discarded_log_path: MERGED_DISCARDED_LOG_PATH,
  };
}

/** Result of one processed date, from its per-date dataset (or the failure message). */
export function dateResult(date: string, dataset: Dataset | null, failure?: string): DailyDateResult {
  if (dataset === null || failure !== undefined) {
    return { date, outcome: 'failed', selected: 0, review: 0, message: failure ?? 'No se generó el dataset de la fecha' };
  }
  const selected = dataset.tenders.length;
  const review = dataset.review.length;
  return { date, outcome: selected + review > 0 ? 'new' : 'none', selected, review };
}

/** If publication is blocked, the status must describe the dataset that remains visible. */
export function publicationResults(results: DailyDateResult[], blocked: readonly { date: string; reason: string }[]): DailyDateResult[] {
  if (blocked.length === 0) return results;
  const detail = blocked.map((b) => `${shortDate(b.date)}: ${b.reason}`).join(', ');
  const message = `Se conserva el acumulado anterior. Revisa ${detail}`;
  const reported = results.map((r) => r.outcome === 'failed' ? r : dateResult(r.date, null, message));
  for (const b of blocked) {
    if (!reported.some((r) => r.date === b.date)) reported.push(dateResult(b.date, null, message));
  }
  return reported;
}

/** Overall outcome of a run from the results of its dates. */
export function runOutcome(results: readonly DailyDateResult[]): DailyRunOutcome {
  if (results.length === 0) return 'up_to_date';
  const failed = results.filter((r) => r.outcome === 'failed').length;
  if (failed === results.length) return 'failed';
  if (failed > 0) return 'partial';
  return results.some((r) => r.outcome === 'new') ? 'new' : 'none';
}

export interface RunInfo {
  startedAt: string;
  finishedAt: string;
  trigger: 'schedule' | 'manual' | 'local';
  results: readonly DailyDateResult[];
}

/** Status after a run; `last_new` only moves forward when this run found new tenders. */
export function nextStatus(previous: DailyStatus | null, run: RunInfo): DailyStatus {
  let lastNew = previous?.last_new ?? null;
  for (const r of run.results) {
    if (r.outcome === 'new' && (lastNew === null || r.date >= lastNew.date)) {
      lastNew = { date: r.date, found_at: run.finishedAt, selected: r.selected, review: r.review };
    }
  }
  return {
    schema_version: '1',
    schedule: { local_time: DAILY_LOCAL_TIME, timezone: DAILY_TIMEZONE, workflow: DAILY_WORKFLOW },
    enabled_since: previous?.enabled_since ?? DAILY_ENABLED_SINCE,
    last_run: {
      started_at: run.startedAt,
      finished_at: run.finishedAt,
      trigger: run.trigger,
      outcome: runOutcome(run.results),
      dates: [...run.results],
    },
    last_new: lastNew,
  };
}

/** Initial status, committed with the workflow: scheduled, not run yet. */
export function initialStatus(): DailyStatus {
  return {
    schema_version: '1',
    schedule: { local_time: DAILY_LOCAL_TIME, timezone: DAILY_TIMEZONE, workflow: DAILY_WORKFLOW },
    enabled_since: DAILY_ENABLED_SINCE,
    last_run: null,
    last_new: null,
  };
}

/** Markdown for $GITHUB_STEP_SUMMARY (Spanish, it is read by people). */
export function summaryMarkdown(status: DailyStatus): string {
  const run = status.last_run;
  if (run === null) return '## Actualización diaria\n\nTodavía no se ha ejecutado.\n';
  const label: Record<DailyRunOutcome, string> = {
    new: 'Hay licitaciones nuevas',
    none: 'Sin licitaciones nuevas',
    up_to_date: 'Nada pendiente: todas las fechas ya estaban procesadas',
    partial: 'Algunas fechas han fallado (se reintentarán en la próxima ejecución)',
    failed: 'La ejecución ha fallado (se reintentará en la próxima ejecución)',
  };
  const lines = ['## Actualización diaria de licitaciones', '', `**${label[run.outcome]}**`, ''];
  if (run.dates.length > 0) {
    lines.push('| Publicadas el | Resultado | Seleccionadas | En revisión | Detalle |', '|---|---|---|---|---|');
    for (const r of run.dates) {
      const outcome = r.outcome === 'new' ? 'nuevas' : r.outcome === 'none' ? 'ninguna' : 'error';
      lines.push(`| ${shortDate(r.date)} | ${outcome} | ${r.selected} | ${r.review} | ${(r.message ?? '').replace(/\|/g, '/').replace(/\n/g, ' ')} |`);
    }
  }
  return `${lines.join('\n')}\n`;
}
