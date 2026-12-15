/**
 * Build-time helpers of the web, checked on the FICTITIOUS fixture
 * (tests/fixtures/sample-dataset.json): contract validity, mapping to filter records
 * (including the closing date without hour), header statistics, filter options and the
 * points distribution of the award criteria.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { pointsDistribution } from '../../src/lib/criteria.ts';
import { buildFilterOptions } from '../../src/lib/filter-options.ts';
import { formatDateTime } from '../../src/lib/format.ts';
import { closingDateOf, tenderKey, toFilterRecord, toInlineJson } from '../../src/lib/records.ts';
import { DatasetSchema, type Criterion } from '../../src/lib/schema.ts';
import { computeStats } from '../../src/lib/stats.ts';
import { DEFAULT_SORT, deadlineState, sortRecords } from '../../src/scripts/filter-core.ts';
import { FAKE, SAMPLE_DATASET_PATH, buildSampleDataset, serializeSampleDataset } from '../fixtures/make-sample-dataset.ts';

const dataset = buildSampleDataset();
const records = dataset.tenders.map((t, i) => toFilterRecord(t, tenderKey(i)));
const byExp = (exp: string) => {
  const r = records.find((x) => x.expediente === exp);
  assert.ok(r, exp);
  return r;
};

describe('fixture ficticio', () => {
  it('cumple el contrato de datos y coincide con su generador', () => {
    const onDisk = readFileSync(SAMPLE_DATASET_PATH, 'utf8');
    assert.equal(onDisk, serializeSampleDataset(), 'regenerar con: pnpm exec tsx tests/fixtures/make-sample-dataset.ts');
    const parsed = DatasetSchema.safeParse(JSON.parse(onDisk));
    assert.ok(parsed.success, parsed.success ? '' : parsed.error.message);
  });

  it('todo está marcado como ficticio', () => {
    for (const t of [...dataset.tenders, ...dataset.review]) {
      assert.ok(t.basic.title_full.includes(FAKE), t.basic.id);
      assert.ok(t.basic.official_url.startsWith('https://example.org/'), t.basic.id);
    }
  });
});

describe('records · toFilterRecord', () => {
  it('fecha de cierre sin hora: conserva el día, sin instante y sin «sin fecha»', () => {
    const t8 = dataset.tenders.find((t) => t.basic.id === 'ficticio-t8');
    assert.ok(t8);
    assert.equal(t8.deadline.time.value, null);
    assert.equal(t8.deadline.deadline_iso.value, null);
    const r = byExp('FICT-2026/T8');
    assert.equal(r.deadline, null);
    assert.equal(r.closingDate, '2026-12-18');
    assert.equal(r.timezone, null);
    assert.equal(deadlineState(r, Date.parse('2026-12-01T10:00:00+01:00')), 'abierto');
    assert.equal(deadlineState(r, Date.parse('2026-12-18T09:00:00+01:00')), 'hoy_sin_hora');
    assert.equal(deadlineState(r, Date.parse('2026-12-19T09:00:00+01:00')), 'cerrado');
  });

  it('instante sin fecha local: el día se deduce del instante en la zona del dataset', () => {
    const t7 = dataset.tenders.find((t) => t.basic.id === 'ficticio-t7');
    assert.ok(t7);
    assert.equal(t7.deadline.date.value, null);
    assert.equal(closingDateOf(t7), '2026-12-15');
  });

  it('Canarias: la fecha local es la del pliego, con su zona', () => {
    const r = byExp('FICT-2026/T5');
    assert.equal(r.closingDate, '2027-01-12');
    assert.equal(r.timezone, 'Atlantic/Canary');
  });

  it('copia los campos de filtrado del dato validado', () => {
    const r = byExp('FICT-2026/T1');
    assert.equal(r.budget, 45000);
    assert.equal(r.durationMonths, 12);
    assert.equal(r.autonomousCommunity, 'Comunidad de Madrid');
    assert.deepEqual(r.categories, ['desarrollo_web', 'mantenimiento']);
    assert.equal(r.status, 'PUB');
    assert.equal(r.deadline, '2026-12-15T14:00:00+01:00');
  });

  it('orden inicial: primero las que puede hacer una persona sola (D-032); en cada grupo, dificultad ascendente e indeterminadas al final', () => {
    const sorted = sortRecords(records, DEFAULT_SORT, Date.parse('2026-12-01T10:00:00+01:00'));
    const hard = sorted.findIndex((r) => r.soloDifficult);
    assert.ok(hard > 0, 'el fixture tiene una difícil para una persona sola');
    assert.ok(sorted.slice(hard).every((r) => r.soloDifficult));
    const order = sorted.slice(0, hard).map((r) => r.global);
    const known = order.filter((g) => g !== null);
    assert.deepEqual(known, [...known].sort((a, b) => (a as number) - (b as number)));
    assert.equal(order.at(-1), null);
  });

  it('toInlineJson no puede cerrar el <script> que lo contiene', () => {
    const json = toInlineJson({ text: '</script><script>alert(1)</script> ' });
    assert.ok(!json.includes('<'));
    assert.ok(!json.includes(' '));
    assert.deepEqual(JSON.parse(json), { text: '</script><script>alert(1)</script> ' });
  });
});

describe('stats · cabecera', () => {
  it('se calcula con los datos del dataset', () => {
    const s = computeStats(dataset);
    assert.equal(s.tenderCount, dataset.tenders.length);
    assert.equal(s.reviewCount, dataset.review.length);
    const sum = dataset.tenders.reduce((acc, t) => acc + (t.money.budget_without_tax.value ?? 0), 0);
    assert.equal(s.budgetTotal, sum);
    assert.equal(s.fullyVerified, dataset.tenders.filter((t) => t.verification.level === 'fully_verified').length);
    const low = dataset.tenders.filter((t) => t.difficulty.global.score !== null && Math.round(t.difficulty.global.score) <= 4).length;
    assert.equal(s.lowDifficulty, low);
    assert.equal(s.undeterminedDifficulty, dataset.tenders.filter((t) => t.difficulty.global.score === null).length);
  });
});

describe('filter-options', () => {
  it('cuenta cada opción con los registros reales', () => {
    const o = buildFilterOptions(records, new Map(dataset.tenders.map((t) => [t.basic.status.code, t.basic.status.label])));
    assert.equal(o.categories.find((c) => c.value === 'software')?.count, records.filter((r) => r.categories.includes('software')).length);
    assert.equal(o.global.reduce((n, b) => n + b.count, 0), records.length);
    assert.equal(o.durations.reduce((n, b) => n + b.count, 0), records.length);
    assert.equal(o.communities.reduce((n, c) => n + c.count, 0), records.length);
    assert.deepEqual(o.closingRange, { min: '2026-11-27', max: '2027-01-12' });
    assert.ok(o.statuses.some((s) => s.value === 'EV' && s.label === 'Pendiente de adjudicación'));
  });
});

describe('criteria · reparto de puntos', () => {
  const c = (kind: Criterion['kind'], max_points: number | null): Criterion => ({
    name: kind,
    kind,
    max_points,
    how_calculated: '',
    subcriteria: [],
    sources: [],
  });

  it('agrupa precio, técnica, mejoras y otros sobre los puntos conocidos (no presupone 100)', () => {
    const d = pointsDistribution([c('price', 35), c('judgment', 15), c('improvements', 5), c('experience', 5), c('automatic', null)]);
    assert.equal(d.knownTotal, 60);
    assert.equal(d.unknownCount, 1);
    assert.deepEqual(
      d.shares.map((s) => [s.group, s.points, s.percent]),
      [
        ['precio', 35, 58.3],
        ['tecnica', 15, 25],
        ['mejoras', 5, 8.3],
        ['otros', 5, 8.3],
      ],
    );
  });

  it('sin puntos conocidos no inventa porcentajes', () => {
    const d = pointsDistribution([c('price', null)]);
    assert.equal(d.knownTotal, 0);
    assert.ok(d.shares.every((s) => s.percent === 0));
  });
});

describe('format', () => {
  it('formatDateTime no rompe la compilación con una zona desconocida', () => {
    assert.equal(formatDateTime('2026-12-15T14:00:00+01:00'), '15/12/2026, 14:00');
    assert.equal(formatDateTime('2026-12-15T14:00:00+01:00', 'Atlantic/Canary'), '15/12/2026, 13:00');
    assert.equal(formatDateTime('2026-12-15T14:00:00+01:00', 'Mars/Olympus'), '15/12/2026, 14:00');
  });
});
