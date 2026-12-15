/**
 * Build-time mapping from validated tenders to the light records the browser filters and
 * sorts (src/scripts/filter-core.ts). The records are embedded in the page as JSON.
 */
import type { FilterRecord } from '../scripts/filter-core.ts';
import { localDateOf } from './format.ts';
import type { Tender } from './schema.ts';

/**
 * Local calendar date of the deadline: the date stated by the documents if available (also
 * when the hour is unknown), otherwise the date of deadline_iso in the stated zone (default
 * Europe/Madrid, the dataset zone).
 */
export function closingDateOf(t: Tender): string | null {
  if (t.deadline.date.value !== null) return t.deadline.date.value;
  const iso = t.deadline.deadline_iso.value;
  if (iso === null) return null;
  return localDateOf(iso, t.deadline.timezone.value ?? 'Europe/Madrid');
}

/** Record of one tender. `key` must be unique in the page (it links record and card). */
export function toFilterRecord(t: Tender, key: string): FilterRecord {
  return {
    key,
    id: t.basic.id,
    title: t.basic.title_short,
    titleFull: t.basic.title_full,
    expediente: t.basic.expediente,
    body: t.basic.contracting_body.name,
    categories: [...t.basic.categories],
    subcategories: [...t.basic.subcategories],
    technical: t.difficulty.technical.score,
    administrative: t.difficulty.administrative.score,
    global: t.difficulty.global.score,
    budget: t.money.budget_without_tax.value,
    autonomousCommunity: t.basic.autonomous_community ?? null,
    durationMonths: t.money.duration.value?.months ?? null,
    status: t.basic.status.code,
    deadline: t.deadline.deadline_iso.value,
    closingDate: closingDateOf(t),
    timezone: t.deadline.timezone.value,
    soloDifficult: t.solvency.solo_bidder?.level === 'difficult',
  };
}

/** Keys of the main list: "t0", "t1"... in dataset order. */
export function tenderKey(index: number): string {
  return `t${index}`;
}

/**
 * JSON for an inline <script type="application/json">: `<` is escaped so the content can
 * never close the script element, whatever the dataset texts contain.
 */
export function toInlineJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
}
