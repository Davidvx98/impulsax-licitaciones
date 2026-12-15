/**
 * `pnpm run scrape --date=YYYY-MM-DD --max-budget=N [--source=auto|http|zip] [--feeds=643,1044,1143] [--max-pages=N] [--offline]`
 * `pnpm run scrape --date=YYYY-MM-DD --max-budget=N --rescope`
 *
 * `--offline` replays the last extraction from the local cache (head page included, whatever its
 * age) without any request: same inputs, so only the selection logic can change the result.
 *
 * `--rescope` (D-033) applies a limit equal to or LOWER than the one of the last extraction to
 * the outputs already written for the date, without any request and without the raw pages:
 * see `rescopeOutputs`.
 *
 * Phase 2/3 extractor: reads the PLACSP feeds (SOURCES.md §8), keeps the latest version of
 * each file, selects the files whose INITIAL tender notice (or a rectification) is dated D
 * (SOURCES.md §12.2) and applies the broad filter (CPV + keywords + budget without VAT).
 *
 * Outputs in data/processed/<date>/ (rewritten atomically; idempotent for the same inputs):
 *   scrape-candidates.json  candidates for the semantic review (full records)
 *   scrape-review.json      separate section of SPEC §6 (full records, with flags)
 *   scrape-discarded.json   every other file published on D, with its discard reason
 *   scrape-audit.json       sources, pages, hashes, counts, errors and coverage limits
 * Exit code 1 when a feed could not be read completely (outputs are still written and the
 * audit marks the feed as partial/failed: coverage is never declared complete).
 */
import path from 'node:path';
import type { CommandContext } from './main.ts';
import { processedDirFor, toRepoRelative } from './config.ts';
import { readFileSync } from 'node:fs';
import { ArgError, assertKnownFlags, getBool, getEnum, getInt, getList, requireDate, requireMaxBudget } from './lib/args.ts';
import { COMMAND_FLAGS } from './lib/flags.ts';
import { addDays, madridLocalToInstant, todayMadrid } from './lib/dates.ts';
import { sha256, writeJsonAtomic } from './lib/fs.ts';
import { HttpClient } from './lib/http.ts';
import { publicationInfo, relationToDate, type DayRelation, type PublicationInfo } from './filters/publication.ts';
import { assessRelevance, loadRelevanceReference, type RelevanceInfo } from './filters/relevance.ts';
import { assessBudget, decide, DISCARD_REASONS, type BudgetInfo, type Decision } from './filters/select.ts';
import { FEED_IDS, FEEDS, isFeedId, type FeedDefinition } from './sources/feeds.ts';
import { monthsBetween, openMonthlyZip, PageFetcher, walkChain, type PageSourceInfo, type ZipInfo, type ZipPageStore } from './sources/pages.ts';
import type { FeedId, ScrapedRecord, Tombstone } from './types.ts';

export const SCRAPE_SCHEMA = 'impulsax-scrape/1';

interface PageProvenance {
  page_url: string;
  origin: 'http' | 'zip';
  raw_path: string;
  page_sha256: string;
  zip_url: string | null;
  zip_member: string | null;
}

export interface ScrapeItem {
  key: string;
  feed: FeedId;
  platform: FeedDefinition['platform'];
  entry_id: string;
  updated: string;
  official_url: string | null;
  relation: Exclude<DayRelation, null>;
  publication: PublicationInfo;
  relevance: RelevanceInfo;
  budget: BudgetInfo;
  decision: Decision;
  deleted: { when: string; comment: string | null } | null;
  provenance: PageProvenance;
  record: ScrapedRecord;
}

export interface DiscardedItem {
  key: string;
  feed: FeedId;
  entry_id: string;
  official_url: string | null;
  folder_id: string | null;
  title: string | null;
  contracting_body: string | null;
  status_code: string | null;
  relation: Exclude<DayRelation, null>;
  initial: string | null;
  initial_source: PublicationInfo['initial_source'];
  budget_without_tax: number | null;
  budget_status: BudgetInfo['status'];
  cpv: string[];
  signal_strength: RelevanceInfo['strength'];
  signals: string[];
  negatives: string[];
  reason: keyof typeof DISCARD_REASONS;
  reason_label: string;
  notes: string[];
  provenance: PageProvenance;
}

interface FeedCounts {
  pages: number;
  entries_read: number;
  entries_in_window: number;
  unique_in_window: number;
  duplicate_versions: number;
  tombstones: number;
  entry_errors: number;
  /** Day counts (SOURCES.md §11): */
  initial_profile_on_date: number;
  initial_other_medium_on_date: number;
  any_cn_on_date: number;
  rectifications_on_date: number;
  profile_differs_on_date: number;
  candidates: number;
  review: number;
  discarded: number;
}

interface FeedAudit {
  feed: FeedId;
  label: string;
  head_url: string;
  mode: 'http' | 'zip+http';
  status: 'ok' | 'partial' | 'failed';
  error: string | null;
  consulted_at: string;
  zips: ZipInfo[];
  pages: (PageSourceInfo & { entries: number; tombstones: number; min_updated: string | null; max_updated: string | null; next: string | null })[];
  newest_entry: string | null;
  oldest_entry_read: string | null;
  counts: FeedCounts;
  entry_errors: { entry_id: string | null; message: string; page: string }[];
}

function emptyCounts(): FeedCounts {
  return {
    pages: 0,
    entries_read: 0,
    entries_in_window: 0,
    unique_in_window: 0,
    duplicate_versions: 0,
    tombstones: 0,
    entry_errors: 0,
    initial_profile_on_date: 0,
    initial_other_medium_on_date: 0,
    any_cn_on_date: 0,
    rectifications_on_date: 0,
    profile_differs_on_date: 0,
    candidates: 0,
    review: 0,
    discarded: 0,
  };
}

function itemKey(feed: FeedId, entryNum: string): string {
  return `placsp-${feed}-${entryNum}`;
}

function provenanceOf(src: PageSourceInfo): PageProvenance {
  return { page_url: src.url, origin: src.origin, raw_path: src.raw_path, page_sha256: src.sha256, zip_url: src.zip_url, zip_member: src.zip_member };
}

function compactSignals(rel: RelevanceInfo): string[] {
  const out = rel.cpv_hits.map((h) => `CPV ${h.code} (${h.tier}, ${h.where})`);
  for (const h of rel.keyword_hits) out.push(`«${h.term}» (${h.lang}, peso ${h.weight}, ${h.field})`);
  return out;
}

interface DiscardInput {
  key: string;
  feed: FeedId;
  record: ScrapedRecord;
  relation: Exclude<DayRelation, null>;
  publication: PublicationInfo;
  relevance: RelevanceInfo;
  budget: BudgetInfo;
  decision: Decision;
  provenance: PageProvenance;
}

function discardedItem(i: DiscardInput): DiscardedItem {
  const reason = i.decision.discard_reason ?? 'sin_senal_tic';
  return {
    key: i.key,
    feed: i.feed,
    entry_id: i.record.entry_id,
    official_url: i.record.link,
    folder_id: i.record.folder_id,
    title: i.record.title,
    contracting_body: i.record.party.name,
    status_code: i.record.status_code,
    relation: i.relation,
    initial: i.publication.initial,
    initial_source: i.publication.initial_source,
    budget_without_tax: i.budget.tax_exclusive,
    budget_status: i.budget.status,
    cpv: [...new Set([...i.record.project.cpv, ...i.record.lots.flatMap((l) => l.cpv)])],
    signal_strength: i.relevance.strength,
    signals: compactSignals(i.relevance),
    negatives: i.relevance.negative_hits.map((h) => `«${h.term}» (${h.reason}, ${h.field})`),
    reason,
    reason_label: DISCARD_REASONS[reason],
    notes: i.decision.notes,
    provenance: i.provenance,
  };
}

/** The three lists `scrape` writes for a date. */
export interface ScrapeLists {
  candidates: ScrapeItem[];
  review: ScrapeItem[];
  discarded: DiscardedItem[];
}

/** Original order of the outputs: feed order, then entry number. */
function byFeedAndEntry(a: { key: string; feed: FeedId }, b: { key: string; feed: FeedId }): number {
  const fa = FEED_IDS.indexOf(a.feed);
  const fb = FEED_IDS.indexOf(b.feed);
  if (fa !== fb) return fa - fb;
  const na = Number(a.key.slice(a.key.lastIndexOf('-') + 1));
  const nb = Number(b.key.slice(b.key.lastIndexOf('-') + 1));
  return na !== nb ? na - nb : a.key.localeCompare(b.key);
}

/**
 * D-033 · `--rescope`: the same selection with a limit equal to or lower than the one the lists
 * were written with. The budget test is the only step of `decide` that depends on the limit,
 * and a lower limit can only move a file towards `discarded`; so every file it can still select
 * was a candidate or in review, whose full record is kept. Those are decided again with the
 * same functions as a real extraction. The discarded keep their reason (none of them depends
 * on a limit that only goes down); their label is refreshed from DISCARD_REASONS.
 */
export function rescopeOutputs(prev: ScrapeLists, previousMax: number, maxBudget: number): ScrapeLists {
  if (!(maxBudget <= previousMax)) {
    throw new ArgError(`--rescope solo admite un límite igual o inferior al de la extracción (${previousMax} €); para subirlo hay que volver a extraer`);
  }
  const out: ScrapeLists = { candidates: [], review: [], discarded: prev.discarded.map((d) => ({ ...d, reason_label: DISCARD_REASONS[d.reason] })) };
  for (const item of [...prev.candidates, ...prev.review]) {
    const budget = assessBudget(item.record, maxBudget);
    const decision = decide({
      record: item.record,
      relation: item.relation,
      relevance: item.relevance,
      budget,
      deleted: item.deleted,
      maxBudget,
      profileDiffers: item.publication.profile_differs,
    });
    if (decision.section === 'discarded') out.discarded.push(discardedItem({ ...item, budget, decision }));
    else (decision.section === 'candidate' ? out.candidates : out.review).push({ ...item, budget, decision });
  }
  out.candidates.sort(byFeedAndEntry);
  out.review.sort(byFeedAndEntry);
  out.discarded.sort(byFeedAndEntry);
  return out;
}

const RESCOPE_NOTE_PREFIX = 'Selección recalculada con --rescope';

/** `scrape --rescope`: rewrites the four outputs of the date from themselves (no request). */
async function runRescope(ctx: CommandContext, date: string, maxBudget: number): Promise<number> {
  const { args, log, runId } = ctx;
  for (const flag of ['source', 'feeds', 'max-pages', 'offline']) {
    if (args.flags.has(flag)) throw new ArgError(`--rescope no admite --${flag}: reutiliza la extracción ya guardada`);
  }
  const outDir = processedDirFor(date);
  const read = <T>(name: string): T => {
    const file = path.join(outDir, name);
    try {
      return JSON.parse(readFileSync(file, 'utf8')) as T;
    } catch (err) {
      throw new ArgError(`--rescope necesita ${toRepoRelative(file)} (${(err as Error).message}); ejecuta antes pnpm run scrape`);
    }
  };
  type Header = { schema: string; analysis_date: string; max_budget: number; generated_at: string; run_id: string };
  const cand = read<Header & { items: ScrapeItem[] }>('scrape-candidates.json');
  const rev = read<Header & { items: ScrapeItem[] }>('scrape-review.json');
  const disc = read<Header & { items: DiscardedItem[] }>('scrape-discarded.json');
  const audit = read<Header & Record<string, unknown> & { feeds: FeedAudit[]; coverage_limitations: string[]; rescope?: Record<string, unknown> }>('scrape-audit.json');
  for (const f of [cand, rev, disc, audit]) {
    if (f.schema !== SCRAPE_SCHEMA || f.analysis_date !== date) throw new Error(`Las salidas de scrape de ${date} no son de este esquema o de esta fecha`);
    if (f.max_budget !== cand.max_budget || f.run_id !== cand.run_id) throw new Error(`Las salidas de scrape de ${date} no son de la misma ejecución: vuelve a extraer la fecha`);
  }
  const lists = rescopeOutputs({ candidates: cand.items, review: rev.items, discarded: disc.items }, cand.max_budget, maxBudget);

  const header = {
    schema: SCRAPE_SCHEMA,
    analysis_date: date,
    max_budget: maxBudget,
    budget_basis: 'sin_iva' as const,
    timezone: 'Europe/Madrid' as const,
    generated_at: new Date().toISOString(),
    run_id: runId,
  };
  // The first extraction is the one the data come from: keep it through repeated rescopes.
  const origin = audit.rescope ?? { extraction_run_id: audit.run_id, extraction_generated_at: audit.generated_at, extraction_max_budget: audit.max_budget };
  const countFor = (feed: FeedId) => ({
    candidates: lists.candidates.filter((i) => i.feed === feed).length,
    review: lists.review.filter((i) => i.feed === feed).length,
    discarded: lists.discarded.filter((i) => i.feed === feed).length,
  });
  const reasonCounts = new Map<string, number>();
  for (const d of lists.discarded) reasonCounts.set(d.reason, (reasonCounts.get(d.reason) ?? 0) + 1);
  const flagCounts = new Map<string, number>();
  for (const r of lists.review) for (const f of r.decision.review_flags) flagCounts.set(f, (flagCounts.get(f) ?? 0) + 1);
  const auditOut = {
    ...audit,
    ...header,
    rescope: origin,
    rule: { ...(audit['rule'] as object), discarded: DISCARD_REASONS },
    totals: {
      candidates: lists.candidates.length,
      review: lists.review.length,
      discarded: lists.discarded.length,
      review_flags: Object.fromEntries(flagCounts),
      discard_reasons: Object.fromEntries(reasonCounts),
    },
    feeds: audit.feeds.map((f) => ({ ...f, counts: { ...f.counts, ...countFor(f.feed) } })),
    coverage_limitations: [
      ...audit.coverage_limitations.filter((c) => !c.startsWith(RESCOPE_NOTE_PREFIX)),
      `${RESCOPE_NOTE_PREFIX} sin ninguna petición: límite de ${maxBudget} € sin IVA aplicado a la extracción del ${String(origin['extraction_generated_at'])} (hecha con un límite de ${String(origin['extraction_max_budget'])} €).`,
    ],
  };
  await writeJsonAtomic(path.join(outDir, 'scrape-candidates.json'), { ...header, count: lists.candidates.length, items: lists.candidates });
  await writeJsonAtomic(path.join(outDir, 'scrape-review.json'), { ...header, count: lists.review.length, items: lists.review });
  await writeJsonAtomic(path.join(outDir, 'scrape-discarded.json'), { ...header, count: lists.discarded.length, items: lists.discarded });
  await writeJsonAtomic(path.join(outDir, 'scrape-audit.json'), auditOut);
  log.info('scrape --rescope: fin', { date, from: cand.max_budget, to: maxBudget, candidates: lists.candidates.length, review: lists.review.length, discarded: lists.discarded.length });
  process.stdout.write(
    `scrape --rescope ${date}: límite ${cand.max_budget} € → ${maxBudget} € sin IVA → ${lists.candidates.length} candidatos, ${lists.review.length} en revisión, ${lists.discarded.length} descartados (sin peticiones)\n`,
  );
  return 0;
}

export async function run(ctx: CommandContext): Promise<number> {
  const { args, db, log, runId } = ctx;
  assertKnownFlags(args, COMMAND_FLAGS.scrape);
  const date = requireDate(args);
  const maxBudget = requireMaxBudget(args);
  if (getBool(args, 'rescope')) return runRescope(ctx, date, maxBudget);
  const source = getEnum(args, 'source', ['auto', 'http', 'zip'] as const) ?? 'auto';
  const maxPages = getInt(args, 'max-pages', { min: 1 }) ?? 400;
  const offline = getBool(args, 'offline');
  const feedList = getList(args, 'feeds') ?? [...FEED_IDS];
  for (const f of feedList) if (!isFeedId(f)) throw new ArgError(`Feed desconocido: ${f} (válidos: ${FEED_IDS.join(', ')})`);
  const feeds = feedList as FeedId[];
  const today = todayMadrid();
  if (date > today) throw new ArgError(`La fecha ${date} es futura (hoy es ${today} en Europe/Madrid)`);

  // SOURCES.md §3.3: monthly ZIP for anything older than ≈2 days, live chain otherwise.
  const useZip = source === 'zip' || (source === 'auto' && date <= addDays(today, -2));
  const dayStart = madridLocalToInstant(date, '00:00:00');
  const ref = loadRelevanceReference();
  const http = new HttpClient({ db, logger: log, runId });
  const startedAt = new Date().toISOString();
  log.info('scrape: inicio', { date, max_budget: maxBudget, source, use_zip: useZip, feeds, offline, day_start: dayStart.toISOString() });

  const candidates: ScrapeItem[] = [];
  const review: ScrapeItem[] = [];
  const discarded: DiscardedItem[] = [];
  const audits: FeedAudit[] = [];

  for (const feedId of feeds) {
    const feed = FEEDS[feedId];
    const audit: FeedAudit = {
      feed: feedId,
      label: feed.label,
      head_url: feed.headUrl,
      mode: useZip ? 'zip+http' : 'http',
      status: 'ok',
      error: null,
      consulted_at: new Date().toISOString(),
      zips: [],
      pages: [],
      newest_entry: null,
      oldest_entry_read: null,
      counts: emptyCounts(),
      entry_errors: [],
    };
    audits.push(audit);
    const flog = log.child({ feed: feedId });
    const stores: ZipPageStore[] = [];
    const latest = new Map<string, { ms: number; record: ScrapedRecord; src: PageSourceInfo }>();
    const tombstones = new Map<string, Tombstone>();
    try {
      if (useZip) {
        for (const month of monthsBetween(date, today)) {
          try {
            const store = await openMonthlyZip(feed, month, today.slice(0, 7).replace('-', ''), today, http, offline);
            stores.push(store);
            audit.zips.push(store.info);
            flog.info(`ZIP ${month} listo`, { path: store.info.path, members: store.info.members, bytes: store.info.bytes, from_cache: store.info.fromCache });
          } catch (err) {
            // Not fatal: the chain falls back to HTTP for the pages the ZIP would have served.
            flog.warn(`No se pudo usar el ZIP ${month}; las páginas se pedirán por HTTP`, { error: err });
            db.recordError({ runId, stage: 'scrape', ref: `${feedId}:zip:${month}`, message: (err as Error).message });
          }
        }
      }
      const fetcher = new PageFetcher({ feed, http, log: flog, zips: stores, offline });
      for await (const page of walkChain(fetcher, feed.headUrl, { stopBefore: dayStart, maxPages }, feedId)) {
        const { parsed, source: src } = page;
        // Offline replay: the data is as of the cached head page, not as of now.
        if (offline && src.is_head) audit.consulted_at = src.fetched_at;
        audit.counts.pages++;
        audit.counts.entries_read += parsed.entries.length;
        audit.counts.tombstones += parsed.tombstones.length;
        audit.counts.entry_errors += parsed.entry_errors.length;
        for (const e of parsed.entry_errors) audit.entry_errors.push({ ...e, page: src.url });
        audit.pages.push({
          ...src,
          entries: parsed.entries.length,
          tombstones: parsed.tombstones.length,
          min_updated: page.min_updated,
          max_updated: page.max_updated,
          next: parsed.next,
        });
        if (audit.newest_entry === null && page.max_updated !== null) audit.newest_entry = page.max_updated;
        if (page.min_updated !== null) audit.oldest_entry_read = page.min_updated;
        db.upsertFeedPage({
          url: src.url,
          feed: feedId,
          page_updated: parsed.updated,
          next_url: parsed.next,
          entry_count: parsed.entries.length,
          min_entry_updated: page.min_updated,
          max_entry_updated: page.max_updated,
          raw_path: src.raw_path,
          sha256: src.sha256,
          is_head: src.is_head,
          status: 'parsed',
          fetched_at: src.fetched_at,
          parsed_at: new Date().toISOString(),
          run_id: runId,
        });
        for (const t of parsed.tombstones) {
          const prev = tombstones.get(t.ref);
          if (!prev || Date.parse(t.when) > Date.parse(prev.when)) tombstones.set(t.ref, t);
        }
        for (const rec of parsed.entries) {
          const ms = Date.parse(rec.updated);
          if (!Number.isFinite(ms) || ms < dayStart.getTime()) continue; // last change before D: cannot be published on D
          audit.counts.entries_in_window++;
          const prev = latest.get(rec.entry_id);
          if (prev && prev.ms >= ms) {
            audit.counts.duplicate_versions++;
            continue;
          }
          if (prev) audit.counts.duplicate_versions++;
          latest.set(rec.entry_id, { ms, record: rec, src });
        }
        flog.info(`página ${audit.counts.pages}: ${src.name} (${src.origin})`, { entries: parsed.entries.length, min_updated: page.min_updated });
      }
    } catch (err) {
      audit.status = audit.counts.pages > 0 ? 'partial' : 'failed';
      audit.error = (err as Error).message;
      flog.error('Lectura del feed incompleta', { error: err });
      db.recordError({ runId, stage: 'scrape', ref: feedId, message: (err as Error).message });
    } finally {
      for (const s of stores) s.close();
    }

    audit.counts.unique_in_window = latest.size;
    const ordered = [...latest.values()].sort((a, b) => Number(a.record.entry_num) - Number(b.record.entry_num));
    for (const { record, src } of ordered) {
      const pub = publicationInfo(record);
      if (pub.cn_dates_any.includes(date)) audit.counts.any_cn_on_date++;
      const relation = relationToDate(pub, date);
      if (relation === null) continue;
      if (relation === 'initial') {
        if (pub.initial_source === 'perfil') audit.counts.initial_profile_on_date++;
        else audit.counts.initial_other_medium_on_date++;
        if (pub.profile_differs) audit.counts.profile_differs_on_date++;
      } else {
        audit.counts.rectifications_on_date++;
      }
      const tomb = tombstones.get(record.entry_id);
      const deleted = tomb && Date.parse(tomb.when) > Date.parse(record.updated) ? { when: tomb.when, comment: tomb.comment } : null;
      const relevance = assessRelevance(record, ref);
      const budget = assessBudget(record, maxBudget);
      const decision = decide({ record, relation, relevance, budget, deleted, maxBudget, profileDiffers: pub.profile_differs });
      const key = itemKey(feedId, record.entry_num);
      const provenance = provenanceOf(src);
      db.upsertEntry({
        feed: feedId,
        entry_id: record.entry_id,
        updated: record.updated,
        page_url: src.url,
        folder_id: record.folder_id,
        status_code: record.status_code,
        deleted: deleted !== null,
        title: record.title,
        entry_sha256: sha256(JSON.stringify(record)),
        data_json: JSON.stringify({ section: decision.section, flags: decision.review_flags, reason: decision.discard_reason }),
        run_id: runId,
      });
      if (decision.section === 'discarded') {
        audit.counts.discarded++;
        discarded.push(discardedItem({ key, feed: feedId, record, relation, publication: pub, relevance, budget, decision, provenance }));
        continue;
      }
      const item: ScrapeItem = {
        key,
        feed: feedId,
        platform: feed.platform,
        entry_id: record.entry_id,
        updated: record.updated,
        official_url: record.link,
        relation,
        publication: pub,
        relevance,
        budget,
        decision,
        deleted,
        provenance,
        record,
      };
      if (decision.section === 'candidate') {
        audit.counts.candidates++;
        candidates.push(item);
      } else {
        audit.counts.review++;
        review.push(item);
      }
    }
    db.setCheckpoint('scrape', `${date}:${feedId}`, { status: audit.status, pages: audit.counts.pages, finished_at: new Date().toISOString() }, runId);
    flog.info(`feed ${feedId}: ${audit.status}`, { counts: audit.counts });
  }

  // ── Outputs ──────────────────────────────────────────────────────────────────
  const outDir = processedDirFor(date);
  const header = {
    schema: SCRAPE_SCHEMA,
    analysis_date: date,
    max_budget: maxBudget,
    budget_basis: 'sin_iva' as const,
    timezone: 'Europe/Madrid' as const,
    generated_at: new Date().toISOString(),
    run_id: runId,
  };
  const reasonCounts = new Map<string, number>();
  for (const d of discarded) reasonCounts.set(d.reason, (reasonCounts.get(d.reason) ?? 0) + 1);
  const flagCounts = new Map<string, number>();
  for (const r of review) for (const f of r.decision.review_flags) flagCounts.set(f, (flagCounts.get(f) ?? 0) + 1);
  const failed = audits.filter((a) => a.status !== 'ok');
  const coverage: string[] = [
    'Fuentes consultadas: feeds 643 (perfiles del contratante alojados en PLACSP), 1044 (plataformas autonómicas agregadas: Cataluña, País Vasco, Andalucía, Madrid, Galicia, Navarra y La Rioja) y 1143 (contratos menores) de PLACSP.',
    'No se declara cobertura total: los órganos que publican solo fuera de PLACSP y de las plataformas agregadas no aparecen en estos feeds (SOURCES.md §9).',
    'La fecha de publicación es la del anuncio de licitación (DOC_CN) en el perfil del contratante (IssueDate, sin hora); si no hay perfil se usa el primer medio (SOURCES.md §12.2).',
    'Feed 1044: sin importe con IVA, sin importes ni CPV por lote, sin criterios ni solvencia en el XML; los lotes inferiores al límite solo se pueden detectar leyendo el pliego.',
    'Feed 1143: solo publica contratos menores ya resueltos; un menor abierto a ofertas que aún no se haya resuelto puede no aparecer.',
    'Filtro amplio por CPV y palabras clave: es una preselección; la decisión de si el objeto encaja corresponde a la revisión semántica (Fase 4).',
  ];
  if (offline) coverage.push('Extracción repetida en modo --offline desde la caché local: los datos corresponden a la última consulta real indicada en cada feed.');
  for (const a of audits) {
    if (a.newest_entry) coverage.push(`Feed ${a.feed}: entrada más reciente leída ${a.newest_entry}; datos hasta la consulta del ${a.consulted_at}.`);
    if (a.status !== 'ok') coverage.push(`Feed ${a.feed}: lectura ${a.status === 'failed' ? 'fallida' : 'parcial'} (${a.error}). Sus recuentos no son completos.`);
  }

  const auditOut = {
    ...header,
    command: 'scrape',
    started_at: startedAt,
    finished_at: new Date().toISOString(),
    params: { source, use_zip: useZip, feeds, max_pages: maxPages, day_start: dayStart.toISOString() },
    reference: ref.sources,
    rule: {
      publication: 'SOURCES.md §12.2: inicial = min(IssueDate de DOC_CN en medios «perfil»); si no hay, min(IssueDate de DOC_CN en cualquier medio). Rectificación = DOC_CN fechado D con inicial < D.',
      candidate: 'Publicación inicial = D, señal TIC (CPV core/related o palabra clave positiva), presupuesto sin IVA del XML > 0 y ≤ max_budget, sin flags de revisión.',
      review: 'Rectificaciones de D, contratos menores con anuncio de licitación, lotes ≤ max_budget en expedientes mayores, importes ambiguos (0, ausentes, no numéricos o suma de lotes > límite) y expedientes mayores con lotes sin importe (no verificables desde el XML).',
      discarded: DISCARD_REASONS,
    },
    totals: {
      candidates: candidates.length,
      review: review.length,
      discarded: discarded.length,
      review_flags: Object.fromEntries(flagCounts),
      discard_reasons: Object.fromEntries(reasonCounts),
    },
    feeds: audits,
    http: http.stats,
    coverage_limitations: coverage,
    errors: db.listErrors(runId).map((e) => ({ stage: e.stage, ref: e.ref, message: e.message })),
  };

  await writeJsonAtomic(path.join(outDir, 'scrape-candidates.json'), { ...header, count: candidates.length, items: candidates });
  await writeJsonAtomic(path.join(outDir, 'scrape-review.json'), { ...header, count: review.length, items: review });
  await writeJsonAtomic(path.join(outDir, 'scrape-discarded.json'), { ...header, count: discarded.length, items: discarded });
  await writeJsonAtomic(path.join(outDir, 'scrape-audit.json'), auditOut);

  const summary = {
    candidates: candidates.length,
    review: review.length,
    discarded: discarded.length,
    feeds: Object.fromEntries(audits.map((a) => [a.feed, { status: a.status, ...a.counts }])),
    out_dir: toRepoRelative(outDir),
  };
  log.info('scrape: fin', summary);
  process.stdout.write(
    [
      `scrape ${date} (límite ${maxBudget} € sin IVA) → ${toRepoRelative(outDir)}`,
      ...audits.map(
        (a) =>
          `  feed ${a.feed} [${a.status}] páginas ${a.counts.pages} · iniciales ${a.counts.initial_profile_on_date}+${a.counts.initial_other_medium_on_date} · con DOC_CN el día ${a.counts.any_cn_on_date} · rectificaciones ${a.counts.rectifications_on_date} · candidatos ${a.counts.candidates} · revisión ${a.counts.review} · descartados ${a.counts.discarded}`,
      ),
      `  total: ${candidates.length} candidatos, ${review.length} en revisión, ${discarded.length} descartados`,
      ...(failed.length > 0 ? [`  AVISO: lectura incompleta en ${failed.map((a) => a.feed).join(', ')} (ver scrape-audit.json)`] : []),
      '',
    ].join('\n'),
  );
  return failed.length > 0 ? 1 : 0;
}
