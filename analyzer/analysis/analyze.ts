/**
 * `pnpm run analyze --date=YYYY-MM-DD [--accept-drafts] [--keys=k1,k2]`  (Phases 6-7)
 *
 * 1. Text: extracts the text of every downloaded document of the kept files (PDF with
 *    PyMuPDF, DOCX, PDF/DOCX inside ZIP archives) → data/processed/<date>/text/<key>/<docId>.{json,txt}
 *    and text/index.json. Idempotent (re-extracts only when the source sha256 changes).
 * 2. Work for the agents: analysis/queue.json (official XML facts + documents to read) and a
 *    valid skeleton per file in analysis/templates/<key>.json (everything not_available).
 * 3. Reads the analyses persisted by the agents (ai/analysis/<key>.json, or the drafts in
 *    ai/analysis-draft/ with --accept-drafts), recomputes the derived fields (points check,
 *    difficulty scores, labels and status), validates them with the data contract and checks
 *    that every quote with a doc_id appears in the extracted text of that page.
 * 4. Writes analysis.json (normalised analyses + problems). Exit code 1 while any file is
 *    pending or invalid.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  computeDimensionDifficulty,
  computeGlobalDifficulty,
  computePointsCheck,
  collectProvenance,
  createTenderSkeleton,
  DEFAULT_DIFFICULTY_DISCLAIMER,
  DIFFICULTY_FACTOR_KEYS,
  DIFFICULTY_WEIGHTS,
  difficultyLabel,
  type DifficultyFactorKey,
} from '../../src/lib/schema.ts';
import { PATHS, processedDirFor, toRepoRelative } from '../../scraper/config.ts';
import { assertKnownFlags, getBool, getList, requireDate } from '../../scraper/lib/args.ts';
import { COMMAND_FLAGS } from '../../scraper/lib/flags.ts';
import { writeFileAtomic, writeJsonAtomic } from '../../scraper/lib/fs.ts';
import type { CommandContext } from '../../scraper/main.ts';
import type { DocumentResult } from '../../scraper/documents.ts';
import type { ScrapeItem } from '../../scraper/scrape.ts';
import type { ClassifiedItem } from '../classification/classify.ts';
import { AnalysisFileSchema, type AnalysisFile } from '../schemas.ts';
import { extractDocx, extractPdfs, inspectZip, isUpToDate, type TextFile, type TextJob } from '../text/extract.ts';

export const ANALYSIS_SCHEMA = 'impulsax-analysis/1';

export interface TextIndexEntry {
  doc_id: string;
  /** For documents extracted from a ZIP: id of the archive document. */
  parent_doc_id: string | null;
  type: DocumentResult['type'];
  title: string;
  url_official: string;
  local_path: string;
  sha256: string;
  format: string;
  text_json: string | null;
  text_txt: string | null;
  ok: boolean;
  pages: number | null;
  has_text: boolean | null;
  needs_ocr: boolean | null;
  note: string | null;
}

// ─────────────────────────────────────────────────────────────────────────────
// Quotes
// ─────────────────────────────────────────────────────────────────────────────

/** Normalisation used to compare a quote with the extracted text (tolerant to PDF line breaks). */
export function normalizeForQuote(s: string): string {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/­/g, '')
    .replace(/(\w)-\s*\n\s*(\w)/g, '$1$2')
    .replace(/[‘’´`]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/[‐-―]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

const compact = (s: string): string => normalizeForQuote(s).replace(/\s+/g, '');

/** Finds a quote in the pages of a text file. Returns the pages where it appears. */
export function findQuote(text: TextFile, quote: string): number[] {
  const qc = compact(quote);
  if (!qc) return [];
  const found = new Set<number>();
  const pages = (text.page_texts ?? []).map((p) => ({
    page: p.page,
    body: compact(p.text),
    tables: compact(p.tables.map((t) => t.map((r) => r.join(' ')).join('\n')).join('\n')),
  }));
  for (const [i, p] of pages.entries()) {
    // Body text and table text are searched separately: a quote must not "match" across the seam
    // where one ends and the other begins.
    if (p.body.includes(qc) || p.tables.includes(qc)) found.add(p.page);
    const next = pages[i + 1];
    if (!next || next.page !== p.page + 1 || qc.length < 2) continue;
    // Both sides are shorter than the quote, so a match necessarily spans the page break.
    const prefix = next.body.slice(0, qc.length - 1);
    const suffix = p.body.slice(1 - qc.length);
    const unhyphenated = /\w-$/.test(p.body) && /^\w/.test(prefix)
      ? p.body.slice(0, -1).slice(1 - qc.length) + prefix : '';
    if ((suffix + prefix).includes(qc) || unhyphenated.includes(qc)) {
      found.add(p.page);
      found.add(next.page);
    }
  }
  return [...found];
}

// ─────────────────────────────────────────────────────────────────────────────
// Derived fields
// ─────────────────────────────────────────────────────────────────────────────

type Json = Record<string, unknown>;

/** Recomputes the derived fields of an analysis file in place (raw JSON, before validation). */
export function normalizeDerived(raw: Json): Json {
  const criteria = raw['criteria'] as Json | undefined;
  if (criteria && Array.isArray(criteria['items'])) {
    const declared = (criteria['declared_total'] as Json | undefined)?.['value'];
    criteria['points_check'] = computePointsCheck(
      (criteria['items'] as Json[]).map((i) => ({ max_points: typeof i['max_points'] === 'number' ? i['max_points'] : null })),
      typeof declared === 'number' ? declared : null,
    );
  }
  const difficulty = raw['difficulty'] as Json | undefined;
  if (difficulty && Array.isArray(difficulty['factors'])) {
    const factors = difficulty['factors'] as Json[];
    for (const f of factors) {
      const key = f['key'] as DifficultyFactorKey;
      if ((DIFFICULTY_FACTOR_KEYS as readonly string[]).includes(key)) f['weight'] = DIFFICULTY_WEIGHTS[key];
    }
    const inputs = factors
      .filter((f) => (DIFFICULTY_FACTOR_KEYS as readonly string[]).includes(f['key'] as string))
      .map((f) => ({ key: f['key'] as DifficultyFactorKey, score: typeof f['score'] === 'number' ? (f['score'] as number) : null }));
    try {
      const g = computeGlobalDifficulty(inputs);
      const tech = computeDimensionDifficulty(inputs, 'technical');
      const adm = computeDimensionDifficulty(inputs, 'administrative');
      difficulty['global'] = { score: g.score, label: g.label };
      difficulty['technical'] = { score: tech.score, label: tech.label };
      difficulty['administrative'] = { score: adm.score, label: adm.label };
      difficulty['status'] = g.status;
    } catch {
      // Invalid scores (duplicates, out of range) are reported by the schema validation.
    }
    difficulty['origin'] = 'ai_generated';
    if (typeof difficulty['disclaimer'] !== 'string' || difficulty['disclaimer'].trim() === '') difficulty['disclaimer'] = DEFAULT_DIFFICULTY_DISCLAIMER;
    void difficultyLabel;
  }
  return raw;
}

// ─────────────────────────────────────────────────────────────────────────────
// Text index
// ─────────────────────────────────────────────────────────────────────────────

function txtOf(t: TextFile, title: string): string {
  const parts = [`# ${title}`, `# Fuente: ${t.source ?? ''} · ${t.extractor ?? ''} · páginas: ${t.pages ?? 0}${t.needs_ocr ? ' · SIN TEXTO (necesita OCR)' : ''}`];
  for (const p of t.page_texts ?? []) {
    parts.push(`\n=== página ${p.page} ===${p.images > 0 ? ` (imágenes: ${p.images})` : ''}`);
    parts.push(p.text.trim());
    for (const [i, table] of p.tables.entries()) {
      parts.push(`--- tabla ${i + 1} de la página ${p.page} ---`);
      for (const row of table) parts.push(row.join(' | '));
    }
  }
  return parts.join('\n') + '\n';
}

async function buildTextIndex(dir: string, items: { key: string; documents: DocumentResult[] }[]): Promise<Record<string, TextIndexEntry[]>> {
  const index: Record<string, TextIndexEntry[]> = {};
  const jobs: TextJob[] = [];
  const pendingEntries: { entry: TextIndexEntry; job: TextJob | null }[] = [];
  for (const item of items) {
    const list: TextIndexEntry[] = [];
    index[item.key] = list;
    for (const d of item.documents) {
      if (d.status !== 'downloaded' || d.local_path === null || d.sha256 === null) continue;
      const abs = path.join(PATHS.root, d.local_path);
      const textBase = path.join(dir, 'text', item.key);
      const base: TextIndexEntry = {
        doc_id: d.id,
        parent_doc_id: null,
        type: d.type,
        title: d.title,
        url_official: d.url_official,
        local_path: d.local_path,
        sha256: d.sha256,
        format: d.format ?? 'unknown',
        text_json: null,
        text_txt: null,
        ok: false,
        pages: null,
        has_text: null,
        needs_ocr: null,
        note: null,
      };
      const addJob = (entry: TextIndexEntry, file: string, format: 'pdf' | 'docx', sha: string): void => {
        const out = path.join(textBase, `${entry.doc_id}.json`);
        entry.text_json = toRepoRelative(out);
        entry.text_txt = toRepoRelative(path.join(textBase, `${entry.doc_id}.txt`));
        const job: TextJob = { key: item.key, docId: entry.doc_id, file, format, out, sha256: sha };
        if (!isUpToDate(out, sha)) jobs.push(job);
        pendingEntries.push({ entry, job });
        list.push(entry);
      };
      if (d.format === 'pdf') {
        addJob(base, abs, 'pdf', d.sha256);
      } else if (d.format === 'zip_or_office') {
        try {
          const z = await inspectZip(abs, path.dirname(abs), d.id);
          if (z.kind === 'docx') addJob({ ...base, format: 'docx' }, abs, 'docx', d.sha256);
          else if (z.kind === 'archive') {
            list.push({ ...base, format: 'zip', ok: true, note: `ZIP con ${z.members.length} documento(s) extraído(s)${z.skipped.length ? `; omitidos: ${z.skipped.slice(0, 10).join(', ')}` : ''}` });
            z.members.forEach((m, i) => {
              addJob(
                { ...base, doc_id: `${d.id}~${i}`, parent_doc_id: d.id, title: `${d.title} › ${m.name}`, local_path: toRepoRelative(m.file), sha256: m.sha256, format: m.format },
                m.file,
                m.format,
                m.sha256,
              );
            });
          } else list.push({ ...base, format: z.kind, note: `Formato ${z.kind} sin extracción de texto automática` });
        } catch (err) {
          list.push({ ...base, note: `No se pudo abrir el ZIP: ${(err as Error).message}` });
        }
      } else {
        list.push({ ...base, note: `Formato ${d.format ?? 'desconocido'} sin extracción de texto automática` });
      }
    }
  }
  extractPdfs(jobs);
  for (const j of jobs.filter((x) => x.format === 'docx')) await extractDocx(j);
  for (const { entry, job } of pendingEntries) {
    if (job === null) continue;
    const t = JSON.parse(readFileSync(job.out, 'utf8')) as TextFile;
    entry.ok = t.ok;
    entry.pages = t.pages ?? null;
    entry.has_text = t.has_text ?? null;
    entry.needs_ocr = t.needs_ocr ?? null;
    if (!t.ok) entry.note = t.error ?? 'Error de extracción';
    else if (t.needs_ocr) entry.note = 'El PDF no tiene capa de texto: pendiente de OCR (no se ha inventado su contenido)';
    const txtPath = path.join(PATHS.root, entry.text_txt as string);
    const txt = txtOf(t, entry.title);
    // Idempotent: only rewrite the agents' reading copy when its content changes.
    if (!existsSync(txtPath) || readFileSync(txtPath, 'utf8') !== txt) await writeFileAtomic(txtPath, txt);
  }
  return index;
}

// ─────────────────────────────────────────────────────────────────────────────
// Queue and templates
// ─────────────────────────────────────────────────────────────────────────────

function xmlFacts(it: ScrapeItem): Json {
  const r = it.record;
  return {
    folder_id: r.folder_id,
    status_code: r.status_code,
    contracting_body: r.party.name,
    title: r.title,
    official_url: r.link,
    procedure_code: r.process.procedure_code,
    contract_type_code: r.project.type_code,
    budget: { without_tax: r.project.budget.tax_exclusive?.raw ?? null, with_tax: r.project.budget.total?.raw ?? null, estimated_value: r.project.budget.estimated?.raw ?? null },
    lots: r.lots.map((l) => ({ id: l.id, name: l.name, without_tax: l.budget.tax_exclusive?.raw ?? null, with_tax: l.budget.total?.raw ?? null })),
    duration: r.project.duration,
    planned_period: { start: r.project.start_date, end: r.project.end_date },
    extension: r.project.extension,
    deadline: { date: r.process.deadline_date, time: r.process.deadline_time, note: 'Hora de España sin zona en el XML (SOURCES.md §4)' },
    submission_endpoint: r.terms.submission_endpoint,
    criteria_xml: r.terms.criteria,
    guarantees_xml: r.terms.guarantees,
    solvency_xml: { financial: r.terms.financial_criteria, technical: r.terms.technical_criteria, requirements: r.terms.specific_requirements, classifications: r.terms.required_classifications },
    publication: it.publication,
    review_flags: it.decision.review_flags,
  };
}

function templateFor(it: ScrapeItem, c: ClassifiedItem): AnalysisFile {
  const t = createTenderSkeleton({
    id: it.key,
    expediente: it.record.folder_id ?? it.key,
    title_full: it.record.title ?? it.key,
    title_short: it.record.title ?? it.key,
    contracting_body: { name: it.record.party.name ?? 'desconocido' },
    location: {},
    publication_date_initial: it.publication.initial ?? '2000-01-01',
    status: { code: 'X', label: 'X' },
    procedure: {},
    contract_type: {},
    cpv: [],
    categories: [],
    subcategories: [],
    official_url: 'https://contrataciondelestado.es/',
    platform: 'PLACSP',
    source_feed: 'x',
    lots: [],
  });
  const j = c.judgment;
  return {
    key: it.key,
    reviewer: 'draft',
    model: 'PLANTILLA — sustituir',
    reviewed_at: '2026-01-01T00:00:00+01:00',
    fits_confirmed: j?.fits ?? 'uncertain',
    exclusion_reason: j?.exclusion_reason ?? null,
    categories: j?.categories ?? [],
    subcategories: j?.subcategories ?? [],
    documents_read: [],
    what: t.what,
    money: t.money,
    criteria: t.criteria,
    deadline: t.deadline,
    solvency: t.solvency,
    difficulty: t.difficulty,
    notes: [],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Validation
// ─────────────────────────────────────────────────────────────────────────────

export interface AnalysisCheck {
  key: string;
  /** `no_documents`: nothing was downloaded, so there are no pliegos to analyse (not blocking). */
  status: 'valid' | 'invalid' | 'pending' | 'no_documents';
  file: string | null;
  problems: string[];
  warnings: string[];
  analysis: AnalysisFile | null;
}

/**
 * The wording of the documents (document_naming) must be literally inside one of its own quotes,
 * which are then checked against their pages like every other quote.
 */
export function documentNamingProblems(naming: readonly { in_documents: string; sources: readonly { quote?: string | undefined }[] }[]): string[] {
  const problems: string[] = [];
  naming.forEach((n, i) => {
    const needle = normalizeForQuote(n.in_documents);
    if (!n.sources.some((s) => s.quote !== undefined && normalizeForQuote(s.quote).includes(needle))) {
      problems.push(`document_naming.${i}: «${n.in_documents}» no aparece en ninguna de sus citas`);
    }
  });
  return problems;
}

export function validateAnalysis(raw: unknown, key: string, docs: TextIndexEntry[], root: string): Omit<AnalysisCheck, 'file' | 'status'> & { ok: boolean } {
  const problems: string[] = [];
  const warnings: string[] = [];
  if (raw === null || typeof raw !== 'object') return { key, ok: false, problems: ['El archivo no es un objeto JSON'], warnings, analysis: null };
  const parsed = AnalysisFileSchema.safeParse(normalizeDerived(raw as Json));
  if (!parsed.success) {
    return { key, ok: false, problems: parsed.error.issues.slice(0, 40).map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`), warnings, analysis: null };
  }
  const a = parsed.data;
  if (a.key !== key) problems.push(`key "${a.key}" ≠ ${key}`);
  if (a.fits_confirmed === 'no' && a.exclusion_reason === null) problems.push('fits_confirmed = "no" exige exclusion_reason');
  if (a.fits_confirmed !== 'no' && a.exclusion_reason !== null) problems.push('exclusion_reason solo con fits_confirmed = "no"');
  if (a.fits_confirmed === 'yes' && a.categories.length === 0) problems.push('fits_confirmed = "yes" exige al menos una categoría');
  problems.push(...documentNamingProblems(a.document_naming ?? []));
  if (a.fits_confirmed === 'yes' && a.solvency.solo_bidder === undefined) {
    warnings.push('solvency.solo_bidder: falta la valoración para una persona sola (D-032); la ficha la mostrará como «sin valorar»');
  }
  const byId = new Map(docs.map((d) => [d.doc_id, d]));
  for (const id of a.documents_read) if (!byId.has(id)) problems.push(`documents_read: "${id}" no existe en text/index.json para ${key}`);
  const cache = new Map<string, TextFile | null>();
  const textOf = (d: TextIndexEntry): TextFile | null => {
    if (d.text_json === null) return null;
    if (!cache.has(d.doc_id)) cache.set(d.doc_id, existsSync(path.join(root, d.text_json)) ? (JSON.parse(readFileSync(path.join(root, d.text_json), 'utf8')) as TextFile) : null);
    return cache.get(d.doc_id) ?? null;
  };
  for (const { path: at, p } of collectProvenance(a)) {
    const where = at.join('.');
    if (p.doc_id === undefined) continue;
    const d = byId.get(p.doc_id);
    if (!d) {
      problems.push(`${where}: doc_id "${p.doc_id}" no existe para ${key}`);
      continue;
    }
    if (p.quote === undefined) continue;
    const t = textOf(d);
    if (t === null || !t.ok || t.needs_ocr) {
      warnings.push(`${where}: la cita no se puede contrastar (documento sin texto extraído)`);
      continue;
    }
    const pages = findQuote(t, p.quote);
    if (pages.length === 0) problems.push(`${where}: la cita «${p.quote.slice(0, 80)}» no aparece en ${p.doc_id}`);
    else if (p.page !== undefined && !pages.includes(p.page)) {
      problems.push(`${where}: la cita aparece en la(s) página(s) ${pages.join(', ')} de ${p.doc_id}, no en la ${p.page}`);
    }
  }
  return { key, ok: problems.length === 0, problems, warnings, analysis: a };
}

function readJsonFile<T>(file: string, hint: string): T {
  if (!existsSync(file)) throw new Error(`Falta ${toRepoRelative(file)}: ${hint}`);
  return JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, '')) as T;
}

export async function run(ctx: CommandContext): Promise<number> {
  const { args, log, runId } = ctx;
  assertKnownFlags(args, COMMAND_FLAGS.analyze);
  const date = requireDate(args);
  const acceptDrafts = getBool(args, 'accept-drafts');
  const onlyKeys = getList(args, 'keys');
  const dir = processedDirFor(date);
  const docs = readJsonFile<{ items: { key: string; classification_status: string; documents: DocumentResult[] }[] }>(path.join(dir, 'documents.json'), 'ejecuta antes pnpm run download-documents');
  const classification = readJsonFile<{ items: ClassifiedItem[] }>(path.join(dir, 'classification.json'), 'ejecuta antes pnpm run classify');
  const scrape = new Map<string, ScrapeItem>();
  for (const f of ['scrape-candidates.json', 'scrape-review.json']) {
    for (const it of readJsonFile<{ items: ScrapeItem[] }>(path.join(dir, f), 'ejecuta antes pnpm run scrape').items) scrape.set(it.key, it);
  }
  const items = docs.items.filter((i) => onlyKeys === undefined || onlyKeys.includes(i.key));

  // 1. Text
  const index = await buildTextIndex(dir, items);
  const header = { schema: ANALYSIS_SCHEMA, analysis_date: date, generated_at: new Date().toISOString(), run_id: runId };
  if (onlyKeys === undefined) await writeJsonAtomic(path.join(dir, 'text', 'index.json'), { ...header, items: index });

  // 2. Queue and templates
  const queue = [];
  for (const it of items) {
    const s = scrape.get(it.key);
    const c = classification.items.find((x) => x.key === it.key);
    if (!s || !c) continue;
    const templatePath = path.join(dir, 'analysis', 'templates', `${it.key}.json`);
    const template = `${JSON.stringify(templateFor(s, c), null, 2)}
`;
    if (!existsSync(templatePath) || readFileSync(templatePath, 'utf8') !== template) await writeFileAtomic(templatePath, template);
    queue.push({
      key: it.key,
      classification: c.judgment === null ? null : { fits: c.judgment.fits, categories: c.judgment.categories, subcategories: c.judgment.subcategories, rationale: c.judgment.rationale },
      xml: xmlFacts(s),
      documents: (index[it.key] ?? []).map((d) => ({ doc_id: d.doc_id, type: d.type, title: d.title, pages: d.pages, has_text: d.has_text, needs_ocr: d.needs_ocr, text: d.text_txt, pdf: d.local_path, note: d.note })),
      documents_unavailable: it.documents.filter((d) => d.status !== 'downloaded').map((d) => ({ doc_id: d.id, type: d.type, title: d.title, status: d.status, note: d.note })),
      template: toRepoRelative(templatePath),
      draft: `data/processed/${date}/ai/analysis-draft/${it.key}.json`,
      verified: `data/processed/${date}/ai/analysis/${it.key}.json`,
    });
  }
  if (onlyKeys === undefined) await writeJsonAtomic(path.join(dir, 'analysis', 'queue.json'), { ...header, count: queue.length, items: queue });

  // 3-4. Validation of the agents' analyses
  const checks: AnalysisCheck[] = [];
  for (const it of items) {
    const verifiedFile = path.join(dir, 'ai', 'analysis', `${it.key}.json`);
    const draftFile = path.join(dir, 'ai', 'analysis-draft', `${it.key}.json`);
    const file = existsSync(verifiedFile) ? verifiedFile : acceptDrafts && existsSync(draftFile) ? draftFile : null;
    if (file === null) {
      if (!it.documents.some((d) => d.status === 'downloaded')) {
        const why = it.documents.length === 0 ? 'el XML no enlaza ningún documento' : `${it.documents.length} documento(s) no disponibles en origen`;
        checks.push({ key: it.key, status: 'no_documents', file: null, problems: [`Sin documentos descargados (${why}): no hay pliegos que analizar`], warnings: [], analysis: null });
      } else {
        checks.push({ key: it.key, status: 'pending', file: null, problems: [existsSync(draftFile) ? 'Solo hay borrador (falta la verificación)' : 'Sin análisis todavía'], warnings: [], analysis: null });
      }
      continue;
    }
    let raw: unknown;
    try {
      raw = JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, ''));
    } catch (err) {
      checks.push({ key: it.key, status: 'invalid', file: toRepoRelative(file), problems: [`JSON no válido: ${(err as Error).message}`], warnings: [], analysis: null });
      continue;
    }
    const v = validateAnalysis(raw, it.key, index[it.key] ?? [], PATHS.root);
    if (file === verifiedFile && v.analysis !== null && v.analysis.reviewer !== 'verified') v.problems.push('El archivo verificado no tiene reviewer = "verified"');
    checks.push({ key: it.key, status: v.problems.length === 0 && v.analysis !== null ? 'valid' : 'invalid', file: toRepoRelative(file), problems: v.problems, warnings: v.warnings, analysis: v.analysis });
  }
  const counts = { valid: 0, invalid: 0, pending: 0, no_documents: 0 };
  for (const c of checks) counts[c.status]++;
  const allDocs = Object.values(index).flat();
  const textCounts = {
    documents_with_text: allDocs.filter((d) => d.ok && d.has_text).length,
    needs_ocr: allDocs.filter((d) => d.needs_ocr).length,
    without_extraction: allDocs.filter((d) => !d.ok).length,
  };
  if (onlyKeys === undefined) await writeJsonAtomic(path.join(dir, 'analysis.json'), { ...header, accept_drafts: acceptDrafts, counts, text: textCounts, items: checks });
  log.info('analyze: fin', { counts, text: textCounts });
  const blocking = checks.filter((c) => c.status === 'invalid' || c.status === 'pending');
  const withoutDocs = checks.filter((c) => c.status === 'no_documents');
  process.stdout.write(
    [
      `analyze ${date}${onlyKeys ? ` (solo ${onlyKeys.join(', ')})` : ''}`,
      `  texto: ${textCounts.documents_with_text} documentos con texto · ${textCounts.needs_ocr} sin capa de texto (OCR pendiente) · ${textCounts.without_extraction} sin extracción`,
      `  análisis: válidos ${counts.valid} · no válidos ${counts.invalid} · pendientes ${counts.pending} · sin documentos ${counts.no_documents}`,
      ...blocking.slice(0, 20).flatMap((b) => [`  - ${b.key} [${b.status}]`, ...b.problems.slice(0, 8).map((p) => `      ${p}`)]),
      ...withoutDocs.map((b) => `  · ${b.key}: ${b.problems[0] ?? 'sin documentos'}`),
      '',
    ].join('\n'),
  );
  return blocking.length > 0 ? 1 : 0;
}
