/**
 * Review decisions (data/processed/<date>/review-decisions.json): doubtful records of
 * «Pendientes de revisión» that a supervisor checked against the official sources and the user
 * decided to exclude (e.g. RV-S, 30/11/2026). `export` applies them: the record leaves
 * `review` and goes to `excluded` with its reason and evidence.
 *
 * A decision is applied only if every evidence holds:
 * - `official_record`: the quote is literally in that field of the official record;
 * - `document`: a document downloaded by the pipeline, the quote on that page of its text;
 * - `external_document`: published on an official host of the file (the PLACSP domains, the
 *   host of its official page or of a document linked in the XML); if the copy that was read
 *   is kept in data/raw/evidence/<key>/ (gitignored, like every original), its SHA-256 must match.
 * Otherwise the decision is reported and the record stays where it was.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { findQuote, type TextIndexEntry } from '../analyzer/analysis/analyze.ts';
import { checkEvidence } from '../analyzer/classification/classify.ts';
import { ReviewDecisionsFileSchema, type ReviewDecision, type ReviewDecisionsFile } from '../analyzer/schemas.ts';
import type { TextFile } from '../analyzer/text/extract.ts';
import { EXCLUSION_REASON_LABELS } from '../src/lib/taxonomy.ts';
import { formatSchemaError, type ExcludedTender, type ExclusionEvidence } from '../src/lib/schema.ts';
import { PATHS, toRepoRelative } from './config.ts';
import { sha256 } from './lib/fs.ts';
import type { ScrapeItem } from './scrape.ts';

export const REVIEW_DECISIONS_FILE = 'review-decisions.json';
/** Local copies of the external documents read by the reviewer (gitignored). */
export const EVIDENCE_DIR = path.join(PATHS.raw, 'evidence');

const PLATFORM_HOSTS = ['contrataciondelestado.es', 'contrataciondelsectorpublico.gob.es'];

/** Reads and validates the decisions of a date; null when the date has none. */
export function loadReviewDecisions(dir: string): ReviewDecisionsFile | null {
  const file = path.join(dir, REVIEW_DECISIONS_FILE);
  if (!existsSync(file)) return null;
  const parsed = ReviewDecisionsFileSchema.safeParse(JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, '')) as unknown);
  if (!parsed.success) throw new Error(`${toRepoRelative(file)} no cumple el esquema:\n${formatSchemaError(parsed.error)}`);
  const keys = parsed.data.items.map((d) => d.key);
  const repeated = keys.find((k, i) => keys.indexOf(k) !== i);
  if (repeated !== undefined) throw new Error(`${toRepoRelative(file)}: hay dos decisiones para ${repeated}`);
  return parsed.data;
}

function hostOf(url: string | null | undefined): string | null {
  try {
    return url ? new URL(url).hostname.toLowerCase() : null;
  } catch {
    return null;
  }
}

/** Hosts where an official document of this file can be published. */
export function officialHosts(item: ScrapeItem): Set<string> {
  const hosts = new Set<string>(PLATFORM_HOSTS);
  for (const u of [item.record.link, item.official_url, ...item.record.documents.map((d) => d.uri)]) {
    const h = hostOf(u);
    if (h !== null) hosts.add(h);
  }
  return hosts;
}

const FIELD_LABELS: Record<string, string> = { title: 'título', project: 'objeto del contrato' };
const fieldLabel = (field: string): string =>
  FIELD_LABELS[field] ?? (field.startsWith('cpv:') ? `CPV ${field.slice(4)}` : field.startsWith('lot:') ? `lote ${field.slice(4)}` : field);

/** dd/mm/aaaa hh:mm in Madrid. */
function madridStamp(iso: string): string {
  const parts = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(iso));
  const get = (t: string): string => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('day')}/${get('month')}/${get('year')} ${get('hour')}:${get('minute')}`;
}

function localEvidenceCopy(key: string, hash: string): string | null {
  const dir = path.join(EVIDENCE_DIR, key);
  if (!existsSync(dir)) return null;
  const name = readdirSync(dir).find((f) => f.startsWith(hash));
  return name === undefined ? null : path.join(dir, name);
}

export interface DecisionCheck {
  problems: string[];
  evidence: ExclusionEvidence[];
}

/**
 * Checks one decision against the official record and the local documents and returns the
 * evidence as the web shows it. `root` resolves the repository-relative text paths.
 */
export function checkReviewDecision(d: ReviewDecision, item: ScrapeItem, text: readonly TextIndexEntry[], root: string = PATHS.root): DecisionCheck {
  const problems: string[] = [];
  const evidence: ExclusionEvidence[] = [];
  const officialUrl = item.official_url ?? item.record.link;
  const hosts = officialHosts(item);
  const xmlUris = new Set(item.record.documents.map((x) => x.uri).filter((u): u is string => u !== null));
  d.evidence.forEach((e, i) => {
    const at = `evidence[${i}]`;
    if (e.kind === 'official_record') {
      const issues = checkEvidence({ evidence: [{ field: e.field, quote: e.quote }] }, item);
      if (issues.length > 0 || officialUrl === null) {
        problems.push(...issues.map((p) => p.replace('evidence[0]', at)), ...(officialUrl === null ? [`${at}: el expediente no tiene enlace oficial`] : []));
        return;
      }
      evidence.push({
        kind: 'official_record',
        document: `Registro oficial · ${fieldLabel(e.field)}`,
        url: officialUrl,
        quote: e.quote,
        check: 'Cita literal comprobada por el pipeline en el registro oficial (XML de la Plataforma de Contratación)',
      });
      return;
    }
    if (e.kind === 'document') {
      const doc = text.find((t) => t.doc_id === e.doc_id);
      if (doc === undefined || doc.text_json === null) {
        problems.push(`${at}: el documento ${e.doc_id} no tiene texto extraído en esta fecha`);
        return;
      }
      const file = path.join(root, doc.text_json);
      if (!existsSync(file)) {
        problems.push(`${at}: falta el texto ${doc.text_json}`);
        return;
      }
      const pages = findQuote(JSON.parse(readFileSync(file, 'utf8')) as TextFile, e.quote);
      if (!pages.includes(e.page)) {
        problems.push(`${at}: la cita no está en la página ${e.page} de ${e.doc_id}${pages.length ? ` (sí en ${pages.join(', ')})` : ''}`);
        return;
      }
      evidence.push({
        kind: 'document',
        document: doc.title,
        url: doc.url_official,
        page: e.page,
        ...(e.section !== undefined ? { section: e.section } : {}),
        quote: e.quote,
        check: `Cita literal comprobada por el pipeline en la página ${e.page} del texto extraído (SHA-256 ${doc.sha256.slice(0, 12)}…)`,
      });
      return;
    }
    const host = hostOf(e.url);
    if (host === null || !hosts.has(host)) {
      problems.push(`${at}: ${e.url} no está en un dominio oficial del expediente (${[...hosts].join(', ')})`);
      return;
    }
    const copy = localEvidenceCopy(item.key, e.sha256);
    if (copy !== null && sha256(readFileSync(copy)) !== e.sha256) {
      problems.push(`${at}: la copia ${toRepoRelative(copy)} no coincide con el SHA-256 declarado`);
      return;
    }
    const listed = xmlUris.has(e.url) ? '; el documento está enlazado en el registro oficial' : '';
    evidence.push({
      kind: 'external_document',
      document: e.document,
      url: e.url,
      page: e.page,
      ...(e.section !== undefined ? { section: e.section } : {}),
      quote: e.quote,
      check: `Cita comprobada en la revisión del ${madridStamp(e.checked_at)} sobre la copia con SHA-256 ${e.sha256.slice(0, 12)}…${listed}`,
    });
  });
  return { problems, evidence };
}

/** Excluded entry of a decision whose evidence holds (see checkReviewDecision). */
export function excludedFromDecision(d: ReviewDecision, item: ScrapeItem, analysisDate: string, evidence: ExclusionEvidence[]): ExcludedTender {
  return {
    ...excludedBase(item, analysisDate),
    reason: d.exclusion_reason,
    reason_label: EXCLUSION_REASON_LABELS[d.exclusion_reason],
    stage: 'review_decision',
    explanation: d.rationale,
    explanation_origin: 'reviewer',
    evidence,
    decision: { decided_by: d.decided_by, decided_at: d.decided_at, report: d.report },
  };
}

/** Identification and amounts of an excluded record, from the official record. */
export function excludedBase(item: ScrapeItem, analysisDate: string): Pick<ExcludedTender, 'id' | 'expediente' | 'title' | 'contracting_body' | 'official_url' | 'analysis_date' | 'publication_date_initial' | 'budget_without_tax' | 'estimated_value'> {
  const r = item.record;
  const url = item.official_url ?? r.link;
  if (url === null) throw new Error(`${item.key}: sin enlace oficial`);
  return {
    id: item.key,
    expediente: r.folder_id ?? r.entry_num,
    title: (r.title ?? r.project.name ?? '(sin título en el XML)').replace(/\s+/g, ' ').trim(),
    contracting_body: r.party.name ?? '(sin nombre en el XML)',
    official_url: url,
    analysis_date: analysisDate,
    publication_date_initial: item.publication.initial,
    budget_without_tax: r.project.budget.tax_exclusive?.value ?? null,
    estimated_value: r.project.budget.estimated?.value ?? null,
  };
}
