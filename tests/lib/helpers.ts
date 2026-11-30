/**
 * Builders of minimal VALID contract objects for tests. Every text is marked
 * "FICTICIO — solo pruebas" and URLs use the reserved example.org domain.
 */
import {
  SCHEMA_VERSION,
  createTenderSkeleton,
  verified,
  type Basic,
  type Dataset,
  type Tender,
} from '../../src/lib/schema.ts';

export const FAKE = 'FICTICIO — solo pruebas';

export function makeBasic(overrides: Partial<Basic> = {}): Basic {
  return {
    id: 'test-0001',
    expediente: 'TEST/0001',
    title_full: `Desarrollo de un portal web (${FAKE})`,
    title_short: `Portal web (${FAKE})`,
    contracting_body: { name: `Órgano de contratación (${FAKE})` },
    location: {},
    publication_date_initial: '2026-11-24',
    status: { code: 'PUB', label: 'En plazo' },
    procedure: {},
    contract_type: {},
    cpv: [{ code: '72212000' }],
    categories: ['desarrollo_web'],
    subcategories: [],
    official_url: 'https://example.org/expediente/test-0001',
    platform: 'PLACSP',
    source_feed: 'test-feed',
    lots: [],
    ...overrides,
  };
}

/** Minimal valid tender: skeleton + a verified budget below 70 000 €. */
export function makeTender(overrides: Partial<Basic> = {}, budget = 50_000): Tender {
  const t = createTenderSkeleton(makeBasic(overrides));
  t.money.budget_without_tax = verified(budget, [{ doc_type: 'XML_PLACSP', url: 'https://example.org/feed.atom' }]);
  return t;
}

export function makeDataset(tenders: Tender[] = [makeTender()], review: Tender[] = []): Dataset {
  return {
    meta: {
      schema_version: SCHEMA_VERSION,
      generated_at: '2026-11-29T12:00:00+01:00',
      analysis_date: '2026-11-24',
      max_budget: 70_000,
      budget_basis: 'sin_iva',
      timezone: 'Europe/Madrid',
    },
    audit: {
      sources: [
        {
          name: `Fuente de pruebas (${FAKE})`,
          url: 'https://example.org/feed.atom',
          consulted_at: '2026-11-29T11:00:00+01:00',
          records_processed: tenders.length + review.length,
          status: 'ok',
        },
      ],
      unique_records: tenders.length + review.length,
      duplicates_removed: 0,
      discarded_count: 0,
      discard_reasons: [],
      selected_count: tenders.length,
      documents_downloaded: 0,
      documents_analyzed: 0,
      documents_unavailable: 0,
      extraction_errors: [],
      pending_review_count: review.length,
      coverage_limitations: [`Datos de prueba (${FAKE})`],
    },
    tenders,
    review,
    excluded: [],
    discarded_log_path: 'data/processed/2026-11-24/scrape-discarded.json',
  };
}

/** Deep clone (structuredClone keeps the test independent of the builders). */
export function clone<T>(value: T): T {
  return structuredClone(value);
}
