/**
 * Pure filtering and sorting logic of the tender explorer (SPEC §11).
 *
 * - No DOM and no Zod: this module is bundled into the browser script (src/scripts/explorer.ts)
 *   and also used at build time (initial order of the cards) and by the tests (tests/web/).
 * - Every function is deterministic: "now" is always an explicit parameter.
 * - The records are produced at build time by src/lib/records.ts from the validated dataset
 *   and embedded in the page as JSON.
 * - A closing DATE without exact instant (unknown hour) is never turned into an instant: it
 *   is compared by calendar days only (see time-core.ts), so it keeps its day in the date
 *   filter and in the closing orders, and it is never reported as "Sin fecha de cierre".
 */
import { calendarDateIn, closingDayStatus } from './time-core.ts';

// ─────────────────────────────────────────────────────────────────────────────
// Record and state
// ─────────────────────────────────────────────────────────────────────────────

/** Minimal, serialisable view of a tender used to filter and sort. */
export interface FilterRecord {
  /** Stable key that links the record with its card in the DOM (data-key). */
  key: string;
  /** Internal tender id (Basic.id). */
  id: string;
  /** Short title shown in the interface (Basic.title_short). */
  title: string;
  /** Full official title (Basic.title_full). */
  titleFull: string;
  expediente: string;
  /** Contracting body name. */
  body: string;
  categories: string[];
  subcategories: string[];
  /** Difficulty scores 1-10 (one decimal) or null when undetermined. */
  technical: number | null;
  administrative: number | null;
  global: number | null;
  /** Base budget WITHOUT VAT in euros, or null. */
  budget: number | null;
  autonomousCommunity: string | null;
  /** Contract duration in months, or null when unknown. */
  durationMonths: number | null;
  /** Status code of the file (Basic.status.code). */
  status: string;
  /** Submission deadline as an ISO date-time WITH offset, or null. */
  deadline: string | null;
  /** Local calendar date of the deadline (YYYY-MM-DD), or null. Known even when the hour is not. */
  closingDate: string | null;
  /** IANA zone stated for the deadline, or null (calendar days are then compared in DEFAULT_TIMEZONE). */
  timezone: string | null;
  /** D-032: the pliegos ask for something one self-employed person can hardly meet (AI assessment). */
  soloDifficult: boolean;
}

/** Reference zone of the dataset (Meta.timezone) for deadlines whose zone is not stated. */
export const DEFAULT_TIMEZONE = 'Europe/Madrid';

export const SEARCH_SCOPES = ['todo', 'titulo', 'expediente', 'organo'] as const;
export type SearchScope = (typeof SEARCH_SCOPES)[number];
export const SEARCH_SCOPE_LABELS: Readonly<Record<SearchScope, string>> = {
  todo: 'Título, expediente y órgano',
  titulo: 'Solo título',
  expediente: 'Solo expediente',
  organo: 'Solo órgano de contratación',
};

/** Difficulty bands, identical to the label bands of src/lib/schema.ts (difficultyLabel). */
export const DIFFICULTY_BANDS = ['muy_facil', 'facil', 'media', 'dificil', 'muy_dificil', 'indeterminada'] as const;
export type DifficultyBand = (typeof DIFFICULTY_BANDS)[number];
export const DIFFICULTY_BAND_LABELS: Readonly<Record<DifficultyBand, string>> = {
  muy_facil: 'Muy fácil (1-2)',
  facil: 'Fácil (3-4)',
  media: 'Dificultad media (5-6)',
  dificil: 'Difícil (7-8)',
  muy_dificil: 'Muy difícil (9-10)',
  indeterminada: 'Indeterminada',
};

export const DURATION_BANDS = ['hasta_3', 'de_3_a_6', 'de_6_a_12', 'de_12_a_24', 'mas_de_24', 'sin_dato'] as const;
export type DurationBand = (typeof DURATION_BANDS)[number];
export const DURATION_BAND_LABELS: Readonly<Record<DurationBand, string>> = {
  hasta_3: 'Hasta 3 meses',
  de_3_a_6: 'Más de 3 y hasta 6 meses',
  de_6_a_12: 'Más de 6 y hasta 12 meses',
  de_12_a_24: 'Más de 12 y hasta 24 meses',
  mas_de_24: 'Más de 24 meses',
  sin_dato: 'Duración no disponible',
};

/**
 * - abierto: before the exact deadline, or before the closing DAY when the hour is unknown;
 * - hoy_sin_hora: today is the closing day and its hour is unknown (may be open or closed);
 * - cerrado: from the exact deadline on, or after the closing day when the hour is unknown;
 * - sin_fecha: neither exact deadline nor closing date.
 */
export const DEADLINE_STATES = ['abierto', 'hoy_sin_hora', 'cerrado', 'sin_fecha'] as const;
export type DeadlineState = (typeof DEADLINE_STATES)[number];
export const DEADLINE_STATE_LABELS: Readonly<Record<DeadlineState, string>> = {
  abierto: 'Plazo abierto',
  hoy_sin_hora: 'Cierra hoy, hora de cierre desconocida',
  cerrado: 'Plazo cerrado',
  sin_fecha: 'Sin fecha de cierre',
};

export const SORT_KEYS = [
  'dificultad_asc',
  'dificultad_desc',
  'presupuesto_desc',
  'presupuesto_asc',
  'cierre_asc',
  'cierre_desc',
  'alfabetico',
  'duracion',
] as const;
export type SortKey = (typeof SORT_KEYS)[number];
export const DEFAULT_SORT: SortKey = 'dificultad_asc';
export const SORT_LABELS: Readonly<Record<SortKey, string>> = {
  dificultad_asc: 'Menor dificultad · sin obstáculos primero',
  dificultad_desc: 'Mayor dificultad',
  presupuesto_desc: 'Mayor presupuesto',
  presupuesto_asc: 'Menor presupuesto',
  cierre_asc: 'Cierre más próximo',
  cierre_desc: 'Cierre más lejano',
  alfabetico: 'Orden alfabético',
  duracion: 'Duración del contrato (de menor a mayor)',
};

/** Value of the community filter that selects tenders without an autonomous community. */
export const NO_COMMUNITY = '__sin_dato__';

/** Names of the form controls (shared by Filters.astro, the DOM script and the tests). */
export const FIELD_NAMES = {
  query: 'q',
  scope: 'ambito',
  category: 'categoria',
  subcategory: 'subcategoria',
  global: 'dificultad_global',
  technical: 'dificultad_tecnica',
  administrative: 'dificultad_administrativa',
  budgetMin: 'presupuesto_min',
  budgetMax: 'presupuesto_max',
  community: 'comunidad',
  duration: 'duracion',
  status: 'estado',
  closingFrom: 'cierre_desde',
  closingTo: 'cierre_hasta',
  deadlineState: 'plazo',
  sort: 'orden',
} as const;
export type FilterField = keyof typeof FIELD_NAMES;

export interface FilterState {
  query: string;
  scope: SearchScope;
  /** Category slug, or '' for any. */
  category: string;
  /** Subcategory slug, or '' for any. */
  subcategory: string;
  global: DifficultyBand | '';
  technical: DifficultyBand | '';
  administrative: DifficultyBand | '';
  /** Inclusive limits on the budget WITHOUT VAT (euros). */
  budgetMin: number | null;
  budgetMax: number | null;
  /** Community name, NO_COMMUNITY, or '' for any. */
  community: string;
  duration: DurationBand | '';
  /** Status code, or '' for any. */
  status: string;
  /** Inclusive limits on the local closing date (YYYY-MM-DD). */
  closingFrom: string | null;
  closingTo: string | null;
  deadlineState: DeadlineState | '';
  sort: SortKey;
}

export const EMPTY_FILTER_STATE: Readonly<FilterState> = Object.freeze({
  query: '',
  scope: 'todo',
  category: '',
  subcategory: '',
  global: '',
  technical: '',
  administrative: '',
  budgetMin: null,
  budgetMax: null,
  community: '',
  duration: '',
  status: '',
  closingFrom: null,
  closingTo: null,
  deadlineState: '',
  sort: DEFAULT_SORT,
});

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function isOneOf<T extends string>(list: readonly T[], value: string): value is T {
  return (list as readonly string[]).includes(value);
}

/** Lower-case, accent-free, whitespace-collapsed text used for searching. */
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Integer step 1-10 of a difficulty score, with the same rounding as difficultyLabel() in
 * src/lib/schema.ts (nearest integer, x.5 up, clamped to 1-10). null → null.
 */
export function difficultyStep(score: number | null): number | null {
  if (score === null || !Number.isFinite(score)) return null;
  return Math.min(10, Math.max(1, Math.round(score)));
}

/** Band of a difficulty score (1-2, 3-4, 5-6, 7-8, 9-10) or 'indeterminada'. */
export function difficultyBand(score: number | null): DifficultyBand {
  const n = difficultyStep(score);
  if (n === null) return 'indeterminada';
  if (n <= 2) return 'muy_facil';
  if (n <= 4) return 'facil';
  if (n <= 6) return 'media';
  if (n <= 8) return 'dificil';
  return 'muy_dificil';
}

/** Band of a duration in months: (0,3], (3,6], (6,12], (12,24], (24,∞) or 'sin_dato'. */
export function durationBand(months: number | null): DurationBand {
  if (months === null || !Number.isFinite(months) || months <= 0) return 'sin_dato';
  if (months <= 3) return 'hasta_3';
  if (months <= 6) return 'de_3_a_6';
  if (months <= 12) return 'de_6_a_12';
  if (months <= 24) return 'de_12_a_24';
  return 'mas_de_24';
}

/** Epoch milliseconds of the deadline, or null when absent/unparseable. */
export function deadlineTime(record: Pick<FilterRecord, 'deadline'>): number | null {
  if (record.deadline === null) return null;
  const t = Date.parse(record.deadline);
  return Number.isNaN(t) ? null : t;
}

type DeadlineFields = Pick<FilterRecord, 'deadline' | 'closingDate' | 'timezone'>;

/**
 * Exact deadline: open while now < deadline, closed from the deadline instant on.
 * Closing date without exact instant: compared by calendar days in the deadline zone
 * (open before the day, closed after it, 'hoy_sin_hora' on the day). No hour is assumed.
 */
export function deadlineState(record: DeadlineFields, now: number): DeadlineState {
  const t = deadlineTime(record);
  if (t !== null) return now < t ? 'abierto' : 'cerrado';
  if (record.closingDate === null) return 'sin_fecha';
  const day =
    closingDayStatus(record.closingDate, now, record.timezone ?? DEFAULT_TIMEZONE) ??
    closingDayStatus(record.closingDate, now, DEFAULT_TIMEZONE);
  if (day === null) return 'sin_fecha';
  return day.relation === 'before' ? 'abierto' : day.relation === 'after' ? 'cerrado' : 'hoy_sin_hora';
}

/** Calendar date and exact instant (null when unknown) used to order deadlines. */
export interface ClosingKey {
  date: string;
  time: number | null;
}

/** Closing key of a record, or null when it has neither closing date nor exact deadline. */
export function closingKey(record: DeadlineFields): ClosingKey | null {
  const t = deadlineTime(record);
  const date = record.closingDate ?? (t !== null ? calendarDateIn(t, record.timezone ?? DEFAULT_TIMEZONE) : null);
  return date === null ? null : { date, time: t };
}

/**
 * Orders two closing keys by calendar date, then by exact instant. A deadline whose hour is
 * unknown goes after the known ones of the same day in BOTH directions (like nulls), which
 * keeps the order total without inventing an hour.
 */
function compareClosingKeys(a: ClosingKey, b: ClosingKey, direction: 1 | -1): number {
  if (a.date !== b.date) return (a.date < b.date ? -1 : 1) * direction;
  if (a.time === null && b.time === null) return 0;
  if (a.time === null) return 1;
  if (b.time === null) return -1;
  return (a.time - b.time) * direction;
}

/**
 * Parses an amount typed by the user: digits with an optional decimal part ("45000",
 * "45000.5", "45000,5"). Anything else (empty, negative, text) → null (filter ignored).
 */
export function parseAmount(raw: string | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const text = raw.trim().replace(/\s/g, '');
  if (!/^\d+([.,]\d+)?$/.test(text)) return null;
  const n = Number(text.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function parseIsoDate(raw: string | null | undefined): string | null {
  if (raw === null || raw === undefined) return null;
  const text = raw.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
}

/**
 * Builds a sanitised FilterState from a value getter (FormData.get, URLSearchParams.get, a
 * plain object...). Unknown or invalid values fall back to the empty state.
 */
export function parseFilterState(get: (name: string) => string | null | undefined): FilterState {
  const text = (field: FilterField): string => (get(FIELD_NAMES[field]) ?? '').trim();
  const band = (field: FilterField): DifficultyBand | '' => {
    const v = text(field);
    return isOneOf(DIFFICULTY_BANDS, v) ? v : '';
  };
  const scope = text('scope');
  const duration = text('duration');
  const deadline = text('deadlineState');
  const sort = text('sort');
  return {
    query: (get(FIELD_NAMES.query) ?? '').slice(0, 200),
    scope: isOneOf(SEARCH_SCOPES, scope) ? scope : 'todo',
    category: text('category'),
    subcategory: text('subcategory'),
    global: band('global'),
    technical: band('technical'),
    administrative: band('administrative'),
    budgetMin: parseAmount(get(FIELD_NAMES.budgetMin)),
    budgetMax: parseAmount(get(FIELD_NAMES.budgetMax)),
    community: text('community'),
    duration: isOneOf(DURATION_BANDS, duration) ? duration : '',
    status: text('status'),
    closingFrom: parseIsoDate(get(FIELD_NAMES.closingFrom)),
    closingTo: parseIsoDate(get(FIELD_NAMES.closingTo)),
    deadlineState: isOneOf(DEADLINE_STATES, deadline) ? deadline : '',
    sort: isOneOf(SORT_KEYS, sort) ? sort : DEFAULT_SORT,
  };
}

/** Number of active filters (search counts as one; scope and sort do not count). */
export function countActiveFilters(state: FilterState): number {
  let n = 0;
  if (normalizeText(state.query) !== '') n++;
  for (const v of [
    state.category,
    state.subcategory,
    state.global,
    state.technical,
    state.administrative,
    state.community,
    state.duration,
    state.status,
    state.deadlineState,
  ]) {
    if (v !== '') n++;
  }
  for (const v of [state.budgetMin, state.budgetMax, state.closingFrom, state.closingTo]) {
    if (v !== null) n++;
  }
  return n;
}

// ─────────────────────────────────────────────────────────────────────────────
// Filtering
// ─────────────────────────────────────────────────────────────────────────────

interface SearchFields {
  title: string;
  expediente: string;
  body: string;
}

const searchCache = new WeakMap<FilterRecord, SearchFields>();

function searchFields(record: FilterRecord): SearchFields {
  let fields = searchCache.get(record);
  if (fields === undefined) {
    fields = {
      title: normalizeText(`${record.title} ${record.titleFull}`),
      expediente: normalizeText(record.expediente),
      body: normalizeText(record.body),
    };
    searchCache.set(record, fields);
  }
  return fields;
}

/** Every whitespace-separated term of the query must appear in the searched fields. */
export function matchesQuery(record: FilterRecord, query: string, scope: SearchScope): boolean {
  const terms = normalizeText(query).split(' ').filter((t) => t !== '');
  if (terms.length === 0) return true;
  const f = searchFields(record);
  const haystack =
    scope === 'titulo'
      ? f.title
      : scope === 'expediente'
        ? f.expediente
        : scope === 'organo'
          ? f.body
          : `${f.title} ${f.expediente} ${f.body}`;
  return terms.every((term) => haystack.includes(term));
}

/** true if the record passes every active filter of the state. */
export function matchesFilters(record: FilterRecord, state: FilterState, now: number): boolean {
  if (!matchesQuery(record, state.query, state.scope)) return false;
  if (state.category !== '' && !record.categories.includes(state.category)) return false;
  if (state.subcategory !== '' && !record.subcategories.includes(state.subcategory)) return false;
  if (state.global !== '' && difficultyBand(record.global) !== state.global) return false;
  if (state.technical !== '' && difficultyBand(record.technical) !== state.technical) return false;
  if (state.administrative !== '' && difficultyBand(record.administrative) !== state.administrative) return false;
  if (state.budgetMin !== null && (record.budget === null || record.budget < state.budgetMin)) return false;
  if (state.budgetMax !== null && (record.budget === null || record.budget > state.budgetMax)) return false;
  if (state.community !== '') {
    if (state.community === NO_COMMUNITY ? record.autonomousCommunity !== null : record.autonomousCommunity !== state.community) {
      return false;
    }
  }
  if (state.duration !== '' && durationBand(record.durationMonths) !== state.duration) return false;
  if (state.status !== '' && record.status !== state.status) return false;
  if (state.closingFrom !== null || state.closingTo !== null) {
    // Calendar day of the deadline (kept when the hour is unknown); none → excluded.
    const day = closingKey(record)?.date ?? null;
    if (day === null) return false;
    if (state.closingFrom !== null && day < state.closingFrom) return false;
    if (state.closingTo !== null && day > state.closingTo) return false;
  }
  if (state.deadlineState !== '' && deadlineState(record, now) !== state.deadlineState) return false;
  return true;
}

export function filterRecords(records: readonly FilterRecord[], state: FilterState, now: number): FilterRecord[] {
  return records.filter((r) => matchesFilters(r, state, now));
}

// ─────────────────────────────────────────────────────────────────────────────
// Sorting
// ─────────────────────────────────────────────────────────────────────────────

const collator = new Intl.Collator('es', { sensitivity: 'base', numeric: true });

type Comparator = (a: FilterRecord, b: FilterRecord) => number;

/** Compares nullable numbers; nulls always go last regardless of the direction. */
/** Tenders one person can bid on (or not assessed) before those that are hard for one person. */
function compareSoloFirst(a: FilterRecord, b: FilterRecord): number {
  return Number(a.soloDifficult) - Number(b.soloDifficult);
}

function compareNullable(a: number | null, b: number | null, direction: 1 | -1): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return (a - b) * direction;
}

/**
 * "Cierre más próximo": deadlines still open or undetermined (closing today, unknown hour)
 * first, soonest first; then closed ones, most recently closed first; then tenders without
 * any closing date.
 */
function compareClosingSoonest(now: number): Comparator {
  const cache = new WeakMap<FilterRecord, { group: number; key: ClosingKey | null }>();
  const rank = (r: FilterRecord): { group: number; key: ClosingKey | null } => {
    let v = cache.get(r);
    if (v === undefined) {
      const state = deadlineState(r, now);
      const key = closingKey(r);
      const group = key === null || state === 'sin_fecha' ? 2 : state === 'cerrado' ? 1 : 0;
      v = { group, key };
      cache.set(r, v);
    }
    return v;
  };
  return (a, b) => {
    const ra = rank(a);
    const rb = rank(b);
    if (ra.group !== rb.group) return ra.group - rb.group;
    if (ra.key === null || rb.key === null) return 0;
    return compareClosingKeys(ra.key, rb.key, ra.group === 0 ? 1 : -1);
  };
}

/** "Cierre más lejano": latest closing date first, tenders without a closing date last. */
const compareClosingLatest: Comparator = (a, b) => {
  const ka = closingKey(a);
  const kb = closingKey(b);
  if (ka === null && kb === null) return 0;
  if (ka === null) return 1;
  if (kb === null) return -1;
  return compareClosingKeys(ka, kb, -1);
};

const compareAlphabetical: Comparator = (a, b) =>
  collator.compare(a.title, b.title) || collator.compare(a.expediente, b.expediente);

const compareKey: Comparator = (a, b) => (a.key < b.key ? -1 : a.key > b.key ? 1 : 0);

function chain(...comparators: Comparator[]): Comparator {
  return (a, b) => {
    for (const c of comparators) {
      const r = c(a, b);
      if (r !== 0) return r;
    }
    return 0;
  };
}

/**
 * Comparator of a sort key. Every order is total and deterministic:
 * - difficulty orders use the GLOBAL score; undetermined (null) always last;
 * - the default order puts the tenders that are hard for one person (D-032) after all the others;
 * - the secondary criterion is "cierre más próximo" (SPEC §11), then title, then key.
 */
export function comparatorFor(sort: SortKey, now: number): Comparator {
  const closing = compareClosingSoonest(now);
  switch (sort) {
    case 'dificultad_asc':
      return chain(compareSoloFirst, (a, b) => compareNullable(a.global, b.global, 1), closing, compareAlphabetical, compareKey);
    case 'dificultad_desc':
      return chain((a, b) => compareNullable(a.global, b.global, -1), closing, compareAlphabetical, compareKey);
    case 'presupuesto_desc':
      return chain((a, b) => compareNullable(a.budget, b.budget, -1), closing, compareAlphabetical, compareKey);
    case 'presupuesto_asc':
      return chain((a, b) => compareNullable(a.budget, b.budget, 1), closing, compareAlphabetical, compareKey);
    case 'cierre_asc':
      return chain(closing, compareAlphabetical, compareKey);
    case 'cierre_desc':
      return chain(compareClosingLatest, compareAlphabetical, compareKey);
    case 'alfabetico':
      return chain(compareAlphabetical, compareKey);
    case 'duracion':
      return chain((a, b) => compareNullable(a.durationMonths, b.durationMonths, 1), closing, compareAlphabetical, compareKey);
  }
}

export function sortRecords(records: readonly FilterRecord[], sort: SortKey, now: number): FilterRecord[] {
  return [...records].sort(comparatorFor(sort, now));
}

/** Filters and sorts in one step (what the page shows). */
export function applyFilters(records: readonly FilterRecord[], state: FilterState, now: number): FilterRecord[] {
  return sortRecords(filterRecords(records, state, now), state.sort, now);
}
