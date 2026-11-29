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
import { CATEGORY_SLUGS, SUBCATEGORY_SLUGS } from '../src/lib/taxonomy.ts';

const NonEmpty = z.string().trim().min(1);

/** Why a broad-filter candidate does not fit the object of the analysis (SPEC §6). */
export const EXCLUSION_REASONS = ['hardware', 'telecom', 'licencias_sin_servicios', 'no_tic', 'servicio_tic_fuera_de_objeto'] as const;
export type ExclusionReason = (typeof EXCLUSION_REASONS)[number];
export const EXCLUSION_REASON_LABELS: Readonly<Record<ExclusionReason, string>> = {
  hardware: 'Suministro de hardware o equipamiento',
  telecom: 'Telecomunicaciones, conectividad o redes',
  licencias_sin_servicios: 'Licencias o suscripciones sin trabajos relevantes de software',
  no_tic: 'El objeto no es tecnológico',
  servicio_tic_fuera_de_objeto: 'Servicio informático que no es desarrollo web, software ni IA (soporte de puesto, infraestructura, etc.)',
};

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
