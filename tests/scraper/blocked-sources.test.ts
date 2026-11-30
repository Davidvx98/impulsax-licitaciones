/**
 * blocked-sources (scraper/blocked-sources.ts): the pure parts — Euskadi API paging and matching
 * with the Plataforma, destination in the pipeline and the Markdown report with the links.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  BLOCKED_SOURCES,
  euskadiItem,
  euskadiNoticeKey,
  euskadiPageSlice,
  euskadiPageUrl,
  markdownReport,
  pipelineDestination,
  type BlockedSourceReport,
  type EuskadiNotice,
} from '../../scraper/blocked-sources.ts';
import { loadRelevanceReference } from '../../scraper/filters/relevance.ts';
import { EXCLUSION_REASON_LABELS } from '../../src/lib/taxonomy.ts';
import { makeDataset, makeTender } from '../lib/helpers.ts';

const ref = loadRelevanceReference();
const URL_A = 'https://www.contratacion.euskadi.eus/webkpe00-kpeperfi/es/contenidos/anuncio_contratacion/expjaso766292/es_doc/index.html';

function notice(over: Partial<EuskadiNotice> = {}): EuskadiNotice {
  return {
    id: 1,
    code: '962/2026',
    object: 'Servicios de mantenimiento de equipos y aplicaciones informáticas',
    firstPublicationDate: '2026-11-24',
    entity: { name: 'Parlamento Vasco' },
    contractProcedureStatus: { name: 'Abierto / Plazo de presentación' },
    minorContract: false,
    budgetWithoutVAT: 45700,
    mainEntityOfPage: URL_A,
    ...over,
  };
}

describe('API de Euskadi', () => {
  it('pide las notas por fecha de última publicación desde el día anterior, de la más reciente a la más antigua', () => {
    const url = new URL(euskadiPageUrl('2026-11-24', 3));
    assert.equal(url.origin + url.pathname, 'https://api.euskadi.eus/procurements/contracting-notices');
    assert.equal(url.searchParams.get('publication-date.gt'), '2026-11-23');
    assert.equal(url.searchParams.get('orderBy'), 'firstPublicationDate');
    assert.equal(url.searchParams.get('orderType'), 'DESC');
    assert.equal(url.searchParams.get('currentPage'), '3');
  });

  it('se queda con las de la fecha y para cuando la página ya tiene notas anteriores', () => {
    const newer = euskadiPageSlice([notice({ firstPublicationDate: '2026-11-27' }), notice({ firstPublicationDate: '2026-11-25' })], '2026-11-24', 1, 10);
    assert.deepEqual(newer, { onDate: [], more: true });
    const mixed = euskadiPageSlice([notice({ id: 2 }), notice({ id: 3, firstPublicationDate: '2026-11-23' })], '2026-11-24', 2, 10);
    assert.deepEqual(mixed.onDate.map((n) => n.id), [2]);
    assert.equal(mixed.more, false);
    assert.equal(euskadiPageSlice([notice()], '2026-11-24', 10, 10).more, false, 'última página');
    assert.equal(euskadiPageSlice([], '2026-11-24', 1, 10).more, false, 'página vacía');
  });

  it('identifica el anuncio por el id del enlace de KontratazioA', () => {
    assert.equal(euskadiNoticeKey(URL_A), 'expjaso766292');
    assert.equal(euskadiNoticeKey(URL_A.replace('/es/', '/eu/').replace('es_doc', 'eu_doc')), 'expjaso766292');
    assert.equal(euskadiNoticeKey('https://example.org/otra'), null);
  });

  it('cruza con la Plataforma: toma de allí la señal y el destino; sin cruce, una licitación se marca para revisar a mano', () => {
    const placsp = new Map([['expjaso766292', { key: 'placsp-1044-20997611', destination: 'Excluida: x', cpv: ['72267100'], tic: 'cpv' as const }]]);
    const matched = euskadiItem(notice(), ref, 70000, placsp);
    assert.equal(matched.placsp_key, 'placsp-1044-20997611');
    assert.equal(matched.tic_signal, 'cpv');
    assert.deepEqual(matched.cpv, ['72267100']);
    assert.equal(matched.pipeline, 'Excluida: x');
    assert.equal(matched.below_limit, true);
    const missing = euskadiItem(notice({ mainEntityOfPage: URL_A.replace('766292', '1') }), ref, 70000, placsp);
    assert.equal(missing.placsp_key, null);
    assert.equal(missing.pipeline, 'NO está en la Plataforma: revisar a mano');
    const minor = euskadiItem(notice({ mainEntityOfPage: URL_A.replace('766292', '3'), contractProcedureStatus: { name: 'Plazo cerrado' }, minorContract: true }), ref, 70000, placsp);
    assert.match(minor.pipeline, /^NO está en la Plataforma \(contrato menor con plazo de ofertas: el feed 1044/);
    const award = euskadiItem(notice({ mainEntityOfPage: URL_A.replace('766292', '2'), contractProcedureStatus: { name: 'Adjudicación' }, minorContract: true, budgetWithoutVAT: null }), ref, 70000, placsp);
    assert.match(award.pipeline, /^No es una licitación/);
    assert.equal(award.phase, 'Adjudicación · contrato menor');
    assert.equal(award.below_limit, null);
  });
});

describe('destino en el pipeline', () => {
  it('distingue seleccionada, revisión, excluida y descartada', () => {
    const d = makeDataset([makeTender({ id: 'sel' })], [makeTender({ id: 'rev' })]);
    d.excluded = [
      {
        id: 'exc', expediente: 'E', title: 'T', contracting_body: 'O', official_url: 'https://example.org/e', analysis_date: '2026-11-24', publication_date_initial: '2026-11-24',
        budget_without_tax: 1, estimated_value: 1, reason: 'hardware', reason_label: EXCLUSION_REASON_LABELS.hardware, stage: 'classify', explanation: 'x', explanation_origin: 'ai_generated', evidence: [],
      },
    ];
    const discarded = new Map([['dis', 'Sin señal TIC']]);
    assert.equal(pipelineDestination('sel', d, discarded), 'Seleccionada');
    assert.equal(pipelineDestination('rev', d, discarded), 'Pendiente de revisión');
    assert.equal(pipelineDestination('exc', d, discarded), `Excluida: ${EXCLUSION_REASON_LABELS.hardware}`);
    assert.equal(pipelineDestination('dis', d, discarded), 'Descartada por el filtro amplio: Sin señal TIC');
    assert.match(pipelineDestination('dis2', null, discarded), /falta export/);
  });
});

describe('informe en Markdown', () => {
  it('lleva los enlaces de entrada de cada fuente y el enlace de cada licitación; los anuncios que no son licitaciones solo cuentan', () => {
    const def = BLOCKED_SOURCES.find((s) => s.id === 'euskadi')!;
    const placsp = new Map<string, never>();
    const report: BlockedSourceReport = {
      ...def,
      status: 'ok',
      consulted_at: '2026-11-30T10:00:00+01:00',
      items: [euskadiItem(notice(), ref, 70000, placsp), euskadiItem(notice({ id: 9, contractProcedureStatus: { name: 'Adjudicación' } }), ref, 70000, placsp)],
    };
    const md = markdownReport('2026-11-24', 70000, '2026-11-30T10:00:00+01:00', [report]);
    for (const l of def.manual_links) assert.ok(md.includes(`](${l.url})`), l.url);
    assert.ok(md.includes(`](${URL_A})`));
    assert.match(md, /1 licitaciones \(y 1 anuncios de adjudicación u otras fases, solo en el CSV\)/);
    assert.match(md, /\*\*1 que no están en la Plataforma\*\*/);
  });

  it('todas las fuentes tienen al menos un enlace de entrada manual con nota', () => {
    for (const s of BLOCKED_SOURCES) {
      assert.ok(s.manual_links.length > 0, s.id);
      for (const l of s.manual_links) {
        assert.match(l.url, /^https:\/\//);
        assert.ok(l.note.length > 0);
      }
    }
  });
});
