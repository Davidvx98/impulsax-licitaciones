import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CriteriaSchema,
  DatasetSchema,
  DeadlineSchema,
  SoloBidderSchema,
  TenderSchema,
  computeGlobalDifficulty,
  computePointsCheck,
  computed,
  contradictory,
  isSelectable,
  pendingReview,
  selectionIssues,
  makeSourced,
  notAvailable,
  notSpecified,
  sourcedSchema,
  verified,
  DIFFICULTY_FACTOR_KEYS,
  DIFFICULTY_WEIGHTS,
  type Criterion,
  type Dataset,
  type Tender,
} from '../../src/lib/schema.ts';
import { z } from 'zod';
import { clone, makeDataset, makeTender } from './helpers.ts';

function issuesOf(result: { success: boolean; error?: z.ZodError }): string[] {
  return result.success ? [] : (result.error?.issues ?? []).map((i) => `${i.path.join('.')}: ${i.message}`);
}

function expectInvalid(schema: z.ZodType, value: unknown, fragment: string): void {
  const r = schema.safeParse(value);
  assert.equal(r.success, false, `debería fallar (${fragment})`);
  const text = issuesOf(r).join('\n');
  assert.ok(text.includes(fragment), `se esperaba "${fragment}" en:\n${text}`);
}

describe('schema · objetos válidos mínimos', () => {
  it('un Tender mínimo (skeleton + presupuesto verificado) valida', () => {
    const r = TenderSchema.safeParse(makeTender());
    assert.deepEqual(issuesOf(r), []);
  });

  it('un Dataset mínimo valida', () => {
    const r = DatasetSchema.safeParse(makeDataset());
    assert.deepEqual(issuesOf(r), []);
  });

  it('un Dataset vacío (sin licitaciones) también valida', () => {
    const r = DatasetSchema.safeParse(makeDataset([], []));
    assert.deepEqual(issuesOf(r), []);
  });

  it('acepta criterios con subcriterios recursivos y points_check coherente', () => {
    const items: Criterion[] = [
      { name: 'Precio', max_points: 60, kind: 'price', how_calculated: 'Fórmula del pliego', subcriteria: [], sources: [] },
      {
        name: 'Memoria técnica',
        max_points: 40,
        kind: 'judgment',
        how_calculated: 'Juicio de valor',
        min_threshold: { points: 20, text: 'Mínimo 20 puntos' },
        subcriteria: [
          { name: 'Metodología', max_points: 25, kind: 'judgment', how_calculated: '—', subcriteria: [], sources: [] },
          { name: 'Planificación', max_points: 15, kind: 'judgment', how_calculated: '—', subcriteria: [], sources: [] },
        ],
        sources: [],
      },
    ];
    const t = makeTender();
    t.criteria.items = items;
    t.criteria.declared_total = verified(100, [{ doc_type: 'PCAP', url: 'https://example.org/pcap.pdf', page: 12 }]);
    t.criteria.points_check = computePointsCheck(items, 100);
    assert.equal(t.criteria.points_check.matches, true);
    assert.deepEqual(issuesOf(TenderSchema.safeParse(t)), []);
  });

  it('el baremo no tiene por qué sumar 100', () => {
    const items: Criterion[] = [
      { name: 'Precio', max_points: 51, kind: 'price', how_calculated: 'x', subcriteria: [], sources: [] },
      { name: 'Mejoras', max_points: 49, kind: 'improvements', how_calculated: 'y', subcriteria: [], sources: [] },
    ];
    assert.equal(computePointsCheck(items, 110).matches, false);
    assert.equal(computePointsCheck(items, 100).matches, true);
    assert.equal(computePointsCheck(items, null).matches, null);
    assert.equal(computePointsCheck([{ max_points: null }, { max_points: 10 }], 10).matches, null);
  });

  it('acepta una dificultad completa calculada con computeGlobalDifficulty', () => {
    const t = makeTender();
    const scores = { technical_complexity: 4, solvency_admin: 6, integrations: 3, workload: 5, timeline: 2, bid_preparation: 7 } as const;
    t.difficulty.factors = DIFFICULTY_FACTOR_KEYS.map((key) => ({
      key,
      weight: DIFFICULTY_WEIGHTS[key],
      score: scores[key],
      justification: 'Justificación de prueba',
      references: [{ doc_type: 'PPT' as const, url: 'https://example.org/ppt.pdf', page: 3 }],
    }));
    const g = computeGlobalDifficulty(t.difficulty.factors);
    t.difficulty.global = { score: g.score, label: g.label };
    t.difficulty.status = g.status;
    assert.deepEqual(issuesOf(TenderSchema.safeParse(t)), []);
  });
});

describe('schema · Sourced', () => {
  const S = sourcedSchema(z.number());

  it('helpers por defecto: not_available con value null', () => {
    const s = notAvailable<number>();
    assert.deepEqual(s, { value: null, status: 'not_available', origin: 'official', sources: [] });
    assert.equal(S.safeParse(s).success, true);
    assert.equal(makeSourced<number>(null).status, 'not_available');
    assert.equal(makeSourced(5).status, 'pending_review', 'un valor nunca es verified por defecto');
  });

  it('verified exige value', () => {
    expectInvalid(S, { value: null, status: 'verified', origin: 'official', sources: [{ page: 1 }] }, 'value null');
  });

  it('verified oficial exige al menos una fuente', () => {
    expectInvalid(S, { value: 1, status: 'verified', origin: 'official', sources: [] }, 'al menos una fuente');
  });

  it('D-004: una procedencia debe identificar su fuente (doc_id o url)', () => {
    for (const bad of [{}, { page: 1 }, { doc_type: 'PCAP' }, { section: 'Cláusula 5', quote: 'texto' }]) {
      expectInvalid(S, { value: 1, status: 'verified', origin: 'official', sources: [bad] }, 'doc_id o url');
    }
    assert.equal(S.safeParse({ value: 1, status: 'verified', origin: 'official', sources: [{ url: 'https://example.org/a.pdf' }] }).success, true);
    const t = makeTender();
    t.documents = [{ id: 'doc-1', type: 'PCAP', title: 'PCAP', url_official: 'https://example.org/pcap.pdf', status: 'pending', analyzed: false }];
    t.money.vat_rate = verified(21, [{ doc_id: 'doc-1', page: 3 }]);
    assert.deepEqual(issuesOf(TenderSchema.safeParse(t)), []);
  });

  it('verified calculado (computed) puede no tener fuentes', () => {
    assert.equal(S.safeParse({ value: 1, status: 'verified', origin: 'computed', sources: [] }).success, true);
  });

  it('not_specified / not_available exigen value null', () => {
    expectInvalid(S, { value: 3, status: 'not_specified', origin: 'official', sources: [] }, 'debe tener value null');
    expectInvalid(S, { value: 3, status: 'not_available', origin: 'official', sources: [] }, 'debe tener value null');
    assert.equal(S.safeParse(notSpecified([{ doc_type: 'PCAP', url: 'https://example.org/pcap.pdf' }])).success, true);
  });

  it('rechaza claves desconocidas (objetos estrictos)', () => {
    expectInvalid(S, { value: 1, status: 'pending_review', origin: 'official', sources: [], extra: true }, '');
    const r = S.safeParse({ value: 1, status: 'pending_review', origin: 'official', sources: [], extra: true });
    assert.equal(r.success, false);
  });

  it('rechaza estados y orígenes fuera del vocabulario', () => {
    assert.equal(S.safeParse({ value: 1, status: 'ok', origin: 'official', sources: [] }).success, false);
    assert.equal(S.safeParse({ value: 1, status: 'pending_review', origin: 'ia', sources: [] }).success, false);
  });

  it('rechaza URL que no sean http(s) en la procedencia', () => {
    expectInvalid(S, { value: 1, status: 'pending_review', origin: 'official', sources: [{ url: 'javascript:alert(1)' }] }, 'sources.0.url');
  });
});

describe('schema · casos inválidos de Tender', () => {
  it('categoría fuera de la taxonomía', () => {
    const t = makeTender() as unknown as { basic: { categories: string[] } };
    t.basic.categories = ['web'];
    expectInvalid(TenderSchema, t, 'basic.categories.0');
  });

  it('fecha de publicación imposible', () => {
    expectInvalid(TenderSchema, makeTender({ publication_date_initial: '2026-02-30' }), 'basic.publication_date_initial');
  });

  it('código CPV mal formado', () => {
    expectInvalid(TenderSchema, makeTender({ cpv: [{ code: '7221200' }] }), 'basic.cpv.0.code');
  });

  it('deadline_iso sin zona horaria', () => {
    const d = makeTender().deadline;
    d.deadline_iso = verified('2026-12-10T14:00:00', [{ doc_type: 'ANUNCIO', url: 'https://example.org/a' }]);
    expectInvalid(DeadlineSchema, d, 'deadline_iso.value');
  });

  it('points_check incoherente con los criterios', () => {
    const c = clone(makeTender().criteria);
    c.items = [{ name: 'Precio', max_points: 100, kind: 'price', how_calculated: 'x', subcriteria: [], sources: [] }];
    c.declared_total = verified(100, [{ doc_type: 'PCAP', url: 'https://example.org/pcap.pdf' }]);
    c.points_check = { computed_sum: 90, declared_total: 100, matches: false };
    expectInvalid(CriteriaSchema, c, 'points_check');
  });

  it('subcriterio inválido dentro de la recursión', () => {
    const c = clone(makeTender().criteria) as unknown as { items: unknown[] };
    c.items = [{ name: 'A', max_points: 10, kind: 'judgment', how_calculated: '', subcriteria: [{ name: '', max_points: 5, kind: 'xx', how_calculated: '', subcriteria: [], sources: [] }], sources: [] }];
    const r = CriteriaSchema.safeParse(c);
    assert.equal(r.success, false);
    assert.ok(issuesOf(r).some((i) => i.startsWith('items.0.subcriteria.0.')));
  });

  it('la explicación normativa de la baja temeraria debe ser ai_generated', () => {
    const t = makeTender();
    (t.criteria as { abnormal_low: unknown }).abnormal_low = {
      value: { pliego_text: 'Se aplicará el art. 149 LCSP', legal_reference: 'art. 149 LCSP', normative_explanation: { text: 'x', origin: 'official' } },
      status: 'pending_review',
      origin: 'official',
      sources: [],
    };
    expectInvalid(TenderSchema, t, 'criteria.abnormal_low.value.normative_explanation.origin');
  });

  it('dificultad global incoherente con los factores', () => {
    const t = makeTender();
    t.difficulty.factors = DIFFICULTY_FACTOR_KEYS.map((key) => ({
      key,
      weight: DIFFICULTY_WEIGHTS[key],
      score: 5,
      justification: 'j',
      references: [{ doc_type: 'PPT' as const }],
    }));
    t.difficulty.status = 'final';
    t.difficulty.global = { score: 7, label: 'Difícil' };
    expectInvalid(TenderSchema, t, 'difficulty.global.score');
  });

  it('etiqueta de dificultad que no corresponde a la puntuación', () => {
    const t = makeTender();
    t.difficulty.technical = { score: 9, label: 'Fácil' };
    expectInvalid(TenderSchema, t, 'difficulty.technical.label');
  });

  it('peso de factor distinto del oficial', () => {
    const t = makeTender();
    const f = t.difficulty.factors[0];
    assert.ok(f);
    f.weight = 0.5;
    expectInvalid(TenderSchema, t, 'difficulty.factors.0.weight');
  });

  it('status final con factores sin puntuar', () => {
    const t = makeTender();
    t.difficulty.factors = t.difficulty.factors.map((f) =>
      f.key === 'timeline' ? f : { ...f, score: 5, justification: 'j', references: [{ doc_type: 'PPT' as const }] },
    );
    const g = computeGlobalDifficulty(t.difficulty.factors);
    assert.equal(g.status, 'provisional');
    t.difficulty.global = { score: g.score, label: g.label };
    t.difficulty.status = 'final';
    expectInvalid(TenderSchema, t, 'difficulty.status');
  });

  it('factor puntuado sin referencias', () => {
    const t = makeTender();
    const f = t.difficulty.factors[0];
    assert.ok(f);
    f.score = 3;
    f.justification = 'j';
    expectInvalid(TenderSchema, t, 'difficulty.factors.0.references');
  });

  it('doc_id que no existe en documents', () => {
    const t = makeTender();
    t.money.vat_rate = verified(21, [{ doc_id: 'no-existe', doc_type: 'PCAP' }]);
    expectInvalid(TenderSchema, t, 'money.vat_rate.sources.0.doc_id');
  });

  it('documento "downloaded" sin sha256', () => {
    const t = makeTender();
    t.documents = [{ id: 'd1', type: 'PCAP', title: 'PCAP', url_official: 'https://example.org/pcap.pdf', local_path: 'data/documents/d1.pdf', status: 'downloaded', analyzed: false }];
    expectInvalid(TenderSchema, t, 'documents.0.status');
  });

  it('flag de revisión desconocido', () => {
    const t = makeTender() as unknown as { review_flags: string[] };
    t.review_flags = ['otro'];
    expectInvalid(TenderSchema, t, 'review_flags.0');
  });
});

describe('schema · invariantes del Dataset', () => {
  it('presupuesto sin IVA superior al límite en tenders; el importe exacto del límite sí entra (D-031)', () => {
    expectInvalid(DatasetSchema, makeDataset([makeTender({}, 70_000.01)]), 'tenders.0.money.budget_without_tax.value');
    assert.equal(isSelectable(makeTender({}, 70_000), '2026-11-24', 70_000), true);
  });

  it('presupuesto null en tenders (debe ir a review)', () => {
    const t = makeTender();
    t.money.budget_without_tax = notAvailable();
    expectInvalid(DatasetSchema, makeDataset([t]), 'debe ir a review');
  });

  it('D-004: un presupuesto contradictory o pending_review no entra en tenders, pero sí en review', () => {
    const src = [{ doc_type: 'XML_PLACSP' as const, url: 'https://example.org/feed.atom' }];
    for (const build of [() => contradictory(50_000, src, 'El PCAP y el XML difieren'), () => pendingReview(50_000, src)]) {
      const t = makeTender();
      t.money.budget_without_tax = build();
      expectInvalid(DatasetSchema, makeDataset([t]), 'tenders.0.money.budget_without_tax.status');
      assert.equal(isSelectable(t, '2026-11-24', 70_000), false);
      const r = makeTender({ id: 'rev-amb' });
      r.money.budget_without_tax = build();
      r.review_flags = ['ambiguous_amount'];
      assert.deepEqual(issuesOf(DatasetSchema.safeParse(makeDataset([makeTender()], [r]))), []);
    }
    const ok = makeTender();
    assert.equal(isSelectable(ok, '2026-11-24', 70_000), true);
    assert.deepEqual(selectionIssues(ok, '2026-11-24', 70_000), []);
    const computedOk = makeTender();
    computedOk.money.budget_without_tax = computed(50_000, 'verified');
    assert.equal(isSelectable(computedOk, '2026-11-24', 70_000), true, 'no se exige origin official');
  });

  it('publicación inicial distinta de la fecha analizada', () => {
    expectInvalid(DatasetSchema, makeDataset([makeTender({ publication_date_initial: '2026-11-23' })]), 'tenders.0.basic.publication_date_initial');
  });

  it('review admite otras fechas e importes (rectificaciones, lotes)', () => {
    const r = makeTender({ id: 'rev-1', publication_date_initial: '2026-10-01' }, 250_000);
    r.review_flags = ['rectification_on_date'];
    assert.deepEqual(issuesOf(DatasetSchema.safeParse(makeDataset([makeTender()], [r]))), []);
  });

  it('ids duplicados entre tenders y review', () => {
    expectInvalid(DatasetSchema, makeDataset([makeTender()], [makeTender()]), 'id duplicado');
  });

  it('selected_count y pending_review_count deben cuadrar', () => {
    const d: Dataset = makeDataset();
    d.audit.selected_count = 5;
    expectInvalid(DatasetSchema, d, 'audit.selected_count');
    const d2: Dataset = makeDataset();
    d2.audit.pending_review_count = 1;
    expectInvalid(DatasetSchema, d2, 'audit.pending_review_count');
  });

  it('una fuente fallida debe explicar el error', () => {
    const d: Dataset = makeDataset();
    const src = d.audit.sources[0];
    assert.ok(src);
    src.status = 'failed';
    expectInvalid(DatasetSchema, d, 'audit.sources.0.error');
  });

  it('meta fija budget_basis y timezone', () => {
    const d = makeDataset() as unknown as { meta: Record<string, unknown> };
    d.meta['budget_basis'] = 'con_iva';
    expectInvalid(DatasetSchema, d, 'meta.budget_basis');
  });

  it('el Tender parseado conserva los datos (round-trip)', () => {
    const t: Tender = makeTender();
    const parsed = TenderSchema.parse(clone(t));
    assert.deepEqual(parsed, t);
  });
});

describe('schema · valoración para una persona sola (D-032)', () => {
  const obstacle = {
    requirement: 'Equipo mínimo de tres personas',
    why: 'Exige adscribir a la vez a un jefe de proyecto y dos desarrolladores.',
    sources: [{ doc_type: 'PCAP' as const, url: 'https://example.org/pcap.pdf', page: 4, quote: 'equipo mínimo de tres personas' }],
  };

  it('difficult exige obstáculos con fuente; viable y unknown no llevan obstáculos', () => {
    expectInvalid(SoloBidderSchema, { level: 'difficult', origin: 'ai_generated', summary: 'x', obstacles: [] }, 'exige al menos un obstáculo');
    expectInvalid(SoloBidderSchema, { level: 'viable', origin: 'ai_generated', summary: 'x', obstacles: [obstacle] }, 'no lleva obstáculos');
    expectInvalid(SoloBidderSchema, { level: 'difficult', origin: 'ai_generated', summary: 'x', obstacles: [{ ...obstacle, sources: [] }] }, 'al menos una fuente');
    expectInvalid(SoloBidderSchema, { level: 'viable', origin: 'official', summary: 'x', obstacles: [] }, 'origin');
    assert.equal(SoloBidderSchema.safeParse({ level: 'difficult', origin: 'ai_generated', summary: 'Pide un equipo.', obstacles: [obstacle] }).success, true);
  });

  it('es opcional en la solvencia y sus fuentes se comprueban como las demás', () => {
    const t = makeTender();
    assert.equal(t.solvency.solo_bidder, undefined);
    assert.deepEqual(issuesOf(TenderSchema.safeParse(t)), []);
    const bad = clone(t);
    bad.solvency.solo_bidder = { level: 'difficult', origin: 'ai_generated', summary: 'Pide un equipo.', obstacles: [{ ...obstacle, sources: [{ doc_id: 'no-existe', quote: 'equipo' }] }] };
    expectInvalid(TenderSchema, bad, 'doc_id "no-existe" no existe en documents');
  });
});
