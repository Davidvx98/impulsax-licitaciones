/**
 * Pure "time remaining" logic (SPEC §8 bloque 4 and §11): days/hours left until the
 * submission deadline, computed in the browser and refreshed periodically. No DOM.
 *
 * Two cases are kept apart on purpose:
 * - exact deadline (ISO date-time with offset): a real countdown in days, hours and minutes;
 * - closing DATE known but exact instant unknown (no time, or no zone to build the instant):
 *   only calendar days are compared, in the zone of the deadline. No hour is ever assumed,
 *   so on the closing day itself the state stays undetermined.
 */

export interface RemainingTime {
  /** true from the deadline instant on. */
  closed: boolean;
  /** Absolute distance between now and the deadline, in whole minutes (rounded down). */
  totalMinutes: number;
  days: number;
  hours: number;
  minutes: number;
}

export type Urgency = 'closed' | 'urgent' | 'soon' | 'normal';

/** Open/closed state shown in "Estado del plazo"; 'unknown' only when the hour is unknown. */
export type DeadlineDisplayState = 'open' | 'closed' | 'unknown';

const MINUTE = 60_000;
const DAY = 86_400_000;

/** Remaining time until an ISO date-time WITH offset; null if it cannot be parsed. */
export function remainingTime(deadlineIso: string, now: number): RemainingTime | null {
  const t = Date.parse(deadlineIso);
  if (Number.isNaN(t)) return null;
  const closed = now >= t;
  const totalMinutes = Math.floor(Math.abs(t - now) / MINUTE);
  return {
    closed,
    totalMinutes,
    days: Math.floor(totalMinutes / 1440),
    hours: Math.floor((totalMinutes % 1440) / 60),
    minutes: totalMinutes % 60,
  };
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** Spanish text: "Quedan 12 días y 5 horas", "Queda 1 hora y 3 minutos", "Plazo cerrado hace 2 días"... */
export function formatRemaining(r: RemainingTime): string {
  const { days, hours, minutes } = r;
  if (r.closed) {
    if (days > 0) return `Plazo cerrado hace ${plural(days, 'día', 'días')}`;
    if (hours > 0) return `Plazo cerrado hace ${plural(hours, 'hora', 'horas')}`;
    if (minutes > 0) return `Plazo cerrado hace ${plural(minutes, 'minuto', 'minutos')}`;
    return 'Plazo cerrado';
  }
  let text: string;
  let first: number;
  if (days > 0) {
    first = days;
    text = plural(days, 'día', 'días') + (hours > 0 ? ` y ${plural(hours, 'hora', 'horas')}` : '');
  } else if (hours > 0) {
    first = hours;
    text = plural(hours, 'hora', 'horas') + (minutes > 0 ? ` y ${plural(minutes, 'minuto', 'minutos')}` : '');
  } else if (minutes > 0) {
    first = minutes;
    text = plural(minutes, 'minuto', 'minutos');
  } else {
    return 'Cierra en menos de 1 minuto';
  }
  return `${first === 1 ? 'Queda' : 'Quedan'} ${text}`;
}

/** Visual urgency: closed, < 48 h (urgent), < 7 days (soon) or normal. */
export function urgencyOf(r: RemainingTime): Urgency {
  if (r.closed) return 'closed';
  if (r.totalMinutes < 48 * 60) return 'urgent';
  if (r.totalMinutes < 7 * 1440) return 'soon';
  return 'normal';
}

/** "Estado del plazo" of an exact deadline (null → not determinable). */
export function exactDeadlineState(r: RemainingTime | null): DeadlineDisplayState | null {
  if (r === null) return null;
  return r.closed ? 'closed' : 'open';
}

// ─────────────────────────────────────────────────────────────────────────────
// Closing date without exact instant (calendar days only)
// ─────────────────────────────────────────────────────────────────────────────

const dateFormatters = new Map<string, Intl.DateTimeFormat>();

/** Calendar date (YYYY-MM-DD) of an instant in an IANA zone; null if the zone is not valid. */
export function calendarDateIn(instant: number, timeZone: string): string | null {
  if (!Number.isFinite(instant)) return null;
  let fmt = dateFormatters.get(timeZone);
  if (fmt === undefined) {
    try {
      fmt = new Intl.DateTimeFormat('en-CA', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone });
    } catch {
      return null;
    }
    dateFormatters.set(timeZone, fmt);
  }
  const parts = fmt.formatToParts(new Date(instant));
  const get = (type: Intl.DateTimeFormatPartTypes): string | undefined => parts.find((p) => p.type === type)?.value;
  const y = get('year');
  const m = get('month');
  const d = get('day');
  return y !== undefined && m !== undefined && d !== undefined ? `${y}-${m}-${d}` : null;
}

function parseCalendarDay(date: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (m === null) return null;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  // Reject impossible dates such as 2026-02-31 (Date.UTC would roll them over).
  return new Date(t).toISOString().slice(0, 10) === date ? t : null;
}

/** Whole calendar days from `from` to `to` (YYYY-MM-DD); negative if `to` is earlier; null if invalid. */
export function calendarDaysBetween(from: string, to: string): number | null {
  const a = parseCalendarDay(from);
  const b = parseCalendarDay(to);
  if (a === null || b === null) return null;
  return Math.round((b - a) / DAY);
}

export type ClosingDayRelation = 'before' | 'on' | 'after';

export interface ClosingDayStatus {
  /** Today (in the deadline zone) is before, on or after the closing date. */
  relation: ClosingDayRelation;
  /** Calendar days from today to the closing date: > 0 before, 0 on the day, < 0 after. */
  days: number;
}

/**
 * Position of "now" relative to a closing DATE whose exact instant is unknown. Only calendar
 * days are compared, in `timeZone`: before the closing day the deadline is certainly still
 * open, after it certainly closed, and on the day itself it cannot be known.
 */
export function closingDayStatus(closingDate: string, now: number, timeZone: string): ClosingDayStatus | null {
  const today = calendarDateIn(now, timeZone);
  if (today === null) return null;
  const days = calendarDaysBetween(today, closingDate);
  if (days === null) return null;
  return { relation: days > 0 ? 'before' : days === 0 ? 'on' : 'after', days };
}

/**
 * Clock time as shown to people: "23:59:00" → "23:59" (seconds only when they are not zero).
 * Anything that is not HH:MM[:SS] is returned untouched (the literal value is never lost).
 */
export function formatClockTime(time: string): string {
  const m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(time.trim());
  if (m === null) return time;
  const hh = (m[1] ?? '').padStart(2, '0');
  return m[3] === undefined || m[3] === '00' ? `${hh}:${m[2]}` : `${hh}:${m[2]}:${m[3]}`;
}

/** Why there is no countdown: unknown hour, or an hour stated without an exact instant. */
function unknownInstantText(time: string | null): string {
  return time === null ? 'hora de cierre desconocida' : `cierre a las ${formatClockTime(time)} h, sin instante exacto`;
}

/**
 * Spanish text for a closing date without exact instant (never a countdown in hours):
 * "Faltan 12 días naturales (hora de cierre desconocida)", "Cierra mañana (…)",
 * "Cierra hoy (…)", "Plazo cerrado hace 3 días naturales".
 */
export function formatClosingDay(s: ClosingDayStatus, time: string | null = null): string {
  const why = unknownInstantText(time);
  if (s.relation === 'on') return `Cierra hoy (${why})`;
  if (s.relation === 'before') return s.days === 1 ? `Cierra mañana (${why})` : `Faltan ${s.days} días naturales (${why})`;
  return `Plazo cerrado hace ${plural(-s.days, 'día natural', 'días naturales')}`;
}

/**
 * Urgency of a closing date without exact instant: the most urgent level that is CERTAIN.
 * Today or tomorrow → at most 48 h left (urgent); 2-6 days → less than 7 days (soon);
 * from 7 days on it may be more than 7 days (normal).
 */
export function urgencyOfClosingDay(s: ClosingDayStatus): Urgency {
  if (s.relation === 'after') return 'closed';
  if (s.days <= 1) return 'urgent';
  if (s.days < 7) return 'soon';
  return 'normal';
}

/** "Estado del plazo" of a closing date without exact instant. */
export function closingDayState(s: ClosingDayStatus): DeadlineDisplayState {
  return s.relation === 'before' ? 'open' : s.relation === 'after' ? 'closed' : 'unknown';
}

/** Visible text of the "Estado del plazo" pill. */
export function formatDeadlineState(state: DeadlineDisplayState | null, time: string | null = null): string {
  switch (state) {
    case 'open':
      return 'Abierto';
    case 'closed':
      return 'Cerrado';
    case 'unknown':
      return `Sin determinar: cierra hoy (${unknownInstantText(time)})`;
    default:
      return 'No determinable';
  }
}
