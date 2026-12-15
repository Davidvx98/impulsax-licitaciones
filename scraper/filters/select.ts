/**
 * Budget assessment and section decision of the broad filter (SPEC §6, SOURCES.md §12.4).
 *
 * Sections:
 * - candidate: initial publication on D, positive TIC signal, budget without VAT valid and
 *   at or below the limit (inclusive since D-031). Still subject to the semantic review (Phase 4).
 * - review: kept apart, never deleted (SPEC §6): rectifications published on D, minor
 *   contracts open to offers, lots below the limit in larger files, ambiguous or missing
 *   amounts, and potentially relevant files that cannot be verified from the XML.
 * - discarded: published on D but without TIC signal, over the limit, or annulled. Logged
 *   with the reason so false negatives can be reviewed (SPEC §12).
 */
import type { ReviewFlag } from '../../src/lib/schema.ts';
import type { ScrapedRecord } from '../types.ts';
import type { DayRelation } from './publication.ts';
import { hasPositiveSignal, type RelevanceInfo } from './relevance.ts';

export type BudgetStatus = 'below' | 'over' | 'zero' | 'missing' | 'invalid';

export interface LotBudget {
  id: string;
  name: string | null;
  tax_exclusive: number | null;
}

export interface BudgetInfo {
  /** Base budget without VAT (TaxExclusiveAmount) as parsed; null when absent or not numeric. */
  tax_exclusive: number | null;
  tax_exclusive_raw: string | null;
  /** With VAT (TotalAmount; absent in feed 1044). */
  total: number | null;
  /** Estimated value (EstimatedOverallContractAmount). */
  estimated: number | null;
  status: BudgetStatus;
  lots: LotBudget[];
  /** Lots with a budget without VAT at or below the limit (and above 0). D-031: the limit is inclusive. */
  lots_below: LotBudget[];
  /** Lots without an amount in the XML (normal in feed 1044). */
  lots_without_amount: number;
  /** Sum of lot budgets when every lot has one; null otherwise. */
  lots_sum: number | null;
  /** lots_sum equals the total (±0.01 €); null when it cannot be computed. */
  lots_sum_matches: boolean | null;
}

const CENT = 0.01;

export function assessBudget(record: ScrapedRecord, maxBudget: number): BudgetInfo {
  const te = record.project.budget.tax_exclusive;
  let status: BudgetStatus;
  if (te === null) status = 'missing';
  else if (te.value === null) status = 'invalid';
  else if (te.value === 0) status = 'zero';
  else status = te.value <= maxBudget ? 'below' : 'over';

  const lots: LotBudget[] = record.lots.map((l) => ({ id: l.id, name: l.name, tax_exclusive: l.budget.tax_exclusive?.value ?? null }));
  const withAmount = lots.filter((l) => l.tax_exclusive !== null);
  const lotsSum = lots.length > 0 && withAmount.length === lots.length ? withAmount.reduce((s, l) => s + (l.tax_exclusive ?? 0), 0) : null;
  const total = te?.value ?? null;
  return {
    tax_exclusive: total,
    tax_exclusive_raw: te?.raw ?? null,
    total: record.project.budget.total?.value ?? null,
    estimated: record.project.budget.estimated?.value ?? null,
    status,
    lots,
    lots_below: withAmount.filter((l) => (l.tax_exclusive ?? 0) > 0 && (l.tax_exclusive ?? 0) <= maxBudget),
    lots_without_amount: lots.length - withAmount.length,
    lots_sum: lotsSum === null ? null : Math.round(lotsSum * 100) / 100,
    lots_sum_matches: lotsSum === null || total === null ? null : Math.abs(lotsSum - total) <= CENT,
  };
}

export type Section = 'candidate' | 'review' | 'discarded';

/** Discard reasons (codes are stable; labels are shown in the audit). */
export const DISCARD_REASONS = {
  sin_senal_tic: 'Sin señal TIC: ni CPV de la lista ni palabras clave en el título, el objeto o los lotes',
  solo_cpv_exclusion: 'Solo CPV de hardware, redes o telecomunicaciones (exclude_hint), sin palabras clave positivas',
  presupuesto_superior: 'Presupuesto sin IVA superior al límite y ningún lote dentro de él',
  anulada: 'Expediente anulado o retirado (estado ANUL o tombstone posterior a la última versión)',
} as const;
export type DiscardReason = keyof typeof DISCARD_REASONS;

export interface Decision {
  section: Section;
  review_flags: ReviewFlag[];
  discard_reason: DiscardReason | null;
  /** Human-readable remarks (Spanish) explaining the decision. */
  notes: string[];
}

export interface DecisionInput {
  record: ScrapedRecord;
  relation: Exclude<DayRelation, null>;
  relevance: RelevanceInfo;
  budget: BudgetInfo;
  /** Tombstone `when` later than the record's last version, if any. */
  deleted: { when: string; comment: string | null } | null;
  maxBudget: number;
  profileDiffers: boolean;
}

/** True for minor contracts (feed 1143 or procedure 6 = contrato menor). */
export function isMinorContract(record: ScrapedRecord): boolean {
  return record.feed === '1143' || record.process.procedure_code === '6';
}

export function decide(input: DecisionInput): Decision {
  const { record, relation, relevance, budget, deleted, maxBudget } = input;
  const notes: string[] = [];
  if (input.profileDiffers) notes.push('La fecha del perfil del contratante y la de otro medio (DOUE/boletín) no coinciden');
  if (budget.lots_sum_matches === false) notes.push(`La suma de los lotes (${budget.lots_sum} €) no coincide con el presupuesto total (${budget.tax_exclusive} €)`);
  const negatives = [...new Set(relevance.negative_hits.map((h) => h.reason))];
  if (negatives.length > 0) notes.push(`Señales negativas registradas (no descartan por sí solas): ${negatives.join(', ')}`);

  if (deleted !== null || record.status_code === 'ANUL') {
    if (deleted !== null) notes.push(`Tombstone ${deleted.comment ?? ''} el ${deleted.when}`.replace('  ', ' '));
    return { section: 'discarded', review_flags: [], discard_reason: 'anulada', notes };
  }
  if (!hasPositiveSignal(relevance)) {
    return {
      section: 'discarded',
      review_flags: [],
      discard_reason: relevance.strength === 'exclude_hint_only' ? 'solo_cpv_exclusion' : 'sin_senal_tic',
      notes,
    };
  }
  if (relevance.strength === 'weak') notes.push('Señal débil: solo palabras clave de peso 1 (revisión semántica obligatoria)');

  const flags: ReviewFlag[] = [];
  if (isMinorContract(record)) flags.push('minor_contract');
  if (relation === 'rectification') flags.push('rectification_on_date');

  switch (budget.status) {
    case 'below':
      if (budget.lots_sum !== null && budget.lots_sum > maxBudget) {
        flags.push('ambiguous_amount');
        notes.push(`El total está dentro del límite, pero la suma de lotes (${budget.lots_sum} €) lo supera`);
      }
      break;
    case 'zero':
    case 'missing':
    case 'invalid':
      flags.push('ambiguous_amount');
      notes.push(
        budget.status === 'zero'
          ? 'Presupuesto sin IVA = 0 en el XML (habitual en acuerdos marco): hay que leer el pliego'
          : budget.status === 'missing'
            ? 'El XML no trae presupuesto sin IVA'
            : `Presupuesto sin IVA no numérico en el XML: "${budget.tax_exclusive_raw}"`,
      );
      break;
    case 'over':
      if (budget.lots_below.length > 0) {
        flags.push('lot_below_threshold');
        notes.push(`Lotes dentro del límite: ${budget.lots_below.map((l) => `${l.id} (${l.tax_exclusive} €)`).join(', ')}`);
      } else if (budget.lots.length === 1 && budget.lots_without_amount === 1) {
        // P-004: a single lot without its own amount is the whole file, whose budget is over the limit.
        notes.push(
          `Único lote (${budget.lots[0]?.id ?? '?'}) sin importe propio en el XML: es el expediente entero, cuyo presupuesto sin IVA (${budget.tax_exclusive} €) no es inferior al límite`,
        );
        return { section: 'discarded', review_flags: [], discard_reason: 'presupuesto_superior', notes };
      } else if (budget.lots_without_amount > 0) {
        flags.push('unverifiable');
        notes.push(`El expediente supera el límite y tiene ${budget.lots_without_amount} lote(s) sin importe en el XML: hay que leer el pliego para saber si alguno es inferior`);
      } else {
        return { section: 'discarded', review_flags: [], discard_reason: 'presupuesto_superior', notes };
      }
      break;
  }

  if (flags.length === 0) return { section: 'candidate', review_flags: [], discard_reason: null, notes };
  return { section: 'review', review_flags: [...new Set(flags)], discard_reason: null, notes };
}
