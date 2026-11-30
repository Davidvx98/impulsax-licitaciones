/**
 * Header statistics (SPEC §11 › Cabecera), always computed from the real dataset.
 * Only the selected tenders (`dataset.tenders`) count; the review section is reported apart.
 */
import { difficultyBand } from '../scripts/filter-core.ts';
import { datasetDates, type Dataset } from './schema.ts';

export interface HeaderStats {
  analysisDate: string;
  /** Publication dates covered, ascending (several in the accumulated dataset of the daily update). */
  analysisDates: string[];
  generatedAt: string;
  tenderCount: number;
  reviewCount: number;
  /** Sum of budget_without_tax over the tenders that have a value. */
  budgetTotal: number;
  /** Tenders whose budget entered the sum. */
  budgetCounted: number;
  /** Of those, how many budgets are `verified`. */
  budgetVerified: number;
  /** Tenders with GLOBAL difficulty 1-4 (Muy fácil or Fácil). */
  lowDifficulty: number;
  /** Tenders whose difficulty is undetermined. */
  undeterminedDifficulty: number;
  /** Tenders with verification.level === 'fully_verified'. */
  fullyVerified: number;
}

export function computeStats(dataset: Dataset): HeaderStats {
  let budgetTotal = 0;
  let budgetCounted = 0;
  let budgetVerified = 0;
  let lowDifficulty = 0;
  let undeterminedDifficulty = 0;
  let fullyVerified = 0;
  for (const t of dataset.tenders) {
    const budget = t.money.budget_without_tax;
    if (budget.value !== null) {
      budgetTotal += budget.value;
      budgetCounted++;
      if (budget.status === 'verified') budgetVerified++;
    }
    const band = difficultyBand(t.difficulty.global.score);
    if (band === 'muy_facil' || band === 'facil') lowDifficulty++;
    if (band === 'indeterminada') undeterminedDifficulty++;
    if (t.verification.level === 'fully_verified') fullyVerified++;
  }
  return {
    analysisDate: dataset.meta.analysis_date,
    analysisDates: datasetDates(dataset.meta),
    generatedAt: dataset.meta.generated_at,
    tenderCount: dataset.tenders.length,
    reviewCount: dataset.review.length,
    // Cents-safe sum (amounts can have two decimals).
    budgetTotal: Math.round(budgetTotal * 100) / 100,
    budgetCounted,
    budgetVerified,
    lowDifficulty,
    undeterminedDifficulty,
    fullyVerified,
  };
}
