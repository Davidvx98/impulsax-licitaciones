/**
 * AI judgments of the daily update written with the Gemini API (D-023), in place of the
 * headless Claude Code session. Same files and same checks as the agents:
 *
 *  - classify: data/processed/<date>/ai/classification-draft/<key>.json (draft model) and
 *    ai/classification/<key>.json (verification model), from classify/queue.json.
 *  - analyze:  ai/analysis-draft/<key>.json and ai/analysis/<key>.json, from analysis/queue.json
 *    and the extracted text of the documents (PDFs without a text layer go attached).
 *
 * Two stages, like the project's model policy: a cheaper model drafts, a stronger one checks
 * the draft against the record or the documents. Every answer is validated in-process with
 * the same functions the pipeline uses (Zod schemas, literal quotes, doc_ids); on failure the
 * problems go back to the model up to MAX_REPAIRS times. Only valid answers are written, and
 * only by this module: the model has no tools and never touches the disk. After this,
 * `pnpm run classify` / `analyze` run again and decide (run.ts › stepWithAgent).
 * A short report goes to docs/agent-reports/daily/<date>-<kind>.md.
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { validateAnalysis, type TextIndexEntry } from '../../analyzer/analysis/analyze.ts';
import { checkEvidence, classifyItem, type QueueItem } from '../../analyzer/classification/classify.ts';
import { AnalysisFileSchema, ClassificationJudgmentSchema, EXCLUSION_REASON_LABELS, type AnalysisFile, type ClassificationJudgment } from '../../analyzer/schemas.ts';
import { CATEGORY_LABELS, SUBCATEGORY_LABELS } from '../../src/lib/taxonomy.ts';
import { PATHS } from '../config.ts';
import { toZonedDateTime } from '../lib/dates.ts';
import { writeFileAtomic, writeJsonAtomic } from '../lib/fs.ts';
import type { Logger } from '../lib/log.ts';
import type { ScrapeItem } from '../scrape.ts';
import { GeminiError, parseJsonText, type GeminiLike, type GeminiPart } from './gemini.ts';

export type Stage = 'draft' | 'verified';

const MINUTE_MS = 60_000;
/** Rounds in which validation problems go back to the model. */
export const MAX_REPAIRS = 2;
export const CLASSIFY_BATCH = 10;
const CLASSIFY_MAX_OUTPUT = 32_768;
const ANALYZE_MAX_OUTPUT = 65_536;
const CALL_TIMEOUT_MS = 15 * MINUTE_MS;
/** No request starts with less time than this before the run deadline. */
const MIN_CALL_MS = 3 * MINUTE_MS;
/** Extracted text sent per tender (~600k tokens), below the 1M-token context of the models. */
export const MAX_TEXT_CHARS = 2_400_000;
/** PDFs attached inline per request (base64 adds a third; the request limit is 20 MB). */
export const MAX_PDF_BYTES = 12 * 1024 * 1024;
/** Verified examples shown to the model (format and criterion only). */
const EXAMPLE_DATE = '2026-11-24';
const EXAMPLE_ANALYSIS_KEY = 'placsp-1143-21021735';
const META_KEYS = new Set(['reviewer', 'model', 'reviewed_at', 'changes']);
const SAFE_KEY = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const PROMPTS_DIR = path.join(PATHS.root, 'scraper', 'daily', 'prompts');

export interface GeminiTaskOptions {
  date: string;
  client: GeminiLike;
  models: { draft: string; verify: string };
  /** Epoch ms after which no request may still be running. */
  deadline: number;
  log: Logger;
  /** Project root holding data/ and docs/ (tests use a temporary one). */
  root?: string;
  now?: () => Date;
}

export interface TaskOutcome {
  pending: number;
  verified: number;
  failed: { key: string; problems: string[] }[];
  /** Why the task stopped before finishing (bad key, unknown model, no time left). */
  stopped: string | null;
}

interface Usage {
  calls: number;
  prompt: number;
  output: number;
  thoughts: number;
}

interface Ctx {
  o: GeminiTaskOptions;
  root: string;
  dir: string;
  usage: Usage;
  now: () => Date;
}

class OutOfTime extends Error {}

/** Errors after which no other request can succeed (bad request, key or model). */
export function isFatal(err: unknown): boolean {
  return err instanceof GeminiError && err.status !== null && [400, 401, 403, 404].includes(err.status);
}

function makeCtx(o: GeminiTaskOptions): Ctx {
  const root = o.root ?? PATHS.root;
  return { o, root, dir: path.join(root, 'data', 'processed', o.date), usage: { calls: 0, prompt: 0, output: 0, thoughts: 0 }, now: o.now ?? (() => new Date()) };
}

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, '')) as T;
}

function isObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function stripMeta(v: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(v).filter(([k]) => !META_KEYS.has(k)));
}

function chunks<T>(list: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

function jsonBlock(v: unknown): string {
  return `\`\`\`json\n${JSON.stringify(v, null, 1)}\n\`\`\``;
}

function fill(template: string, vars: Readonly<Record<string, string>>): string {
  return template.replace(/\{\{([A-Z_]+)\}\}/g, (m, k: string) => vars[k] ?? m);
}

async function ask(ctx: Ctx, stage: Stage, system: string, parts: GeminiPart[], maxOutputTokens: number): Promise<{ text: string; model: string }> {
  const left = ctx.o.deadline - Date.now();
  if (left < MIN_CALL_MS) throw new OutOfTime('No queda tiempo en esta ejecución para otra petición a Gemini');
  const model = stage === 'draft' ? ctx.o.models.draft : ctx.o.models.verify;
  const r = await ctx.o.client.generate({ model, system, parts, maxOutputTokens }, { timeoutMs: Math.min(CALL_TIMEOUT_MS, left) });
  ctx.usage.calls++;
  ctx.usage.prompt += r.usage.prompt;
  ctx.usage.output += r.usage.output;
  ctx.usage.thoughts += r.usage.thoughts;
  return { text: r.text, model: r.model };
}

function usageLine(u: Usage): string {
  return `Llamadas a la API: ${u.calls} · tokens de entrada ${u.prompt.toLocaleString('es-ES')} · de salida ${u.output.toLocaleString('es-ES')} · de razonamiento ${u.thoughts.toLocaleString('es-ES')}.`;
}

async function writeReport(ctx: Ctx, kind: 'classify' | 'analyze', lines: string[]): Promise<void> {
  const file = path.join(ctx.root, 'docs', 'agent-reports', 'daily', `${ctx.o.date}-${kind}.md`);
  await writeFileAtomic(file, `${lines.join('\n')}\n`);
}

// ─────────────────────────────────────────────────────────────────────────────
// Semantic review (classify)
// ─────────────────────────────────────────────────────────────────────────────

const CLASSIFY_ROLES: Readonly<Record<Stage, string>> = {
  draft: [
    '## Tu papel: borrador',
    '',
    'Escribes el primer juicio de cada expediente. Después, un supervisor lo revisará contra el registro oficial. No añadas `changes`.',
  ].join('\n'),
  verified: [
    '## Tu papel: supervisor',
    '',
    'Cada expediente trae el borrador de otro modelo (`borrador`, o `null` si no hay ninguno válido). Revísalo contra el registro oficial: el encaje, el motivo de exclusión, las categorías y que cada cita sea literal. Busca de forma activa los falsos negativos, es decir, los `no` que en realidad encajan.',
    '',
    'Devuelve el juicio final de cada expediente y añade `changes`: qué has corregido del borrador o, si no has tocado nada, «Sin cambios». Si no había borrador, decide desde cero e indícalo en `changes`.',
  ].join('\n'),
};

function taxonomyText(): string {
  return [
    'Categorías:',
    ...Object.entries(CATEGORY_LABELS).map(([slug, label]) => `- \`${slug}\`: ${label}`),
    '',
    'Subcategorías:',
    ...Object.entries(SUBCATEGORY_LABELS).map(([slug, label]) => `- \`${slug}\`: ${label}`),
  ].join('\n');
}

function classificationExamples(): string {
  const dir = path.join(PATHS.processed, EXAMPLE_DATE, 'ai', 'classification');
  if (!existsSync(dir)) return '[]';
  const picked = new Map<string, Record<string, unknown>>();
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.json')).sort()) {
    const j = readJson<Record<string, unknown>>(path.join(dir, f));
    const fits = String(j['fits']);
    if (!picked.has(fits)) picked.set(fits, stripMeta(j));
  }
  return JSON.stringify([...picked.values()], null, 1);
}

export function classifySystemPrompt(date: string, stage: Stage): string {
  return fill(readFileSync(path.join(PROMPTS_DIR, 'gemini-classify.md'), 'utf8'), {
    DATE: date,
    ROLE: CLASSIFY_ROLES[stage],
    TAXONOMY: taxonomyText(),
    SCHEMA: JSON.stringify(z.toJSONSchema(ClassificationJudgmentSchema, { unrepresentable: 'any', io: 'input' }), null, 1),
    EXAMPLES: classificationExamples(),
  });
}

/** Full judgment from the model's answer: identity and review metadata are set by the pipeline. */
export function buildJudgment(raw: unknown, meta: { key: string; stage: Stage; model: string; reviewedAt: string }): unknown {
  if (!isObject(raw)) return raw;
  const out: Record<string, unknown> = {
    key: meta.key,
    fits: raw['fits'],
    categories: raw['categories'] ?? [],
    subcategories: raw['subcategories'] ?? [],
    exclusion_reason: raw['exclusion_reason'] ?? null,
    rationale: raw['rationale'],
    evidence: raw['evidence'],
    reviewer: meta.stage,
    model: meta.model,
    reviewed_at: meta.reviewedAt,
  };
  const changes = raw['changes'];
  if (meta.stage === 'verified' && typeof changes === 'string' && changes.trim() !== '') out['changes'] = changes.trim();
  return out;
}

/** Same checks as `pnpm run classify`: schema and literal evidence against the official record. */
export function checkJudgment(raw: unknown, item: ScrapeItem, meta: { key: string; stage: Stage; model: string; reviewedAt: string }): { judgment: ClassificationJudgment | null; problems: string[] } {
  const parsed = ClassificationJudgmentSchema.safeParse(buildJudgment(raw, meta));
  if (!parsed.success) return { judgment: null, problems: parsed.error.issues.slice(0, 20).map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`) };
  const problems = checkEvidence(parsed.data, item);
  return problems.length > 0 ? { judgment: null, problems } : { judgment: parsed.data, problems: [] };
}

export function judgmentList(json: unknown): unknown[] {
  if (Array.isArray(json)) return json;
  if (isObject(json) && Array.isArray(json['judgments'])) return json['judgments'];
  throw new Error('falta la lista "judgments"');
}

interface Repair {
  previous: ReadonlyMap<string, unknown>;
  problems: ReadonlyMap<string, readonly string[]>;
}

export function classifyUserText(date: string, stage: Stage, items: readonly QueueItem[], drafts: ReadonlyMap<string, ClassificationJudgment>, repair: Repair | null): string {
  const payload = items.map((it) => {
    const entry: Record<string, unknown> = { expediente: it };
    if (stage === 'verified' && repair === null) {
      const d = drafts.get(it.key);
      entry['borrador'] = d ? stripMeta(d) : null;
    }
    if (repair !== null) {
      entry['tu_respuesta_anterior'] = repair.previous.get(it.key) ?? null;
      entry['problemas'] = repair.problems.get(it.key) ?? [];
    }
    return entry;
  });
  const intro =
    repair !== null
      ? `Tu respuesta anterior no superó la validación automática en estos ${items.length} expedientes. Corrige los problemas indicados y devuelve el juicio completo de cada uno.`
      : `Expedientes publicados el ${date}: ${items.length}.${stage === 'verified' ? ' Cada uno trae el borrador que debes revisar.' : ''}`;
  return `${intro}\n\n${jsonBlock(payload)}`;
}

async function judgeBatch(
  ctx: Ctx,
  stage: Stage,
  system: string,
  batch: readonly QueueItem[],
  scrape: ReadonlyMap<string, ScrapeItem>,
  drafts: ReadonlyMap<string, ClassificationJudgment>,
): Promise<{ ok: Map<string, ClassificationJudgment>; problems: Map<string, string[]> }> {
  const ok = new Map<string, ClassificationJudgment>();
  const problems = new Map<string, string[]>();
  const previous = new Map<string, unknown>();
  let todo = [...batch];
  for (let attempt = 0; attempt <= MAX_REPAIRS && todo.length > 0; attempt++) {
    const text = classifyUserText(ctx.o.date, stage, todo, drafts, attempt === 0 ? null : { previous, problems });
    let answer: { text: string; model: string };
    try {
      answer = await ask(ctx, stage, system, [{ text }], CLASSIFY_MAX_OUTPUT);
    } catch (err) {
      if (isFatal(err) || err instanceof OutOfTime) throw err;
      for (const it of todo) problems.set(it.key, [(err as Error).message]);
      break;
    }
    let list: unknown[];
    try {
      list = judgmentList(parseJsonText(answer.text));
    } catch (err) {
      for (const it of todo) {
        problems.set(it.key, [`La respuesta no es el JSON pedido: ${(err as Error).message}`]);
        previous.delete(it.key);
      }
      continue;
    }
    const byKey = new Map<string, unknown>();
    for (const j of list) if (isObject(j) && typeof j['key'] === 'string') byKey.set(j['key'], j);
    const reviewedAt = toZonedDateTime(ctx.now());
    for (const it of todo) {
      const raw = byKey.get(it.key);
      const item = scrape.get(it.key);
      if (raw === undefined || item === undefined) {
        problems.set(it.key, ['La respuesta no trae el juicio de este expediente']);
        continue;
      }
      const v = checkJudgment(raw, item, { key: it.key, stage, model: answer.model, reviewedAt });
      if (v.judgment !== null) {
        ok.set(it.key, v.judgment);
        problems.delete(it.key);
      } else {
        problems.set(it.key, v.problems);
        previous.set(it.key, raw);
      }
    }
    todo = todo.filter((it) => !ok.has(it.key));
  }
  return { ok, problems };
}

function readClassificationDraft(dir: string, item: ScrapeItem): ClassificationJudgment | null {
  const file = path.join(dir, 'ai', 'classification-draft', `${item.key}.json`);
  if (!existsSync(file)) return null;
  try {
    const parsed = ClassificationJudgmentSchema.safeParse(readJson<unknown>(file));
    if (!parsed.success || parsed.data.key !== item.key || parsed.data.reviewer !== 'draft') return null;
    return checkEvidence(parsed.data, item).length === 0 ? parsed.data : null;
  } catch {
    return null;
  }
}

/** Writes the missing classification judgments of a date (draft + verification). */
export async function geminiClassify(o: GeminiTaskOptions): Promise<TaskOutcome> {
  const ctx = makeCtx(o);
  const queue = readJson<{ items: QueueItem[] }>(path.join(ctx.dir, 'classify', 'queue.json')).items;
  const scrape = new Map<string, ScrapeItem>();
  for (const f of ['scrape-candidates.json', 'scrape-review.json']) {
    for (const it of readJson<{ items: ScrapeItem[] }>(path.join(ctx.dir, f)).items) scrape.set(it.key, it);
  }
  const pending = queue.filter((q) => {
    const s = scrape.get(q.key);
    if (s === undefined || !SAFE_KEY.test(q.key)) return false;
    const status = classifyItem(s, ctx.dir, false).status;
    return status === 'pending' || status === 'invalid';
  });
  const drafts = new Map<string, ClassificationJudgment>();
  const verified = new Map<string, ClassificationJudgment>();
  const failed = new Map<string, string[]>();
  let stopped: string | null = null;
  const systems = { draft: classifySystemPrompt(o.date, 'draft'), verified: classifySystemPrompt(o.date, 'verified') };
  process.stdout.write(`\n▶ Gemini (classify, ${o.date}): ${pending.length} expedientes · borradores ${o.models.draft} · verificación ${o.models.verify}\n`);
  try {
    for (const batch of chunks(pending, CLASSIFY_BATCH)) {
      const missingDrafts = batch.filter((it) => {
        const saved = readClassificationDraft(ctx.dir, scrape.get(it.key)!);
        if (saved === null) return true;
        drafts.set(it.key, saved);
        return false;
      });
      const d = await judgeBatch(ctx, 'draft', systems.draft, missingDrafts, scrape, drafts);
      for (const [k, j] of d.ok) {
        drafts.set(k, j);
        await writeJsonAtomic(path.join(ctx.dir, 'ai', 'classification-draft', `${k}.json`), j);
      }
      const v = await judgeBatch(ctx, 'verified', systems.verified, batch, scrape, drafts);
      for (const [k, j] of v.ok) {
        verified.set(k, j);
        failed.delete(k);
        await writeJsonAtomic(path.join(ctx.dir, 'ai', 'classification', `${k}.json`), j);
      }
      for (const [k, p] of v.problems) failed.set(k, p);
      process.stdout.write(`  lote de ${batch.length}: ${d.ok.size} borradores nuevos válidos · ${batch.length - missingDrafts.length} reutilizados · ${v.ok.size} verificados\n`);
    }
  } catch (err) {
    stopped = (err as Error).message;
    o.log.error('gemini classify: detenido', { error: stopped });
  }
  for (const q of pending) if (!verified.has(q.key) && !failed.has(q.key)) failed.set(q.key, [stopped ?? 'Sin juicio verificado']);

  const all = [...verified.values()];
  const count = (f: string): number => all.filter((j) => j.fits === f).length;
  const reasons = new Map<string, number>();
  for (const j of all) if (j.exclusion_reason !== null) reasons.set(j.exclusion_reason, (reasons.get(j.exclusion_reason) ?? 0) + 1);
  const changed = all.filter((j) => j.changes !== undefined && !/^sin cambios\.?$/i.test(j.changes));
  await writeReport(ctx, 'classify', [
    `# Revisión semántica con Gemini · ${o.date}`,
    '',
    `- Borradores: \`${o.models.draft}\` · verificación: \`${o.models.verify}\`.`,
    `- Pendientes al empezar: ${pending.length}. Verificados y válidos: ${verified.size}. Sin juicio válido: ${failed.size}.`,
    `- Recuento verificado: yes ${count('yes')} · uncertain ${count('uncertain')} · no ${count('no')}${reasons.size > 0 ? ` (${[...reasons].map(([r, n]) => `${EXCLUSION_REASON_LABELS[r as keyof typeof EXCLUSION_REASON_LABELS]}: ${n}`).join('; ')})` : ''}.`,
    `- ${usageLine(ctx.usage)}`,
    ...(stopped !== null ? [`- **Detenido:** ${stopped}`] : []),
    '',
    '## Cambios del verificador',
    '',
    ...(changed.length > 0 ? changed.map((j) => `- \`${j.key}\` (${j.fits}): ${j.changes}`) : ['- Ninguno.']),
    '',
    '## Sin completar',
    '',
    ...(failed.size > 0 ? [...failed].map(([k, p]) => `- \`${k}\`: ${p.slice(0, 5).join(' · ')}`) : ['- Ninguno.']),
    '',
    `Resumen: ${verified.size} de ${pending.length} expedientes con juicio verificado.`,
  ]);
  return { pending: pending.length, verified: verified.size, failed: [...failed].map(([key, problems]) => ({ key, problems })), stopped };
}

// ─────────────────────────────────────────────────────────────────────────────
// Document analysis (analyze)
// ─────────────────────────────────────────────────────────────────────────────

export interface AnalysisQueueItem {
  key: string;
  classification: unknown;
  xml: unknown;
  documents: {
    doc_id: string;
    type: string;
    title: string;
    pages: number | null;
    has_text: boolean | null;
    needs_ocr: boolean | null;
    text: string | null;
    pdf: string | null;
    note: string | null;
  }[];
  documents_unavailable: unknown[];
  template: string;
}

const ANALYZE_ROLES: Readonly<Record<Stage, string>> = {
  draft: [
    '## Tu papel: borrador',
    '',
    'Rellenas el análisis desde la plantilla del expediente. Después, un supervisor revisará cada dato contra los documentos. No añadas `changes`.',
  ].join('\n'),
  verified: [
    '## Tu papel: supervisor',
    '',
    'Recibes el borrador de otro modelo y, si los hay, los problemas que encontró la validación automática. Revísalo contra el texto de los documentos, sobre todo:',
    '- presupuesto sin IVA, IVA, con IVA y valor estimado (sin confundirlos);',
    '- criterios y puntos (el total que fija el pliego, que no tiene por qué ser 100);',
    '- fórmula del precio literal;',
    '- baja temeraria;',
    '- fecha y hora de cierre;',
    '- solvencia y requisitos excluyentes;',
    '- que cada cita sea literal y esté en su página.',
    '',
    'Devuelve el análisis completo ya corregido y añade `changes`: qué has corregido del borrador o, si no has tocado nada, «Sin cambios».',
  ].join('\n'),
};

function analysisExample(): string {
  const file = path.join(PATHS.processed, EXAMPLE_DATE, 'ai', 'analysis', `${EXAMPLE_ANALYSIS_KEY}.json`);
  return existsSync(file) ? JSON.stringify(stripMeta(readJson<Record<string, unknown>>(file)), null, 1) : '{}';
}

export function analyzeSystemPrompt(date: string, stage: Stage): string {
  return fill(readFileSync(path.join(PROMPTS_DIR, 'gemini-analyze.md'), 'utf8'), {
    DATE: date,
    ROLE: ANALYZE_ROLES[stage],
    GUIDE: readFileSync(path.join(PATHS.root, 'docs', 'analysis-guide.md'), 'utf8'),
    SCHEMA: JSON.stringify(z.toJSONSchema(AnalysisFileSchema, { unrepresentable: 'any', io: 'input' }), null, 1),
    EXAMPLE: analysisExample(),
  });
}

/** Full analysis from the model's answer: identity and review metadata are set by the pipeline. */
export function buildAnalysis(raw: unknown, meta: { key: string; stage: Stage; model: string; reviewedAt: string }): unknown {
  if (!isObject(raw)) return raw;
  const out: Record<string, unknown> = { key: meta.key, reviewer: meta.stage, model: meta.model, reviewed_at: meta.reviewedAt, ...stripMeta(raw) };
  out['key'] = meta.key;
  const changes = raw['changes'];
  if (meta.stage === 'verified' && typeof changes === 'string' && changes.trim() !== '') out['changes'] = changes.trim();
  return out;
}

/**
 * The documents of a tender as request parts: the extracted text (with its page marks) when
 * there is one; otherwise the original PDF attached, within MAX_PDF_BYTES. Downloaded files are
 * only read as bytes, never executed.
 */
export function documentParts(item: AnalysisQueueItem, root: string): { parts: GeminiPart[]; notes: string[] } {
  const parts: GeminiPart[] = [];
  const notes: string[] = [];
  let chars = 0;
  let pdfBytes = 0;
  for (const d of item.documents) {
    const head = `### Documento doc_id=${d.doc_id} · tipo=${d.type} · título=${d.title}${d.pages !== null ? ` · ${d.pages} páginas` : ''}`;
    const txt = d.text !== null ? path.join(root, d.text) : null;
    if (txt !== null && existsSync(txt) && d.has_text !== false && d.needs_ocr !== true) {
      const text = readFileSync(txt, 'utf8');
      if (chars + text.length > MAX_TEXT_CHARS) {
        parts.push({ text: `${head}\n[No se incluye: el texto supera el tamaño máximo de la petición. Trátalo como no leído.]` });
        notes.push(`${d.doc_id}: texto no enviado por tamaño`);
        continue;
      }
      chars += text.length;
      parts.push({ text: `${head}\n${text}` });
      continue;
    }
    const pdf = d.pdf !== null ? path.join(root, d.pdf) : null;
    if (pdf !== null && /\.pdf$/i.test(pdf) && existsSync(pdf)) {
      const size = statSync(pdf).size;
      if (pdfBytes + size <= MAX_PDF_BYTES) {
        pdfBytes += size;
        parts.push({ text: `${head}\n[Sin capa de texto: a continuación va el PDF original. Lo que leas en él se cita con doc_id, page y section, sin quote.]` });
        parts.push({ inlineData: { mimeType: 'application/pdf', data: readFileSync(pdf).toString('base64') } });
        notes.push(`${d.doc_id}: enviado como PDF (sin capa de texto)`);
        continue;
      }
      notes.push(`${d.doc_id}: PDF sin texto no enviado por tamaño`);
    }
    parts.push({ text: `${head}\n[Documento sin texto legible${d.note ? ` (${d.note})` : ''}: trátalo como no disponible.]` });
  }
  return { parts, notes };
}

type AnalysisTail = { draft: unknown; draftProblems: readonly string[] } | { previous: unknown; problems: readonly string[] } | null;

export function analysisUserParts(item: AnalysisQueueItem, template: unknown, docs: readonly GeminiPart[], tail: AnalysisTail): GeminiPart[] {
  const head = [
    `# Expediente ${item.key}`,
    '',
    '## Clasificación previa (a partir del registro oficial)',
    jsonBlock(item.classification),
    '',
    '## Datos oficiales del XML (para contrastar; no son el análisis)',
    jsonBlock(item.xml),
    '',
    '## Documentos no disponibles',
    jsonBlock(item.documents_unavailable),
    '',
    '## Plantilla de partida',
    jsonBlock(template),
    '',
    `## Documentos (${item.documents.length})`,
  ].join('\n');
  let end: string;
  if (tail === null) {
    end = 'Rellena la plantilla con lo que dicen los documentos y devuelve el análisis completo en JSON.';
  } else if ('draft' in tail) {
    end = isObject(tail.draft)
      ? [
          '## Borrador que debes revisar',
          jsonBlock(stripMeta(tail.draft)),
          ...(tail.draftProblems.length > 0 ? ['', '## Problemas que encontró la validación automática en el borrador', ...tail.draftProblems.map((p) => `- ${p}`)] : []),
          '',
          'Revisa el borrador contra los documentos y devuelve el análisis completo corregido, con `changes`.',
        ].join('\n')
      : 'No hay un borrador utilizable: haz el análisis desde la plantilla y explícalo en `changes`.';
  } else {
    end = [
      '## Tu respuesta anterior',
      typeof tail.previous === 'string' ? tail.previous.slice(0, 200_000) : jsonBlock(tail.previous),
      '',
      '## Problemas que encontró la validación automática',
      ...tail.problems.map((p) => `- ${p}`),
      '',
      'Corrige solo lo necesario y devuelve el análisis completo en JSON.',
    ].join('\n');
  }
  return [{ text: head }, ...docs, { text: end }];
}

interface AnalysisAnswer {
  value: AnalysisFile | null;
  problems: string[];
  warnings: string[];
  /** Last answer, valid or not (handed to the verifier when the draft fails). */
  last: unknown;
}

async function askAnalysis(
  ctx: Ctx,
  stage: Stage,
  system: string,
  item: AnalysisQueueItem,
  template: unknown,
  docParts: readonly GeminiPart[],
  index: TextIndexEntry[],
  draft: { value: unknown; problems: readonly string[] } | null,
): Promise<AnalysisAnswer> {
  let previous: unknown = null;
  let problems: string[] = [];
  let last: unknown = null;
  for (let attempt = 0; attempt <= MAX_REPAIRS; attempt++) {
    const tail: AnalysisTail = attempt > 0 ? { previous, problems } : draft !== null ? { draft: draft.value, draftProblems: draft.problems } : null;
    let answer: { text: string; model: string };
    try {
      answer = await ask(ctx, stage, system, analysisUserParts(item, template, docParts, tail), ANALYZE_MAX_OUTPUT);
    } catch (err) {
      if (isFatal(err) || err instanceof OutOfTime) throw err;
      return { value: null, problems: [(err as Error).message], warnings: [], last };
    }
    let raw: unknown;
    try {
      raw = parseJsonText(answer.text);
    } catch (err) {
      problems = [`La respuesta no es JSON válido: ${(err as Error).message}`];
      previous = answer.text;
      continue;
    }
    const built = buildAnalysis(raw, { key: item.key, stage, model: answer.model, reviewedAt: toZonedDateTime(ctx.now()) });
    last = built;
    const v = validateAnalysis(built, item.key, index, ctx.root);
    if (v.ok && v.analysis !== null) return { value: v.analysis, problems: [], warnings: v.warnings, last };
    problems = v.problems;
    previous = isObject(raw) ? stripMeta(raw) : raw;
  }
  return { value: null, problems, warnings: [], last };
}

function readSavedAnalysis(ctx: Ctx, key: string, index: TextIndexEntry[], stage: Stage): AnalysisFile | null {
  const folder = stage === 'draft' ? 'analysis-draft' : 'analysis';
  const file = path.join(ctx.dir, 'ai', folder, `${key}.json`);
  if (!existsSync(file)) return null;
  try {
    const v = validateAnalysis(readJson<unknown>(file), key, index, ctx.root);
    return v.ok && v.analysis?.reviewer === stage ? v.analysis : null;
  } catch {
    return null;
  }
}

/** Writes the missing document analyses of a date (draft + verification), one tender at a time. */
export async function geminiAnalyze(o: GeminiTaskOptions): Promise<TaskOutcome> {
  const ctx = makeCtx(o);
  const queue = readJson<{ items: AnalysisQueueItem[] }>(path.join(ctx.dir, 'analysis', 'queue.json')).items;
  const index = readJson<{ items: Record<string, TextIndexEntry[]> }>(path.join(ctx.dir, 'text', 'index.json')).items;
  const pending = queue.filter((it) => SAFE_KEY.test(it.key) && it.documents.length > 0 && readSavedAnalysis(ctx, it.key, index[it.key] ?? [], 'verified') === null);
  const systems = { draft: analyzeSystemPrompt(o.date, 'draft'), verified: analyzeSystemPrompt(o.date, 'verified') };
  const done: { key: string; a: AnalysisFile; notes: string[]; warnings: number }[] = [];
  const failed = new Map<string, string[]>();
  let stopped: string | null = null;
  process.stdout.write(`\n▶ Gemini (analyze, ${o.date}): ${pending.length} expedientes · borradores ${o.models.draft} · verificación ${o.models.verify}\n`);
  try {
    for (const it of pending) {
      const docs = index[it.key] ?? [];
      const material = documentParts(it, ctx.root);
      const template = readJson<unknown>(path.join(ctx.root, it.template));
      const saved = readSavedAnalysis(ctx, it.key, docs, 'draft');
      const draft = saved === null
        ? await askAnalysis(ctx, 'draft', systems.draft, it, template, material.parts, docs, null)
        : { value: saved, last: saved, problems: [] };
      if (saved === null && draft.value !== null) await writeJsonAtomic(path.join(ctx.dir, 'ai', 'analysis-draft', `${it.key}.json`), draft.value);
      const verified = await askAnalysis(ctx, 'verified', systems.verified, it, template, material.parts, docs, { value: draft.value ?? draft.last, problems: draft.problems });
      if (verified.value !== null) {
        await writeJsonAtomic(path.join(ctx.dir, 'ai', 'analysis', `${it.key}.json`), verified.value);
        done.push({ key: it.key, a: verified.value, notes: material.notes, warnings: verified.warnings.length });
      } else {
        failed.set(it.key, verified.problems);
      }
      const draftStatus = saved !== null ? 'reutilizado' : draft.value !== null ? 'válido' : 'no válido';
      process.stdout.write(`  ${it.key}: borrador ${draftStatus} · verificación ${verified.value !== null ? 'válida' : 'no válida'}\n`);
    }
  } catch (err) {
    stopped = (err as Error).message;
    o.log.error('gemini analyze: detenido', { error: stopped });
  }
  for (const it of pending) if (!done.some((d) => d.key === it.key) && !failed.has(it.key)) failed.set(it.key, [stopped ?? 'Sin análisis verificado']);

  const fmt = (n: number | null): string => (n === null ? '—' : `${n.toLocaleString('es-ES')} €`);
  await writeReport(ctx, 'analyze', [
    `# Análisis de pliegos con Gemini · ${o.date}`,
    '',
    `- Borradores: \`${o.models.draft}\` · verificación: \`${o.models.verify}\`.`,
    `- Pendientes al empezar: ${pending.length}. Verificados y válidos: ${done.length}. Sin análisis válido: ${failed.size}.`,
    `- ${usageLine(ctx.usage)}`,
    ...(stopped !== null ? [`- **Detenido:** ${stopped}`] : []),
    '',
    '## Expedientes analizados',
    '',
    ...(done.length > 0
      ? done.map(
          (d) =>
            `- \`${d.key}\`: encaje ${d.a.fits_confirmed}${d.a.exclusion_reason !== null ? ` (${d.a.exclusion_reason})` : ''} · presupuesto sin IVA ${fmt(d.a.money.budget_without_tax.value)} (${d.a.money.budget_without_tax.status}) · ${d.a.criteria.items.length} criterios · cambios del verificador: ${d.a.changes ?? '—'}${d.warnings > 0 ? ` · ${d.warnings} citas sin contrastar` : ''}${d.notes.length > 0 ? ` · ${d.notes.join('; ')}` : ''}`,
        )
      : ['- Ninguno.']),
    '',
    '## Sin completar',
    '',
    ...(failed.size > 0 ? [...failed].map(([k, p]) => `- \`${k}\`: ${p.slice(0, 5).join(' · ')}`) : ['- Ninguno.']),
    '',
    `Resumen: ${done.length} de ${pending.length} expedientes con análisis verificado.`,
  ]);
  return { pending: pending.length, verified: done.length, failed: [...failed].map(([key, problems]) => ({ key, problems })), stopped };
}
