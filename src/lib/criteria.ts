/**
 * Points distribution of the award criteria (SPEC §11: horizontal bars showing how much
 * price, technical proposal and improvements weigh). Pure, build time.
 */
import type { Criterion, CriterionKind } from './schema.ts';

export const POINT_GROUPS = ['precio', 'tecnica', 'mejoras', 'otros'] as const;
export type PointGroup = (typeof POINT_GROUPS)[number];

export const POINT_GROUP_LABELS: Readonly<Record<PointGroup, string>> = {
  precio: 'Precio',
  tecnica: 'Propuesta técnica (juicio de valor)',
  mejoras: 'Mejoras',
  otros: 'Otros criterios',
};

/** Which criterion kinds go into each bar (explained in the legend of the chart). */
export const POINT_GROUP_KINDS: Readonly<Record<PointGroup, readonly CriterionKind[]>> = {
  precio: ['price'],
  tecnica: ['judgment'],
  mejoras: ['improvements'],
  otros: ['automatic', 'experience', 'other'],
};

export function pointGroupOf(kind: CriterionKind): PointGroup {
  for (const g of POINT_GROUPS) if (POINT_GROUP_KINDS[g].includes(kind)) return g;
  return 'otros';
}

export interface PointShare {
  group: PointGroup;
  label: string;
  points: number;
  /** Share of the sum of known points, 0-100 (one decimal). */
  percent: number;
  /** Number of top-level criteria in the group. */
  count: number;
}

export interface PointsDistribution {
  shares: PointShare[];
  /** Sum of the known top-level points. */
  knownTotal: number;
  /** Top-level criteria without stated points (excluded from the bars). */
  unknownCount: number;
}

/**
 * Groups the TOP-LEVEL criteria (subcriteria belong to their parent) by kind. Criteria
 * without stated points are counted apart and never guessed.
 */
export function pointsDistribution(items: readonly Criterion[]): PointsDistribution {
  const points: Record<PointGroup, number> = { precio: 0, tecnica: 0, mejoras: 0, otros: 0 };
  const counts: Record<PointGroup, number> = { precio: 0, tecnica: 0, mejoras: 0, otros: 0 };
  let unknownCount = 0;
  for (const item of items) {
    const g = pointGroupOf(item.kind);
    counts[g]++;
    if (item.max_points === null) unknownCount++;
    else points[g] += item.max_points;
  }
  const knownTotal = Math.round(POINT_GROUPS.reduce((s, g) => s + points[g], 0) * 1e6) / 1e6;
  const shares = POINT_GROUPS.map((group) => ({
    group,
    label: POINT_GROUP_LABELS[group],
    points: Math.round(points[group] * 1e6) / 1e6,
    percent: knownTotal > 0 ? Math.round((points[group] / knownTotal) * 1000) / 10 : 0,
    count: counts[group],
  }));
  return { shares, knownTotal, unknownCount };
}
