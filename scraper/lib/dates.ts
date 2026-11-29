/**
 * Date/time helpers for Europe/Madrid (and any IANA zone) without dependencies, using Intl.
 *
 * Conventions:
 * - A "date" is a calendar date string `YYYY-MM-DD` (no time, no zone).
 * - An "instant" is a JS Date / epoch ms (an absolute point in time).
 * - Strings converted to instants MUST carry an offset (`Z` or `±HH:MM`); a string without
 *   offset would be interpreted in the machine's local zone, so it is rejected.
 * - Local wall-clock → instant uses the same disambiguation as Temporal's "compatible":
 *   an ambiguous time (autumn DST fall-back) resolves to the EARLIER instant, and a
 *   non-existent time (spring gap) is shifted forward by the gap length.
 */

export const MADRID_TZ = 'Europe/Madrid';

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.\d+)?)?$/;
const OFFSET_SUFFIX_RE = /(Z|[+-](?:[01]\d|2[0-3]):?[0-5]\d)$/;
const INSTANT_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})$/;

export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export interface ZonedParts extends DateParts {
  hour: number;
  minute: number;
  second: number;
}

/** Parses `YYYY-MM-DD` into numbers, or null if it is not a real calendar date. */
export function parseIsoDate(value: string): DateParts | null {
  const m = ISO_DATE_RE.exec(value);
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  if (month < 1 || month > 12 || day < 1) return null;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  if (day > daysInMonth) return null;
  return { year, month, day };
}

/** True if `value` is a real calendar date `YYYY-MM-DD`. */
export function isValidIsoDate(value: string): boolean {
  return parseIsoDate(value) !== null;
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0');
}

function formatDateParts(p: DateParts): string {
  return `${pad(p.year, 4)}-${pad(p.month)}-${pad(p.day)}`;
}

const formatters = new Map<string, Intl.DateTimeFormat>();

function formatterFor(timeZone: string): Intl.DateTimeFormat {
  let f = formatters.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    formatters.set(timeZone, f);
  }
  return f;
}

function toEpochMs(instant: Date | number | string): number {
  if (typeof instant === 'number') return instant;
  if (instant instanceof Date) return instant.getTime();
  return parseInstant(instant).getTime();
}

/**
 * Parses an ISO 8601 date-time that carries an offset (`Z` or `±HH:MM`).
 * @throws Error if the string has no offset or is not a valid date-time.
 */
export function parseInstant(value: string): Date {
  const v = value.trim();
  if (!INSTANT_RE.test(v)) throw new Error(`Fecha-hora ISO con zona horaria no válida: "${value}"`);
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) throw new Error(`Fecha-hora no válida: "${value}"`);
  return d;
}

/** Wall-clock parts of an instant in a time zone. */
export function zonedParts(instant: Date | number | string, timeZone: string = MADRID_TZ): ZonedParts {
  const ms = toEpochMs(instant);
  if (!Number.isFinite(ms)) throw new Error('Instante no válido');
  const parts = formatterFor(timeZone).formatToParts(new Date(ms));
  const get = (type: Intl.DateTimeFormatPartTypes): number => {
    const part = parts.find((p) => p.type === type);
    if (!part) throw new Error(`Intl no devolvió "${type}"`);
    return Number(part.value);
  };
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour'), minute: get('minute'), second: get('second') };
}

/** UTC offset in minutes of a time zone at an instant (Madrid: 60 in winter, 120 in summer). */
export function offsetMinutesAt(instant: Date | number | string, timeZone: string = MADRID_TZ): number {
  const ms = toEpochMs(instant);
  const p = zonedParts(ms, timeZone);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  const base = Math.floor(ms / 1000) * 1000;
  return Math.round((asUtc - base) / 60_000);
}

/** `+01:00` style offset. */
export function formatOffset(minutes: number): string {
  const sign = minutes < 0 ? '-' : '+';
  const abs = Math.abs(minutes);
  return `${sign}${pad(Math.floor(abs / 60))}:${pad(abs % 60)}`;
}

/** Calendar date of an instant in the zone (`YYYY-MM-DD`). */
export function toZonedDate(instant: Date | number | string, timeZone: string = MADRID_TZ): string {
  return formatDateParts(zonedParts(instant, timeZone));
}

/** ISO date-time with the zone's offset, e.g. `2026-11-24T13:05:00+01:00` (second precision). */
export function toZonedDateTime(instant: Date | number | string, timeZone: string = MADRID_TZ): string {
  const ms = toEpochMs(instant);
  const p = zonedParts(ms, timeZone);
  const off = offsetMinutesAt(ms, timeZone);
  return `${formatDateParts(p)}T${pad(p.hour)}:${pad(p.minute)}:${pad(p.second)}${formatOffset(off)}`;
}

/** Madrid calendar date of an instant. */
export function madridDate(instant: Date | number | string): string {
  return toZonedDate(instant, MADRID_TZ);
}

/** Madrid ISO date-time with offset of an instant. */
export function madridDateTime(instant: Date | number | string): string {
  return toZonedDateTime(instant, MADRID_TZ);
}

/** Current Madrid date-time with offset (for `generated_at`, `consulted_at`...). */
export function nowMadrid(): string {
  return toZonedDateTime(Date.now(), MADRID_TZ);
}

/** Today's calendar date in Madrid. */
export function todayMadrid(): string {
  return toZonedDate(Date.now(), MADRID_TZ);
}

/** Parses `HH:MM[:SS[.fff]]` into numbers, or null. */
export function parseTime(value: string): { hour: number; minute: number; second: number } | null {
  const m = TIME_RE.exec(value.trim());
  if (!m) return null;
  return { hour: Number(m[1]), minute: Number(m[2]), second: m[3] !== undefined ? Number(m[3]) : 0 };
}

/**
 * Instant of a local wall-clock date/time in a zone ("compatible" disambiguation, see header).
 * @throws Error on an invalid date or time.
 */
export function zonedLocalToInstant(date: string, time = '00:00:00', timeZone: string = MADRID_TZ): Date {
  const d = parseIsoDate(date);
  if (!d) throw new Error(`Fecha no válida: "${date}"`);
  const t = parseTime(time);
  if (!t) throw new Error(`Hora no válida: "${time}"`);
  const wallAsUtc = Date.UTC(d.year, d.month - 1, d.day, t.hour, t.minute, t.second);
  const DAY = 86_400_000;
  const before = offsetMinutesAt(wallAsUtc - DAY, timeZone);
  const after = offsetMinutesAt(wallAsUtc + DAY, timeZone);
  // Larger offset first → earlier instant first (ambiguous times resolve to the earlier one).
  const candidates = [...new Set([before, after])].sort((a, b) => b - a);
  for (const off of candidates) {
    const ms = wallAsUtc - off * 60_000;
    if (offsetMinutesAt(ms, timeZone) === off) return new Date(ms);
  }
  // Non-existent local time (DST gap): use the offset in force before the gap.
  return new Date(wallAsUtc - before * 60_000);
}

/** Madrid wall-clock → instant. */
export function madridLocalToInstant(date: string, time = '00:00:00'): Date {
  return zonedLocalToInstant(date, time, MADRID_TZ);
}

/** Adds (or subtracts) whole days to a calendar date. */
export function addDays(date: string, days: number): string {
  const d = parseIsoDate(date);
  if (!d) throw new Error(`Fecha no válida: "${date}"`);
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day + days));
  return formatDateParts({ year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() });
}

/**
 * Half-open range [start, end) of a calendar day in the zone, as instants. Handles 23 h and
 * 25 h days at DST changes.
 */
export function zonedDayRange(date: string, timeZone: string = MADRID_TZ): { start: Date; end: Date } {
  return {
    start: zonedLocalToInstant(date, '00:00:00', timeZone),
    end: zonedLocalToInstant(addDays(date, 1), '00:00:00', timeZone),
  };
}

/** True if the instant falls on `date` in the zone. */
export function isOnZonedDate(instant: Date | number | string, date: string, timeZone: string = MADRID_TZ): boolean {
  return toZonedDate(instant, timeZone) === date;
}

export interface CodiceDateTime {
  /** Calendar date as written (offset suffix removed). */
  date: string;
  /** `HH:MM:SS` as written (offset removed), or null if no time was given. */
  time: string | null;
  /** Absolute instant when a time is known, else null. */
  instant: Date | null;
  /** True when the source carried an explicit offset (otherwise the zone was assumed). */
  offsetExplicit: boolean;
  /** ISO date-time with offset (in the given zone) when the instant is known. */
  iso: string | null;
}

function splitOffset(value: string): { body: string; offset: string | null } {
  const m = OFFSET_SUFFIX_RE.exec(value);
  if (!m || m.index === undefined) return { body: value, offset: null };
  return { body: value.slice(0, m.index), offset: m[1] ?? null };
}

function offsetToMinutes(offset: string): number {
  if (offset === 'Z') return 0;
  const sign = offset.startsWith('-') ? -1 : 1;
  const digits = offset.slice(1).replace(':', '');
  return sign * (Number(digits.slice(0, 2)) * 60 + Number(digits.slice(2, 4)));
}

/**
 * Parses CODICE-style `cbc:*Date` / `cbc:*Time` values, which may come with or without an
 * offset (`2026-11-24`, `2026-11-24+01:00`, `14:00:00`, `14:00:00.000+01:00`). Without an
 * explicit offset the time is interpreted as wall-clock time in `timeZone`.
 * @throws Error if the date or time is malformed.
 */
export function parseCodiceDateTime(date: string, time?: string | null, timeZone: string = MADRID_TZ): CodiceDateTime {
  const dateSplit = splitOffset(date.trim());
  if (!isValidIsoDate(dateSplit.body)) throw new Error(`Fecha CODICE no válida: "${date}"`);
  if (time === undefined || time === null || time.trim() === '') {
    return { date: dateSplit.body, time: null, instant: null, offsetExplicit: dateSplit.offset !== null, iso: null };
  }
  const timeSplit = splitOffset(time.trim());
  const t = parseTime(timeSplit.body);
  if (!t) throw new Error(`Hora CODICE no válida: "${time}"`);
  const hhmmss = `${pad(t.hour)}:${pad(t.minute)}:${pad(t.second)}`;
  const explicit = timeSplit.offset ?? dateSplit.offset;
  let instant: Date;
  if (explicit !== null) {
    const d = parseIsoDate(dateSplit.body) as DateParts;
    instant = new Date(Date.UTC(d.year, d.month - 1, d.day, t.hour, t.minute, t.second) - offsetToMinutes(explicit) * 60_000);
  } else {
    instant = zonedLocalToInstant(dateSplit.body, hhmmss, timeZone);
  }
  return {
    date: dateSplit.body,
    time: hhmmss,
    instant,
    offsetExplicit: explicit !== null,
    iso: toZonedDateTime(instant, timeZone),
  };
}
