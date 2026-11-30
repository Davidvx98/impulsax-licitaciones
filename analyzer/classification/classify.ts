/**
 * `pnpm run classify --date=YYYY-MM-DD [--accept-drafts]`  (Phase 4)
 *
 * 1. Reads the broad-filter outputs (scrape-candidates.json, scrape-review.json).
 * 2. Removes duplicates across feeds (same file number + same contracting body, SOURCES.md §12.3).
 * 3. Writes the semantic-review queue: data/processed/<date>/classify/queue.json.
 * 4. Reads the AI judgments persisted by the agents, one file per file number:
 *      data/processed/<date>/ai/classification/<key>.json        (verified by the supervisor)
 *      data/processed/<date>/ai/classification-draft/<key>.json  (executor draft)
 *    validates them (analyzer/schemas.ts) and checks that every evidence quote appears
 *    LITERALLY in the official record (an invented quote invalidates the judgment).
 * 5. Writes data/processed/<date>/classification.json.
 *
 * Exit code 1 while any item lacks a valid verified judgment (drafts count only with
 * --accept-drafts): the pipeline must not continue on an incomplete semantic review.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { ReviewFlag } from '../../src/lib/schema.ts';
import { processedDirFor, toRepoRelative } from '../../scraper/config.ts';
import { assertKnownFlags, getBool, requireDate } from '../../scraper/lib/args.ts';
import { COMMAND_FLAGS } from '../../scraper/lib/flags.ts';
import { writeJsonAtomic } from '../../scraper/lib/fs.ts';
import type { CommandContext } from '../../scraper/main.ts';
import type { ScrapeItem } from '../../scraper/scrape.ts';
import { ClassificationJudgmentSchema, EXCLUSION_REASON_LABELS, type ClassificationJudgment } from '../schemas.ts';

export const CLASSIFY_SCHEMA = 'impulsax-classify/1';

interface ScrapeFile {
  analysis_date: string;
  max_budget: number;
  items: ScrapeItem[];
}

export interface QueueItem {
  key: string;
  section: 'candidate' | 'review';
  review_flags: ReviewFlag[];
  feed: string;
  official_url: string | null;
  folder_id: string | null;
  contracting_body: string | null;
  title: string | null;
  project: string | null;
  lots: { id: string; name: string | null; budget_without_tax: number | null }[];
  cpv: { code: string; label: string | null; where: string }[];
  contract_type_code: string | null;
  budget_without_tax: number | null;
  signal_strength: string;
  keyword_hits: string[];
  negative_hits: string[];
  hints: { categories: string[]; subcategories: string[] };
}

export type ClassificationStatus = 'selected' | 'excluded' | 'uncertain' | 'pending' | 'invalid';

export interface ClassifiedItem {
  key: string;
  section: 'candidate' | 'review';
  review_flags: ReviewFlag[];
  status: ClassificationStatus;
  judgment: ClassificationJudgment | null;
  judgment_file: string | null;
  exclusion_label: string | null;
  problems: string[];
}

/** Whitespace-collapsed, NFC, lower-case form used to check literal quotes. */
export function quoteForm(text: string): string {
  return text.normalize('NFC').replace(/\s+/g, ' ').trim().toLowerCase();
}

function cpvLabelOf(item: ScrapeItem, code: string): string | null {
  return item.relevance.cpv_hits.find((h) => h.code.slice(0, 8) === code)?.label ?? null;
}

/** Checks every evidence quote against the official record. Returns the problems found. */
export function checkEvidence(j: Pick<ClassificationJudgment, 'evidence'>, item: ScrapeItem): string[] {
  const problems: string[] = [];
  const r = item.record;
  for (const [i, e] of j.evidence.entries()) {
    let source: string | null = null;
    if (e.field === 'title') source = r.title;
    else if (e.field === 'project') source = r.project.name;
    else if (e.field.startsWith('lot:')) source = r.lots.find((l) => l.id === e.field.slice(4))?.name ?? null;
    else if (e.field.startsWith('cpv:')) {
      const code = e.field.slice(4);
      const present = [...r.project.cpv, ...r.lots.flatMap((l) => l.cpv)].some((c) => c.slice(0, 8) === code);
      if (!present) {
        problems.push(`evidence[${i}]: el CPV ${code} no está en el expediente`);
        continue;
      }
      source = `${code} ${cpvLabelOf(item, code) ?? ''}`;
    }
    if (source === null) {
      problems.push(`evidence[${i}]: el campo ${e.field} no existe en el expediente`);
      continue;
    }
    if (!quoteForm(source).includes(quoteForm(e.quote))) {
      problems.push(`evidence[${i}]: la cita «${e.quote}» no aparece literalmente en ${e.field}`);
    }
  }
  return problems;
}

export function toQueueItem(item: ScrapeItem): QueueItem {
  const r = item.record;
  return {
    key: item.key,
    section: item.decision.section === 'candidate' ? 'candidate' : 'review',
    review_flags: item.decision.review_flags,
    feed: item.feed,
    official_url: item.official_url,
    folder_id: r.folder_id,
    contracting_body: r.party.name,
    title: r.title,
    project: r.project.name !== r.title ? r.project.name : null,
    lots: r.lots.map((l) => ({ id: l.id, name: l.name, budget_without_tax: l.budget.tax_exclusive?.value ?? null })),
    cpv: [
      ...r.project.cpv.map((code) => ({ code, label: cpvLabelOf(item, code.slice(0, 8)), where: 'project' })),
      ...r.lots.flatMap((l) => l.cpv.map((code) => ({ code, label: cpvLabelOf(item, code.slice(0, 8)), where: `lot:${l.id}` }))),
    ],
    contract_type_code: r.project.type_code,
    budget_without_tax: item.budget.tax_exclusive,
    signal_strength: item.relevance.strength,
    keyword_hits: [...new Set(item.relevance.keyword_hits.map((h) => `${h.term} (${h.field})`))],
    negative_hits: [...new Set(item.relevance.negative_hits.map((h) => `${h.term} (${h.reason})`))],
    hints: { categories: item.relevance.categories_hint, subcategories: item.relevance.subcategories_hint },
  };
}

function dedupeKey(item: ScrapeItem): string | null {
  const folder = item.record.folder_id;
  const body = item.record.party.name;
  if (folder === null || body === null) return null;
  return `${quoteForm(folder)}|${quoteForm(body)}`;
}

/** Keeps the first item of each (file number, body) pair; feed 643 wins over 1044 (richer data). */
export function dedupe(items: ScrapeItem[]): { kept: ScrapeItem[]; removed: { key: string; duplicate_of: string }[] } {
  const order: Record<string, number> = { '643': 0, '1044': 1, '1143': 2 };
  const sorted = [...items].sort((a, b) => (order[a.feed] ?? 9) - (order[b.feed] ?? 9) || a.key.localeCompare(b.key));
  const seen = new Map<string, string>();
  const kept: ScrapeItem[] = [];
  const removed: { key: string; duplicate_of: string }[] = [];
  for (const it of sorted) {
    const k = dedupeKey(it);
    const first = k === null ? undefined : seen.get(k);
    if (first !== undefined) {
      removed.push({ key: it.key, duplicate_of: first });
      continue;
    }
    if (k !== null) seen.set(k, it.key);
    kept.push(it);
  }
  kept.sort((a, b) => a.key.localeCompare(b.key));
  return { kept, removed };
}

function readJudgment(file: string): { judgment: ClassificationJudgment | null; problems: string[] } {
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
  } catch (err) {
    return { judgment: null, problems: [`JSON no válido: ${(err as Error).message}`] };
  }
  const parsed = ClassificationJudgmentSchema.safeParse(raw);
  if (!parsed.success) return { judgment: null, problems: parsed.error.issues.map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`) };
  return { judgment: parsed.data, problems: [] };
}

export function classifyItem(item: ScrapeItem, dir: string, acceptDrafts: boolean): ClassifiedItem {
  const section = item.decision.section === 'candidate' ? 'candidate' : 'review';
  const base = { key: item.key, section, review_flags: item.decision.review_flags } as const;
  const verifiedFile = path.join(dir, 'ai', 'classification', `${item.key}.json`);
  const draftFile = path.join(dir, 'ai', 'classification-draft', `${item.key}.json`);
  const file = existsSync(verifiedFile) ? verifiedFile : acceptDrafts && existsSync(draftFile) ? draftFile : null;
  if (file === null) {
    const note = existsSync(draftFile) ? 'Solo hay borrador (falta la verificación del supervisor)' : 'Sin juicio semántico todavía';
    return { ...base, status: 'pending', judgment: null, judgment_file: null, exclusion_label: null, problems: [note] };
  }
  const { judgment, problems } = readJudgment(file);
  const rel = toRepoRelative(file);
  if (judgment === null) return { ...base, status: 'invalid', judgment: null, judgment_file: rel, exclusion_label: null, problems };
  const more = [...(judgment.key !== item.key ? [`key "${judgment.key}" ≠ archivo ${item.key}`] : []), ...checkEvidence(judgment, item)];
  if (file === verifiedFile && judgment.reviewer !== 'verified') more.push('El archivo verificado no tiene reviewer = "verified"');
  if (more.length > 0) return { ...base, status: 'invalid', judgment, judgment_file: rel, exclusion_label: null, problems: more };
  const status: ClassificationStatus = judgment.fits === 'yes' ? 'selected' : judgment.fits === 'no' ? 'excluded' : 'uncertain';
  return {
    ...base,
    status,
    judgment,
    judgment_file: rel,
    exclusion_label: judgment.exclusion_reason === null ? null : EXCLUSION_REASON_LABELS[judgment.exclusion_reason],
    problems: [],
  };
}

function readScrapeFile(file: string): ScrapeFile {
  if (!existsSync(file)) throw new Error(`Falta ${toRepoRelative(file)}: ejecuta antes pnpm run scrape`);
  return JSON.parse(readFileSync(file, 'utf8')) as ScrapeFile;
}

export async function run(ctx: CommandContext): Promise<number> {
  const { args, log, runId } = ctx;
  assertKnownFlags(args, COMMAND_FLAGS.classify);
  const date = requireDate(args);
  const acceptDrafts = getBool(args, 'accept-drafts');
  const dir = processedDirFor(date);
  const cand = readScrapeFile(path.join(dir, 'scrape-candidates.json'));
  const rev = readScrapeFile(path.join(dir, 'scrape-review.json'));
  if (cand.analysis_date !== date || rev.analysis_date !== date) throw new Error('Los archivos del scrape no corresponden a la fecha pedida');

  const { kept, removed } = dedupe([...cand.items, ...rev.items]);
  const queue = kept.map(toQueueItem);
  const header = { schema: CLASSIFY_SCHEMA, analysis_date: date, max_budget: cand.max_budget, generated_at: new Date().toISOString(), run_id: runId };
  await writeJsonAtomic(path.join(dir, 'classify', 'queue.json'), {
    ...header,
    instructions:
      'Cola de revisión semántica (SPEC §6 y §9). Un juicio por expediente en ai/classification-draft/<key>.json (ejecutor) y ai/classification/<key>.json (supervisor), con el formato de analyzer/schemas.ts › ClassificationJudgmentSchema. Las citas de evidence deben ser literales del título, objeto, lote o etiqueta CPV.',
    count: queue.length,
    items: queue,
  });

  const items = kept.map((it) => classifyItem(it, dir, acceptDrafts));
  const counts: Record<ClassificationStatus, number> = { selected: 0, excluded: 0, uncertain: 0, pending: 0, invalid: 0 };
  for (const it of items) counts[it.status]++;
  await writeJsonAtomic(path.join(dir, 'classification.json'), {
    ...header,
    accept_drafts: acceptDrafts,
    counts,
    duplicates_removed: removed,
    items,
  });

  const blocking = items.filter((i) => i.status === 'pending' || i.status === 'invalid');
  log.info('classify: fin', { counts, duplicates: removed.length, queue: queue.length });
  process.stdout.write(
    [
      `classify ${date} → ${toRepoRelative(path.join(dir, 'classification.json'))}`,
      `  cola: ${queue.length} expedientes (${removed.length} duplicados eliminados) → ${toRepoRelative(path.join(dir, 'classify', 'queue.json'))}`,
      `  seleccionados ${counts.selected} · excluidos ${counts.excluded} · dudosos ${counts.uncertain} · pendientes ${counts.pending} · no válidos ${counts.invalid}`,
      ...blocking.slice(0, 15).map((b) => `  - ${b.key} [${b.status}] ${b.problems.join('; ')}`),
      ...(blocking.length > 15 ? [`  … y ${blocking.length - 15} más`] : []),
      '',
    ].join('\n'),
  );
  return blocking.length > 0 ? 1 : 0;
}
