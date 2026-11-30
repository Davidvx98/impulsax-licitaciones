/**
 * Formatting helpers used at build time by the Astro components (Spanish, es-ES).
 * Pure functions, no Zod at runtime (type-only imports from the contract).
 */
import { formatClockTime } from '../scripts/time-core.ts';
import type { Provenance, TenderDocument } from './schema.ts';

export { formatClockTime };

const LOCALE = 'es-ES';
export const DISPLAY_TIMEZONE = 'Europe/Madrid';

const euroInt = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const euroDec = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const number2 = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
const number1 = new Intl.NumberFormat(LOCALE, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** 45000 → "45.000 €"; 49586.78 → "49.586,78 €". */
export function formatEuros(amount: number): string {
  return Number.isInteger(amount) ? euroInt.format(amount) : euroDec.format(amount);
}

/** 21 → "21 %"; 6.5 → "6,5 %". */
export function formatPercent(value: number): string {
  return `${number2.format(value)} %`;
}

/** Generic number with up to two decimals: 12.5 → "12,5". */
export function formatNumber(value: number): string {
  return number2.format(value);
}

/** Difficulty score with one decimal: 6 → "6,0". */
export function formatScore(score: number): string {
  return number1.format(score);
}

/** 12 → "12 meses"; 1 → "1 mes". */
export function formatMonths(months: number): string {
  return `${number2.format(months)} ${months === 1 ? 'mes' : 'meses'}`;
}

/** Points: 40 → "40 pts"; 1 → "1 pt". */
export function formatPoints(points: number): string {
  return `${number2.format(points)} ${points === 1 ? 'pt' : 'pts'}`;
}

function parseCalendarDate(isoDate: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (m === null) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
}

const dateLong = new Intl.DateTimeFormat(LOCALE, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const dateShort = new Intl.DateTimeFormat(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });
const weekday = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', timeZone: 'UTC' });

/** "2026-11-24" → "24 de noviembre de 2026" (calendar date, no timezone shift). */
export function formatDateLong(isoDate: string): string {
  const d = parseCalendarDate(isoDate);
  return d === null ? isoDate : dateLong.format(d);
}

/** "2026-11-24" → "24/11/2026". */
export function formatDateShort(isoDate: string): string {
  const d = parseCalendarDate(isoDate);
  return d === null ? isoDate : dateShort.format(d);
}

/**
 * Ascending calendar dates → consecutive runs joined, so gaps stay visible:
 * ["2026-11-24", "2026-11-25", "2026-11-26", "2026-11-28"] → "24/11/2026–26/11/2026 y 28/11/2026".
 */
export function formatDateRanges(isoDates: readonly string[]): string {
  const dayMs = 86_400_000;
  const runs: [string, string][] = [];
  for (const d of isoDates) {
    const last = runs[runs.length - 1];
    if (last !== undefined && Date.parse(`${d}T00:00:00Z`) - Date.parse(`${last[1]}T00:00:00Z`) === dayMs) last[1] = d;
    else runs.push([d, d]);
  }
  const parts = runs.map(([a, b]) => (a === b ? formatDateShort(a) : `${formatDateShort(a)}–${formatDateShort(b)}`));
  return parts.length <= 1 ? (parts[0] ?? '') : `${parts.slice(0, -1).join(', ')} y ${parts[parts.length - 1]}`;
}

/** "2026-11-24" → "martes". */
export function formatWeekday(isoDate: string): string {
  const d = parseCalendarDate(isoDate);
  return d === null ? '' : weekday.format(d);
}

/** Friendly name of an IANA zone (keeps the IANA name visible elsewhere). */
export function timezoneLabel(tz: string): string {
  if (tz === 'Europe/Madrid') return 'hora peninsular';
  if (tz === 'Atlantic/Canary') return 'hora canaria';
  return tz;
}

/**
 * ISO date-time → "29/11/2026, 12:00" in the given zone (default Europe/Madrid). A zone that
 * Intl does not know falls back to Europe/Madrid instead of breaking the build.
 */
export function formatDateTime(iso: string, timeZone: string = DISPLAY_TIMEZONE): string {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return iso;
  const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' };
  try {
    return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone }).format(new Date(t));
  } catch {
    return new Intl.DateTimeFormat(LOCALE, { ...options, timeZone: DISPLAY_TIMEZONE }).format(new Date(t));
  }
}

/** Local calendar date (YYYY-MM-DD) of an ISO instant in a zone; null if unparseable. */
export function localDateOf(iso: string, timeZone: string = DISPLAY_TIMEZONE): string | null {
  const t = Date.parse(iso);
  if (Number.isNaN(t)) return null;
  try {
    const parts = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone }).formatToParts(
      new Date(t),
    );
    const get = (type: string): string => parts.find((p) => p.type === type)?.value ?? '';
    return `${get('year')}-${get('month')}-${get('day')}`;
  } catch {
    return null;
  }
}

/** Appends `#page=N` (PDF open parameters) unless the URL already has a fragment. */
export function withPage(url: string, page: number | undefined): string {
  if (page === undefined || url.includes('#')) return url;
  return `${url}#page=${page}`;
}

/** Short tag of a document type for compact source chips. */
export function docTypeShort(type: string): string {
  switch (type) {
    case 'XML_PLACSP':
      return 'XML';
    case 'CUADRO_CARACTERISTICAS':
      return 'Cuadro';
    case 'RECTIFICACION':
      return 'Rectif.';
    case 'ANUNCIO':
      return 'Anuncio';
    case 'ANEXO':
      return 'Anexo';
    case 'MEMORIA':
      return 'Memoria';
    case 'OTRO':
      return 'Doc.';
    default:
      return type;
  }
}

export interface ResolvedSource {
  /** Link target (with #page=N when a page is known), or null when there is no URL. */
  href: string | null;
  /** Visible name of the document. */
  label: string;
  /** Short tag (PCAP, PPT, XML...). */
  tag: string;
  page?: number;
  section?: string;
  quote?: string;
}

/**
 * Resolves a provenance against the tender documents: URL from the provenance or from the
 * referenced document, label from the document title or the document type. The type of a
 * registered document (set by the pipeline from the official record) wins over the doc_type
 * written in the provenance.
 */
export function resolveSource(
  p: Provenance,
  documents: readonly TenderDocument[],
  docTypeLabels: Readonly<Record<string, string>>,
): ResolvedSource {
  const doc = p.doc_id !== undefined ? documents.find((d) => d.id === p.doc_id) : undefined;
  const type = doc?.type ?? p.doc_type;
  const url = p.url ?? doc?.url_official ?? null;
  const out: ResolvedSource = {
    href: url === null ? null : withPage(url, p.page),
    label: doc?.title ?? (type !== undefined ? (docTypeLabels[type] ?? type) : 'Fuente'),
    tag: type !== undefined ? docTypeShort(type) : 'Fuente',
  };
  if (p.page !== undefined) out.page = p.page;
  if (p.section !== undefined) out.section = p.section;
  if (p.quote !== undefined) out.quote = p.quote;
  return out;
}

/** Text shown in place of a missing value, according to its status. */
export function emptyValueText(status: string): string {
  switch (status) {
    case 'not_specified':
      return 'No especificado en los documentos';
    case 'not_available':
      return 'No disponible';
    case 'contradictory':
      return 'Valores contradictorios';
    case 'pending_review':
      return 'Pendiente de revisión';
    default:
      return 'Sin valor';
  }
}

/** Shapes a Sourced value can be rendered as. */
export type ValueKind =
  | 'text'
  | 'list'
  | 'money'
  | 'percent'
  | 'number'
  | 'date'
  | 'datetime'
  | 'time'
  | 'timezone'
  | 'url'
  | 'duration'
  | 'period'
  | 'extensions'
  | 'partial'
  | 'guarantees'
  | 'solvency';

export type DisplayValue =
  | { type: 'text'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'link'; href: string; text: string };

function isRecord(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v);
}

function str(v: unknown): string | undefined {
  return typeof v === 'string' && v !== '' ? v : undefined;
}

function num(v: unknown): number | undefined {
  return typeof v === 'number' && Number.isFinite(v) ? v : undefined;
}

/**
 * Converts a (non-null) Sourced value to something renderable. Texts are kept literally;
 * only numbers and dates are formatted. Returns null when the value does not have the
 * expected shape (should not happen with a validated dataset).
 */
export function describeValue(kind: ValueKind, value: unknown): DisplayValue | null {
  if (value === null || value === undefined) return null;
  switch (kind) {
    case 'text': {
      const s = str(value);
      return s === undefined ? null : { type: 'text', text: s };
    }
    case 'list':
    case 'solvency': {
      if (typeof value === 'string') return value === '' ? null : { type: 'text', text: value };
      if (Array.isArray(value)) {
        const items = value.filter((x): x is string => typeof x === 'string' && x !== '');
        return items.length === 0 ? null : { type: 'list', items };
      }
      return null;
    }
    case 'money': {
      const n = num(value);
      return n === undefined ? null : { type: 'text', text: formatEuros(n) };
    }
    case 'percent': {
      const n = num(value);
      return n === undefined ? null : { type: 'text', text: formatPercent(n) };
    }
    case 'number': {
      const n = num(value);
      return n === undefined ? null : { type: 'text', text: formatNumber(n) };
    }
    case 'date': {
      const s = str(value);
      return s === undefined ? null : { type: 'text', text: `${formatDateShort(s)} (${formatWeekday(s)})` };
    }
    case 'datetime': {
      const s = str(value);
      return s === undefined ? null : { type: 'text', text: `${formatDateTime(s)} (${timezoneLabel(DISPLAY_TIMEZONE)}) · ${s}` };
    }
    case 'time': {
      const s = str(value);
      return s === undefined ? null : { type: 'text', text: `${formatClockTime(s)} h` };
    }
    case 'timezone': {
      const s = str(value);
      return s === undefined ? null : { type: 'text', text: timezoneLabel(s) === s ? s : `${timezoneLabel(s)} (${s})` };
    }
    case 'url': {
      const s = str(value);
      return s === undefined ? null : { type: 'link', href: s, text: s };
    }
    case 'duration': {
      if (!isRecord(value)) return null;
      const text = str(value['text']);
      const months = num(value['months']);
      if (text === undefined) return null;
      return { type: 'text', text: months !== undefined ? `${text} · ${formatMonths(months)}` : text };
    }
    case 'period': {
      if (!isRecord(value)) return null;
      const text = str(value['text']);
      if (text === undefined) return null;
      const start = str(value['start_date']);
      const end = str(value['end_date']);
      const range =
        start !== undefined || end !== undefined
          ? ` · ${start !== undefined ? `desde ${formatDateShort(start)}` : ''}${start !== undefined && end !== undefined ? ' ' : ''}${end !== undefined ? `hasta ${formatDateShort(end)}` : ''}`
          : '';
      return { type: 'text', text: `${text}${range}` };
    }
    case 'extensions': {
      if (!isRecord(value)) return null;
      const text = str(value['text']);
      if (text === undefined) return null;
      const allowed = value['allowed'] === true ? 'Prórroga prevista' : 'Sin prórroga';
      const months = num(value['months']);
      return { type: 'text', text: `${allowed}${months !== undefined ? ` (${formatMonths(months)})` : ''} · ${text}` };
    }
    case 'partial': {
      if (!isRecord(value)) return null;
      const text = str(value['text']);
      if (text === undefined) return null;
      const allowed = value['allowed'];
      const prefix = allowed === true ? 'Sí · ' : allowed === false ? 'No · ' : '';
      return { type: 'text', text: `${prefix}${text}` };
    }
    case 'guarantees': {
      if (!isRecord(value)) return null;
      const text = str(value['text']);
      if (text === undefined) return null;
      const items = [text];
      const provisional = str(value['provisional']);
      const definitive = str(value['definitive']);
      const complementary = str(value['complementary']);
      if (provisional !== undefined) items.push(`Provisional: ${provisional}`);
      if (definitive !== undefined) items.push(`Definitiva: ${definitive}`);
      if (complementary !== undefined) items.push(`Complementaria: ${complementary}`);
      return items.length === 1 ? { type: 'text', text } : { type: 'list', items };
    }
  }
}
