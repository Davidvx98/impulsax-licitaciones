/**
 * Options of the filter controls, computed at build time from the real records
 * (counts shown next to each option). Pure.
 */
import {
  DIFFICULTY_BANDS,
  DIFFICULTY_BAND_LABELS,
  DURATION_BANDS,
  DURATION_BAND_LABELS,
  NO_COMMUNITY,
  difficultyBand,
  durationBand,
  type FilterRecord,
} from '../scripts/filter-core.ts';
import { CATEGORY_LABELS, CATEGORY_SLUGS, SUBCATEGORY_LABELS, SUBCATEGORY_SLUGS } from './taxonomy.ts';

export interface FilterOption {
  value: string;
  label: string;
  count: number;
}

export interface FilterOptions {
  categories: FilterOption[];
  subcategories: FilterOption[];
  global: FilterOption[];
  technical: FilterOption[];
  administrative: FilterOption[];
  communities: FilterOption[];
  durations: FilterOption[];
  statuses: FilterOption[];
  /** Range of the known budgets without VAT (for placeholders). */
  budgetRange: { min: number; max: number } | null;
  /** Range of the known closing dates (min/max attributes of the date inputs). */
  closingRange: { min: string; max: string } | null;
}

const collator = new Intl.Collator('es', { sensitivity: 'base' });

function countBy<T extends string>(records: readonly FilterRecord[], keyOf: (r: FilterRecord) => T): Map<T, number> {
  const out = new Map<T, number>();
  for (const r of records) {
    const k = keyOf(r);
    out.set(k, (out.get(k) ?? 0) + 1);
  }
  return out;
}

function bandOptions(records: readonly FilterRecord[], pick: (r: FilterRecord) => number | null): FilterOption[] {
  const counts = countBy(records, (r) => difficultyBand(pick(r)));
  return DIFFICULTY_BANDS.map((b) => ({ value: b, label: DIFFICULTY_BAND_LABELS[b], count: counts.get(b) ?? 0 }));
}

/**
 * - Categories and subcategories: the whole taxonomy (stable list), with counts.
 * - Difficulty and duration: every band, with counts.
 * - Communities and statuses: only the values present in the data.
 */
export function buildFilterOptions(records: readonly FilterRecord[], statusLabels: ReadonlyMap<string, string>): FilterOptions {
  const categories = CATEGORY_SLUGS.map((slug) => ({
    value: slug,
    label: CATEGORY_LABELS[slug],
    count: records.filter((r) => r.categories.includes(slug)).length,
  }));
  const subcategories = SUBCATEGORY_SLUGS.map((slug) => ({
    value: slug,
    label: SUBCATEGORY_LABELS[slug],
    count: records.filter((r) => r.subcategories.includes(slug)).length,
  }));

  const communityCounts = countBy(records, (r) => r.autonomousCommunity ?? NO_COMMUNITY);
  const communities: FilterOption[] = [...communityCounts.entries()]
    .filter(([name]) => name !== NO_COMMUNITY)
    .map(([name, count]) => ({ value: name, label: name, count }))
    .sort((a, b) => collator.compare(a.label, b.label));
  const noCommunity = communityCounts.get(NO_COMMUNITY);
  if (noCommunity !== undefined) communities.push({ value: NO_COMMUNITY, label: 'Sin dato de comunidad', count: noCommunity });

  const durationCounts = countBy(records, (r) => durationBand(r.durationMonths));
  const durations = DURATION_BANDS.map((b) => ({ value: b, label: DURATION_BAND_LABELS[b], count: durationCounts.get(b) ?? 0 }));

  const statusCounts = countBy(records, (r) => r.status);
  const statuses = [...statusCounts.entries()]
    .map(([code, count]) => ({ value: code, label: statusLabels.get(code) ?? code, count }))
    .sort((a, b) => collator.compare(a.label, b.label));

  const budgets = records.map((r) => r.budget).filter((b): b is number => b !== null);
  const dates = records
    .map((r) => r.closingDate)
    .filter((d): d is string => d !== null)
    .sort();

  return {
    categories,
    subcategories,
    global: bandOptions(records, (r) => r.global),
    technical: bandOptions(records, (r) => r.technical),
    administrative: bandOptions(records, (r) => r.administrative),
    communities,
    durations,
    statuses,
    budgetRange: budgets.length > 0 ? { min: Math.min(...budgets), max: Math.max(...budgets) } : null,
    closingRange: dates.length > 0 ? { min: dates[0] as string, max: dates[dates.length - 1] as string } : null,
  };
}
