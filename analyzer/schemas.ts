/**
 * Schemas of the AI work files persisted by Claude Code agents (SPEC §13: without an AI API,
 * Claude Code analyses the documents and the results are persisted as structured data).
 *
 * These files are pipeline-internal: the web never reads them. The pipeline validates them
 * here and maps them to the single data contract (src/lib/schema.ts) on export. Everything
 * an agent writes is `ai_generated` and is never presented as official data.
 */
import { z } from 'zod';
import { CriteriaSchema, DeadlineSchema, DifficultySchema, DocumentNamingSchema, MoneySchema, SolvencySchema, WhatSchema } from '../src/lib/schema.ts';
import { CATEGORY_SLUGS, EXCLUSION_REASONS, SUBCATEGORY_SLUGS } from '../src/lib/taxonomy.ts';

// The exclusion reasons belong to the shared contract: the web shows them in «Excluidas».
export { EXCLUSION_REASON_LABELS, EXCLUSION_REASONS, type ExclusionReason } from '../src/lib/taxonomy.ts';

const NonEmpty = z.string().trim().min(1);

/** Literal evidence taken from the official record (checked by the pipeline). */
export const EvidenceSchema = z.strictObject({
  /** 'title' | 'project' | 'lot:<id>' | 'cpv:<code>' */
  field: z.string().regex(/^(title|project|lot:.+|cpv:\d{8})$/, 'field debe ser title, project, lot:<id> o cpv:<código>'),
  quote: NonEmpty,
});
export type Evidence = z.infer<typeof EvidenceSchema>;

export const ClassificationJudgmentSchema = z
  .strictObject({
    key: NonEmpty,
    /** Does the real object of the contract fit web development / software / AI (SPEC §1, §6)? */
    fits: z.enum(['yes', 'no', 'uncertain']),
    categories: z.array(z.enum(CATEGORY_SLUGS)),
    subcategories: z.array(z.enum(SUBCATEGORY_SLUGS)),
    exclusion_reason: z.enum(EXCLUSION_REASONS).nullable(),
    /** 1-3 sentences in Spanish explaining the decision from the object of the contract. */
    rationale: NonEmpty,
    evidence: z.array(EvidenceSchema).min(1),
    /** Who wrote this version: a draft (executor) or the verified version (supervisor). */
    reviewer: z.enum(['draft', 'verified']),
    model: NonEmpty,
    reviewed_at: z.iso.datetime({ offset: true }),
    /** Supervisor remarks when the draft was changed. */
    changes: z.string().optional(),
  })
  .superRefine((j, ctx) => {
    if (j.fits === 'yes' && j.categories.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['categories'], message: 'Un expediente que encaja necesita al menos una categoría' });
    }
    if (j.fits === 'no' && j.exclusion_reason === null) {
      ctx.addIssue({ code: 'custom', path: ['exclusion_reason'], message: 'Un expediente excluido necesita exclusion_reason' });
    }
    if (j.fits !== 'no' && j.exclusion_reason !== null) {
      ctx.addIssue({ code: 'custom', path: ['exclusion_reason'], message: 'exclusion_reason solo se usa con fits = "no"' });
    }
    if (new Set(j.categories).size !== j.categories.length || new Set(j.subcategories).size !== j.subcategories.length) {
      ctx.addIssue({ code: 'custom', path: ['categories'], message: 'Categorías o subcategorías duplicadas' });
    }
  });
export type ClassificationJudgment = z.infer<typeof ClassificationJudgmentSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Document analysis (Phases 6-7): one file per file number, written by the agents
//   data/processed/<date>/ai/analysis-draft/<key>.json  (executor draft)
//   data/processed/<date>/ai/analysis/<key>.json        (verified by the supervisor)
// The blocks reuse the single data contract, so what is validated here is exactly what
// the web will show. Computed fields (points_check, global/technical/administrative
// difficulty, labels, status) are recomputed by the pipeline from the agent's inputs.
// ─────────────────────────────────────────────────────────────────────────────

export const AnalysisFileSchema = z.strictObject({
  key: NonEmpty,
  reviewer: z.enum(['draft', 'verified']),
  model: NonEmpty,
  reviewed_at: z.iso.datetime({ offset: true }),
  changes: z.string().optional(),
  /** Classification after reading the documents (resolves the "uncertain" ones). */
  fits_confirmed: z.enum(['yes', 'no', 'uncertain']),
  exclusion_reason: z.enum(EXCLUSION_REASONS).nullable(),
  categories: z.array(z.enum(CATEGORY_SLUGS)),
  subcategories: z.array(z.enum(SUBCATEGORY_SLUGS)),
  /** Ids (text/index.json) of the documents actually read. */
  documents_read: z.array(NonEmpty),
  what: WhatSchema,
  money: MoneySchema,
  criteria: CriteriaSchema,
  deadline: DeadlineSchema,
  solvency: SolvencySchema,
  difficulty: DifficultySchema,
  /** Optional: how the pliegos name the procedure or the contract type when it differs from the official record. */
  document_naming: z.array(DocumentNamingSchema).optional(),
  /** Remarks for the reviewer (contradictions, missing documents, assumptions avoided...). */
  notes: z.array(z.string()),
});
export type AnalysisFile = z.infer<typeof AnalysisFileSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Review decisions: data/processed/<date>/review-decisions.json
// A doubtful record of «Pendientes de revisión» that a supervisor checked against the official
// sources and the user decided to exclude. Written by hand (never by an unsupervised agent);
// `export` checks every evidence it can (scraper/review-decisions.ts) and applies it.
// ─────────────────────────────────────────────────────────────────────────────

const Sha256 = z.string().regex(/^[a-f0-9]{64}$/, 'sha256 no válido (64 hex en minúsculas)');

export const ReviewDecisionEvidenceSchema = z.discriminatedUnion('kind', [
  /** A literal excerpt of the official record (same fields as the classification evidence). */
  z.strictObject({ kind: z.literal('official_record'), field: EvidenceSchema.shape.field, quote: NonEmpty }),
  /** A document downloaded by the pipeline (documents.json): the quote must be on that page of its text. */
  z.strictObject({ kind: z.literal('document'), doc_id: NonEmpty, page: z.number().int().positive(), section: NonEmpty.optional(), quote: NonEmpty }),
  /**
   * An official document the pipeline does not download (an award notice, a document published
   * only on the official page...), checked by the reviewer: where it is published, the hash of
   * the copy that was read and when. The original is kept locally in data/raw/evidence/<key>/.
   */
  z.strictObject({
    kind: z.literal('external_document'),
    document: NonEmpty,
    url: z.url({ protocol: /^https?$/ }),
    page: z.number().int().positive(),
    section: NonEmpty.optional(),
    quote: NonEmpty,
    sha256: Sha256,
    checked_at: z.iso.datetime({ offset: true }),
  }),
]);
export type ReviewDecisionEvidence = z.infer<typeof ReviewDecisionEvidenceSchema>;

export const ReviewDecisionSchema = z.strictObject({
  key: NonEmpty,
  /** Only exclusions: a record is never promoted to the main list by hand. */
  fits: z.literal('no'),
  exclusion_reason: z.enum(EXCLUSION_REASONS),
  /** 1-3 sentences in Spanish: why the real object does not fit, from the evidence. */
  rationale: NonEmpty,
  evidence: z.array(ReviewDecisionEvidenceSchema).min(1),
  /** Who proposed, verified and decided it. */
  decided_by: NonEmpty,
  decided_at: z.iso.datetime({ offset: true }),
  /** Report with the full verification (docs/agent-reports/...). */
  report: NonEmpty,
});
export type ReviewDecision = z.infer<typeof ReviewDecisionSchema>;

export const ReviewDecisionsFileSchema = z.strictObject({
  schema: z.literal('impulsax-review-decisions/1'),
  analysis_date: z.iso.date(),
  items: z.array(ReviewDecisionSchema),
});
export type ReviewDecisionsFile = z.infer<typeof ReviewDecisionsFileSchema>;
