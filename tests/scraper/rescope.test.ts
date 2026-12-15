/**
 * `scrape --rescope` (D-033): a lower limit applied to the lists already written for a date must
 * give exactly the sections that a real extraction with that limit would give.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { publicationInfo } from '../../scraper/filters/publication.ts';
import { assessRelevance, loadRelevanceReference } from '../../scraper/filters/relevance.ts';
import { assessBudget, decide } from '../../scraper/filters/select.ts';
import { parseFeedPage } from '../../scraper/parsers/codice.ts';
import { rescopeOutputs, type ScrapeItem, type ScrapeLists } from '../../scraper/scrape.ts';
import type { FeedId, LotInfo, ScrapedRecord } from '../../scraper/types.ts';

const ref = loadRelevanceReference();
const TIC = 'Desarrollo de software a medida para la gestión de expedientes';
const NO_TIC = 'Servicio de limpieza de las dependencias municipales';

function baseRecord(): ScrapedRecord {
  const page = parseFeedPage(readFileSync(path.join('data', 'raw', 'samples', '02_643_PUB_sin_lotes_seguro_vehiculos.xml'), 'utf8'), '643');
  const r = page.entries[0];
  if (!r) throw new Error('muestra vacía');
  return r;
}

function rec(num: string, title: string, budget: number, lots: number[] = [], feed: FeedId = '643'): ScrapedRecord {
  const r = structuredClone(baseRecord());
  r.entry_num = num;
  r.entry_id = `https://example.org/${feed}/${num}`;
  r.title = title;
  r.project.name = title;
  r.project.budget.tax_exclusive = { raw: String(budget), value: budget, currency: 'EUR' };
  r.lots = lots.map(
    (value, i): LotInfo => ({
      id: String(i + 1),
      name: `Lote ${i + 1}`,
      budget: { tax_exclusive: { raw: String(value), value, currency: 'EUR' }, total: null, estimated: null },
      cpv: [],
      nuts: null,
    }),
  );
  r.feed = feed;
  return r;
}

/** The per-record step of `scrape` with a given limit; discarded records are kept as their key and reason. */
function scrapeWith(records: ScrapedRecord[], maxBudget: number): { lists: ScrapeLists; discarded: Map<string, string> } {
  const lists: ScrapeLists = { candidates: [], review: [], discarded: [] };
  const discarded = new Map<string, string>();
  for (const record of records) {
    const publication = publicationInfo(record);
    const relevance = assessRelevance(record, ref);
    const budget = assessBudget(record, maxBudget);
    const decision = decide({ record, relation: 'initial', relevance, budget, deleted: null, maxBudget, profileDiffers: false });
    const key = `placsp-${record.feed}-${record.entry_num}`;
    if (decision.section === 'discarded') {
      discarded.set(key, decision.discard_reason ?? '');
      continue;
    }
    const item: ScrapeItem = {
      key,
      feed: record.feed,
      platform: 'PLACSP',
      entry_id: record.entry_id,
      updated: record.updated,
      official_url: record.link,
      relation: 'initial',
      publication,
      relevance,
      budget,
      decision,
      deleted: null,
      provenance: { page_url: 'https://example.org/page.atom', origin: 'http', raw_path: 'x', page_sha256: 'y', zip_url: null, zip_member: null },
      record,
    };
    (decision.section === 'candidate' ? lists.candidates : lists.review).push(item);
  }
  return { lists, discarded };
}

const RECORDS = [
  rec('1', TIC, 1_750), // candidate with both limits
  rec('2', TIC, 15_000), // candidate at 70 000 → over the limit at 2 000
  rec('3', TIC, 2_000), // the exact limit is inside (inclusive)
  rec('4', TIC, 150_000, [1_500, 148_500]), // a lot inside both limits → review
  rec('5', TIC, 150_000, [30_000, 120_000]), // lot inside 70 000 only → discarded at 2 000
  rec('6', TIC, 1_340, [], '1143'), // minor contract → review with both
  rec('7', NO_TIC, 500), // no TIC signal → discarded with both
];

function sections(lists: ScrapeLists): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of lists.candidates) out[i.key] = 'candidate';
  for (const i of lists.review) out[i.key] = `review:${i.decision.review_flags.join(',')}`;
  for (const d of lists.discarded) out[d.key] = `discarded:${d.reason}`;
  return out;
}

describe('scrape --rescope (D-033)', () => {
  const high = scrapeWith(RECORDS, 70_000);
  const highLists: ScrapeLists = {
    ...high.lists,
    // The discarded of the high limit, as `scrape` lists them (only key and reason matter here).
    discarded: [],
  };

  it('da las mismas secciones que una extracción directa con el límite menor', () => {
    const direct = scrapeWith(RECORDS, 2_000);
    const expected: Record<string, string> = {};
    for (const i of direct.lists.candidates) expected[i.key] = 'candidate';
    for (const i of direct.lists.review) expected[i.key] = `review:${i.decision.review_flags.join(',')}`;
    // Records already discarded at 70 000 stay out of both inputs; the rest must coincide.
    for (const [key, reason] of direct.discarded) if (!high.discarded.has(key)) expected[key] = `discarded:${reason}`;
    const got = sections(rescopeOutputs(highLists, 70_000, 2_000));
    assert.deepEqual(got, expected);
    assert.equal(got['placsp-643-1'], 'candidate');
    assert.equal(got['placsp-643-2'], 'discarded:presupuesto_superior');
    assert.equal(got['placsp-643-3'], 'candidate');
    assert.equal(got['placsp-643-4'], 'review:lot_below_threshold');
    assert.equal(got['placsp-643-5'], 'discarded:presupuesto_superior');
    assert.equal(got['placsp-1143-6'], 'review:minor_contract');
  });

  it('recalcula el importe frente al nuevo límite y conserva el registro completo', () => {
    const out = rescopeOutputs(highLists, 70_000, 2_000);
    const lot = out.review.find((i) => i.key === 'placsp-643-4');
    assert.deepEqual(lot?.budget.lots_below.map((l) => l.tax_exclusive), [1_500]);
    const moved = out.discarded.find((d) => d.key === 'placsp-643-2');
    assert.equal(moved?.budget_without_tax, 15_000);
    assert.equal(moved?.reason_label, 'Presupuesto sin IVA superior al límite y ningún lote dentro de él');
    assert.equal(out.candidates.find((i) => i.key === 'placsp-643-1')?.record.title, TIC);
  });

  it('es idempotente y no admite subir el límite', () => {
    const once = rescopeOutputs(highLists, 70_000, 2_000);
    assert.deepEqual(sections(rescopeOutputs(once, 2_000, 2_000)), sections(once));
    assert.throws(() => rescopeOutputs(once, 2_000, 3_000), /igual o inferior/);
  });

  it('mantiene el orden de los feeds y de los números de entrada', () => {
    const out = rescopeOutputs(highLists, 70_000, 2_000);
    assert.deepEqual(out.discarded.map((d) => d.key), ['placsp-643-2', 'placsp-643-5']);
    assert.deepEqual(out.candidates.map((i) => i.key), ['placsp-643-1', 'placsp-643-3']);
  });
});
