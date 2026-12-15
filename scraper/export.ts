/**
 * `pnpm run export --date=YYYY-MM-DD`  (Phases 9 and 16)
 *
 * Builds the dataset of one date (data/processed/<date>/tenders.json; after `audit`, `merge`
 * joins the accepted dates into data/processed/tenders.json, read by the web) from the pipeline outputs:
 *   scrape-*.json (official XML data) + classification.json (semantic review) +
 *   documents.json + text/index.json (documents) + analysis.json (blocks read in the pliegos).
 *
 * Merge rules (veracity first, CLAUDE.md §1):
 * - Basic data, amounts and deadline come from the official XML (`verified`, provenance =
 *   the ATOM page + CODICE path + literal value). Amounts read in the pliegos are compared:
 *   equal → verified with both sources; different → `contradictory` (goes to review, D-004).
 * - The other blocks come from the agents' analyses validated by `pnpm run analyze`
 *   (schema, doc_id and literal quotes). Without a valid analysis they stay not_available
 *   and the difficulty is undetermined.
 * - Main list: object confirmed to fit + no review flags + `isSelectable` (D-004). Everything
 *   else kept goes to `review`. Semantic exclusions go to `excluded` (with reason, step and
 *   evidence; shown in «Excluidas») and to the discarded log.
 * - A review decision (review-decisions.json, scraper/review-decisions.ts) whose evidence holds
 *   moves a record to `excluded`; one that does not hold is reported and ignored.
 * The dataset is validated with DatasetSchema BEFORE writing; an invalid dataset is never written.
 *
 * Outputs: data/processed/<date>/tenders.json, data/processed/<date>/discarded.json,
 * data/exports/<date>/{tenders.json,tenders.csv,discarded.csv}.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  contradictory,
  computed,
  createTenderSkeleton,
  DatasetSchema,
  formatSchemaError,
  isSelectable,
  notAvailable,
  pendingReview,
  SCHEMA_VERSION,
  verified,
  type Audit,
  type AuditSource,
  type Basic,
  type Dataset,
  type ExcludedTender,
  type ExclusionEvidence,
  type ExclusionReason,
  type ExclusionStage,
  type Provenance,
  type ReviewFlag,
  type Sourced,
  type Tender,
  type DocumentProblem,
  type TenderDocument,
  type VerificationLevel,
} from '../src/lib/schema.ts';
import type { AnalysisCheck, TextIndexEntry } from '../analyzer/analysis/analyze.ts';
import type { ClassifiedItem } from '../analyzer/classification/classify.ts';
import { EXCLUSION_REASON_LABELS, type AnalysisFile } from '../analyzer/schemas.ts';
import { PATHS, processedDirFor, toRepoRelative } from './config.ts';
import { checkReviewDecision, excludedBase, excludedFromDecision, loadReviewDecisions } from './review-decisions.ts';
import { assertKnownFlags, requireDate } from './lib/args.ts';
import { COMMAND_FLAGS } from './lib/flags.ts';
import { codeLabel, CONTRACT_TYPE_LABELS, geoOf, GUARANTEE_LABELS, PROCEDURE_LABELS, STATUS_LABELS, SUBMISSION_METHOD_LABELS } from './lib/codes.ts';
import { toZonedDateTime, zonedLocalToInstant } from './lib/dates.ts';
import { writeFileAtomic, writeJsonAtomic } from './lib/fs.ts';
import { datasetJson } from './daily/datasets.ts';
import type { CommandContext } from './main.ts';
import type { DocumentResult, FailureCause } from './documents.ts';
import type { DiscardedItem, ScrapeItem } from './scrape.ts';
import { loadRelevanceReference } from './filters/relevance.ts';
import { DISCARD_REASONS } from './filters/select.ts';
import type { Amount } from './types.ts';

const CENT = 0.01;

interface FeedAuditLite {
  feed: string;
  label: string;
  head_url: string;
  status: 'ok' | 'partial' | 'failed';
  error: string | null;
  consulted_at: string;
  counts: { entries_read: number; duplicate_versions: number };
}

interface ScrapeAuditLite {
  max_budget: number;
  feeds: FeedAuditLite[];
  coverage_limitations: string[];
  errors: { stage: string; ref: string | null; message: string }[];
}

function readJson<T>(file: string): T | null {
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf8').replace(/^﻿/, '')) as T;
}

function need<T>(file: string, hint: string): T {
  const v = readJson<T>(file);
  if (v === null) throw new Error(`Falta ${toRepoRelative(file)}: ${hint}`);
  return v;
}

function isHttpUrl(s: string | null | undefined): s is string {
  if (!s) return false;
  try {
    const u = new URL(s);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

export function shortTitle(title: string, max = 110): string {
  const t = title.replace(/\s+/g, ' ').trim();
  if (t.length <= max) return t;
  const cut = t.slice(0, max);
  const at = cut.lastIndexOf(' ');
  return `${(at > 60 ? cut.slice(0, at) : cut).replace(/[\s,.;:–-]+$/, '')}…`;
}

/** Provenance pointing to the official ATOM page and the CODICE element. */
function xmlProv(it: ScrapeItem, section: string, quote?: string | null): Provenance {
  const p: Provenance = { doc_type: 'XML_PLACSP', url: it.provenance.page_url, section };
  if (quote) p.quote = quote;
  return p;
}

function hasValue<T>(s: Sourced<T> | undefined): s is Sourced<T> & { value: T } {
  return s !== undefined && s.value !== null && (s.status === 'verified' || s.status === 'pending_review' || s.status === 'contradictory');
}

/** Amount: XML base, compared with the value read in the pliegos when there is one. */
export function mergeAmount(xml: Amount | null, xmlSrc: Provenance, agent: Sourced<number> | undefined, what: string): Sourced<number> {
  const x = xml?.value ?? null;
  if (hasValue(agent)) {
    if (x === null) return agent;
    if (Math.abs(agent.value - x) <= CENT) {
      return { value: x, status: agent.status === 'contradictory' ? 'contradictory' : 'verified', origin: 'official', sources: [xmlSrc, ...agent.sources], ...(agent.note ? { note: agent.note } : {}) };
    }
    return contradictory(x, [xmlSrc, ...agent.sources], `${what}: el XML de PLACSP indica ${x} € y los pliegos ${agent.value} €`);
  }
  if (x !== null) {
    if (x === 0) return pendingReview(0, [xmlSrc], `${what} = 0 en el XML (habitual en acuerdos marco): hay que leer el pliego`);
    return verified(x, [xmlSrc]);
  }
  return agent ?? notAvailable();
}

function durationFromXml(it: ScrapeItem): Tender['money']['duration'] {
  const d = it.record.project.duration;
  if (d === null) return notAvailable();
  const n = Number(d.value);
  const src = [xmlProv(it, 'cac:ProcurementProject/cac:PlannedPeriod/cbc:DurationMeasure', `${d.value} ${d.unit ?? ''}`.trim())];
  if (!Number.isFinite(n) || n <= 0) return pendingReview({ text: `${d.value} ${d.unit ?? ''}`.trim() }, src, 'Duración no numérica en el XML');
  if (d.unit === 'MON') return verified({ text: `${d.value} ${n === 1 ? 'mes' : 'meses'}`, months: n }, src);
  if (d.unit === 'ANN') return verified({ text: `${d.value} ${n === 1 ? 'año' : 'años'}`, months: n * 12 }, src);
  if (d.unit === 'DAY') return verified({ text: `${d.value} ${n === 1 ? 'día' : 'días'}` }, src);
  return pendingReview({ text: `${d.value} ${d.unit ?? ''}`.trim() }, src, `Unidad de duración desconocida: ${d.unit}`);
}

function guaranteesFromXml(it: ScrapeItem): Tender['money']['guarantees'] {
  const gs = it.record.terms.guarantees;
  if (gs.length === 0) return notAvailable();
  const parts: string[] = [];
  const out: { text: string; provisional?: string; definitive?: string; complementary?: string } = { text: '' };
  for (const g of gs) {
    const label = GUARANTEE_LABELS[g.type_code ?? ''] ?? `Tipo ${g.type_code ?? '?'}`;
    const value = [g.amount_rate !== null ? `${g.amount_rate} %` : null, g.liability_amount?.raw ? `${g.liability_amount.raw} €` : null].filter(Boolean).join(' · ') || 'sin importe en el XML';
    parts.push(`${label}: ${value}`);
    if (g.type_code === '1') out.provisional = value;
    else if (g.type_code === '2') out.definitive = value;
    else if (g.type_code === '3') out.complementary = value;
  }
  out.text = parts.join('; ');
  return verified(out, [xmlProv(it, 'cac:TenderingTerms/cac:RequiredFinancialGuarantee')], 'Del XML (porcentaje sobre la base que fije el PCAP)');
}

function pick<T>(agent: Sourced<T> | undefined, fallback: () => Sourced<T>): Sourced<T> {
  return agent !== undefined && agent.status !== 'not_available' ? agent : fallback();
}

/** VAT amount and rate from the two budgets, only when both are verified (exact arithmetic). */
export function deriveVat(without: Sourced<number>, withTax: Sourced<number>): { amount: Sourced<number> | null; rate: Sourced<number> | null } {
  const w = without.status === 'verified' ? without.value : null;
  const t = withTax.status === 'verified' ? withTax.value : null;
  if (w === null || t === null || w <= 0 || t < w) return { amount: null, rate: null };
  const src = [...without.sources.slice(0, 1), ...withTax.sources.slice(0, 1)];
  return {
    amount: computed(Math.round((t - w) * 100) / 100, 'verified', src, 'Calculado: presupuesto con IVA − sin IVA, ambos verificados'),
    rate: computed(Math.round((t / w - 1) * 10_000) / 100, 'verified', src, 'Calculado a partir de los presupuestos con y sin IVA, ambos verificados'),
  };
}

function buildMoney(it: ScrapeItem, a: AnalysisCheck['analysis']): Tender['money'] {
  const b = it.record.project.budget;
  const am = a?.money;
  const sec = 'cac:ProcurementProject/cac:BudgetAmount';
  const without = mergeAmount(b.tax_exclusive, xmlProv(it, `${sec}/cbc:TaxExclusiveAmount`, b.tax_exclusive?.raw), am?.budget_without_tax, 'Presupuesto sin IVA');
  const withTax = mergeAmount(b.total, xmlProv(it, `${sec}/cbc:TotalAmount`, b.total?.raw), am?.budget_with_tax, 'Presupuesto con IVA');
  const estimated = mergeAmount(b.estimated, xmlProv(it, `${sec}/cbc:EstimatedOverallContractAmount`, b.estimated?.raw), am?.estimated_value, 'Valor estimado');
  // VAT derived from the two budgets once merged (XML and/or pliego) and verified. It is exact
  // arithmetic on verified data, so it replaces an agent value that is not verified (e.g.
  // "pending: the pliego does not write the VAT"). Feed 1044 has no amount with VAT in the XML, so
  // there the amount with VAT comes from the pliego.
  const { amount: vatAmount, rate: vatRate } = deriveVat(without, withTax);
  const preferVerified = <T,>(agent: Sourced<T> | undefined, derived: Sourced<T> | null): Sourced<T> =>
    agent?.status === 'verified' ? agent : (derived ?? pick(agent, () => notAvailable()));
  return {
    budget_without_tax: without,
    budget_with_tax: withTax,
    estimated_value: estimated,
    vat_amount: preferVerified(am?.vat_amount, vatAmount),
    vat_rate: preferVerified(am?.vat_rate, vatRate),
    duration: pick(am?.duration, () => durationFromXml(it)),
    execution_period: pick(am?.execution_period, () => {
      const { start_date: s, end_date: e } = it.record.project;
      if (!s && !e) return notAvailable();
      const v: { text: string; start_date?: string; end_date?: string } = { text: [s ? `Desde ${s}` : null, e ? `hasta ${e}` : null].filter(Boolean).join(' ') };
      if (s && /^\d{4}-\d{2}-\d{2}$/.test(s)) v.start_date = s;
      if (e && /^\d{4}-\d{2}-\d{2}$/.test(e)) v.end_date = e;
      return verified(v, [xmlProv(it, 'cac:ProcurementProject/cac:PlannedPeriod')]);
    }),
    extensions: pick(am?.extensions, () => {
      const t = it.record.project.extension;
      if (!t) return notAvailable();
      return pendingReview({ text: t, allowed: !/^\s*no\b|no (se )?(prev|contempl|admit|permit)/i.test(t) }, [xmlProv(it, 'cac:ContractExtension/cac:OptionValidityPeriod/cbc:Description', t.slice(0, 200))], 'Texto del XML; «allowed» deducido del texto, pendiente de contrastar con el PCAP');
    }),
    payment_method: am?.payment_method ?? notAvailable(),
    partial_payments: am?.partial_payments ?? notAvailable(),
    billing_milestones: am?.billing_milestones ?? notAvailable(),
    guarantees: pick(am?.guarantees, () => guaranteesFromXml(it)),
  };
}

/**
 * Where the contracting body is, for the time zone of the deadline: neither the XML nor the
 * pliegos state a zone, and Spain has two (peninsular Europe/Madrid and Atlantic/Canary). The zone
 * is deduced from the body's official address in the XML; without a known place it stays pending.
 */
export interface ZoneBasis {
  canary: boolean;
  /** "Tarragona, Cataluña"; null when the address does not identify the province or region. */
  place: string | null;
}

export function deadlineTimezone(zone: ZoneBasis, sources: Provenance[]): Sourced<string> {
  if (zone.place === null) {
    return pendingReview('Europe/Madrid', sources, 'Ni el XML ni los pliegos indican la zona horaria y la dirección del órgano no permite saber si está en Canarias: confirmar si la hora es peninsular o canaria');
  }
  if (zone.canary) {
    return pendingReview('Atlantic/Canary', sources, `Órgano con sede en ${zone.place} y sin zona horaria en el XML ni en los pliegos: confirmar en el pliego si la hora es canaria o peninsular`);
  }
  return computed(
    'Europe/Madrid',
    'verified',
    sources,
    `Ni el XML ni los pliegos indican la zona horaria. El órgano tiene su sede en ${zone.place}, fuera de Canarias, donde la única hora oficial es la peninsular (Europe/Madrid); lo mismo muestra el HTML de PLACSP (SOURCES.md §4)`,
  );
}

function buildDeadline(it: ScrapeItem, a: AnalysisCheck['analysis'], zoneBasis: ZoneBasis): { deadline: Tender['deadline']; notes: string[] } {
  const r = it.record;
  const ad = a?.deadline;
  const notes: string[] = [];
  const base = ad ? structuredClone(ad) : createTenderSkeleton({} as Basic).deadline;
  const d = r.process.deadline_date?.slice(0, 10) ?? null;
  const t = r.process.deadline_time ? r.process.deadline_time.slice(0, 8) : null;
  const sec = 'cac:TenderingProcess/cac:TenderSubmissionDeadlinePeriod';
  if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    if (hasValue(ad?.date) && ad.date.value !== d) notes.push(`Fecha de cierre: los pliegos dicen ${ad.date.value} y el XML vigente ${d} (posible rectificación; prevalece el XML, que es la última versión)`);
    base.date = verified(d, [xmlProv(it, `${sec}/cbc:EndDate`, r.process.deadline_date), ...(hasValue(ad?.date) && ad.date.value === d ? ad.date.sources : [])]);
  }
  const timeOk = t !== null && /^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(t);
  if (timeOk) {
    if (hasValue(ad?.time) && ad.time.value.slice(0, 5) !== t.slice(0, 5)) notes.push(`Hora de cierre: los pliegos dicen ${ad.time.value} y el XML vigente ${t}`);
    base.time = verified(t, [xmlProv(it, `${sec}/cbc:EndTime`, r.process.deadline_time)]);
  }
  if (base.date.value !== null && base.time.value !== null) {
    const deduced = deadlineTimezone(zoneBasis, [
      xmlProv(it, `${sec}/cbc:EndTime`),
      ...(r.party.postal_code ? [xmlProv(it, 'cac-place-ext:LocatedContractingParty/cac:Party/cac:PostalAddress/cbc:PostalZone', r.party.postal_code)] : []),
    ]);
    // A zone stated in the pliegos (analysis) wins when it differs from the deduced one.
    if (!hasValue(ad?.timezone) || ad.timezone.value === deduced.value) base.timezone = deduced;
    const zone = base.timezone.value ?? 'Europe/Madrid';
    const iso = toZonedDateTime(zonedLocalToInstant(base.date.value, base.time.value, zone), zone);
    base.deadline_iso = computed(iso, base.date.status === 'verified' && base.time.status === 'verified' && base.timezone.status === 'verified' ? 'verified' : 'pending_review', [...base.date.sources.slice(0, 1), ...base.time.sources.slice(0, 1)], 'Fecha, hora y zona combinadas');
  }
  const endpoint = r.terms.submission_endpoint;
  if (base.submission_url.status === 'not_available' && isHttpUrl(endpoint)) base.submission_url = verified(endpoint, [xmlProv(it, 'cac:TenderingTerms/cac:TenderRecipientParty/cbc:EndpointID', endpoint)]);
  if (base.submission_platform.status === 'not_available' && isHttpUrl(endpoint) && new URL(endpoint).hostname.endsWith('contrataciondelestado.es')) {
    base.submission_platform = computed('Plataforma de Contratación del Sector Público', 'verified', [xmlProv(it, 'cac:TenderingTerms/cac:TenderRecipientParty/cbc:EndpointID', endpoint)], 'Deducido del punto de presentación del XML');
  }
  const method = SUBMISSION_METHOD_LABELS[r.process.submission_method_code ?? ''];
  if (base.submission_procedure.status === 'not_available' && method) {
    base.submission_procedure = verified(`Presentación ${method.toLowerCase()}`, [xmlProv(it, 'cac:TenderingProcess/cbc:SubmissionMethodCode', r.process.submission_method_code)]);
  }
  const known = new Set(base.rectifications.map((x) => x.date));
  for (const date of it.publication.rectification_dates) {
    if (known.has(date)) continue;
    base.rectifications.push({
      date,
      description: `Nueva publicación del anuncio de licitación (DOC_CN) posterior a la inicial (${it.publication.initial}); el detalle está en la plataforma`,
      sources: [xmlProv(it, 'cac-place-ext:ValidNoticeInfo (DOC_CN)/cbc:IssueDate', date)],
    });
  }
  base.rectifications.sort((x, y) => x.date.localeCompare(y.date));
  return { deadline: base, notes };
}

const madridTime = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const when = (iso: string | null): string => (iso === null ? '?' : madridTime.format(new Date(iso)).replace(',', ''));
const hostOf = (url: string): string => {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
};
const SLOT_NAMES: Partial<Record<DocumentResult['kind'], string>> = {
  legal: 'pliego de cláusulas administrativas (PCAP)',
  technical: 'pliego de prescripciones técnicas (PPT)',
};

/**
 * Explains a problem with a document for people (SPEC §1 veracity: every sentence comes from a
 * fact the pipeline recorded — the HTTP status and server message, the request history, the
 * other official domain, the official page, the file name and the SHA-256). Null if no problem.
 */
export function documentProblem(d: DocumentResult, all: readonly DocumentResult[], twin?: DocumentResult): DocumentProblem | null {
  const dg = d.diagnosis ?? null;
  if (dg !== null) {
    const resolved = d.status === 'downloaded';
    const kind: DocumentProblem['kind'] =
      dg.cause === 'origin_server_error' || dg.cause === 'not_found'
        ? 'broken_link'
        : dg.cause === 'html_instead_of_document' || dg.cause === 'empty'
          ? 'not_a_document'
          : dg.cause === 'waf'
            ? 'blocked'
            : 'network';
    const msg = dg.server_message !== null ? ` («${dg.server_message}»)` : '';
    const reasons: Record<FailureCause, string> = {
      origin_server_error:
        `El servidor de la Plataforma de Contratación responde HTTP ${dg.http_status ?? '5xx'}${msg} al pedir este documento: ` +
        (/NullPointerException/i.test(dg.server_message ?? '')
          ? 'el enlace del registro oficial apunta a un documento que el servidor no encuentra.'
          : 'es un error interno del servidor de origen.') +
        ' No es un bloqueo de acceso.',
      not_found: `El servidor responde HTTP ${dg.http_status ?? 404}: el documento ya no existe en la dirección que da el registro oficial.`,
      html_instead_of_document: 'En lugar del archivo, el servidor devuelve una página web.',
      empty: 'El servidor devuelve una respuesta vacía (0 bytes).',
      waf: 'El cortafuegos (WAF) de la Plataforma rechazó todas las peticiones a este documento.',
      network: 'Error de red o tiempo de espera agotado al pedir el documento.',
    };
    const page = dg.official_page;
    const match = page?.match ?? null;
    const checked = page?.files_checked ?? 0;
    const identified = page?.files_identified;
    const confirmedAbsent = page?.listed === false && checked > 0 && identified === checked;
    const pageNote =
      page?.checked === true && confirmedAbsent
        ? ' Ninguno de los archivos identificados en la página oficial tiene el nombre de este documento.'
        : page?.checked === true && page.listed === true && match !== null && !match.ok
          ? ` La página oficial del expediente sí lo enlaza, pero ese enlace también falla (HTTP ${match.status ?? '?'}).`
          : page?.checked === true && page.listed === true && match === null
            ? ' La página oficial del expediente sí lo menciona por su nombre.'
            : '';
    const attempts: string[] = [];
    const h = dg.history;
    if (h.requests > 0) {
      const outcome = h.ok > 0 ? `${h.ok} con respuesta correcta` : 'ninguna devolvió el documento';
      const statuses = h.statuses.length > 0 ? `; respuestas del servidor: HTTP ${h.statuses.join(', ')}` : '';
      const waf = h.waf > 0 ? `; ${h.waf} rechazos del WAF, superados al reintentar` : '';
      attempts.push(
        `${h.requests} ${h.requests === 1 ? 'petición' : 'peticiones'} al enlace del registro oficial entre el ${when(h.first)} y el ${when(h.last)}, con reintentos automáticos y espera progresiva: ${outcome}${statuses}${waf}.`,
      );
    }
    if (dg.alternate !== null) {
      const a = dg.alternate;
      attempts.push(
        a.ok
          ? `Mismo documento en el otro dominio oficial (${hostOf(a.url)}): descargado correctamente.`
          : `Mismo documento en el otro dominio oficial (${hostOf(a.url)}): HTTP ${a.status ?? '?'}${a.server_message ? ` («${a.server_message}»)` : ''}, el mismo fallo.`,
      );
    }
    if (page !== null) {
      const examined = checked === 1 ? '1 documento enlazado' : `los ${checked} documentos enlazados`;
      attempts.push(
        !page.checked
          ? `No se pudo revisar la página oficial del expediente (${page.error ?? 'error desconocido'}).`
          : match !== null
            ? `Página oficial del expediente revisada el ${when(dg.checked_at)}: enlaza este documento (identificado por el nombre de archivo que da el servidor) y ${match.ok ? 'ese enlace sí funciona' : `ese enlace también falla (HTTP ${match.status ?? '?'})`}.`
            : page.listed === true
              ? `Página oficial del expediente revisada el ${when(dg.checked_at)}: menciona el documento por su nombre.`
              : confirmedAbsent
                ? `Página oficial del expediente revisada el ${when(dg.checked_at)}: se comprobó el nombre de archivo de ${examined} y ninguno es este.`
                : identified !== undefined && identified < checked
                  ? `Página oficial del expediente revisada el ${when(dg.checked_at)}: de ${page.files_checked} documentos enlazados solo ${page.files_identified} dieron su nombre de archivo (el resto no respondió), y ninguno de ellos es este; no se puede descartar que sea uno de los que no respondieron.`
                  : `Página oficial del expediente revisada el ${when(dg.checked_at)}: no permite identificar este documento por su nombre.`,
      );
    }
    if (attempts.length === 0) attempts.push(`Descarga intentada el ${when(dg.checked_at)}.`);
    return {
      kind,
      resolved,
      what: resolved
        ? dg.alternate?.ok === true
          ? 'El enlace del registro oficial fallaba; el documento se ha obtenido del otro dominio oficial de la Plataforma.'
          : 'El enlace del registro oficial fallaba; el documento se ha obtenido del enlace de la página oficial del expediente.'
        : 'No se ha podido descargar este documento: el enlace del registro oficial no lo devuelve.',
      why: reasons[dg.cause] + pageNote,
      attempts,
      checked_at: toZonedDateTime(new Date(dg.checked_at), 'Europe/Madrid'),
    };
  }
  const slot = SLOT_NAMES[d.kind];
  const misfiled = slot !== undefined && d.type === 'MEMORIA';
  if (twin !== undefined) {
    return {
      kind: 'duplicate',
      resolved: true,
      what: `Es el mismo archivo que «${twin.title}»: el órgano lo subió dos veces${misfiled ? `, esta vez en el lugar del ${slot}` : ' con distinto tipo de documento'}.`,
      why: 'Las dos huellas SHA-256 son idénticas.',
      attempts: ['Se ha comparado la huella SHA-256 de todos los documentos del expediente.'],
    };
  }
  if (misfiled) {
    const sameType = d.kind === 'legal' ? 'PCAP' : 'PPT';
    const hasRealOne = all.some((x) => x.type === sameType && x.status === 'downloaded');
    return {
      kind: 'misfiled',
      resolved: true,
      what: `El órgano lo publicó en el lugar del ${slot}, pero es una memoria justificativa o informe de necesidad.`,
      why: `Lo indica el nombre del archivo («${d.title}»). ${hasRealOne ? `El expediente tiene además un ${sameType} publicado.` : `El expediente no tiene ningún ${sameType} publicado.`}`,
      attempts: ['Se ha clasificado como memoria justificativa por el nombre del archivo; no se toma como pliego.'],
    };
  }
  if (d.hash_check === 'mismatch') {
    return {
      kind: 'changed',
      resolved: true,
      what: 'El archivo descargado no coincide con la huella (DocumentHash) que publica el registro oficial.',
      why: 'El documento cambió después de la versión del registro que se ha leído: puede ser una sustitución o una rectificación.',
      attempts: [`Se ha comparado el SHA-1 del archivo (${d.sha1_base64 ?? '?'}) con el DocumentHash del XML (${d.xml_hash ?? '?'}).`],
    };
  }
  return null;
}

function buildDocuments(docs: DocumentResult[], text: TextIndexEntry[], read: Set<string>, analyzed: boolean): TenderDocument[] {
  const out: TenderDocument[] = [];
  const byId = new Map(text.map((t) => [t.doc_id, t]));
  const firstBySha = new Map<string, DocumentResult>();
  for (const d of docs) {
    const t = byId.get(d.id);
    const twin = d.status === 'downloaded' && d.sha256 ? firstBySha.get(d.sha256) : undefined;
    if (d.status === 'downloaded' && d.sha256 && twin === undefined) firstBySha.set(d.sha256, d);
    const doc: TenderDocument = { id: d.id, type: d.type, title: d.title, url_official: d.url_official, status: d.status, analyzed: false };
    if (d.status === 'downloaded' && d.local_path && d.sha256) {
      doc.local_path = d.local_path;
      doc.sha256 = d.sha256;
      if (t?.pages) doc.pages = t.pages;
      if (t?.has_text !== null && t?.has_text !== undefined) doc.has_text = t.has_text;
      doc.ocr = false;
      doc.analyzed = analyzed && read.has(d.id);
    }
    // The failure itself is explained in `problem`; the raw note keeps only other remarks.
    const notes = [d.diagnosis ? null : d.note, t?.note].filter((x): x is string => !!x);
    if (d.hash_check === 'match') notes.push('DocumentHash del XML verificado (SHA-1)');
    if (d.hash_check === 'absent' && d.status === 'downloaded') notes.push('El registro oficial no publica el hash de este documento: se guarda el SHA-256 de la descarga');
    if (notes.length) doc.note = notes.join(' · ');
    const problem = documentProblem(d, docs, twin);
    if (problem !== null) doc.problem = problem;
    out.push(doc);
  }
  for (const t of text) {
    if (t.parent_doc_id === null) continue;
    out.push({
      id: t.doc_id,
      type: t.type,
      title: t.title,
      url_official: t.url_official,
      local_path: t.local_path,
      sha256: t.sha256,
      ...(t.pages ? { pages: t.pages } : {}),
      ...(t.has_text !== null ? { has_text: t.has_text } : {}),
      ocr: false,
      status: 'downloaded',
      analyzed: analyzed && read.has(t.doc_id),
      note: `Extraído del ZIP ${t.parent_doc_id}; el enlace oficial es el del ZIP`,
    });
  }
  return out;
}

/**
 * Contract type of the official record. With cbc:MixContractIndicator = true the TypeCode is
 * only the main type of a mixed contract, so the label says so ("Suministros (contrato mixto)").
 */
export function contractTypeOf(typeCode: string | null, mixed: boolean): { code?: string; label?: string } {
  const base = codeLabel(typeCode, CONTRACT_TYPE_LABELS);
  if (!mixed) return base;
  return { ...base, label: base.label !== undefined ? `${base.label} (contrato mixto)` : 'Contrato mixto' };
}

/**
 * Documents read by a VALID analysis, over the same scope as "documents downloaded" (every
 * record that went through download-documents, not only the published ones): downloaded files
 * plus the files extracted from downloaded ZIPs. Counting only the published records here would
 * mix two different denominators in the methodology panel.
 */
export function countAnalyzedDocuments(inp: Pick<ExportInputs, 'documents' | 'text' | 'analysis'>): number {
  let count = 0;
  for (const [key, docs] of inp.documents) {
    const check = inp.analysis.get(key);
    if (check?.status !== 'valid') continue;
    const available = new Set([
      ...docs.filter((d) => d.status === 'downloaded').map((d) => d.id),
      ...(inp.text[key] ?? []).filter((t) => t.parent_doc_id !== null).map((t) => t.doc_id),
    ]);
    count += new Set((check.analysis?.documents_read ?? []).filter((id) => available.has(id))).size;
  }
  return count;
}

// ─────────────────────────────────────────────────────────────────────────────
// Verification checks (each one must have actually compared something to pass)
// ─────────────────────────────────────────────────────────────────────────────

export interface VerificationCheckItem {
  name: string;
  passed: boolean;
  detail: string;
}

/**
 * Thematic fit. The final verdict is the one confirmed after reading the documents (supervised
 * analysis) when it exists; otherwise the supervised classification of the official record.
 * "uncertain" never passes, and the detail states which source decided and what the first
 * classification said when the verdict changed.
 */
export function fitCheck(c: Pick<ClassifiedItem, 'judgment'>, a: Pick<AnalysisFile, 'fits_confirmed' | 'reviewer'> | null): VerificationCheckItem {
  const name = 'Encaje temático decidido y verificado por el supervisor';
  if (a !== null) {
    const initial = c.judgment?.fits;
    const changed = initial !== undefined && initial !== a.fits_confirmed;
    return {
      name,
      passed: a.reviewer === 'verified' && a.fits_confirmed !== 'uncertain',
      detail:
        `${a.fits_confirmed} · confirmado al leer los pliegos (análisis ${a.reviewer === 'verified' ? 'verificado' : 'en borrador'})` +
        (changed ? `; la clasificación inicial sobre el registro oficial decía «${initial}»` : ''),
    };
  }
  if (c.judgment !== null && c.judgment !== undefined) {
    return { name, passed: c.judgment.reviewer === 'verified' && c.judgment.fits !== 'uncertain', detail: `${c.judgment.fits} · ${c.judgment.rationale}` };
  }
  return { name, passed: false, detail: 'sin juicio' };
}

/**
 * Document checks: PCAP and PPT downloaded (a PPT that is byte-for-byte the PCAP file does not
 * count as a separate PPT) and DocumentHash of the XML. The hash check is only included when the
 * official record publishes at least one hash: with nothing to compare it could neither pass nor
 * fail (the documents then carry a note saying so, see buildDocuments).
 */
export function documentChecks(docs: readonly (Pick<DocumentResult, 'type' | 'title' | 'status' | 'sha256' | 'hash_check'> & { kind?: DocumentResult['kind'] })[]): VerificationCheckItem[] {
  const ok = docs.filter((d) => d.status === 'downloaded');
  // When the PCAP/PPT slot of the XML holds a memoria, say so instead of "the XML links no PCAP".
  const slotOf: Record<string, DocumentResult['kind']> = { PCAP: 'legal', PPT: 'technical' };
  const list = (type: string) => {
    const own = docs.filter((d) => d.type === type).map((d) => `${d.title}: ${d.status}`);
    if (own.length > 0) return own.join('; ');
    const inSlot = docs.filter((d) => d.kind !== undefined && d.kind === slotOf[type] && d.type !== type);
    return inSlot.length > 0 ? `no hay ${type}: el XML enlaza en su lugar ${inSlot.map((d) => `«${d.title}»`).join(', ')}, que no es un pliego` : '';
  };
  const pcaps = ok.filter((d) => d.type === 'PCAP');
  const pcapHashes = new Set(pcaps.map((d) => d.sha256).filter((h): h is string => h !== null));
  const ppts = ok.filter((d) => d.type === 'PPT');
  const distinctPpts = ppts.filter((d) => d.sha256 === null || !pcapHashes.has(d.sha256));
  const out: VerificationCheckItem[] = [
    { name: 'PCAP descargado', passed: pcaps.length > 0, detail: list('PCAP') || 'el XML no enlaza PCAP' },
    {
      name: 'PPT descargado',
      passed: distinctPpts.length > 0,
      detail:
        ppts.length > 0 && distinctPpts.length === 0
          ? `el documento enlazado como PPT es el mismo archivo (SHA-256) que el PCAP: ${ppts.map((d) => d.title).join('; ')}`
          : list('PPT') || 'el XML no enlaza PPT',
    },
  ];
  const match = docs.filter((d) => d.hash_check === 'match').length;
  const mismatch = docs.filter((d) => d.hash_check === 'mismatch').length;
  if (match + mismatch > 0) {
    out.push({ name: 'Hash de los documentos (DocumentHash del XML)', passed: mismatch === 0, detail: `${match} coinciden, ${mismatch} no coinciden` });
  }
  return out;
}

/** Key data of the four blocks (and the summary): none may be pending review or contradictory. */
const KEY_FIELDS: readonly [string, (t: Tender) => Sourced<unknown>][] = [
  ['resumen del objeto', (t) => t.what.summary],
  ['presupuesto sin IVA', (t) => t.money.budget_without_tax],
  ['presupuesto con IVA', (t) => t.money.budget_with_tax],
  ['valor estimado', (t) => t.money.estimated_value],
  ['puntuación total del pliego', (t) => t.criteria.declared_total],
  ['fórmula económica', (t) => t.criteria.price_formula],
  ['baja temeraria', (t) => t.criteria.abnormal_low],
  ['fecha de cierre', (t) => t.deadline.date],
  ['hora de cierre', (t) => t.deadline.time],
  ['instante de cierre', (t) => t.deadline.deadline_iso],
];

const DOUBTFUL_STATUS_LABELS: Readonly<Partial<Record<Sourced<unknown>['status'], string>>> = {
  pending_review: 'pendiente de revisión',
  contradictory: 'contradictorio',
  not_available: 'no disponible',
};

/**
 * "Fully verified" may not hide a key datum that is pending review, contradictory or not
 * available (e.g. a total of points deduced from the partial maxima but never written in the
 * pliego, or a baremo whose document could not be read). `not_specified` is fine: it is a
 * verified absence (the documents were read and do not state it).
 */
export function keyFieldsCheck(t: Tender): VerificationCheckItem {
  const doubtful = KEY_FIELDS.flatMap(([label, get]) => {
    const why = DOUBTFUL_STATUS_LABELS[get(t).status];
    return why === undefined ? [] : [`${label} (${why})`];
  });
  return {
    name: 'Datos clave de los cuatro bloques disponibles, sin campos pendientes de revisión ni contradictorios',
    passed: doubtful.length === 0,
    detail: doubtful.length === 0 ? 'todos disponibles, ninguno pendiente ni contradictorio' : doubtful.join('; '),
  };
}

export interface ExportInputs {
  date: string;
  maxBudget: number;
  scrape: ScrapeItem[];
  classification: ClassifiedItem[];
  documents: Map<string, DocumentResult[]>;
  text: Record<string, TextIndexEntry[]>;
  analysis: Map<string, AnalysisCheck>;
}

/** Builds one Tender and decides its section. Pure apart from the reference CPV labels. */
export function buildTender(it: ScrapeItem, c: ClassifiedItem, inp: ExportInputs, cpvLabels: Map<string, string>): { tender: Tender; section: 'tenders' | 'review' | 'excluded'; exclusion?: string } {
  const check = inp.analysis.get(it.key);
  const a = check?.status === 'valid' ? check.analysis : null;
  const fit = a?.fits_confirmed ?? c.judgment?.fits ?? 'uncertain';
  const r = it.record;
  const categories = a?.categories ?? c.judgment?.categories ?? [];
  const subcategories = a?.subcategories ?? c.judgment?.subcategories ?? [];
  const geo = geoOf(r.party.postal_code, r.project.nuts?.code ?? null);
  const parents = r.party.parents.filter((p) => p.toLowerCase() !== 'sector público');
  const cpvCodes = [...new Set([...r.project.cpv, ...r.lots.flatMap((l) => l.cpv)])].filter((x) => /^\d{8}(-\d)?$/.test(x));
  const basic: Basic = {
    id: it.key,
    expediente: r.folder_id ?? r.entry_num,
    title_full: r.title ?? r.project.name ?? '(sin título en el XML)',
    title_short: shortTitle(r.title ?? r.project.name ?? '(sin título en el XML)'),
    contracting_body: {
      name: r.party.name ?? '(sin nombre en el XML)',
      ...(r.party.nif ? { nif: r.party.nif } : {}),
      ...(r.party.dir3 ? { dir3: r.party.dir3 } : {}),
      ...(isHttpUrl(r.party.profile_url) ? { profile_url: r.party.profile_url } : {}),
    },
    ...(parents.length ? { administration_type: parents[parents.length - 1] as string } : {}),
    ...(geo.autonomous_community ? { autonomous_community: geo.autonomous_community } : {}),
    ...(geo.province ? { province: geo.province } : {}),
    location: {
      ...(r.party.city ? { city: r.party.city } : {}),
      ...(r.party.postal_code ? { postal_code: r.party.postal_code } : {}),
      ...(r.project.nuts?.code ? { nuts: r.project.nuts.code } : {}),
    },
    publication_date_initial: it.publication.initial ?? inp.date,
    status: { code: r.status_code ?? '?', label: STATUS_LABELS[r.status_code ?? ''] ?? (r.status_code ?? 'Desconocido') },
    procedure: codeLabel(r.process.procedure_code, PROCEDURE_LABELS),
    contract_type: contractTypeOf(r.project.type_code, r.project.mix_contract === true),
    cpv: cpvCodes.map((code) => ({ code, ...(cpvLabels.get(code.slice(0, 8)) ? { label: cpvLabels.get(code.slice(0, 8)) as string } : {}) })),
    categories: [...new Set(categories)],
    subcategories: [...new Set(subcategories)],
    official_url: isHttpUrl(r.link) ? r.link : it.provenance.page_url,
    platform: it.platform,
    source_feed: it.provenance.zip_member ? `${it.provenance.page_url} (leída del ZIP ${it.provenance.zip_url})` : it.provenance.page_url,
    lots: r.lots.map((l) => ({
      id: l.id,
      ...(l.name ? { title: l.name } : {}),
      ...(l.budget.tax_exclusive?.value != null ? { budget_without_tax: l.budget.tax_exclusive.value } : {}),
      ...(l.budget.total?.value != null ? { budget_with_tax: l.budget.total.value } : {}),
      ...(l.cpv.length ? { cpv: l.cpv.filter((x) => /^\d{8}(-\d)?$/.test(x)).map((code) => ({ code })) } : {}),
    })),
  };
  if (a?.document_naming !== undefined && a.document_naming.length > 0) basic.document_naming = a.document_naming;
  const tender = createTenderSkeleton(basic);
  if (a) {
    tender.what = a.what;
    tender.criteria = a.criteria;
    tender.solvency = a.solvency;
    tender.difficulty = a.difficulty;
  }
  tender.money = buildMoney(it, a);
  const place = [geo.province, geo.autonomous_community].filter((x): x is string => typeof x === 'string' && x !== '').join(', ');
  const dl = buildDeadline(it, a, { canary: geo.autonomous_community === 'Canarias', place: place === '' ? null : place });
  tender.deadline = dl.deadline;
  const docs = inp.documents.get(it.key) ?? [];
  const textDocs = inp.text[it.key] ?? [];
  tender.documents = buildDocuments(docs, textDocs, new Set(a?.documents_read ?? []), a !== null);

  // Review flags (SPEC §6) and verification record.
  const flags = new Set<ReviewFlag>(it.decision.review_flags);
  if (fit === 'uncertain') flags.add('unverifiable');
  if (tender.money.budget_without_tax.status !== 'verified') flags.add('ambiguous_amount');
  tender.review_flags = [...flags];
  const amountsAgree = ![tender.money.budget_without_tax, tender.money.budget_with_tax, tender.money.estimated_value].some((s) => s.status === 'contradictory');
  // A deadline earlier than the initial publication cannot be the offer deadline of this notice.
  const pubDate = basic.publication_date_initial;
  const closingDay = tender.deadline.date.value ?? (tender.deadline.deadline_iso.value?.slice(0, 10) ?? null);
  if (closingDay !== null && closingDay < pubDate) {
    const note = `El cierre (${closingDay}) es anterior a la publicación inicial (${pubDate}): no puede ser el plazo de ofertas de este anuncio (contrato ya resuelto o dato erróneo en el origen).`;
    for (const k of ['date', 'deadline_iso'] as const) {
      const f = tender.deadline[k];
      if (f.value !== null) tender.deadline[k] = { ...f, status: 'pending_review', note: [f.note, note].filter(Boolean).join(' · ') } as typeof f;
    }
  }
  const checks = [
    { name: 'Datos básicos, importes y plazo leídos del XML oficial de PLACSP', passed: true, detail: it.provenance.page_url },
    fitCheck(c, a),
    ...documentChecks(docs),
    { name: 'Análisis de pliegos validado (esquema, doc_id y citas literales por página)', passed: a !== null, detail: check ? `${check.status}${check.problems.length ? `: ${check.problems.slice(0, 3).join('; ')}` : ''}` : 'sin análisis' },
    { name: 'Análisis revisado por el supervisor', passed: a?.reviewer === 'verified', detail: a ? `${a.reviewer} · ${a.model}` : 'sin análisis' },
    { name: 'Importes del XML y de los pliegos coinciden', passed: amountsAgree, detail: amountsAgree ? 'sin contradicciones' : 'hay importes contradictorios (ver bloque Cuánto pagan)' },
    keyFieldsCheck(tender),
  ];
  const level: VerificationLevel = checks.every((x) => x.passed) ? 'fully_verified' : a !== null ? 'partially_verified' : 'unverified';
  tender.verification = { level, checks, audited_at: toZonedDateTime(new Date(), 'Europe/Madrid'), auditor: 'pipeline (pnpm run export)' };
  if (dl.notes.length && a) tender.deadline.submission_procedure = { ...tender.deadline.submission_procedure, note: [tender.deadline.submission_procedure.note, ...dl.notes].filter(Boolean).join(' · ') };

  if (fit === 'no') {
    const reason = a?.exclusion_reason ?? c.judgment?.exclusion_reason ?? null;
    return { tender, section: 'excluded', exclusion: reason ? EXCLUSION_REASON_LABELS[reason] : 'Excluido en la revisión semántica' };
  }
  const main = fit === 'yes' && tender.review_flags.length === 0 && isSelectable(tender, inp.date, inp.maxBudget);
  return { tender, section: main ? 'tenders' : 'review' };
}

// ─────────────────────────────────────────────────────────────────────────────
// «Excluidas» (Dataset.excluded): reason, step and literal evidence of each exclusion
// ─────────────────────────────────────────────────────────────────────────────

/** Stage names of the discarded log and its CSV (unchanged wording). */
const EXCLUSION_STAGE_LOG: Readonly<Record<ExclusionStage, string>> = {
  classify: 'revisión semántica (classify)',
  analyze: 'lectura de pliegos (analyze)',
  review_decision: 'revisión manual (decisión de revisión)',
};

/** Evidence of the classification judgment: literal quotes of the official record, checked by classify. */
function recordEvidence(it: ScrapeItem, c: ClassifiedItem): ExclusionEvidence[] {
  const url = it.official_url ?? it.record.link;
  if (url === null || c.judgment === null) return [];
  return c.judgment.evidence.map((e) => ({
    kind: 'official_record' as const,
    document: `Registro oficial · ${e.field === 'title' ? 'título' : e.field === 'project' ? 'objeto del contrato' : e.field.startsWith('cpv:') ? `CPV ${e.field.slice(4)}` : `lote ${e.field.slice(4)}`}`,
    url,
    quote: e.quote,
    check: 'Cita literal comprobada por el pipeline en el registro oficial (XML de la Plataforma de Contratación)',
  }));
}

function reasonOf(r: ExclusionReason | null | undefined, key: string): ExclusionReason {
  // classify and analyze reject fits = "no" without exclusion_reason, so this never happens.
  if (r === null || r === undefined) throw new Error(`${key}: excluido sin exclusion_reason`);
  return r;
}

/** Excluded in the semantic review of the official record (classify). */
export function excludedFromClassification(it: ScrapeItem, c: ClassifiedItem, date: string): ExcludedTender {
  const reason = reasonOf(c.judgment?.exclusion_reason, c.key);
  return {
    ...excludedBase(it, date),
    reason,
    reason_label: EXCLUSION_REASON_LABELS[reason],
    stage: 'classify',
    explanation: c.judgment?.rationale ?? EXCLUSION_REASON_LABELS[reason],
    explanation_origin: 'ai_generated',
    evidence: recordEvidence(it, c),
  };
}

/**
 * Excluded after reading the pliegos (analyze). The explanation is the supervisor's note on the
 * fit when there is one («Encaje: no …»), otherwise the summary of the object; the evidence is
 * the literal quotes of that summary (checked page by page by analyze) and of the record.
 */
export function excludedFromAnalysis(it: ScrapeItem, c: ClassifiedItem, a: AnalysisFile, text: readonly TextIndexEntry[], date: string): ExcludedTender {
  const reason = reasonOf(a.exclusion_reason, c.key);
  const note = a.notes.find((n) => /^Encaje\s*:\s*no\b/i.test(n.trim()));
  const docs = new Map(text.map((t) => [t.doc_id, t]));
  const fromDocs: ExclusionEvidence[] = a.what.summary.sources.flatMap((s) => {
    const doc = s.doc_id === undefined ? undefined : docs.get(s.doc_id);
    const url = doc?.url_official ?? s.url;
    if (s.quote === undefined || url === undefined) return [];
    return [{
      kind: 'document' as const,
      document: doc?.title ?? s.doc_type ?? 'Documento del expediente',
      url,
      ...(s.page !== undefined ? { page: s.page } : {}),
      ...(s.section !== undefined ? { section: s.section } : {}),
      quote: s.quote,
      check: `Cita literal comprobada por el pipeline en el texto extraído${s.page !== undefined ? ` (página ${s.page})` : ''}`,
    }];
  });
  return {
    ...excludedBase(it, date),
    reason,
    reason_label: EXCLUSION_REASON_LABELS[reason],
    stage: 'analyze',
    explanation: (note ?? a.what.summary.value ?? c.judgment?.rationale ?? EXCLUSION_REASON_LABELS[reason]).trim(),
    explanation_origin: 'ai_generated',
    evidence: [...fromDocs.slice(0, 3), ...recordEvidence(it, c)],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// CSV
// ─────────────────────────────────────────────────────────────────────────────

function csvCell(v: unknown): string {
  if (v === null || v === undefined) return '';
  const s = Array.isArray(v) ? v.join(' | ') : String(v);
  return /[",\n\r;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '﻿\n';
  const headers = Object.keys(rows[0] as object);
  return '﻿' + [headers.join(','), ...rows.map((r) => headers.map((h) => csvCell(r[h])).join(','))].join('\r\n') + '\r\n';
}

function tenderRow(t: Tender, section: string): Record<string, unknown> {
  const sv = <T>(s: Sourced<T>): string => (s.value === null ? `(${s.status})` : `${typeof s.value === 'object' ? JSON.stringify(s.value) : String(s.value)}${s.status === 'verified' ? '' : ` (${s.status})`}`);
  return {
    seccion: section,
    id: t.basic.id,
    expediente: t.basic.expediente,
    titulo: t.basic.title_full,
    organo: t.basic.contracting_body.name,
    nif: t.basic.contracting_body.nif ?? '',
    comunidad_autonoma: t.basic.autonomous_community ?? '',
    provincia: t.basic.province ?? '',
    plataforma: t.basic.platform,
    enlace_oficial: t.basic.official_url,
    fecha_publicacion_inicial: t.basic.publication_date_initial,
    estado: t.basic.status.label,
    procedimiento: t.basic.procedure.label ?? t.basic.procedure.code ?? '',
    tipo_contrato: t.basic.contract_type.label ?? t.basic.contract_type.code ?? '',
    cpv: t.basic.cpv.map((c) => c.code),
    categorias: t.basic.categories,
    subcategorias: t.basic.subcategories,
    presupuesto_sin_iva: t.money.budget_without_tax.value,
    presupuesto_sin_iva_estado: t.money.budget_without_tax.status,
    presupuesto_con_iva: t.money.budget_with_tax.value,
    valor_estimado: t.money.estimated_value.value,
    duracion: t.money.duration.value?.text ?? '',
    cierre_fecha: t.deadline.date.value,
    cierre_hora: t.deadline.time.value,
    cierre_zona: t.deadline.timezone.value,
    cierre_iso: t.deadline.deadline_iso.value,
    presentacion: sv(t.deadline.submission_platform),
    puntos_declarados: t.criteria.declared_total.value,
    puntos_suma: t.criteria.points_check.computed_sum,
    criterios: t.criteria.items.map((i) => `${i.name} (${i.max_points ?? '?'})`),
    formula_precio: t.criteria.price_formula.value?.formula_original ?? `(${t.criteria.price_formula.status})`,
    baja_temeraria: t.criteria.abnormal_low.value?.legal_reference ?? t.criteria.abnormal_low.value?.pliego_text.slice(0, 200) ?? `(${t.criteria.abnormal_low.status})`,
    dificultad_global: t.difficulty.global.score,
    dificultad_tecnica: t.difficulty.technical.score,
    dificultad_administrativa: t.difficulty.administrative.score,
    dificultad_estado: t.difficulty.status,
    requisitos_excluyentes: t.solvency.exclusion_risks.map((e) => e.requirement),
    persona_sola: t.solvency.solo_bidder?.level ?? 'unknown',
    persona_sola_obstaculos: t.solvency.solo_bidder?.obstacles.map((o) => o.requirement) ?? [],
    flags_revision: t.review_flags,
    verificacion: t.verification.level,
    documentos: t.documents.map((d) => `${d.type}:${d.status}`),
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Command
// ─────────────────────────────────────────────────────────────────────────────

export async function run(ctx: CommandContext): Promise<number> {
  const { args, log } = ctx;
  assertKnownFlags(args, COMMAND_FLAGS.export);
  const date = requireDate(args);
  const dir = processedDirFor(date);
  const cand = need<{ max_budget: number; items: ScrapeItem[] }>(path.join(dir, 'scrape-candidates.json'), 'ejecuta pnpm run scrape');
  const rev = need<{ items: ScrapeItem[] }>(path.join(dir, 'scrape-review.json'), 'ejecuta pnpm run scrape');
  const disc = need<{ items: DiscardedItem[] }>(path.join(dir, 'scrape-discarded.json'), 'ejecuta pnpm run scrape');
  const audit = need<ScrapeAuditLite>(path.join(dir, 'scrape-audit.json'), 'ejecuta pnpm run scrape');
  const cls = need<{ items: ClassifiedItem[]; duplicates_removed: { key: string; duplicate_of: string }[] }>(path.join(dir, 'classification.json'), 'ejecuta pnpm run classify');
  const docsFile = readJson<{ items: { key: string; documents: DocumentResult[] }[] }>(path.join(dir, 'documents.json'));
  const textFile = readJson<{ items: Record<string, TextIndexEntry[]> }>(path.join(dir, 'text', 'index.json'));
  const analysisFile = readJson<{ accept_drafts: boolean; items: AnalysisCheck[] }>(path.join(dir, 'analysis.json'));
  const maxBudget = cand.max_budget;

  const inp: ExportInputs = {
    date,
    maxBudget,
    scrape: [...cand.items, ...rev.items],
    classification: cls.items,
    documents: new Map((docsFile?.items ?? []).map((i) => [i.key, i.documents])),
    text: textFile?.items ?? {},
    analysis: new Map((analysisFile?.items ?? []).map((i) => [i.key, i])),
  };
  const cpvLabels = new Map([...loadRelevanceReference().cpv.values()].map((e) => [e.code, e.label_es]));
  const byKey = new Map(inp.scrape.map((s) => [s.key, s]));

  const tenders: Tender[] = [];
  const review: Tender[] = [];
  const excludedTenders: ExcludedTender[] = [];
  const problems: string[] = [];
  const notes: string[] = [];
  const decisions = new Map((loadReviewDecisions(dir)?.items ?? []).map((d) => [d.key, d]));
  // A decision about a file the broad filter now discards (e.g. after `scrape --rescope` with a
  // lower limit, D-033) is no longer needed: a note, not a problem. Anything else is a problem.
  const filteredOut = new Map(disc.items.map((d) => [d.key, d]));
  for (const key of decisions.keys()) {
    if (cls.items.some((c) => c.key === key)) continue;
    const gone = filteredOut.get(key);
    if (gone !== undefined) notes.push(`${key}: la decisión de revisión ya no se aplica: el filtro amplio lo descarta (${gone.reason_label})`);
    else problems.push(`${key}: la decisión de revisión no corresponde a ningún expediente clasificado de esta fecha`);
  }
  for (const c of cls.items) {
    const it = byKey.get(c.key);
    if (!it) {
      problems.push(`${c.key}: no está en los archivos del scrape`);
      continue;
    }
    // A review decision (checked evidence) takes precedence over the AI judgments.
    const decision = decisions.get(c.key);
    if (decision !== undefined) {
      const checked = checkReviewDecision(decision, it, inp.text[c.key] ?? []);
      if (checked.problems.length === 0) {
        excludedTenders.push(excludedFromDecision(decision, it, date, checked.evidence));
        continue;
      }
      problems.push(...checked.problems.map((p) => `${c.key}: decisión de revisión no aplicada: ${p}`));
    }
    const analysis = inp.analysis.get(c.key);
    if (c.status === 'excluded' && !analysis) {
      excludedTenders.push(excludedFromClassification(it, c, date));
      continue;
    }
    const built = buildTender(it, c, inp, cpvLabels);
    if (built.section === 'excluded') {
      excludedTenders.push(analysis?.analysis ? excludedFromAnalysis(it, c, analysis.analysis, inp.text[c.key] ?? [], date) : excludedFromClassification(it, c, date));
    } else if (built.section === 'tenders') tenders.push(built.tender);
    else review.push(built.tender);
  }
  const sortKey = (t: Tender) => t.basic.id;
  tenders.sort((x, y) => sortKey(x).localeCompare(sortKey(y)));
  review.sort((x, y) => sortKey(x).localeCompare(sortKey(y)));
  excludedTenders.sort((x, y) => x.id.localeCompare(y.id));
  // Discarded log and CSV rows (same columns as before).
  const excluded = excludedTenders.map((e) => ({
    key: e.id,
    title: e.title,
    body: e.contracting_body,
    reason: e.reason_label,
    rationale: e.explanation,
    official_url: e.official_url,
    stage: EXCLUSION_STAGE_LOG[e.stage],
  }));

  // Audit block (SPEC §12).
  const allDocs = [...inp.documents.values()].flat();
  const reasonCounts = new Map<string, number>();
  for (const d of disc.items) reasonCounts.set(DISCARD_REASONS[d.reason], (reasonCounts.get(DISCARD_REASONS[d.reason]) ?? 0) + 1);
  for (const e of excluded) {
    const label = `Revisión semántica: ${e.reason}`;
    reasonCounts.set(label, (reasonCounts.get(label) ?? 0) + 1);
  }
  const sources: AuditSource[] = audit.feeds.map((f) => ({
    name: f.label,
    url: f.head_url,
    consulted_at: f.consulted_at,
    records_processed: f.counts.entries_read,
    status: f.status,
    ...(f.error ? { error: f.error } : {}),
  }));
  const unavailableDocs = allDocs.filter((d) => d.status !== 'downloaded');
  if (allDocs.length > 0) {
    sources.push({
      name: 'Pliegos y documentos de los expedientes (PLACSP y plataformas autonómicas)',
      url: 'https://contrataciondelestado.es/',
      consulted_at: toZonedDateTime(new Date(), 'Europe/Madrid'),
      records_processed: allDocs.length,
      status: unavailableDocs.length === 0 ? 'ok' : 'partial',
      ...(unavailableDocs.length ? { error: `${unavailableDocs.length} documento(s) no disponibles o con error de descarga` } : {}),
    });
  }
  const analysisItems = analysisFile?.items ?? [];
  const extractionErrors: Audit['extraction_errors'] = [
    ...audit.errors.map((e) => ({ stage: e.stage, ...(e.ref ? { id: e.ref } : {}), message: e.message })),
    ...[...inp.documents.entries()].flatMap(([key, ds]) => ds.filter((d) => d.status !== 'downloaded').map((d) => ({ stage: 'download-documents', id: `${key}:${d.id}`, message: d.note ?? d.status }))),
    ...analysisItems.filter((x) => x.status === 'invalid').map((x) => ({ stage: 'analyze', id: x.key, message: x.problems.slice(0, 3).join('; ') || 'análisis no válido' })),
  ]
    .filter((e) => e.message.trim() !== '')
    .filter((e, i, arr) => arr.findIndex((o) => o.stage === e.stage && o.id === e.id && o.message === e.message) === i)
    .slice(0, 300);
  const limitations = [...audit.coverage_limitations];
  const keptWithoutDocs = [...inp.documents.entries()].filter(([, ds]) => ds.length === 0).map(([k]) => k);
  if (keptWithoutDocs.length) limitations.push(`Expedientes sin documentos enlazados en el XML (sus pliegos están solo en la plataforma de origen): ${keptWithoutDocs.join(', ')}.`);
  const unreachableDocs = [...inp.documents.entries()].filter(([, ds]) => ds.length > 0 && !ds.some((d) => d.status === 'downloaded')).map(([k]) => k);
  if (unreachableDocs.length) limitations.push(`Expedientes sin ningún documento descargable: ${unreachableDocs.join(', ')}.`);
  // Every document that could not be obtained, with its diagnosed cause (details in each record).
  const failed = [...inp.documents.entries()].flatMap(([k, ds]) => ds.filter((d) => d.status !== 'downloaded').map((d) => ({ k, d })));
  if (failed.length) {
    const broken = failed.filter(({ d }) => d.diagnosis?.cause === 'origin_server_error' || d.diagnosis?.cause === 'not_found');
    const notListed = broken.filter(({ d }) => d.diagnosis?.official_page?.listed === false).length;
    limitations.push(
      `Documentos no disponibles: ${failed.length}` +
        (broken.length
          ? `, de ellos ${broken.length} con el enlace roto en la Plataforma de Contratación (el servidor falla al buscarlos; se reintentó también en el otro dominio oficial${notListed ? ` y ${notListed} no figuran en la página oficial de su expediente` : ''})`
          : '') +
        `: ${failed.map(({ k, d }) => `«${d.title}» (${k})`).join('; ')}. Cada ficha explica qué pasó y qué se intentó.`,
    );
  }
  const pendingAnalysis = analysisItems.filter((x) => x.status !== 'valid').map((x) => x.key);
  if (pendingAnalysis.length) limitations.push(`Expedientes sin análisis de pliegos validado (bloques no disponibles y dificultad indeterminada): ${pendingAnalysis.join(', ')}.`);
  if (analysisFile?.accept_drafts) limitations.push('Algunos análisis son borradores del ejecutor aún no verificados por el supervisor (ver la verificación de cada ficha).');
  limitations.push('Las categorías, los resúmenes y la dificultad son valoraciones generadas con IA a partir de los documentos; no son datos oficiales.');

  const duplicates = audit.feeds.reduce((s, f) => s + f.counts.duplicate_versions, 0) + cls.duplicates_removed.length;
  const dataset: Dataset = {
    meta: { schema_version: SCHEMA_VERSION, generated_at: toZonedDateTime(new Date(), 'Europe/Madrid'), analysis_date: date, max_budget: maxBudget, budget_basis: 'sin_iva', timezone: 'Europe/Madrid' },
    audit: {
      sources,
      unique_records: cand.items.length + rev.items.length + disc.items.length,
      duplicates_removed: duplicates,
      discarded_count: disc.items.length + excluded.length,
      discard_reasons: [...reasonCounts.entries()].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count),
      selected_count: tenders.length,
      documents_downloaded: allDocs.filter((d) => d.status === 'downloaded').length,
      documents_analyzed: countAnalyzedDocuments(inp),
      documents_unavailable: unavailableDocs.length,
      extraction_errors: extractionErrors,
      pending_review_count: review.length,
      coverage_limitations: limitations,
    },
    tenders,
    review,
    excluded: excludedTenders,
    discarded_log_path: toRepoRelative(path.join(dir, 'discarded.json')),
  };

  const parsed = DatasetSchema.safeParse(dataset);
  if (!parsed.success) {
    process.stderr.write(`El dataset no cumple el contrato (src/lib/schema.ts); no se escribe nada:\n${formatSchemaError(parsed.error, 40)}\n`);
    return 1;
  }
  // Only the per-date dataset: `merge` publishes data/processed/tenders.json from the dates
  // whose audit passed (scraper/daily/datasets.ts).
  const json = datasetJson(parsed.data);
  await writeFileAtomic(path.join(dir, 'tenders.json'), json);
  await writeJsonAtomic(path.join(dir, 'discarded.json'), {
    analysis_date: date,
    generated_at: dataset.meta.generated_at,
    description: 'Registro de descartes para revisar posibles falsos negativos (SPEC §12): descartes del filtro amplio y exclusiones de la revisión semántica.',
    filter_discards: disc.items,
    semantic_exclusions: excluded,
  });
  const exportDir = path.join(PATHS.exports, date);
  await writeFileAtomic(path.join(exportDir, 'tenders.json'), json);
  await writeFileAtomic(path.join(exportDir, 'tenders.csv'), toCsv([...tenders.map((t) => tenderRow(t, 'seleccionada')), ...review.map((t) => tenderRow(t, 'revision'))]));
  await writeFileAtomic(
    path.join(exportDir, 'discarded.csv'),
    toCsv([
      ...excluded.map((e) => ({ etapa: e.stage, id: e.key, titulo: e.title, organo: e.body, motivo: e.reason, detalle: e.rationale, enlace: e.official_url })),
      ...disc.items.map((d) => ({ etapa: 'filtro amplio (scrape)', id: d.key, titulo: d.title, organo: d.contracting_body, motivo: d.reason_label, detalle: [d.notes.join(' · '), d.signals.join(' · ')].filter(Boolean).join(' · '), enlace: d.official_url })),
    ]),
  );
  const levels: Record<string, number> = {};
  for (const t of [...tenders, ...review]) levels[t.verification.level] = (levels[t.verification.level] ?? 0) + 1;
  log.info('export: fin', { tenders: tenders.length, review: review.length, excluded: excluded.length });
  process.stdout.write(
    [
      `export ${date} → ${toRepoRelative(path.join(dir, 'tenders.json'))} (validado con el contrato; se publica en ${toRepoRelative(PATHS.tendersJson)} con audit + merge)`,
      `  seleccionadas ${tenders.length} · en revisión ${review.length} · excluidas ${excluded.length} (${excludedTenders.filter((e) => e.stage === 'review_decision').length} por decisión de revisión) · descartes del filtro ${disc.items.length}`,
      `  verificación: ${JSON.stringify(levels)}`,
      `  exportaciones: ${toRepoRelative(exportDir)}/{tenders.json,tenders.csv,discarded.csv}`,
      ...notes.map((n) => `  NOTA ${n}`),
      ...problems.map((p) => `  AVISO ${p}`),
      '',
    ].join('\n'),
  );
  return problems.length > 0 ? 1 : 0;
}
