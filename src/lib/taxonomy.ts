/**
 * Fixed classification taxonomy shared by the pipeline, the data contract and the web.
 *
 * Slugs are stable identifiers (never translate or rename them: data files store them).
 * Labels are the visible Spanish texts shown in the interface (SPEC §9).
 *
 * A tender can belong to several categories and several subcategories. Subcategories are
 * deliberately NOT tied to a single parent category: the classifier assigns both lists
 * independently, based on the real object of the contract (not only its title).
 */

export const CATEGORY_SLUGS = [
  'desarrollo_web',
  'software',
  'inteligencia_artificial',
  'automatizacion',
  'mantenimiento',
  'datos',
  'saas_integraciones',
] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export const CATEGORY_LABELS: Readonly<Record<CategorySlug, string>> = {
  desarrollo_web: 'Desarrollo web',
  software: 'Software',
  inteligencia_artificial: 'Inteligencia artificial',
  automatizacion: 'Automatización',
  mantenimiento: 'Mantenimiento',
  datos: 'Datos',
  saas_integraciones: 'SaaS e integraciones',
};

export const SUBCATEGORY_SLUGS = [
  'wordpress',
  'cms',
  'aplicaciones_web',
  'aplicaciones_moviles',
  'erp',
  'crm',
  'chatbots',
  'llm',
  'rag',
  'agentes_ia',
  'machine_learning',
  'api',
  'rpa',
  'bases_datos',
  'etl',
  'scraping',
  'accesibilidad',
  'digitalizacion',
  'mantenimiento_evolutivo',
] as const;

export type SubcategorySlug = (typeof SUBCATEGORY_SLUGS)[number];

export const SUBCATEGORY_LABELS: Readonly<Record<SubcategorySlug, string>> = {
  wordpress: 'WordPress',
  cms: 'CMS',
  aplicaciones_web: 'Aplicaciones web',
  aplicaciones_moviles: 'Aplicaciones móviles',
  erp: 'ERP',
  crm: 'CRM',
  chatbots: 'Chatbots',
  llm: 'LLM',
  rag: 'RAG',
  agentes_ia: 'Agentes de IA',
  machine_learning: 'Machine learning',
  api: 'API',
  rpa: 'RPA',
  bases_datos: 'Bases de datos',
  etl: 'ETL',
  scraping: 'Scraping',
  accesibilidad: 'Accesibilidad',
  digitalizacion: 'Digitalización',
  mantenimiento_evolutivo: 'Mantenimiento evolutivo',
};

const categorySet: ReadonlySet<string> = new Set(CATEGORY_SLUGS);
const subcategorySet: ReadonlySet<string> = new Set(SUBCATEGORY_SLUGS);

export function isCategorySlug(value: string): value is CategorySlug {
  return categorySet.has(value);
}

export function isSubcategorySlug(value: string): value is SubcategorySlug {
  return subcategorySet.has(value);
}

/** Visible label of a category slug. */
export function categoryLabel(slug: CategorySlug): string {
  return CATEGORY_LABELS[slug];
}

/** Visible label of a subcategory slug. */
export function subcategoryLabel(slug: SubcategorySlug): string {
  return SUBCATEGORY_LABELS[slug];
}

// ─────────────────────────────────────────────────────────────────────────────
// Controlled vocabularies of the data contract (values + visible Spanish labels).
// They live here, free of Zod, so client-side scripts can import labels without
// bundling the validator. src/lib/schema.ts builds its enums from these arrays.
// ─────────────────────────────────────────────────────────────────────────────

/** Status of every extracted datum (CLAUDE.md §1). */
export const FIELD_STATUSES = [
  'verified',
  'not_specified',
  'not_available',
  'contradictory',
  'pending_review',
] as const;
export type FieldStatus = (typeof FIELD_STATUSES)[number];
export const FIELD_STATUS_LABELS: Readonly<Record<FieldStatus, string>> = {
  verified: 'Verificado',
  not_specified: 'No especificado',
  not_available: 'No disponible',
  contradictory: 'Contradictorio',
  pending_review: 'Pendiente de revisión',
};

/** Where a value comes from. */
export const ORIGINS = ['official', 'ai_generated', 'computed'] as const;
export type Origin = (typeof ORIGINS)[number];
export const ORIGIN_LABELS: Readonly<Record<Origin, string>> = {
  official: 'Dato oficial',
  ai_generated: 'Generado por IA',
  computed: 'Calculado',
};

/**
 * D-032 · Can one self-employed person bid on their own? An AI assessment of what the pliegos
 * ask (team, turnover, certifications, classification…), never of what the user has.
 */
export const SOLO_BIDDER_LEVELS = ['viable', 'difficult', 'unknown'] as const;
export type SoloBidderLevel = (typeof SOLO_BIDDER_LEVELS)[number];
export const SOLO_BIDDER_LABELS: Readonly<Record<SoloBidderLevel, string>> = {
  viable: 'Sin requisitos que exijan una empresa o un equipo',
  difficult: 'Difícil para una persona sola',
  unknown: 'Sin valorar para una persona sola',
};

/** Type of the document a datum was taken from. */
export const DOC_TYPES = [
  'PCAP',
  'PPT',
  'ANUNCIO',
  'CUADRO_CARACTERISTICAS',
  'ANEXO',
  'RECTIFICACION',
  'MEMORIA',
  'XML_PLACSP',
  'OTRO',
] as const;
export type DocType = (typeof DOC_TYPES)[number];
export const DOC_TYPE_LABELS: Readonly<Record<DocType, string>> = {
  PCAP: 'Pliego de cláusulas administrativas particulares',
  PPT: 'Pliego de prescripciones técnicas',
  ANUNCIO: 'Anuncio',
  CUADRO_CARACTERISTICAS: 'Cuadro de características',
  ANEXO: 'Anexo',
  RECTIFICACION: 'Rectificación',
  MEMORIA: 'Memoria justificativa o informe de necesidad',
  XML_PLACSP: 'XML de la Plataforma de Contratación',
  OTRO: 'Otro documento',
};

/** Platform a tender was obtained from. */
export const PLATFORMS = ['PLACSP', 'PLACSP_AGREGADA', 'PLACSP_MENORES', 'TED', 'OTRA'] as const;
export type Platform = (typeof PLATFORMS)[number];
export const PLATFORM_LABELS: Readonly<Record<Platform, string>> = {
  PLACSP: 'Plataforma de Contratación del Sector Público',
  PLACSP_AGREGADA: 'Plataforma autonómica agregada a PLACSP',
  PLACSP_MENORES: 'PLACSP · contratos menores',
  TED: 'TED (Diario Oficial de la UE)',
  OTRA: 'Otra plataforma',
};

/** Reasons why a tender is kept in the separate review section (SPEC §6). */
export const REVIEW_FLAGS = [
  'rectification_on_date',
  'minor_contract',
  'lot_below_threshold',
  'ambiguous_amount',
  'unverifiable',
] as const;
export type ReviewFlag = (typeof REVIEW_FLAGS)[number];
export const REVIEW_FLAG_LABELS: Readonly<Record<ReviewFlag, string>> = {
  rectification_on_date: 'Rectificación publicada en la fecha analizada',
  minor_contract: 'Contrato menor',
  lot_below_threshold: 'Lote dentro del límite en un expediente mayor',
  ambiguous_amount: 'Importe ambiguo o incompleto',
  unverifiable: 'No verificable',
};

/**
 * Why a broad-filter candidate does not fit the object of the analysis (SPEC §6; D-011 and
 * D-015 set the strict reading: a product licence or subscription, or a pliego that requires
 * being the manufacturer or an authorised partner, is `licencias_sin_servicios`).
 */
export const EXCLUSION_REASONS = ['hardware', 'telecom', 'licencias_sin_servicios', 'no_tic', 'servicio_tic_fuera_de_objeto'] as const;
export type ExclusionReason = (typeof EXCLUSION_REASONS)[number];
export const EXCLUSION_REASON_LABELS: Readonly<Record<ExclusionReason, string>> = {
  hardware: 'Suministro de hardware o equipamiento',
  telecom: 'Telecomunicaciones, conectividad o redes',
  licencias_sin_servicios: 'Licencia o suscripción de un producto, o exige ser fabricante o partner',
  no_tic: 'El objeto no es tecnológico',
  servicio_tic_fuera_de_objeto: 'Servicio informático que no es desarrollo web, software ni IA (soporte de puesto, infraestructura, etc.)',
};

/** Step of the pipeline that excluded a tender. */
export const EXCLUSION_STAGES = ['classify', 'analyze', 'review_decision'] as const;
export type ExclusionStage = (typeof EXCLUSION_STAGES)[number];
export const EXCLUSION_STAGE_LABELS: Readonly<Record<ExclusionStage, string>> = {
  classify: 'Revisión semántica del registro oficial',
  analyze: 'Lectura de los pliegos',
  review_decision: 'Revisión manual de un expediente pendiente',
};

/** How an exclusion evidence was checked (shown next to it in the web). */
export const EXCLUSION_EVIDENCE_KINDS = ['official_record', 'document', 'external_document'] as const;
export type ExclusionEvidenceKind = (typeof EXCLUSION_EVIDENCE_KINDS)[number];
export const EXCLUSION_EVIDENCE_KIND_LABELS: Readonly<Record<ExclusionEvidenceKind, string>> = {
  official_record: 'Registro oficial',
  document: 'Documento descargado por el pipeline',
  external_document: 'Documento oficial comprobado en la revisión',
};

/** Kind of award criterion (SPEC §8, bloque 3). */
export const CRITERION_KINDS = ['price', 'automatic', 'judgment', 'improvements', 'experience', 'other'] as const;
export type CriterionKind = (typeof CRITERION_KINDS)[number];
export const CRITERION_KIND_LABELS: Readonly<Record<CriterionKind, string>> = {
  price: 'Precio',
  automatic: 'Automático (fórmula)',
  judgment: 'Juicio de valor',
  improvements: 'Mejoras',
  experience: 'Experiencia',
  other: 'Otro',
};

/** Download/analysis status of a tender document. */
export const DOCUMENT_STATUSES = ['downloaded', 'unavailable', 'error', 'pending'] as const;
export type DocumentStatus = (typeof DOCUMENT_STATUSES)[number];
export const DOCUMENT_STATUS_LABELS: Readonly<Record<DocumentStatus, string>> = {
  downloaded: 'Descargado',
  unavailable: 'No disponible',
  error: 'Error de descarga',
  pending: 'Pendiente',
};

/** Problems with a document of the official record, explained in the record (DocumentProblem). */
export const DOCUMENT_PROBLEM_KINDS = [
  'broken_link', // the platform fails to serve the linked document (5xx) or it no longer exists (404/410)
  'not_a_document', // an HTML page or an empty response instead of the file
  'blocked', // still rejected by the WAF after the retries
  'network', // network error or timeout
  'misfiled', // uploaded in the wrong slot (e.g. a memoria where the PCAP should be)
  'duplicate', // the same file uploaded twice under different document types
  'changed', // the file differs from the DocumentHash of the official record
] as const;
export type DocumentProblemKind = (typeof DOCUMENT_PROBLEM_KINDS)[number];
export const DOCUMENT_PROBLEM_LABELS: Readonly<Record<DocumentProblemKind, string>> = {
  broken_link: 'Enlace roto en el origen',
  not_a_document: 'El origen no devuelve el archivo',
  blocked: 'Acceso rechazado por el origen',
  network: 'Error de red',
  misfiled: 'Mal ubicado por el órgano',
  duplicate: 'Subido dos veces',
  changed: 'Distinto del registro oficial',
};

/** Overall verification level of a tender record. */
export const VERIFICATION_LEVELS = ['fully_verified', 'partially_verified', 'unverified'] as const;
export type VerificationLevel = (typeof VERIFICATION_LEVELS)[number];
export const VERIFICATION_LEVEL_LABELS: Readonly<Record<VerificationLevel, string>> = {
  fully_verified: 'Completamente verificado',
  partially_verified: 'Parcialmente verificado',
  unverified: 'Sin verificar',
};

/** Status of the difficulty assessment (SPEC §10: provisional/undetermined if documents are missing). */
export const DIFFICULTY_STATUSES = ['final', 'provisional', 'undetermined'] as const;
export type DifficultyStatus = (typeof DIFFICULTY_STATUSES)[number];
export const DIFFICULTY_STATUS_LABELS: Readonly<Record<DifficultyStatus, string>> = {
  final: 'Definitiva',
  provisional: 'Provisional',
  undetermined: 'Indeterminada',
};

/** Result of consulting one data source (audit block). */
export const SOURCE_STATUSES = ['ok', 'partial', 'failed', 'skipped'] as const;
export type SourceStatus = (typeof SOURCE_STATUSES)[number];
export const SOURCE_STATUS_LABELS: Readonly<Record<SourceStatus, string>> = {
  ok: 'Consultada correctamente',
  partial: 'Consultada parcialmente',
  failed: 'Error al consultar',
  skipped: 'No consultada',
};
