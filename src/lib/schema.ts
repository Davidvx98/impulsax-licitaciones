/**
 * Impulsax data contract (single source of truth, CLAUDE.md §3).
 *
 * Used by the pipeline (scraper/, analyzer/) to validate what it writes and by the web
 * (src/) to validate what it reads (data/processed/tenders.json). If this file changes,
 * the pipeline, the web and the tests must be updated together.
 *
 * Design rules:
 * - All objects are STRICT: an unknown or misspelled key is a validation error instead of
 *   being silently dropped (silent data loss would break the veracity rule).
 * - Every extracted datum is a `Sourced<T>`: value + status + origin + provenance.
 *   Invariants enforced on every Sourced:
 *     · status `verified`  ⇒ value is not null;
 *     · status `verified` and origin `official` or `ai_generated` ⇒ at least one source;
 *     · status `not_specified` | `not_available` ⇒ value is null.
 * - AI assessments (summary, categories, difficulty, normative explanations) are marked
 *   `ai_generated` and never presented as official data.
 * - Money amounts are euros as plain numbers; `vat_rate` is a percentage (21 = 21 %).
 */
import { z } from 'zod';
import {
  CATEGORY_SLUGS,
  CRITERION_KINDS,
  DIFFICULTY_STATUSES,
  DOC_TYPES,
  DOCUMENT_PROBLEM_KINDS,
  DOCUMENT_STATUSES,
  EXCLUSION_EVIDENCE_KINDS,
  EXCLUSION_REASON_LABELS,
  EXCLUSION_REASONS,
  EXCLUSION_STAGES,
  FIELD_STATUSES,
  ORIGINS,
  PLATFORMS,
  REVIEW_FLAGS,
  SOLO_BIDDER_LEVELS,
  SOURCE_STATUSES,
  SUBCATEGORY_SLUGS,
  VERIFICATION_LEVELS,
  type DifficultyStatus,
  type FieldStatus,
  type Origin,
} from './taxonomy.ts';

export {
  CATEGORY_SLUGS,
  CRITERION_KINDS,
  DIFFICULTY_STATUSES,
  DOC_TYPES,
  DOCUMENT_STATUSES,
  EXCLUSION_REASONS,
  EXCLUSION_STAGES,
  FIELD_STATUSES,
  ORIGINS,
  PLATFORMS,
  REVIEW_FLAGS,
  SOLO_BIDDER_LEVELS,
  SOURCE_STATUSES,
  SUBCATEGORY_SLUGS,
  VERIFICATION_LEVELS,
};

/** Bump on any breaking change of the contract; written to `Dataset.meta.schema_version`. */
export const SCHEMA_VERSION = '1.0.0';

// ─────────────────────────────────────────────────────────────────────────────
// Primitives
// ─────────────────────────────────────────────────────────────────────────────

/** Calendar date `YYYY-MM-DD` (validated as a real date). */
export const IsoDateSchema = z.iso.date();
/** ISO 8601 date-time WITH timezone (`Z` or `±HH:MM`). */
export const IsoDateTimeSchema = z.iso.datetime({ offset: true });
/** Local wall-clock time `HH:MM` or `HH:MM:SS`. */
export const TimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/, 'Hora no válida (HH:MM o HH:MM:SS)');
/** Absolute http(s) URL. */
export const HttpUrlSchema = z.url({ protocol: /^https?$/, error: 'URL http(s) no válida' });
/** Amount in euros (finite, ≥ 0). */
export const AmountSchema = z.number().nonnegative();
/** Lower-case hex SHA-256. */
export const Sha256Schema = z.string().regex(/^[a-f0-9]{64}$/, 'sha256 no válido (64 hex en minúsculas)');
/** CPV code: 8 digits, optionally with the check digit (`72212000` or `72212000-4`). */
export const CpvCodeSchema = z.string().regex(/^\d{8}(-\d)?$/, 'Código CPV no válido');
/** IANA timezone name such as `Europe/Madrid` or `Atlantic/Canary`. */
export const TimezoneSchema = z.string().regex(/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)+$|^UTC$/, 'Zona horaria IANA no válida');

const NonEmpty = z.string().min(1);
const StringListSchema = z.array(NonEmpty);

// ─────────────────────────────────────────────────────────────────────────────
// Enums
// ─────────────────────────────────────────────────────────────────────────────

export const FieldStatusSchema = z.enum(FIELD_STATUSES);
export const OriginSchema = z.enum(ORIGINS);
export const DocTypeSchema = z.enum(DOC_TYPES);
export const PlatformSchema = z.enum(PLATFORMS);
export const ReviewFlagSchema = z.enum(REVIEW_FLAGS);
export const CriterionKindSchema = z.enum(CRITERION_KINDS);
export const DocumentStatusSchema = z.enum(DOCUMENT_STATUSES);
export const VerificationLevelSchema = z.enum(VERIFICATION_LEVELS);
export const DifficultyStatusSchema = z.enum(DIFFICULTY_STATUSES);
export const SourceStatusSchema = z.enum(SOURCE_STATUSES);
export const CategorySlugSchema = z.enum(CATEGORY_SLUGS);
export const SubcategorySlugSchema = z.enum(SUBCATEGORY_SLUGS);

export type { DifficultyStatus, FieldStatus, Origin };
export type DocType = z.infer<typeof DocTypeSchema>;
export type Platform = z.infer<typeof PlatformSchema>;
export type ReviewFlag = z.infer<typeof ReviewFlagSchema>;
export type CriterionKind = z.infer<typeof CriterionKindSchema>;
export type DocumentStatus = z.infer<typeof DocumentStatusSchema>;
export type VerificationLevel = z.infer<typeof VerificationLevelSchema>;
export type SourceStatus = z.infer<typeof SourceStatusSchema>;
export type CategorySlug = z.infer<typeof CategorySlugSchema>;
export type SubcategorySlug = z.infer<typeof SubcategorySlugSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Provenance and Sourced<T>
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Where a datum was read. Every provenance must IDENTIFY its source: `doc_id` (which must
 * match the `id` of an entry in `Tender.documents`, checked at Tender level) or `url`, or
 * both (D-004). `page` is 1-based (used for `#page=N` links). `quote` is a short LITERAL
 * excerpt of the source.
 */
export const ProvenanceSchema = z
  .strictObject({
    doc_id: NonEmpty.optional(),
    doc_type: DocTypeSchema.optional(),
    url: HttpUrlSchema.optional(),
    page: z.number().int().positive().optional(),
    section: NonEmpty.optional(),
    quote: NonEmpty.optional(),
  })
  .refine((p) => p.doc_id !== undefined || p.url !== undefined, {
    message: 'Una procedencia debe identificar su fuente con doc_id o url',
  });
export type Provenance = z.infer<typeof ProvenanceSchema>;

/** Generic shape of a sourced datum (matches `z.infer` of `sourcedSchema(x)`). */
export interface Sourced<T> {
  value: T | null;
  status: FieldStatus;
  origin: Origin;
  sources: Provenance[];
  note?: string | undefined;
}

interface SourcedLike {
  value?: unknown;
  status: FieldStatus;
  origin: Origin;
  sources: unknown[];
}

function checkSourcedInvariants(v: SourcedLike, ctx: z.RefinementCtx): void {
  if (v.status === 'verified' && v.value === null) {
    ctx.addIssue({ code: 'custom', path: ['value'], message: 'Un dato "verified" no puede tener value null' });
  }
  if (v.status === 'verified' && v.origin !== 'computed' && v.sources.length === 0) {
    ctx.addIssue({
      code: 'custom',
      path: ['sources'],
      message: `Un dato "verified" de origen "${v.origin}" necesita al menos una fuente`,
    });
  }
  if ((v.status === 'not_specified' || v.status === 'not_available') && v.value !== null) {
    ctx.addIssue({ code: 'custom', path: ['value'], message: `Un dato "${v.status}" debe tener value null` });
  }
}

/** Builds the Zod schema of `Sourced<T>` for a given value schema. */
export function sourcedSchema<T extends z.ZodType>(value: T) {
  return z
    .strictObject({
      value: value.nullable(),
      status: FieldStatusSchema,
      origin: OriginSchema,
      sources: z.array(ProvenanceSchema),
      note: z.string().optional(),
    })
    .superRefine(checkSourcedInvariants);
}

// ── Sourced builders (pure; validation happens when the whole Tender is parsed) ──

export interface SourcedOptions {
  status?: FieldStatus;
  origin?: Origin;
  sources?: Provenance[];
  note?: string;
}

/**
 * Generic builder. Defaults: origin `official`, no sources, and status `not_available`
 * when value is null or `pending_review` otherwise (a value is NEVER verified by default).
 */
export function makeSourced<T>(value: T | null, options: SourcedOptions = {}): Sourced<T> {
  const out: Sourced<T> = {
    value,
    status: options.status ?? (value === null ? 'not_available' : 'pending_review'),
    origin: options.origin ?? 'official',
    sources: options.sources ? [...options.sources] : [],
  };
  if (options.note !== undefined) out.note = options.note;
  return out;
}

/** Default for anything not (yet) obtained: value null, status `not_available`. */
export function notAvailable<T>(note?: string, origin: Origin = 'official'): Sourced<T> {
  return makeSourced<T>(null, { status: 'not_available', origin, ...(note !== undefined ? { note } : {}) });
}

/** The documents were checked and they do not specify this datum. */
export function notSpecified<T>(sources: Provenance[] = [], note?: string): Sourced<T> {
  return makeSourced<T>(null, { status: 'not_specified', sources, ...(note !== undefined ? { note } : {}) });
}

/** Official datum read from a source (at least one source is required by the schema). */
export function verified<T>(value: T, sources: Provenance[], note?: string): Sourced<T> {
  return makeSourced<T>(value, { status: 'verified', sources, ...(note !== undefined ? { note } : {}) });
}

/** Value obtained but not yet confirmed against the documents. */
export function pendingReview<T>(value: T | null, sources: Provenance[] = [], note?: string): Sourced<T> {
  return makeSourced<T>(value, { status: 'pending_review', sources, ...(note !== undefined ? { note } : {}) });
}

/** Sources disagree. Explain the contradiction in `note`. */
export function contradictory<T>(value: T | null, sources: Provenance[], note: string): Sourced<T> {
  return makeSourced<T>(value, { status: 'contradictory', sources, note });
}

/** AI-generated value (summary, classification...). Status defaults to `pending_review`. */
export function aiGenerated<T>(
  value: T | null,
  sources: Provenance[],
  status: FieldStatus = 'pending_review',
  note?: string,
): Sourced<T> {
  return makeSourced<T>(value, { status, origin: 'ai_generated', sources, ...(note !== undefined ? { note } : {}) });
}

/** Deterministic calculation from other data. The caller decides the status. */
export function computed<T>(value: T | null, status: FieldStatus, sources: Provenance[] = [], note?: string): Sourced<T> {
  return makeSourced<T>(value, { status, origin: 'computed', sources, ...(note !== undefined ? { note } : {}) });
}

// ─────────────────────────────────────────────────────────────────────────────
// Basic data (SPEC §8, datos básicos)
// ─────────────────────────────────────────────────────────────────────────────

export const CpvSchema = z.strictObject({
  code: CpvCodeSchema,
  label: NonEmpty.optional(),
});
export type Cpv = z.infer<typeof CpvSchema>;

export const ContractingBodySchema = z.strictObject({
  name: NonEmpty,
  nif: NonEmpty.optional(),
  dir3: NonEmpty.optional(),
  profile_url: HttpUrlSchema.optional(),
});
export type ContractingBody = z.infer<typeof ContractingBodySchema>;

export const CodeLabelSchema = z.strictObject({ code: NonEmpty, label: NonEmpty });
export const OptionalCodeLabelSchema = z.strictObject({ code: NonEmpty.optional(), label: NonEmpty.optional() });

/**
 * How the pliegos name a datum of the official record when they name it differently (e.g. the
 * procedure registered as «Abierto simplificado abreviado» that the PCAP calls «abierto
 * simplificado sumario»). Both are shown, each with its own source; the official one is kept.
 */
export const DOCUMENT_NAMING_FIELDS = ['procedure', 'contract_type'] as const;
export const DocumentNamingSchema = z.strictObject({
  field: z.enum(DOCUMENT_NAMING_FIELDS),
  /** Literal wording of the documents (a short phrase, also present in the quotes). */
  in_documents: NonEmpty,
  sources: z.array(ProvenanceSchema).min(1),
});
export type DocumentNaming = z.infer<typeof DocumentNamingSchema>;

export const LotSchema = z.strictObject({
  id: NonEmpty,
  title: NonEmpty.optional(),
  budget_without_tax: AmountSchema.optional(),
  budget_with_tax: AmountSchema.optional(),
  cpv: z.array(CpvSchema).optional(),
});
export type Lot = z.infer<typeof LotSchema>;

export const BasicSchema = z
  .strictObject({
    /** Internal id: unique and stable across runs (e.g. derived from platform + folder id + body). */
    id: NonEmpty,
    /** Official file number (ContractFolderID / número de expediente). */
    expediente: NonEmpty,
    title_full: NonEmpty,
    title_short: NonEmpty,
    contracting_body: ContractingBodySchema,
    administration_type: NonEmpty.optional(),
    autonomous_community: NonEmpty.optional(),
    province: NonEmpty.optional(),
    location: z.strictObject({
      city: NonEmpty.optional(),
      postal_code: NonEmpty.optional(),
      nuts: NonEmpty.optional(),
    }),
    /** Date of the INITIAL tender notice (never the ATOM <updated>), Europe/Madrid calendar date. */
    publication_date_initial: IsoDateSchema,
    publication_datetime_initial: IsoDateTimeSchema.optional(),
    status: CodeLabelSchema,
    procedure: OptionalCodeLabelSchema,
    contract_type: OptionalCodeLabelSchema,
    /** Differences between the official record and the wording of the pliegos (from the analysis). */
    document_naming: z.array(DocumentNamingSchema).optional(),
    cpv: z.array(CpvSchema),
    categories: z.array(CategorySlugSchema),
    subcategories: z.array(SubcategorySlugSchema),
    official_url: HttpUrlSchema,
    platform: PlatformSchema,
    /** Identifier/URL of the feed or file the record came from. */
    source_feed: NonEmpty,
    lots: z.array(LotSchema),
  })
  .superRefine((b, ctx) => {
    reportDuplicates(
      b.lots.map((l) => l.id),
      ['lots'],
      'id de lote duplicado',
      ctx,
    );
    reportDuplicates(b.categories, ['categories'], 'categoría duplicada', ctx);
    reportDuplicates(b.subcategories, ['subcategories'], 'subcategoría duplicada', ctx);
  });
export type Basic = z.infer<typeof BasicSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Block 1 · What they ask for
// ─────────────────────────────────────────────────────────────────────────────

export const WhatSchema = z.strictObject({
  /** 3-4 line summary based on the documents (normally origin `ai_generated`). */
  summary: sourcedSchema(NonEmpty),
  main_tasks: sourcedSchema(StringListSchema),
  functionalities: sourcedSchema(StringListSchema),
  mandatory_technologies: sourcedSchema(StringListSchema),
  deliverables: sourcedSchema(StringListSchema),
  integrations: sourcedSchema(StringListSchema),
  maintenance: sourcedSchema(StringListSchema),
  training: sourcedSchema(StringListSchema),
  accessibility: sourcedSchema(StringListSchema),
  security: sourcedSchema(StringListSchema),
  staffing: sourcedSchema(StringListSchema),
});
export type What = z.infer<typeof WhatSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Block 2 · How much they pay (never mix base budget, estimated value and award amount)
// ─────────────────────────────────────────────────────────────────────────────

export const DurationSchema = z.strictObject({ text: NonEmpty, months: z.number().positive().optional() });
export const ExecutionPeriodSchema = z.strictObject({
  text: NonEmpty,
  start_date: IsoDateSchema.optional(),
  end_date: IsoDateSchema.optional(),
});
export const ExtensionsSchema = z.strictObject({
  text: NonEmpty,
  allowed: z.boolean(),
  months: z.number().nonnegative().optional(),
});
export const PartialPaymentsSchema = z.strictObject({ text: NonEmpty, allowed: z.boolean().optional() });
export const GuaranteesSchema = z.strictObject({
  text: NonEmpty,
  provisional: NonEmpty.optional(),
  definitive: NonEmpty.optional(),
  complementary: NonEmpty.optional(),
});

export const MoneySchema = z.strictObject({
  /** Base budget (presupuesto base de licitación) WITHOUT VAT. The selection filter uses this. */
  budget_without_tax: sourcedSchema(AmountSchema),
  vat_amount: sourcedSchema(AmountSchema),
  /** Percentage (21 = 21 %). IGIC/IPSI territories: explain in `note`. */
  vat_rate: sourcedSchema(z.number().min(0).max(100)),
  budget_with_tax: sourcedSchema(AmountSchema),
  /** Valor estimado del contrato (includes extensions/modifications; not the base budget). */
  estimated_value: sourcedSchema(AmountSchema),
  duration: sourcedSchema(DurationSchema),
  execution_period: sourcedSchema(ExecutionPeriodSchema),
  extensions: sourcedSchema(ExtensionsSchema),
  payment_method: sourcedSchema(NonEmpty),
  partial_payments: sourcedSchema(PartialPaymentsSchema),
  billing_milestones: sourcedSchema(StringListSchema),
  guarantees: sourcedSchema(GuaranteesSchema),
});
export type Money = z.infer<typeof MoneySchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Block 3 · Award criteria
// ─────────────────────────────────────────────────────────────────────────────

export const MinThresholdSchema = z.strictObject({
  points: z.number().nonnegative().nullable(),
  /** Literal text of the threshold as written in the documents. */
  text: NonEmpty,
});

export interface Criterion {
  name: string;
  /** null when the documents do not state the points (never guessed). */
  max_points: number | null;
  kind: CriterionKind;
  how_calculated: string;
  min_threshold?: z.infer<typeof MinThresholdSchema> | undefined;
  subcriteria: Criterion[];
  sources: Provenance[];
}

export const CriterionSchema: z.ZodType<Criterion> = z.strictObject({
  name: NonEmpty,
  max_points: z.number().nonnegative().nullable(),
  kind: CriterionKindSchema,
  how_calculated: z.string(),
  min_threshold: MinThresholdSchema.optional(),
  get subcriteria() {
    return z.array(CriterionSchema);
  },
  sources: z.array(ProvenanceSchema),
});

export const PointsCheckSchema = z.strictObject({
  computed_sum: z.number().nonnegative(),
  declared_total: z.number().nonnegative().nullable(),
  /** null when it cannot be decided (no declared total, or some top-level criterion without points). */
  matches: z.boolean().nullable(),
});
export type PointsCheck = z.infer<typeof PointsCheckSchema>;

export const PriceFormulaSchema = z.strictObject({
  /** LITERAL formula as written in the documents, never simplified. */
  formula_original: NonEmpty,
  formula_normalized: NonEmpty.optional(),
  variables: z.array(z.strictObject({ symbol: NonEmpty, meaning: NonEmpty })),
  rounding: NonEmpty.optional(),
});
export type PriceFormula = z.infer<typeof PriceFormulaSchema>;

export const AbnormalLowSchema = z.strictObject({
  /** What the documents say, literally. */
  pliego_text: NonEmpty,
  /** Exact legal reference cited by the documents, e.g. "art. 149 LCSP" or "art. 85 RGLCAP". */
  legal_reference: NonEmpty.optional(),
  /** Additional normative explanation: ALWAYS AI-generated and shown apart from the documents' text. */
  normative_explanation: z.strictObject({ text: NonEmpty, origin: z.literal('ai_generated') }).optional(),
  /** Procedure applicable to abnormally low offers. */
  procedure: NonEmpty.optional(),
});
export type AbnormalLow = z.infer<typeof AbnormalLowSchema>;

/** Tolerance used when comparing point sums (points can have decimals). */
export const POINTS_TOLERANCE = 1e-6;

/**
 * Deterministic points check: sum of the TOP-LEVEL criteria (subcriteria are part of their
 * parent). `matches` is null when there is no declared total or when some top-level
 * criterion has no stated points (the sum would be incomplete).
 */
export function computePointsCheck(
  items: ReadonlyArray<Pick<Criterion, 'max_points'>>,
  declaredTotal: number | null,
): PointsCheck {
  let sum = 0;
  let complete = true;
  for (const item of items) {
    if (item.max_points === null) complete = false;
    else sum += item.max_points;
  }
  const computedSum = Math.round(sum * 1e6) / 1e6;
  const matches =
    declaredTotal === null || !complete ? null : Math.abs(computedSum - declaredTotal) <= POINTS_TOLERANCE;
  return { computed_sum: computedSum, declared_total: declaredTotal, matches };
}

export const CriteriaSchema = z
  .strictObject({
    /** Total points stated by the documents (not necessarily 100). */
    declared_total: sourcedSchema(z.number().positive()),
    items: z.array(CriterionSchema),
    points_check: PointsCheckSchema,
    price_formula: sourcedSchema(PriceFormulaSchema),
    abnormal_low: sourcedSchema(AbnormalLowSchema),
  })
  .superRefine((c, ctx) => {
    const expected = computePointsCheck(c.items, c.declared_total.value);
    const got = c.points_check;
    if (
      Math.abs(got.computed_sum - expected.computed_sum) > POINTS_TOLERANCE ||
      got.declared_total !== expected.declared_total ||
      got.matches !== expected.matches
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['points_check'],
        message: `points_check incoherente: se esperaba ${JSON.stringify(expected)} (usa computePointsCheck)`,
      });
    }
  });
export type Criteria = z.infer<typeof CriteriaSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Block 4 · Deadline
// ─────────────────────────────────────────────────────────────────────────────

export const RectificationSchema = z.strictObject({
  date: IsoDateSchema,
  description: NonEmpty,
  sources: z.array(ProvenanceSchema),
});
export type Rectification = z.infer<typeof RectificationSchema>;

export const DeadlineSchema = z.strictObject({
  /** Exact submission deadline as an ISO date-time WITH offset (latest rectification applied). */
  deadline_iso: sourcedSchema(IsoDateTimeSchema),
  /** Local calendar date of the deadline (YYYY-MM-DD) as stated by the documents. */
  date: sourcedSchema(IsoDateSchema),
  /** Local time of the deadline (HH:MM[:SS]) as stated by the documents. */
  time: sourcedSchema(TimeSchema),
  /** IANA zone of date/time (Europe/Madrid, or Atlantic/Canary when the documents say so). */
  timezone: sourcedSchema(TimezoneSchema),
  submission_platform: sourcedSchema(NonEmpty),
  submission_url: sourcedSchema(HttpUrlSchema),
  submission_procedure: sourcedSchema(NonEmpty),
  required_documentation: sourcedSchema(StringListSchema),
  rectifications: z.array(RectificationSchema),
});
export type Deadline = z.infer<typeof DeadlineSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Additional block · Solvency and requirements
// ─────────────────────────────────────────────────────────────────────────────

export const SolvencyValueSchema = z.union([NonEmpty, StringListSchema]);
export type SolvencyValue = z.infer<typeof SolvencyValueSchema>;

/** Normalizes a `string | string[] | null` solvency value to a list (for rendering). */
export function toStringList(value: SolvencyValue | null): string[] {
  if (value === null) return [];
  return typeof value === 'string' ? [value] : [...value];
}

export const ExclusionRiskSchema = z.strictObject({
  requirement: NonEmpty,
  why: NonEmpty,
  sources: z.array(ProvenanceSchema),
});
export type ExclusionRisk = z.infer<typeof ExclusionRiskSchema>;

/**
 * D-032 · Whether the requirements of the pliegos can be met by one self-employed person
 * (the user bids alone). Always an AI assessment of the documents, never of the user:
 * - viable: nothing in the documents read needs a company or a team (no obstacles);
 * - difficult: at least one obstacle, each with its literal source (team of several people,
 *   minimum turnover, ISO/ENS certification, business classification, company experience…);
 * - unknown: the documents do not allow an assessment.
 * Optional: analyses written before D-032 do not have it (the web shows "sin valorar").
 */
export const SoloBidderSchema = z
  .strictObject({
    level: z.enum(SOLO_BIDDER_LEVELS),
    origin: z.literal('ai_generated'),
    /** One or two sentences in Spanish. */
    summary: NonEmpty,
    obstacles: z.array(ExclusionRiskSchema),
  })
  .superRefine((s, ctx) => {
    if (s.level === 'difficult' && s.obstacles.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['obstacles'], message: '"difficult" exige al menos un obstáculo con su fuente' });
    }
    if (s.level !== 'difficult' && s.obstacles.length > 0) {
      ctx.addIssue({ code: 'custom', path: ['obstacles'], message: `"${s.level}" no lleva obstáculos: si hay alguno, el nivel es "difficult"` });
    }
    s.obstacles.forEach((o, i) => {
      if (o.sources.length === 0) ctx.addIssue({ code: 'custom', path: ['obstacles', i, 'sources'], message: 'cada obstáculo necesita al menos una fuente del pliego' });
    });
  });
export type SoloBidder = z.infer<typeof SoloBidderSchema>;

export const SolvencySchema = z.strictObject({
  economic: sourcedSchema(SolvencyValueSchema),
  technical: sourcedSchema(SolvencyValueSchema),
  prior_experience: sourcedSchema(SolvencyValueSchema),
  certifications: sourcedSchema(SolvencyValueSchema),
  min_staff: sourcedSchema(SolvencyValueSchema),
  qualifications: sourcedSchema(SolvencyValueSchema),
  registries: sourcedSchema(SolvencyValueSchema),
  security_ens: sourcedSchema(SolvencyValueSchema),
  guarantees: sourcedSchema(SolvencyValueSchema),
  /** Requirements that may prevent bidding. Listed explicitly, never hidden behind an average. */
  exclusion_risks: z.array(ExclusionRiskSchema),
  /** D-032: can one self-employed person meet them? (AI assessment; absent → not assessed). */
  solo_bidder: SoloBidderSchema.optional(),
});
export type Solvency = z.infer<typeof SolvencySchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Difficulty (SPEC §10) — estimates of the system, never official data
// ─────────────────────────────────────────────────────────────────────────────

export const DIFFICULTY_FACTOR_KEYS = [
  'technical_complexity',
  'solvency_admin',
  'integrations',
  'workload',
  'timeline',
  'bid_preparation',
] as const;
export type DifficultyFactorKey = (typeof DIFFICULTY_FACTOR_KEYS)[number];
export const DifficultyFactorKeySchema = z.enum(DIFFICULTY_FACTOR_KEYS);

/** Weights of SPEC §10 (sum = 1). */
export const DIFFICULTY_WEIGHTS: Readonly<Record<DifficultyFactorKey, number>> = Object.freeze({
  technical_complexity: 0.3,
  solvency_admin: 0.2,
  integrations: 0.15,
  workload: 0.15,
  timeline: 0.1,
  bid_preparation: 0.1,
});

export const DIFFICULTY_FACTOR_LABELS: Readonly<Record<DifficultyFactorKey, string>> = {
  technical_complexity: 'Complejidad técnica',
  solvency_admin: 'Solvencia y requisitos administrativos',
  integrations: 'Integraciones y dependencias externas',
  workload: 'Carga de trabajo y entregables',
  timeline: 'Plazo de ejecución',
  bid_preparation: 'Complejidad de preparación de la oferta',
};

/** Factors without which no global score is given (the two heaviest: 50 % of the weight). */
export const CRITICAL_DIFFICULTY_FACTORS: readonly DifficultyFactorKey[] = ['technical_complexity', 'solvency_admin'];

/** Minimum share of the total weight that must be scored to give a (provisional) global score. */
export const MIN_DIFFICULTY_WEIGHT_COVERAGE = 0.7;

/** Grouping used by `computeDimensionDifficulty` (the first factor of each group is critical). */
export const TECHNICAL_DIFFICULTY_FACTORS: readonly DifficultyFactorKey[] = [
  'technical_complexity',
  'integrations',
  'workload',
  'timeline',
];
export const ADMINISTRATIVE_DIFFICULTY_FACTORS: readonly DifficultyFactorKey[] = ['solvency_admin', 'bid_preparation'];

export const DIFFICULTY_LABELS = ['Muy fácil', 'Fácil', 'Dificultad media', 'Difícil', 'Muy difícil', 'Indeterminada'] as const;
export type DifficultyLabel = (typeof DIFFICULTY_LABELS)[number];
export const UNDETERMINED_DIFFICULTY_LABEL: DifficultyLabel = 'Indeterminada';

/**
 * Label of a 1-10 score: 1-2 Muy fácil, 3-4 Fácil, 5-6 Dificultad media, 7-8 Difícil,
 * 9-10 Muy difícil. Non-integer scores are rounded to the nearest integer (x.5 goes up)
 * before applying the bands. null → "Indeterminada".
 */
export function difficultyLabel(score: number | null): DifficultyLabel {
  if (score === null || !Number.isFinite(score)) return UNDETERMINED_DIFFICULTY_LABEL;
  const n = Math.min(10, Math.max(1, Math.round(score)));
  if (n <= 2) return 'Muy fácil';
  if (n <= 4) return 'Fácil';
  if (n <= 6) return 'Dificultad media';
  if (n <= 8) return 'Difícil';
  return 'Muy difícil';
}

export interface DifficultyFactorInput {
  key: DifficultyFactorKey;
  score: number | null;
}

export interface DifficultyComputation {
  /** Weighted score rounded to one decimal, or null when undetermined. */
  score: number | null;
  label: DifficultyLabel;
  status: DifficultyStatus;
  /** Sum of the weights of the scored factors (0-1). */
  covered_weight: number;
  /** Factors without a score, in canonical order. */
  missing: DifficultyFactorKey[];
}

function round1(x: number): number {
  return Math.round((x + Number.EPSILON) * 10) / 10;
}

function scoredFactors(factors: ReadonlyArray<DifficultyFactorInput>): Map<DifficultyFactorKey, number> {
  const scores = new Map<DifficultyFactorKey, number>();
  const seen = new Set<DifficultyFactorKey>();
  for (const f of factors) {
    if (seen.has(f.key)) throw new Error(`Factor de dificultad duplicado: ${f.key}`);
    seen.add(f.key);
    if (f.score === null) continue;
    if (!Number.isFinite(f.score) || f.score < 1 || f.score > 10) {
      throw new RangeError(`Puntuación fuera de rango (1-10) en ${f.key}: ${f.score}`);
    }
    scores.set(f.key, f.score);
  }
  return scores;
}

/**
 * Weighted global difficulty (pure function). RULE:
 * 1. A factor counts only if it has a score in [1, 10]; duplicated keys throw an Error.
 * 2. If a CRITICAL factor (technical_complexity, solvency_admin) is missing → score null,
 *    status `undetermined`, label "Indeterminada".
 * 3. If the scored factors cover less than MIN_DIFFICULTY_WEIGHT_COVERAGE (70 %) of the
 *    total weight → `undetermined` as well.
 * 4. Otherwise score = Σ(weightᵢ·scoreᵢ) / Σ(weightᵢ) over the scored factors (weights are
 *    renormalised, so missing non-critical factors are not counted as 0), rounded to one
 *    decimal. Status `final` if all six factors are scored, `provisional` otherwise.
 * The weights used are always DIFFICULTY_WEIGHTS (the `weight` stored in a factor is checked
 * against them by the schema, never trusted).
 */
export function computeGlobalDifficulty(factors: ReadonlyArray<DifficultyFactorInput>): DifficultyComputation {
  const scores = scoredFactors(factors);
  const missing = DIFFICULTY_FACTOR_KEYS.filter((k) => !scores.has(k));
  let covered = 0;
  let weighted = 0;
  for (const [key, score] of scores) {
    covered += DIFFICULTY_WEIGHTS[key];
    weighted += DIFFICULTY_WEIGHTS[key] * score;
  }
  covered = Math.round(covered * 1e9) / 1e9;
  const criticalMissing = CRITICAL_DIFFICULTY_FACTORS.some((k) => !scores.has(k));
  if (criticalMissing || covered < MIN_DIFFICULTY_WEIGHT_COVERAGE - 1e-9) {
    return { score: null, label: UNDETERMINED_DIFFICULTY_LABEL, status: 'undetermined', covered_weight: covered, missing };
  }
  const score = round1(weighted / covered);
  return {
    score,
    label: difficultyLabel(score),
    status: missing.length === 0 ? 'final' : 'provisional',
    covered_weight: covered,
    missing,
  };
}

/**
 * Optional helper for the technical / administrative sub-scores: weighted mean (same weights,
 * renormalised) over the factors of the dimension. null if the dimension's critical factor
 * (technical_complexity / solvency_admin) is missing. Not enforced by the schema: the analyzer
 * may assess these dimensions directly, but must justify them.
 */
export function computeDimensionDifficulty(
  factors: ReadonlyArray<DifficultyFactorInput>,
  dimension: 'technical' | 'administrative',
): { score: number | null; label: DifficultyLabel } {
  const scores = scoredFactors(factors);
  const keys = dimension === 'technical' ? TECHNICAL_DIFFICULTY_FACTORS : ADMINISTRATIVE_DIFFICULTY_FACTORS;
  const critical = keys[0];
  if (critical === undefined || !scores.has(critical)) return { score: null, label: UNDETERMINED_DIFFICULTY_LABEL };
  let covered = 0;
  let weighted = 0;
  for (const key of keys) {
    const s = scores.get(key);
    if (s === undefined) continue;
    covered += DIFFICULTY_WEIGHTS[key];
    weighted += DIFFICULTY_WEIGHTS[key] * s;
  }
  const score = round1(weighted / covered);
  return { score, label: difficultyLabel(score) };
}

export const DifficultyScoreSchema = z
  .strictObject({
    score: z.number().min(1).max(10).nullable(),
    label: z.enum(DIFFICULTY_LABELS),
  })
  .superRefine((d, ctx) => {
    const expected = difficultyLabel(d.score);
    if (d.label !== expected) {
      ctx.addIssue({ code: 'custom', path: ['label'], message: `Etiqueta "${d.label}" incoherente con la puntuación ${d.score}: debe ser "${expected}"` });
    }
  });
export type DifficultyScore = z.infer<typeof DifficultyScoreSchema>;

export const DifficultyFactorSchema = z
  .strictObject({
    key: DifficultyFactorKeySchema,
    weight: z.number(),
    score: z.number().int().min(1).max(10).nullable(),
    justification: z.string(),
    references: z.array(ProvenanceSchema),
  })
  .superRefine((f, ctx) => {
    if (Math.abs(f.weight - DIFFICULTY_WEIGHTS[f.key]) > 1e-9) {
      ctx.addIssue({ code: 'custom', path: ['weight'], message: `El peso de ${f.key} debe ser ${DIFFICULTY_WEIGHTS[f.key]}` });
    }
    if (f.score !== null && f.justification.trim() === '') {
      ctx.addIssue({ code: 'custom', path: ['justification'], message: 'Un factor puntuado necesita justificación' });
    }
    if (f.score !== null && f.references.length === 0) {
      ctx.addIssue({ code: 'custom', path: ['references'], message: 'Un factor puntuado necesita al menos una referencia' });
    }
  });
export type DifficultyFactor = z.infer<typeof DifficultyFactorSchema>;

export const DifficultySchema = z
  .strictObject({
    status: DifficultyStatusSchema,
    technical: DifficultyScoreSchema,
    administrative: DifficultyScoreSchema,
    global: DifficultyScoreSchema,
    factors: z.array(DifficultyFactorSchema),
    origin: z.literal('ai_generated'),
    disclaimer: NonEmpty,
  })
  .superRefine((d, ctx) => {
    const keys = d.factors.map((f) => f.key);
    if (new Set(keys).size !== keys.length) {
      ctx.addIssue({ code: 'custom', path: ['factors'], message: 'Factores de dificultad duplicados' });
      return;
    }
    let expected: DifficultyComputation;
    try {
      expected = computeGlobalDifficulty(d.factors);
    } catch (err) {
      ctx.addIssue({ code: 'custom', path: ['factors'], message: (err as Error).message });
      return;
    }
    const got = d.global.score;
    const same = got === null ? expected.score === null : expected.score !== null && Math.abs(got - expected.score) <= 0.05;
    if (!same) {
      ctx.addIssue({
        code: 'custom',
        path: ['global', 'score'],
        message: `La dificultad global debe ser ${expected.score} (computeGlobalDifficulty), no ${got}`,
      });
    }
    if (d.status === 'undetermined' && got !== null) {
      ctx.addIssue({ code: 'custom', path: ['status'], message: 'status "undetermined" exige global.score null' });
    }
    if (d.status !== 'undetermined' && got === null) {
      ctx.addIssue({ code: 'custom', path: ['status'], message: `status "${d.status}" exige una puntuación global` });
    }
    if (d.status === 'final' && expected.status !== 'final') {
      ctx.addIssue({ code: 'custom', path: ['status'], message: 'status "final" exige los seis factores puntuados' });
    }
  });
export type Difficulty = z.infer<typeof DifficultySchema>;

export const DEFAULT_DIFFICULTY_DISCLAIMER =
  'Estimación propia del sistema a partir de los pliegos; no es un dato oficial de la licitación.';

// ─────────────────────────────────────────────────────────────────────────────
// Documents, verification, tender
// ─────────────────────────────────────────────────────────────────────────────

/**
 * A problem with a document of the official record, explained for people: what happened, why
 * (the diagnosis made by the pipeline with real requests) and what was done to solve it. Shown
 * in the record so that nobody has to guess why a document is missing or odd.
 */
export const DocumentProblemSchema = z.strictObject({
  kind: z.enum(DOCUMENT_PROBLEM_KINDS),
  /** Has it been solved (e.g. downloaded from the other official domain)? */
  resolved: z.boolean(),
  what: NonEmpty,
  why: NonEmpty,
  /** What was tried, in order (each item is a fact recorded by the pipeline). */
  attempts: z.array(NonEmpty),
  checked_at: IsoDateTimeSchema.optional(),
});
export type DocumentProblem = z.infer<typeof DocumentProblemSchema>;

export const TenderDocumentSchema = z
  .strictObject({
    id: NonEmpty,
    type: DocTypeSchema,
    title: NonEmpty,
    url_official: HttpUrlSchema,
    /** Explained problem with this document, if any (see DocumentProblemSchema). */
    problem: DocumentProblemSchema.optional(),
    /** Path relative to the repository root (e.g. data/documents/<id>/<file>.pdf). */
    local_path: NonEmpty.optional(),
    sha256: Sha256Schema.optional(),
    pages: z.number().int().positive().optional(),
    has_text: z.boolean().optional(),
    ocr: z.boolean().optional(),
    status: DocumentStatusSchema,
    analyzed: z.boolean(),
    /** Reason when unavailable/error, or any other remark. */
    note: z.string().optional(),
  })
  .superRefine((d, ctx) => {
    if (d.status === 'downloaded' && (d.local_path === undefined || d.sha256 === undefined)) {
      ctx.addIssue({ code: 'custom', path: ['status'], message: 'Un documento "downloaded" necesita local_path y sha256' });
    }
    if (d.analyzed && d.status !== 'downloaded') {
      ctx.addIssue({ code: 'custom', path: ['analyzed'], message: 'Solo se puede analizar un documento descargado' });
    }
  });
export type TenderDocument = z.infer<typeof TenderDocumentSchema>;

export const VerificationCheckSchema = z.strictObject({ name: NonEmpty, passed: z.boolean(), detail: z.string() });

export const VerificationSchema = z
  .strictObject({
    level: VerificationLevelSchema,
    checks: z.array(VerificationCheckSchema),
    audited_at: IsoDateTimeSchema.optional(),
    auditor: NonEmpty.optional(),
  })
  .superRefine((v, ctx) => {
    if (v.level === 'fully_verified' && (v.checks.length === 0 || v.checks.some((c) => !c.passed))) {
      ctx.addIssue({ code: 'custom', path: ['level'], message: '"fully_verified" exige comprobaciones y que todas pasen' });
    }
  });
export type Verification = z.infer<typeof VerificationSchema>;

function reportDuplicates(values: readonly string[], path: (string | number)[], what: string, ctx: z.RefinementCtx): void {
  const seen = new Set<string>();
  for (const v of values) {
    if (seen.has(v)) ctx.addIssue({ code: 'custom', path, message: `${what}: ${v}` });
    seen.add(v);
  }
}

/** Collects every Provenance found under `sources` / `references` keys, with its path. */
export function collectProvenance(node: unknown, path: (string | number)[] = []): { path: (string | number)[]; p: Provenance }[] {
  const out: { path: (string | number)[]; p: Provenance }[] = [];
  const visit = (n: unknown, at: (string | number)[]): void => {
    if (Array.isArray(n)) {
      n.forEach((item, i) => visit(item, [...at, i]));
      return;
    }
    if (n === null || typeof n !== 'object') return;
    for (const [key, val] of Object.entries(n)) {
      if ((key === 'sources' || key === 'references') && Array.isArray(val)) {
        val.forEach((p, i) => {
          if (p !== null && typeof p === 'object') out.push({ path: [...at, key, i], p: p as Provenance });
        });
      } else {
        visit(val, [...at, key]);
      }
    }
  };
  visit(node, path);
  return out;
}

export const TenderSchema = z
  .strictObject({
    basic: BasicSchema,
    what: WhatSchema,
    money: MoneySchema,
    criteria: CriteriaSchema,
    deadline: DeadlineSchema,
    solvency: SolvencySchema,
    difficulty: DifficultySchema,
    documents: z.array(TenderDocumentSchema),
    verification: VerificationSchema,
    review_flags: z.array(ReviewFlagSchema),
  })
  .superRefine((t, ctx) => {
    reportDuplicates(t.review_flags, ['review_flags'], 'flag de revisión duplicado', ctx);
    const docIds = t.documents.map((d) => d.id);
    reportDuplicates(docIds, ['documents'], 'id de documento duplicado', ctx);
    const known = new Set(docIds);
    for (const { path, p } of collectProvenance(t)) {
      if (p.doc_id !== undefined && !known.has(p.doc_id)) {
        ctx.addIssue({ code: 'custom', path: [...path, 'doc_id'], message: `doc_id "${p.doc_id}" no existe en documents` });
      }
    }
  });
export type Tender = z.infer<typeof TenderSchema>;

// ── Skeleton builders: every Sourced starts as not_available (never invented) ──

export function emptyWhat(): What {
  return {
    summary: notAvailable(undefined, 'ai_generated'),
    main_tasks: notAvailable(),
    functionalities: notAvailable(),
    mandatory_technologies: notAvailable(),
    deliverables: notAvailable(),
    integrations: notAvailable(),
    maintenance: notAvailable(),
    training: notAvailable(),
    accessibility: notAvailable(),
    security: notAvailable(),
    staffing: notAvailable(),
  };
}

export function emptyMoney(): Money {
  return {
    budget_without_tax: notAvailable(),
    vat_amount: notAvailable(),
    vat_rate: notAvailable(),
    budget_with_tax: notAvailable(),
    estimated_value: notAvailable(),
    duration: notAvailable(),
    execution_period: notAvailable(),
    extensions: notAvailable(),
    payment_method: notAvailable(),
    partial_payments: notAvailable(),
    billing_milestones: notAvailable(),
    guarantees: notAvailable(),
  };
}

export function emptyCriteria(): Criteria {
  return {
    declared_total: notAvailable(),
    items: [],
    points_check: computePointsCheck([], null),
    price_formula: notAvailable(),
    abnormal_low: notAvailable(),
  };
}

export function emptyDeadline(): Deadline {
  return {
    deadline_iso: notAvailable(),
    date: notAvailable(),
    time: notAvailable(),
    timezone: notAvailable(),
    submission_platform: notAvailable(),
    submission_url: notAvailable(),
    submission_procedure: notAvailable(),
    required_documentation: notAvailable(),
    rectifications: [],
  };
}

export function emptySolvency(): Solvency {
  return {
    economic: notAvailable(),
    technical: notAvailable(),
    prior_experience: notAvailable(),
    certifications: notAvailable(),
    min_staff: notAvailable(),
    qualifications: notAvailable(),
    registries: notAvailable(),
    security_ens: notAvailable(),
    guarantees: notAvailable(),
    exclusion_risks: [],
  };
}

export function undeterminedDifficulty(disclaimer: string = DEFAULT_DIFFICULTY_DISCLAIMER): Difficulty {
  const undetermined = { score: null, label: UNDETERMINED_DIFFICULTY_LABEL };
  return {
    status: 'undetermined',
    technical: { ...undetermined },
    administrative: { ...undetermined },
    global: { ...undetermined },
    factors: DIFFICULTY_FACTOR_KEYS.map((key) => ({
      key,
      weight: DIFFICULTY_WEIGHTS[key],
      score: null,
      justification: '',
      references: [],
    })),
    origin: 'ai_generated',
    disclaimer,
  };
}

export function unverifiedRecord(): Verification {
  return { level: 'unverified', checks: [] };
}

/** Tender with the given basic data and every other block not_available / undetermined. */
export function createTenderSkeleton(basic: Basic): Tender {
  return {
    basic,
    what: emptyWhat(),
    money: emptyMoney(),
    criteria: emptyCriteria(),
    deadline: emptyDeadline(),
    solvency: emptySolvency(),
    difficulty: undeterminedDifficulty(),
    documents: [],
    verification: unverifiedRecord(),
    review_flags: [],
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// Dataset (data/processed/tenders.json, read by the web)
// ─────────────────────────────────────────────────────────────────────────────

export const AuditSourceSchema = z
  .strictObject({
    name: NonEmpty,
    url: HttpUrlSchema,
    consulted_at: IsoDateTimeSchema,
    records_processed: z.number().int().nonnegative(),
    status: SourceStatusSchema,
    error: NonEmpty.optional(),
  })
  .superRefine((s, ctx) => {
    if ((s.status === 'failed' || s.status === 'partial') && s.error === undefined) {
      ctx.addIssue({ code: 'custom', path: ['error'], message: `Una fuente "${s.status}" debe explicar el error` });
    }
  });
export type AuditSource = z.infer<typeof AuditSourceSchema>;

const Count = z.number().int().nonnegative();

export const AuditSchema = z.strictObject({
  sources: z.array(AuditSourceSchema),
  unique_records: Count,
  duplicates_removed: Count,
  discarded_count: Count,
  discard_reasons: z.array(z.strictObject({ reason: NonEmpty, count: Count })),
  selected_count: Count,
  documents_downloaded: Count,
  documents_analyzed: Count,
  documents_unavailable: Count,
  extraction_errors: z.array(z.strictObject({ stage: NonEmpty, id: NonEmpty.optional(), message: NonEmpty })),
  pending_review_count: Count,
  coverage_limitations: z.array(NonEmpty),
});
export type Audit = z.infer<typeof AuditSchema>;

export const MetaSchema = z.strictObject({
  schema_version: NonEmpty,
  generated_at: IsoDateTimeSchema,
  /** Target publication date (YYYY-MM-DD, Europe/Madrid). In an accumulated dataset, the latest one. */
  analysis_date: IsoDateSchema,
  /**
   * Accumulated dataset only (daily update, scraper/daily/core.ts › mergeDatasets): every
   * publication date it covers, ascending, the last one being `analysis_date`. Absent in a
   * single-date dataset.
   */
  analysis_dates: z.array(IsoDateSchema).min(2).optional(),
  /** Budget limit: selected tenders have budget_without_tax STRICTLY below it. */
  max_budget: z.number().positive(),
  budget_basis: z.literal('sin_iva'),
  timezone: z.literal('Europe/Madrid'),
});
export type Meta = z.infer<typeof MetaSchema>;

/** Publication dates covered by a dataset, ascending (one, unless it is accumulated). */
export function datasetDates(meta: Pick<Meta, 'analysis_date' | 'analysis_dates'>): string[] {
  return meta.analysis_dates !== undefined ? [...meta.analysis_dates] : [meta.analysis_date];
}

// ─────────────────────────────────────────────────────────────────────────────
// Excluded tenders («Excluidas»): passed the broad filter (TIC CPV or keyword) but their real
// object is not web development, software or AI. Each one says why, at which step, and the
// literal evidence. The automatic discards of the broad filter stay in the discarded log.
// ─────────────────────────────────────────────────────────────────────────────

export const ExclusionReasonSchema = z.enum(EXCLUSION_REASONS);
export const ExclusionStageSchema = z.enum(EXCLUSION_STAGES);
export const ExclusionEvidenceKindSchema = z.enum(EXCLUSION_EVIDENCE_KINDS);
export type ExclusionReason = z.infer<typeof ExclusionReasonSchema>;
export type ExclusionStage = z.infer<typeof ExclusionStageSchema>;

export const ExclusionEvidenceSchema = z.strictObject({
  kind: ExclusionEvidenceKindSchema,
  /** What was read: «Registro oficial · título», the title of a document… */
  document: NonEmpty,
  /** Where it is published: the official page of the file or the link of the document. */
  url: HttpUrlSchema,
  page: z.number().int().positive().optional(),
  section: NonEmpty.optional(),
  /** Short LITERAL excerpt. */
  quote: NonEmpty,
  /** How the quote was checked (by the pipeline, or by the reviewer with the hash of the copy read). */
  check: NonEmpty,
});
export type ExclusionEvidence = z.infer<typeof ExclusionEvidenceSchema>;

export const ExcludedTenderSchema = z
  .strictObject({
    id: NonEmpty,
    expediente: NonEmpty,
    title: NonEmpty,
    contracting_body: NonEmpty,
    official_url: HttpUrlSchema,
    /** Publication date whose analysis excluded it. */
    analysis_date: IsoDateSchema,
    publication_date_initial: IsoDateSchema.nullable(),
    /** As published in the official record (informative: an exclusion is never about the amount). */
    budget_without_tax: AmountSchema.nullable(),
    estimated_value: AmountSchema.nullable(),
    reason: ExclusionReasonSchema,
    reason_label: NonEmpty,
    stage: ExclusionStageSchema,
    /** Why, in Spanish. An AI assessment unless a reviewer wrote it (`explanation_origin`). */
    explanation: NonEmpty,
    explanation_origin: z.enum(['ai_generated', 'reviewer']),
    evidence: z.array(ExclusionEvidenceSchema),
    /** Only for `review_decision`: who decided it and the report with the verification. */
    decision: z.strictObject({ decided_by: NonEmpty, decided_at: IsoDateTimeSchema, report: NonEmpty }).optional(),
  })
  .superRefine((e, ctx) => {
    if (e.reason_label !== EXCLUSION_REASON_LABELS[e.reason]) {
      ctx.addIssue({ code: 'custom', path: ['reason_label'], message: `reason_label debe ser «${EXCLUSION_REASON_LABELS[e.reason]}»` });
    }
    if ((e.stage === 'review_decision') !== (e.decision !== undefined)) {
      ctx.addIssue({ code: 'custom', path: ['decision'], message: 'decision se usa si y solo si stage es "review_decision"' });
    }
    if (e.stage === 'review_decision' && (e.evidence.length === 0 || e.explanation_origin !== 'reviewer')) {
      ctx.addIssue({ code: 'custom', path: ['evidence'], message: 'Una exclusión por revisión manual necesita pruebas y la explicación del revisor' });
    }
  });
export type ExcludedTender = z.infer<typeof ExcludedTenderSchema>;

/**
 * Why a tender can NOT be in the main list (`tenders`) for a given date and budget limit;
 * empty array → selectable. Single rule shared by the dataset validator and the pipeline
 * (D-004): initial publication on the analysed date and a budget without VAT that is
 * VERIFIED, non-null and strictly below the limit. `contradictory`, `pending_review` and
 * the other statuses go to `review` (origin is not required to be `official`: a verified
 * computed amount is acceptable). `analysisDate` may be the list of dates of an accumulated
 * dataset: the initial publication must be one of them.
 */
export function selectionIssues(
  t: Pick<Tender, 'basic' | 'money'>,
  analysisDate: string | readonly string[],
  maxBudget: number,
): { path: (string | number)[]; message: string }[] {
  const issues: { path: (string | number)[]; message: string }[] = [];
  const dates: readonly string[] = typeof analysisDate === 'string' ? [analysisDate] : analysisDate;
  if (!dates.includes(t.basic.publication_date_initial)) {
    issues.push({
      path: ['basic', 'publication_date_initial'],
      message: `Publicación inicial ${t.basic.publication_date_initial} ≠ fecha analizada ${dates.join(', ')}`,
    });
  }
  const budget = t.money.budget_without_tax;
  if (budget.value === null || budget.value > maxBudget) {
    issues.push({
      path: ['money', 'budget_without_tax', 'value'],
      message: `Presupuesto sin IVA ${budget.value} no es ≤ ${maxBudget}: debe ir a review`,
    });
  }
  if (budget.status !== 'verified') {
    issues.push({
      path: ['money', 'budget_without_tax', 'status'],
      message: `Presupuesto sin IVA en estado "${budget.status}": solo un importe "verified" entra en tenders; debe ir a review`,
    });
  }
  return issues;
}

/** True when the tender satisfies the main-list rule of `selectionIssues`. */
export function isSelectable(t: Pick<Tender, 'basic' | 'money'>, analysisDate: string | readonly string[], maxBudget: number): boolean {
  return selectionIssues(t, analysisDate, maxBudget).length === 0;
}

/**
 * Dataset invariants (besides each Tender's own):
 * - tender ids unique across `tenders` and `review`;
 * - audit.selected_count === tenders.length and audit.pending_review_count === review.length;
 * - every selected tender passes `selectionIssues` (initial publication on meta.analysis_date,
 *   or on one of meta.analysis_dates, and a VERIFIED budget_without_tax strictly below
 *   meta.max_budget); anything else belongs to `review`;
 * - meta.analysis_dates, when present, is strictly ascending and ends with meta.analysis_date.
 */
export const DatasetSchema = z
  .strictObject({
    meta: MetaSchema,
    audit: AuditSchema,
    tenders: z.array(TenderSchema),
    /** Separate section for review (rectifications, minor contracts, lots, ambiguous, unverifiable). */
    review: z.array(TenderSchema),
    /** «Excluidas»: candidates whose real object does not fit, each with its reason and evidence. */
    excluded: z.array(ExcludedTenderSchema),
    /** Repository-relative path of the discarded log (for false-negative review). */
    discarded_log_path: NonEmpty,
  })
  .superRefine((d, ctx) => {
    const seen = new Set<string>();
    const check = (ids: string[], key: 'tenders' | 'review' | 'excluded', idPath: string[]): void => {
      ids.forEach((id, i) => {
        if (seen.has(id)) ctx.addIssue({ code: 'custom', path: [key, i, ...idPath], message: `id duplicado en el dataset: ${id}` });
        seen.add(id);
      });
    };
    check(d.tenders.map((t) => t.basic.id), 'tenders', ['basic', 'id']);
    check(d.review.map((t) => t.basic.id), 'review', ['basic', 'id']);
    check(d.excluded.map((e) => e.id), 'excluded', ['id']);
    if (d.excluded.length > d.audit.discarded_count) {
      ctx.addIssue({
        code: 'custom',
        path: ['audit', 'discarded_count'],
        message: `discarded_count (${d.audit.discarded_count}) no puede ser menor que el número de excluidas (${d.excluded.length})`,
      });
    }
    if (d.audit.selected_count !== d.tenders.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['audit', 'selected_count'],
        message: `selected_count (${d.audit.selected_count}) ≠ número de tenders (${d.tenders.length})`,
      });
    }
    if (d.audit.pending_review_count !== d.review.length) {
      ctx.addIssue({
        code: 'custom',
        path: ['audit', 'pending_review_count'],
        message: `pending_review_count (${d.audit.pending_review_count}) ≠ número de review (${d.review.length})`,
      });
    }
    const dates = d.meta.analysis_dates;
    if (dates !== undefined) {
      const ascending = dates.every((date, i) => i === 0 || date > dates[i - 1]!);
      if (!ascending || dates[dates.length - 1] !== d.meta.analysis_date) {
        ctx.addIssue({
          code: 'custom',
          path: ['meta', 'analysis_dates'],
          message: `analysis_dates debe ir en orden creciente, sin repetir, y terminar en analysis_date (${d.meta.analysis_date})`,
        });
      }
    }
    const covered = datasetDates(d.meta);
    d.tenders.forEach((t, i) => {
      for (const issue of selectionIssues(t, covered, d.meta.max_budget)) {
        ctx.addIssue({ code: 'custom', path: ['tenders', i, ...issue.path], message: issue.message });
      }
    });
  });
export type Dataset = z.infer<typeof DatasetSchema>;

// ─────────────────────────────────────────────────────────────────────────────
// Daily update status (data/processed/daily-status.json, written by scraper/daily/run.ts after
// each local run of `pnpm run daily`; D-030: no scheduled cron, not shown in the web)
// ─────────────────────────────────────────────────────────────────────────────

export const DAILY_DATE_OUTCOMES = ['new', 'none', 'failed'] as const;
export const DAILY_RUN_OUTCOMES = ['new', 'none', 'up_to_date', 'partial', 'failed'] as const;
export type DailyRunOutcome = (typeof DAILY_RUN_OUTCOMES)[number];

export const DailyDateResultSchema = z
  .strictObject({
    /** Publication date processed. */
    date: IsoDateSchema,
    /** new: tenders were added · none: nothing passed the filter and the review · failed: see message. */
    outcome: z.enum(DAILY_DATE_OUTCOMES),
    /** Tenders of that date in the main list. */
    selected: Count,
    /** Tenders of that date in the review section. */
    review: Count,
    message: NonEmpty.optional(),
  })
  .superRefine((r, ctx) => {
    const total = r.selected + r.review;
    if (r.outcome === 'new' && total === 0) ctx.addIssue({ code: 'custom', path: ['outcome'], message: '"new" exige al menos una licitación' });
    if (r.outcome !== 'new' && total > 0) ctx.addIssue({ code: 'custom', path: ['outcome'], message: `"${r.outcome}" no puede tener licitaciones` });
    if (r.outcome === 'failed' && r.message === undefined) ctx.addIssue({ code: 'custom', path: ['message'], message: 'Una fecha fallida debe explicar el error' });
  });
export type DailyDateResult = z.infer<typeof DailyDateResultSchema>;

export const DailyStatusSchema = z
  .strictObject({
    schema_version: z.literal('2'),
    /** null → never run yet. */
    last_run: z
      .strictObject({
        started_at: IsoDateTimeSchema,
        finished_at: IsoDateTimeSchema,
        trigger: z.enum(['schedule', 'manual', 'local']),
        outcome: z.enum(DAILY_RUN_OUTCOMES),
        dates: z.array(DailyDateResultSchema),
      })
      .nullable(),
    /** Last run that found new tenders. */
    last_new: z
      .strictObject({ date: IsoDateSchema, found_at: IsoDateTimeSchema, selected: Count, review: Count })
      .nullable(),
  })
  .superRefine((s, ctx) => {
    const run = s.last_run;
    if (run === null) return;
    if ((run.outcome === 'up_to_date') !== (run.dates.length === 0)) {
      ctx.addIssue({ code: 'custom', path: ['last_run', 'outcome'], message: '"up_to_date" si y solo si la ejecución no tenía fechas pendientes' });
    }
    if (Date.parse(run.finished_at) < Date.parse(run.started_at)) {
      ctx.addIssue({ code: 'custom', path: ['last_run', 'finished_at'], message: 'finished_at es anterior a started_at' });
    }
  });
export type DailyStatus = z.infer<typeof DailyStatusSchema>;

/** Human-readable Zod error (used by loadDataset and the pipeline). */
export function formatSchemaError(error: z.ZodError, maxIssues = 25): string {
  const issues = error.issues.slice(0, maxIssues).map((issue) => {
    const where = issue.path.length > 0 ? issue.path.join('.') : '(raíz)';
    return `  - ${where}: ${issue.message}`;
  });
  const more = error.issues.length > maxIssues ? `\n  … y ${error.issues.length - maxIssues} incidencias más` : '';
  return issues.join('\n') + more;
}
