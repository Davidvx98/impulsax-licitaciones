/**
 * Daily update (scraper/daily): date planning, accumulated dataset, acceptance by audit,
 * status of the header and the restricted headless Claude session. No network, no AI.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import {
  DAILY_ENABLED_SINCE,
  dateResult,
  initialStatus,
  MERGED_DISCARDED_LOG_PATH,
  mergeDatasets,
  nextStatus,
  planDates,
  publicationResults,
  runOutcome,
  summaryMarkdown,
} from '../../scraper/daily/core.ts';
import { acceptanceProblem, acceptedDates, datasetJson, datasetSha256, rebuildMainDataset } from '../../scraper/daily/datasets.ts';
import { agentArgs, agentPrompt } from '../../scraper/daily/run.ts';
import { sha256 } from '../../scraper/lib/fs.ts';
import { DailyStatusSchema, DatasetSchema, type Dataset, type Tender } from '../../src/lib/schema.ts';
import { clone, makeDataset, makeTender } from '../lib/helpers.ts';

function tenderOn(date: string, id: string, budget = 50_000): Tender {
  return makeTender({ id, publication_date_initial: date }, budget);
}

function datasetOn(date: string, tenders: Tender[], review: Tender[] = [], generatedAt = `${date}T12:00:00+01:00`): Dataset {
  const d = makeDataset(tenders, review);
  d.meta.analysis_date = date;
  d.meta.generated_at = generatedAt;
  d.discarded_log_path = `data/processed/${date}/discarded.json`;
  return DatasetSchema.parse(d);
}

describe('planDates', () => {
  it('procesa ayer y nunca hoy', () => {
    assert.deepEqual(planDates({ today: '2026-12-02', processed: ['2026-11-24', '2026-11-25', '2026-11-26', '2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30'] }), ['2026-12-01']);
  });
  it('no hace nada si ayer ya está procesado', () => {
    assert.deepEqual(planDates({ today: '2026-11-26', processed: ['2026-11-25'] }), []);
  });
  it('recupera los días que faltan, los más recientes primero y como mucho maxDates, en orden creciente', () => {
    const plan = planDates({ today: '2026-12-01', processed: ['2026-11-24'], maxDates: 3 });
    assert.deepEqual(plan, ['2026-11-28', '2026-11-29', '2026-11-30']);
    const next = planDates({ today: '2026-12-02', processed: ['2026-11-24', ...plan], maxDates: 3 });
    assert.deepEqual(next, ['2026-11-26', '2026-11-27', '2026-12-01']);
  });
  it('respeta la fecha de inicio (since) y la ventana de reintentos (lookback)', () => {
    assert.deepEqual(planDates({ today: '2026-11-27', processed: [], since: '2026-11-25', maxDates: 10 }), ['2026-11-25', '2026-11-26']);
    assert.deepEqual(planDates({ today: '2026-12-20', processed: [], since: '2026-11-25', lookbackDays: 2, maxDates: 10 }), ['2026-12-18', '2026-12-19']);
  });
  it('con --date procesa exactamente esa fecha, aunque ya esté hecha', () => {
    assert.deepEqual(planDates({ today: '2026-12-02', processed: ['2026-11-24'], explicit: '2026-11-24' }), ['2026-11-24']);
    for (const explicit of ['2026-12-02', '2026-12-03']) {
      assert.throws(() => planDates({ today: '2026-12-02', processed: [], explicit }), /ya terminada/);
    }
  });
  it('cruza bien el cambio de mes y de año', () => {
    assert.deepEqual(planDates({ today: '2027-01-01', processed: [], since: '2026-12-30', maxDates: 5 }), ['2026-12-30', '2026-12-31']);
  });
});

describe('mergeDatasets', () => {
  it('con un solo dataset lo devuelve tal cual (mismo JSON)', () => {
    const d = datasetOn('2026-11-24', [tenderOn('2026-11-24', 'a')]);
    assert.equal(datasetJson(mergeDatasets([d])), datasetJson(d));
  });

  it('acumula varias fechas en un dataset válido del contrato', () => {
    const d1 = datasetOn('2026-11-24', [tenderOn('2026-11-24', 'a')], [tenderOn('2026-11-24', 'r1', 90_000)]);
    const d2 = datasetOn('2026-11-25', [tenderOn('2026-11-25', 'b'), tenderOn('2026-11-25', 'c')]);
    d2.audit.discarded_count = 7;
    d1.audit.discarded_count = 3;
    d1.audit.discard_reasons = [{ reason: 'sin_senal_tic', count: 3 }];
    d2.audit.discard_reasons = [{ reason: 'sin_senal_tic', count: 5 }, { reason: 'anulada', count: 2 }];
    const m = DatasetSchema.parse(mergeDatasets([d2, d1]));
    assert.deepEqual(m.meta.analysis_dates, ['2026-11-24', '2026-11-25']);
    assert.equal(m.meta.analysis_date, '2026-11-25');
    assert.deepEqual(m.tenders.map((t) => t.basic.id), ['a', 'b', 'c']);
    assert.deepEqual(m.review.map((t) => t.basic.id), ['r1']);
    assert.equal(m.audit.selected_count, 3);
    assert.equal(m.audit.pending_review_count, 1);
    assert.equal(m.audit.discarded_count, 10);
    assert.deepEqual(m.audit.discard_reasons, [{ reason: 'sin_senal_tic', count: 8 }, { reason: 'anulada', count: 2 }]);
    assert.equal(m.audit.sources.length, 2);
    assert.ok(m.audit.sources[0]!.name.endsWith('(24/11/2026)'));
    assert.ok(m.audit.coverage_limitations.every((l) => /^\d{2}\/\d{2}\/\d{4}: /.test(l)));
    assert.equal(m.discarded_log_path, MERGED_DISCARDED_LOG_PATH);
    assert.equal(m.meta.generated_at, '2026-11-25T12:00:00+01:00');
  });

  it('un expediente que vuelve a salir otro día se queda con la versión más reciente y se avisa', () => {
    const t1 = tenderOn('2026-11-24', 'x');
    const t2 = clone(t1);
    t2.basic.title_short = 'Versión rectificada';
    const d1 = datasetOn('2026-11-24', [t1]);
    const d2 = datasetOn('2026-11-25', [], [t2]);
    const m = DatasetSchema.parse(mergeDatasets([d1, d2]));
    assert.equal(m.tenders.length, 0);
    assert.equal(m.review.length, 1);
    assert.equal(m.review[0]!.basic.title_short, 'Versión rectificada');
    assert.equal(m.audit.duplicates_removed, 1);
    assert.ok(m.audit.coverage_limitations.some((l) => l.includes('más de una fecha') && l.includes('x')));
  });

  it('rechaza dos datasets de la misma fecha o con límites de presupuesto distintos', () => {
    const d1 = datasetOn('2026-11-24', [tenderOn('2026-11-24', 'a')]);
    assert.throws(() => mergeDatasets([d1, clone(d1)]), /misma fecha/);
    const d2 = datasetOn('2026-11-25', []);
    d2.meta.max_budget = 100_000;
    assert.throws(() => mergeDatasets([d1, d2]), /límites de presupuesto distintos/);
    assert.throws(() => mergeDatasets([]), /ningún dataset/);
  });
});

describe('contrato del dataset acumulado', () => {
  const base = (): Dataset => mergeDatasets([datasetOn('2026-11-24', [tenderOn('2026-11-24', 'a')]), datasetOn('2026-11-25', [tenderOn('2026-11-25', 'b')])]);

  it('una seleccionada publicada en una fecha no cubierta no es válida', () => {
    const d = base();
    d.tenders[0]!.basic.publication_date_initial = '2026-11-23';
    const r = DatasetSchema.safeParse(d);
    assert.equal(r.success, false);
  });
  it('analysis_dates debe ir en orden creciente y acabar en analysis_date', () => {
    const d = base();
    d.meta.analysis_dates = ['2026-11-25', '2026-11-24'];
    assert.equal(DatasetSchema.safeParse(d).success, false);
    const e = base();
    e.meta.analysis_date = '2026-11-24';
    assert.equal(DatasetSchema.safeParse(e).success, false);
  });
});

describe('aceptación por auditoría y merge', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'impulsax-daily-'));
  after(() => rmSync(root, { recursive: true, force: true }));

  function writeDate(dir: string, d: Dataset, audit: { failed?: number; sha?: string | null } = {}): void {
    const dateDir = path.join(dir, d.meta.analysis_date);
    mkdirSync(dateDir, { recursive: true });
    const json = datasetJson(d);
    writeFileSync(path.join(dateDir, 'tenders.json'), json);
    if (audit.sha === null) return;
    writeFileSync(
      path.join(dateDir, 'quality-checks.json'),
      JSON.stringify({ analysis_date: d.meta.analysis_date, dataset_sha256: audit.sha ?? sha256(json), summary: { checks: 1, passed: 1, failed_errors: audit.failed ?? 0, failed_warnings: 0 } }),
    );
  }

  it('solo publica las fechas cuya auditoría pasó sobre ese mismo archivo', async () => {
    const dir = path.join(root, 'processed');
    writeDate(dir, datasetOn('2026-11-24', [tenderOn('2026-11-24', 'a')]));
    writeDate(dir, datasetOn('2026-11-25', [tenderOn('2026-11-25', 'b')]), { failed: 1 });
    writeDate(dir, datasetOn('2026-11-26', [tenderOn('2026-11-26', 'c')]), { sha: 'otro' });
    writeDate(dir, datasetOn('2026-11-27', [tenderOn('2026-11-27', 'd')]), { sha: null });
    writeDate(dir, datasetOn('2026-11-28', [tenderOn('2026-11-28', 'e')]));
    assert.deepEqual(acceptedDates(dir), ['2026-11-24', '2026-11-28']);
    assert.match(acceptanceProblem('2026-11-25', dir) ?? '', /nivel error/);
    assert.match(acceptanceProblem('2026-11-26', dir) ?? '', /cambió después de la auditoría/);
    assert.match(acceptanceProblem('2026-11-27', dir) ?? '', /falta la auditoría/);

    const target = path.join(root, 'tenders.json');
    const first = await rebuildMainDataset(dir, target);
    assert.deepEqual(first.dates, ['2026-11-24', '2026-11-28']);
    assert.equal(first.changed, true);
    assert.equal(first.skipped.length, 3);
    const written = DatasetSchema.parse(JSON.parse(readFileSync(target, 'utf8')));
    assert.deepEqual(written.tenders.map((t) => t.basic.id), ['a', 'e']);
    const again = await rebuildMainDataset(dir, target);
    assert.equal(again.changed, false, 'idempotente: sin cambios no reescribe');
  });

  it('una copia con CRLF (checkout de Windows) sigue aceptada; un cambio de contenido no', () => {
    const dir = path.join(root, 'crlf');
    const d = datasetOn('2026-11-24', [tenderOn('2026-11-24', 'a')]);
    writeDate(dir, d, { sha: datasetSha256(datasetJson(d)) });
    const file = path.join(dir, '2026-11-24', 'tenders.json');
    writeFileSync(file, datasetJson(d).replace(/\n/g, '\r\n'));
    assert.equal(acceptanceProblem('2026-11-24', dir), null);
    writeFileSync(file, datasetJson(d).replace('"a"', '"b"'));
    assert.match(acceptanceProblem('2026-11-24', dir) ?? '', /cambió después de la auditoría/);
  });

  it('sin ninguna fecha aceptada no toca el archivo publicado', async () => {
    const dir = path.join(root, 'empty');
    mkdirSync(dir, { recursive: true });
    const target = path.join(root, 'untouched.json');
    writeFileSync(target, 'previo');
    const r = await rebuildMainDataset(dir, target);
    assert.equal(r.changed, false);
    assert.equal(readFileSync(target, 'utf8'), 'previo');
  });

  it('una auditoría nula o con errores negativos deja la fecha pendiente', () => {
    const dir = path.join(root, 'invalid-qc');
    const date = '2026-11-24';
    const dataset = datasetOn(date, []);
    const sha = datasetSha256(datasetJson(dataset));
    writeDate(dir, dataset, { sha });
    const file = path.join(dir, date, 'quality-checks.json');
    for (const qc of [null, { analysis_date: date, dataset_sha256: sha, summary: { failed_errors: -1 } }]) {
      writeFileSync(file, JSON.stringify(qc));
      assert.deepEqual(acceptedDates(dir), []);
    }
  });
});

describe('estado diario (cabecera de la web)', () => {
  const run = (results: ReturnType<typeof dateResult>[]) => ({ startedAt: '2026-12-01T08:00:05+01:00', finishedAt: '2026-12-01T08:20:00+01:00', trigger: 'schedule' as const, results });

  it('el estado inicial es válido y dice que aún no se ha ejecutado', () => {
    const s = DailyStatusSchema.parse(initialStatus());
    assert.equal(s.last_run, null);
    assert.equal(s.enabled_since, DAILY_ENABLED_SINCE);
    assert.equal(s.schedule.local_time, '08:00');
  });

  it('resultado por fecha: nuevas, ninguna o fallo con su motivo', () => {
    assert.deepEqual(dateResult('2026-11-30', datasetOn('2026-11-30', [tenderOn('2026-11-30', 'a')])), { date: '2026-11-30', outcome: 'new', selected: 1, review: 0 });
    assert.equal(dateResult('2026-11-29', datasetOn('2026-11-29', [])).outcome, 'none');
    const f = dateResult('2026-11-28', null, 'scrape terminó con código 1');
    assert.equal(f.outcome, 'failed');
    assert.equal(f.message, 'scrape terminó con código 1');
  });

  it('resultado global', () => {
    const ok = dateResult('2026-11-30', datasetOn('2026-11-30', [tenderOn('2026-11-30', 'a')]));
    const none = dateResult('2026-11-29', datasetOn('2026-11-29', []));
    const bad = dateResult('2026-11-28', null, 'x');
    assert.equal(runOutcome([]), 'up_to_date');
    assert.equal(runOutcome([none]), 'none');
    assert.equal(runOutcome([none, ok]), 'new');
    assert.equal(runOutcome([ok, bad]), 'partial');
    assert.equal(runOutcome([bad]), 'failed');
  });

  it('un merge bloqueado no anuncia nuevas y explica el día que requiere reparación', () => {
    const ok = dateResult('2026-11-30', datasetOn('2026-11-30', [tenderOn('2026-11-30', 'a')]));
    const error = dateResult('2026-11-29', null, 'scrape falló');
    const blocked = [{ date: '2026-11-24', reason: 'falta audit' }];
    assert.deepEqual(publicationResults([ok], []), [ok]);
    const results = publicationResults([ok, error], blocked);
    assert.deepEqual(results.map((r) => r.date), [ok.date, error.date, blocked[0]!.date]);
    assert.equal(runOutcome(results), 'failed');
    assert.equal(results[0]!.selected, 0);
    assert.match(results[0]!.message!, /24\/11\/2026: falta audit/);
    assert.deepEqual(results[1], error);
    assert.equal(nextStatus(null, run(results)).last_new, null);
    assert.equal(runOutcome(publicationResults([], blocked)), 'failed');
  });

  it('la cabecera conserva la fecha más reciente y muestra solo los conteos de ese día', () => {
    const first = dateResult('2026-11-25', datasetOn('2026-11-25', [tenderOn('2026-11-25', 'a')]));
    const later = dateResult('2026-11-29', datasetOn('2026-11-29', [], [tenderOn('2026-11-29', 'b')]));
    const initial = nextStatus(null, run([later, first]));
    assert.deepEqual(initial.last_new, { date: later.date, selected: 0, review: 1, found_at: initial.last_run!.finished_at });
    assert.deepEqual(nextStatus(initial, run([first])).last_new, initial.last_new);
  });

  it('last_new solo avanza cuando hay nuevas; el estado cumple el contrato', () => {
    const withNew = DailyStatusSchema.parse(nextStatus(initialStatus(), run([dateResult('2026-11-30', datasetOn('2026-11-30', [tenderOn('2026-11-30', 'a')], [tenderOn('2026-11-30', 'r', 90_000)]))])));
    assert.deepEqual(withNew.last_new, { date: '2026-11-30', found_at: '2026-12-01T08:20:00+01:00', selected: 1, review: 1 });
    const quiet = DailyStatusSchema.parse(nextStatus(withNew, run([dateResult('2026-12-01', datasetOn('2026-12-01', []))])));
    assert.equal(quiet.last_run?.outcome, 'none');
    assert.deepEqual(quiet.last_new, withNew.last_new);
    const idle = DailyStatusSchema.parse(nextStatus(quiet, run([])));
    assert.equal(idle.last_run?.outcome, 'up_to_date');
    assert.match(summaryMarkdown(quiet), /Sin licitaciones nuevas/);
  });

  it('el contrato rechaza estados incoherentes', () => {
    const s = nextStatus(null, run([]));
    s.last_run!.outcome = 'none';
    assert.equal(DailyStatusSchema.safeParse(s).success, false);
    const bad = nextStatus(null, run([{ date: '2026-11-30', outcome: 'new', selected: 0, review: 0 }]));
    assert.equal(DailyStatusSchema.safeParse(bad).success, false);
  });
});

describe('sesión de Claude sin supervisión', () => {
  it('solo puede escribir los juicios de su fecha y su informe, y ejecutar su validación', () => {
    const args = agentArgs('classify', '2026-11-30', 70_000, { python: '.venv/bin/python' });
    const allowed = args.slice(args.indexOf('--allowedTools') + 1);
    assert.deepEqual(allowed, [
      'Read',
      'Glob',
      'Grep',
      'Agent',
      'Edit(./data/processed/2026-11-30/ai/classification-draft/**)',
      'Edit(./data/processed/2026-11-30/ai/classification/**)',
      'Edit(./docs/agent-reports/daily/2026-11-30-classify.md)',
      'Bash(pnpm run classify --date=2026-11-30 --max-budget=70000:*)',
    ]);
    assert.ok(args.includes('dontAsk'));
    assert.ok(!allowed.some((a) => /WebFetch|WebSearch|^Bash$|^Edit$|^Write/.test(a)));
    const disallowed = args.slice(args.indexOf('--disallowedTools') + 1, args.indexOf('--allowedTools'));
    assert.deepEqual(disallowed, ['WebFetch', 'WebSearch']);
    assert.equal(args[args.indexOf('--model') + 1], 'claude-sonnet-5-5');
    assert.equal(args[args.indexOf('--effort') + 1], 'high');
  });

  it('el análisis añade solo el renderizado de páginas y la validación con --keys', () => {
    const allowed = agentArgs('analyze', '2026-11-30', 70_000, { python: '.venv/bin/python', maxUsd: '12' });
    assert.ok(allowed.includes('Bash(pnpm run analyze --date=2026-11-30 --max-budget=70000:*)'));
    assert.ok(allowed.includes('Bash(.venv/bin/python -I analyzer/pdf/extract_text.py render:*)'));
    assert.ok(allowed.includes('Edit(./data/processed/2026-11-30/ai/analysis/**)'));
    assert.equal(allowed[allowed.indexOf('--max-budget-usd') + 1], '12');
  });

  it('los prompts quedan sin marcadores y fijan la fecha y las reglas de seguridad', () => {
    for (const kind of ['classify', 'analyze'] as const) {
      const p = agentPrompt(kind, '2026-11-30', 70_000, '.venv/bin/python');
      assert.ok(!p.includes('{{'), kind);
      assert.ok(p.includes('data/processed/2026-11-30/'), kind);
      assert.ok(p.includes(`--date=2026-11-30 --max-budget=70000`), kind);
      assert.match(p, /no fiables/, kind);
      assert.match(p, /No\*\* sigas el protocolo de inicio/, kind);
    }
  });
});
