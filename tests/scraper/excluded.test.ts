/**
 * «Excluidas» (Dataset.excluded) and review decisions (scraper/review-decisions.ts): contract
 * invariants, evidence checks of a decision, and how merge and the published file handle them.
 */
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import type { TextIndexEntry } from '../../analyzer/analysis/analyze.ts';
import { ReviewDecisionSchema, type ReviewDecision } from '../../analyzer/schemas.ts';
import { mergeDatasets } from '../../scraper/daily/core.ts';
import { datasetJson, rebuildMainDataset } from '../../scraper/daily/datasets.ts';
import { sha256 } from '../../scraper/lib/fs.ts';
import { checkReviewDecision, excludedFromDecision, officialHosts } from '../../scraper/review-decisions.ts';
import type { ScrapeItem } from '../../scraper/scrape.ts';
import { DatasetSchema, ExcludedTenderSchema, type Dataset, type ExcludedTender } from '../../src/lib/schema.ts';
import { EXCLUSION_REASON_LABELS } from '../../src/lib/taxonomy.ts';
import { clone, makeDataset, makeTender } from '../lib/helpers.ts';

const PAGE = 'https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=TEST';
const XML_DOC = 'https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?DocumentIdParam=ACTA';

function item(): ScrapeItem {
  return {
    key: 'placsp-1143-1',
    official_url: PAGE,
    publication: { initial: '2026-11-24' },
    relevance: { cpv_hits: [] },
    record: {
      link: PAGE,
      title: 'Servicio de comunicación corporativa mediante la web y la red social X',
      folder_id: 'CM 1/2026',
      entry_num: '1',
      party: { name: 'Órgano de prueba' },
      project: { name: 'Comunicación corporativa', cpv: ['79340000'], budget: { tax_exclusive: { value: 8000 }, estimated: { value: 8000 } } },
      lots: [],
      documents: [{ uri: XML_DOC, kind: 'notice' }],
    },
  } as unknown as ScrapeItem;
}

function decision(evidence: unknown[]): ReviewDecision {
  return ReviewDecisionSchema.parse({
    key: 'placsp-1143-1',
    fits: 'no',
    exclusion_reason: 'no_tic',
    rationale: 'Es comunicación institucional, sin desarrollo.',
    evidence,
    decided_by: 'Usuario (prueba)',
    decided_at: '2026-11-30T09:39:00+01:00',
    report: 'docs/agent-reports/RV-S.md',
  });
}

const external = (over: Record<string, unknown> = {}) => ({
  kind: 'external_document',
  document: 'Resolución de adjudicación',
  url: XML_DOC,
  page: 1,
  quote: 'administre, mantenga y actualice',
  sha256: 'a'.repeat(64),
  checked_at: '2026-11-30T09:01:56+01:00',
  ...over,
});

function excludedEntry(id: string, over: Partial<ExcludedTender> = {}): ExcludedTender {
  return {
    id,
    expediente: `EXP-${id}`,
    title: `Expediente ${id}`,
    contracting_body: 'Órgano de prueba',
    official_url: `https://example.org/${id}`,
    analysis_date: '2026-11-24',
    publication_date_initial: '2026-11-24',
    budget_without_tax: 1000,
    estimated_value: 1000,
    reason: 'hardware',
    reason_label: EXCLUSION_REASON_LABELS.hardware,
    stage: 'classify',
    explanation: 'Suministro de equipos.',
    explanation_origin: 'ai_generated',
    evidence: [],
    ...over,
  };
}

describe('contrato de «Excluidas»', () => {
  it('acepta una exclusión de clasificación y exige la etiqueta exacta del motivo', () => {
    assert.ok(ExcludedTenderSchema.safeParse(excludedEntry('a')).success);
    assert.equal(ExcludedTenderSchema.safeParse(excludedEntry('a', { reason_label: 'Otro texto' })).success, false);
  });

  it('una decisión de revisión necesita decision, pruebas y la explicación del revisor', () => {
    const base = excludedEntry('a', { stage: 'review_decision' });
    assert.equal(ExcludedTenderSchema.safeParse(base).success, false, 'sin decision');
    const ok = {
      ...base,
      explanation_origin: 'reviewer' as const,
      decision: { decided_by: 'Usuario', decided_at: '2026-11-30T09:39:00+01:00', report: 'docs/agent-reports/RV-S.md' },
      evidence: [{ kind: 'official_record' as const, document: 'Registro oficial · título', url: PAGE, quote: 'web', check: 'comprobada' }],
    };
    assert.ok(ExcludedTenderSchema.safeParse(ok).success);
    assert.equal(ExcludedTenderSchema.safeParse({ ...ok, evidence: [] }).success, false, 'sin pruebas');
    assert.equal(ExcludedTenderSchema.safeParse({ ...excludedEntry('b'), decision: ok.decision }).success, false, 'decision solo en review_decision');
  });

  it('un id no puede estar a la vez en revisión y en excluidas; las excluidas no superan discarded_count', () => {
    const t = makeTender({ id: 'dup' });
    const d = makeDataset([], [t]);
    d.audit.discarded_count = 5;
    d.excluded = [excludedEntry('dup')];
    assert.match(JSON.stringify(DatasetSchema.safeParse(d).error?.issues ?? []), /id duplicado/);
    const d2 = makeDataset();
    d2.excluded = [excludedEntry('x')];
    assert.match(JSON.stringify(DatasetSchema.safeParse(d2).error?.issues ?? []), /discarded_count/);
  });
});

describe('decisiones de revisión', () => {
  const root = mkdtempSync(path.join(tmpdir(), 'impulsax-decisions-'));
  after(() => rmSync(root, { recursive: true, force: true }));

  it('comprueba las citas del registro oficial', () => {
    const ok = checkReviewDecision(decision([{ kind: 'official_record', field: 'title', quote: 'comunicación corporativa mediante la web' }]), item(), []);
    assert.deepEqual(ok.problems, []);
    assert.equal(ok.evidence[0]!.kind, 'official_record');
    assert.equal(ok.evidence[0]!.url, PAGE);
    const bad = checkReviewDecision(decision([{ kind: 'official_record', field: 'title', quote: 'desarrollo de software' }]), item(), []);
    assert.match(bad.problems.join(' '), /no aparece literalmente/);
    const cpv = checkReviewDecision(decision([{ kind: 'official_record', field: 'cpv:72000000', quote: '72000000' }]), item(), []);
    assert.match(cpv.problems.join(' '), /no está en el expediente/);
  });

  it('solo admite documentos externos publicados en un dominio oficial del expediente', () => {
    assert.ok(officialHosts(item()).has('contrataciondelestado.es'));
    const ok = checkReviewDecision(decision([external()]), item(), []);
    assert.deepEqual(ok.problems, []);
    assert.match(ok.evidence[0]!.check, /enlazado en el registro oficial/);
    assert.match(ok.evidence[0]!.check, /SHA-256 aaaaaaaaaaaa/);
    const foreign = checkReviewDecision(decision([external({ url: 'https://example.com/acta.pdf' })]), item(), []);
    assert.match(foreign.problems.join(' '), /no está en un dominio oficial/);
  });

  it('comprueba la cita de un documento descargado en la página indicada', () => {
    const textRel = path.join('text', 'doc.json');
    mkdirSync(path.join(root, 'text'), { recursive: true });
    writeFileSync(
      path.join(root, textRel),
      JSON.stringify({ ok: true, page_texts: [{ page: 1, chars: 10, images: 0, text: 'Portada', tables: [] }, { page: 2, chars: 60, images: 0, text: 'incluyendo  la puesta a\n disposición de una plataforma', tables: [] }] }),
    );
    const text: TextIndexEntry[] = [
      { doc_id: 'legal-1', parent_doc_id: null, type: 'MEMORIA', title: 'Memoria', url_official: XML_DOC, local_path: 'x.pdf', sha256: 'b'.repeat(64), format: 'pdf', text_json: textRel, text_txt: null, ok: true, pages: 2, has_text: true, needs_ocr: false, note: null },
    ];
    const quote = 'incluyendo la puesta a disposición de una plataforma';
    const ok = checkReviewDecision(decision([{ kind: 'document', doc_id: 'legal-1', page: 2, quote }]), item(), text, root);
    assert.deepEqual(ok.problems, []);
    assert.equal(ok.evidence[0]!.page, 2);
    const wrongPage = checkReviewDecision(decision([{ kind: 'document', doc_id: 'legal-1', page: 1, quote }]), item(), text, root);
    assert.match(wrongPage.problems.join(' '), /no está en la página 1 .*sí en 2/);
    const missing = checkReviewDecision(decision([{ kind: 'document', doc_id: 'otro', page: 1, quote }]), item(), text, root);
    assert.match(missing.problems.join(' '), /no tiene texto extraído/);
  });

  it('la entrada de una decisión válida cumple el contrato', () => {
    const d = decision([external()]);
    const checked = checkReviewDecision(d, item(), []);
    const e = excludedFromDecision(d, item(), '2026-11-24', checked.evidence);
    assert.ok(ExcludedTenderSchema.safeParse(e).success);
    assert.equal(e.stage, 'review_decision');
    assert.equal(e.explanation_origin, 'reviewer');
    assert.equal(e.budget_without_tax, 8000);
  });
});

describe('merge con excluidas', () => {
  function on(date: string, review: string[] = [], excluded: ExcludedTender[] = []): Dataset {
    const d = makeDataset([], review.map((id) => makeTender({ id, publication_date_initial: date })));
    d.meta.analysis_date = date;
    d.meta.generated_at = `${date}T12:00:00+01:00`;
    d.excluded = excluded.map((e) => ({ ...e, analysis_date: date }));
    d.audit.discarded_count = d.excluded.length;
    return DatasetSchema.parse(d);
  }

  it('acumula las excluidas y, si un id cambia de apartado, gana la fecha más reciente', () => {
    const m = DatasetSchema.parse(mergeDatasets([on('2026-11-24', ['r'], [excludedEntry('x')]), on('2026-11-25', [], [excludedEntry('r'), excludedEntry('y')])]));
    assert.deepEqual(m.review.map((t) => t.basic.id), []);
    assert.deepEqual(m.excluded.map((e) => e.id), ['r', 'x', 'y']);
    assert.equal(m.excluded.find((e) => e.id === 'r')!.analysis_date, '2026-11-25');
    const back = DatasetSchema.parse(mergeDatasets([on('2026-11-24', [], [excludedEntry('x')]), on('2026-11-25', ['x'])]));
    assert.deepEqual(back.excluded, []);
    assert.deepEqual(back.review.map((t) => t.basic.id), ['x']);
  });

  it('rehace un acumulado publicado con la versión anterior del contrato (sin «excluded»)', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'impulsax-merge-'));
    try {
      const dir = path.join(root, 'processed');
      const d = on('2026-11-24', [], [excludedEntry('x')]);
      mkdirSync(path.join(dir, '2026-11-24'), { recursive: true });
      const json = datasetJson(d);
      writeFileSync(path.join(dir, '2026-11-24', 'tenders.json'), json);
      writeFileSync(path.join(dir, '2026-11-24', 'quality-checks.json'), JSON.stringify({ analysis_date: '2026-11-24', dataset_sha256: sha256(json), summary: { failed_errors: 0 } }));
      const target = path.join(root, 'tenders.json');
      const old: Record<string, unknown> = clone(d);
      delete old['excluded'];
      writeFileSync(target, JSON.stringify(old));
      const r = await rebuildMainDataset(dir, target);
      assert.equal(r.changed, true);
      assert.deepEqual(DatasetSchema.parse(JSON.parse(readFileSync(target, 'utf8'))).excluded.map((e) => e.id), ['x']);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
