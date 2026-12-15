/**
 * Broad filter: initial publication date (SOURCES.md §12.2), relevance signals (CPV +
 * keywords, real reference files) and section decision (SPEC §6).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { parseFeedPage } from '../../scraper/parsers/codice.ts';
import { publicationInfo, relationToDate } from '../../scraper/filters/publication.ts';
import { assessRelevance, loadRelevanceReference, normalizeText } from '../../scraper/filters/relevance.ts';
import { assessBudget, decide, type DecisionInput } from '../../scraper/filters/select.ts';
import type { FeedId, LotInfo, NoticeInfo, ScrapedRecord } from '../../scraper/types.ts';

const ref = loadRelevanceReference();

function baseRecord(): ScrapedRecord {
  const page = parseFeedPage(readFileSync(path.join('data', 'raw', 'samples', '02_643_PUB_sin_lotes_seguro_vehiculos.xml'), 'utf8'), '643');
  const r = page.entries[0];
  if (!r) throw new Error('muestra vacía');
  return r;
}

/** Synthetic record built from a real one (only the fields under test are changed). */
function rec(over: { title?: string; cpv?: string[]; budget?: number | null; lots?: { id: string; value: number | null; name?: string }[]; feed?: FeedId; status?: string; notices?: NoticeInfo[] } = {}): ScrapedRecord {
  const r = structuredClone(baseRecord());
  if (over.title !== undefined) {
    r.title = over.title;
    r.project.name = over.title;
  }
  if (over.cpv) r.project.cpv = over.cpv;
  if (over.budget !== undefined) {
    r.project.budget.tax_exclusive = over.budget === null ? null : { raw: String(over.budget), value: over.budget, currency: 'EUR' };
  }
  if (over.lots) {
    r.lots = over.lots.map(
      (l): LotInfo => ({
        id: l.id,
        name: l.name ?? `Lote ${l.id}`,
        budget: { tax_exclusive: l.value === null ? null : { raw: String(l.value), value: l.value, currency: 'EUR' }, total: null, estimated: null },
        cpv: [],
        nuts: null,
      }),
    );
  }
  if (over.feed) r.feed = over.feed;
  if (over.status) r.status_code = over.status;
  if (over.notices) r.notices = over.notices;
  return r;
}

const cnPerfil = (...dates: string[]): NoticeInfo => ({ type_code: 'DOC_CN', medias: [{ name: 'Perfil del contratante', issue_dates: dates }] });

describe('publicación inicial (SOURCES §12.2)', () => {
  it('perfil primero; las fechas posteriores son rectificaciones (muestra 07)', () => {
    const r = parseFeedPage(readFileSync(path.join('data', 'raw', 'samples', '07_643_ADJ_varios_ValidNoticeInfo_1197-2026.xml'), 'utf8'), '643').entries[0]!;
    const p = publicationInfo(r);
    assert.equal(p.initial, '2026-06-07');
    assert.equal(p.initial_source, 'perfil');
    assert.equal(p.initial_any, '2026-06-07');
    assert.deepEqual(p.rectification_dates, ['2026-06-09', '2026-06-17', '2026-06-18']);
    assert.equal(relationToDate(p, '2026-06-07'), 'initial');
    assert.equal(relationToDate(p, '2026-06-17'), 'rectification');
    assert.equal(relationToDate(p, '2026-06-08'), null);
  });

  it('sin perfil: primer medio, marcado como otro_medio', () => {
    const p = publicationInfo({ notices: [{ type_code: 'DOC_CN', medias: [{ name: 'DOUE', issue_dates: ['2026-11-24+01:00'] }] }] });
    assert.equal(p.initial, '2026-11-24');
    assert.equal(p.initial_source, 'otro_medio');
  });

  it('perfil y DOUE en días distintos: manda el perfil y se marca la diferencia', () => {
    const p = publicationInfo({
      notices: [{ type_code: 'DOC_CN', medias: [{ name: 'DOUE', issue_dates: ['2026-11-24'] }, { name: 'Perfil del Contratante', issue_dates: ['2026-11-25'] }] }],
    });
    assert.equal(p.initial, '2026-11-25');
    assert.equal(p.profile_differs, true);
    assert.equal(relationToDate(p, '2026-11-24'), null, 'el día 24 no es la publicación inicial en el perfil');
  });

  it('otros anuncios (DOC_PIN, adjudicación) no cuentan como licitación', () => {
    const p = publicationInfo({
      notices: [
        { type_code: 'DOC_PIN', medias: [{ name: 'Perfil del contratante', issue_dates: ['2026-11-24'] }] },
        { type_code: 'DOC_CAN_ADJ', medias: [{ name: 'Perfil del contratante', issue_dates: ['2026-11-24'] }] },
      ],
    });
    assert.equal(p.has_cn, false);
    assert.equal(relationToDate(p, '2026-11-24'), null);
  });
});

describe('relevancia (CPV + palabras clave)', () => {
  it('normaliza como docs/research/keywords.md §4', () => {
    assert.equal(normalizeText('Intel·ligència Artificial — Node.js, ÑANDÚ'), ' intel ligencia artificial node js nandu ');
  });

  it('desarrollo web en castellano: señal fuerte con categoría', () => {
    const r = assessRelevance(rec({ title: 'Servicio de desarrollo web del portal municipal', cpv: ['79341000'] }), ref);
    assert.equal(r.strength, 'strong');
    assert.ok(r.categories_hint.includes('desarrollo_web'));
    assert.ok(r.keyword_hits.some((h) => h.field === 'title'));
  });

  it('CPV core de la familia 722 sin palabras clave: fuerte', () => {
    const r = assessRelevance(rec({ title: 'Contrato de servicios', cpv: ['72212000'] }), ref);
    assert.equal(r.strength, 'strong');
    assert.equal(r.cpv_hits[0]?.tier, 'core');
  });

  it('solo CPV de hardware: exclude_hint_only (no es señal positiva)', () => {
    const r = assessRelevance(rec({ title: 'Adquisición de material diverso', cpv: ['30213000'] }), ref);
    assert.equal(r.strength, 'exclude_hint_only');
  });

  it('sin CPV ni términos TIC: none', () => {
    const r = assessRelevance(rec({ title: 'Obras de pavimentación de la calle Mayor', cpv: ['45233222'] }), ref);
    assert.equal(r.strength, 'none');
  });

  it('el nombre de un lote también cuenta como texto', () => {
    const r = assessRelevance(rec({ title: 'Servicios varios del ayuntamiento', cpv: ['79000000'], lots: [{ id: '2', value: 10000, name: 'Desarrollo de una aplicación móvil' }] }), ref);
    assert.ok(r.keyword_hits.some((h) => h.field === 'lot:2'));
    assert.notEqual(r.strength, 'none');
  });
});

describe('decisión de apartado (SPEC §6)', () => {
  const MAX = 70_000;
  function decision(r: ScrapedRecord, relation: 'initial' | 'rectification' = 'initial', deleted: DecisionInput['deleted'] = null) {
    return decide({ record: r, relation, relevance: assessRelevance(r, ref), budget: assessBudget(r, MAX), deleted, maxBudget: MAX, profileDiffers: false });
  }
  const TIC = 'Desarrollo de software a medida para la gestión de expedientes';

  it('TIC, inicial y < límite → candidato', () => {
    assert.deepEqual(decision(rec({ title: TIC, budget: 45_000 })).section, 'candidate');
  });

  it('el límite incluye el importe exacto (D-031): 70.000 entra y 70.000,01 no', () => {
    assert.equal(decision(rec({ title: TIC, budget: 70_000 })).section, 'candidate');
    const d = decision(rec({ title: TIC, budget: 70_000.01 }));
    assert.equal(d.section, 'discarded');
    assert.equal(d.discard_reason, 'presupuesto_superior');
  });

  it('un lote justo en el límite cuenta como lote dentro del límite', () => {
    const d = decision(rec({ title: TIC, budget: 150_000, lots: [{ id: '1', value: 80_000 }, { id: '2', value: 70_000 }] }));
    assert.equal(d.section, 'review');
    assert.deepEqual(d.review_flags, ['lot_below_threshold']);
  });

  it('mayor que el límite con un lote inferior → revisión lot_below_threshold', () => {
    const d = decision(rec({ title: TIC, budget: 150_000, lots: [{ id: '1', value: 120_000 }, { id: '2', value: 30_000 }] }));
    assert.equal(d.section, 'review');
    assert.deepEqual(d.review_flags, ['lot_below_threshold']);
  });

  it('mayor que el límite con lotes sin importe (1044) → revisión unverifiable', () => {
    const d = decision(rec({ title: TIC, budget: 150_000, feed: '1044', lots: [{ id: '1', value: null }, { id: '2', value: null }] }));
    assert.deepEqual(d.review_flags, ['unverifiable']);
  });

  it('P-004: un único lote sin importe es el expediente entero → descartado presupuesto_superior', () => {
    const d = decision(rec({ title: TIC, budget: 319_730.4, feed: '1044', lots: [{ id: 'L0', value: null }] }));
    assert.equal(d.section, 'discarded');
    assert.equal(d.discard_reason, 'presupuesto_superior');
    assert.ok(d.notes.some((n) => n.includes('Único lote (L0)')));
    // Below the limit the single lot changes nothing: the file is still a candidate.
    assert.equal(decision(rec({ title: TIC, budget: 45_000, feed: '1044', lots: [{ id: 'L0', value: null }] })).section, 'candidate');
  });

  it('importe 0 o ausente → revisión ambiguous_amount (nunca se descarta)', () => {
    assert.deepEqual(decision(rec({ title: TIC, budget: 0 })).review_flags, ['ambiguous_amount']);
    assert.deepEqual(decision(rec({ title: TIC, budget: null })).review_flags, ['ambiguous_amount']);
  });

  it('total < límite pero suma de lotes ≥ límite → ambiguous_amount', () => {
    const d = decision(rec({ title: TIC, budget: 60_000, lots: [{ id: '1', value: 40_000 }, { id: '2', value: 40_000 }] }));
    assert.deepEqual(d.review_flags, ['ambiguous_amount']);
  });

  it('rectificación del día → revisión rectification_on_date', () => {
    assert.deepEqual(decision(rec({ title: TIC, budget: 30_000 }), 'rectification').review_flags, ['rectification_on_date']);
  });

  it('contrato menor (1143) → revisión minor_contract', () => {
    assert.deepEqual(decision(rec({ title: TIC, budget: 10_000, feed: '1143' })).review_flags, ['minor_contract']);
  });

  it('anulada (estado ANUL o tombstone) → descartada con motivo', () => {
    assert.equal(decision(rec({ title: TIC, budget: 30_000, status: 'ANUL' })).discard_reason, 'anulada');
    assert.equal(decision(rec({ title: TIC, budget: 30_000 }), 'initial', { when: '2026-11-25T10:00:00+01:00', comment: 'ANULADA' }).discard_reason, 'anulada');
  });

  it('sin señal TIC → descartada sin_senal_tic; solo hardware → solo_cpv_exclusion', () => {
    assert.equal(decision(rec({ title: 'Obras de urbanización', cpv: ['45233222'], budget: 30_000 })).discard_reason, 'sin_senal_tic');
    assert.equal(decision(rec({ title: 'Adquisición de material diverso', cpv: ['30213000'], budget: 30_000 })).discard_reason, 'solo_cpv_exclusion');
  });

  it('las señales negativas no descartan por sí solas, pero quedan anotadas', () => {
    const d = decision(rec({ title: 'Desarrollo de software y suministro de ordenadores portátiles', budget: 30_000 }));
    assert.equal(d.section, 'candidate');
    assert.ok(d.notes.some((n) => n.includes('hardware')), d.notes.join(' | '));
  });

  it('publicación con fecha del perfil: notices sintéticos', () => {
    const r = rec({ title: TIC, budget: 30_000, notices: [cnPerfil('2026-11-24')] });
    assert.equal(relationToDate(publicationInfo(r), '2026-11-24'), 'initial');
  });
});
