/**
 * Daily update with the Gemini API (D-023): REST client, validation of the answers, repair
 * rounds and files written. No network: the client gets a fake fetch and the tasks a fake client.
 */
import assert from 'node:assert/strict';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { classifyItem, type QueueItem } from '../../analyzer/classification/classify.ts';
import { PATHS } from '../../scraper/config.ts';
import { backoffMs, GeminiClient, GeminiError, parseJsonText, parseResponse, requestBody, serverRetryDelayMs, type GeminiLike, type GeminiRequest, type GeminiResult } from '../../scraper/daily/gemini.ts';
import { analyzeSystemPrompt, buildJudgment, checkJudgment, classifySystemPrompt, documentParts, geminiAnalyze, geminiClassify, type AnalysisQueueItem } from '../../scraper/daily/gemini-tasks.ts';
import { aiConfig, geminiReady } from '../../scraper/daily/run.ts';
import type { Logger } from '../../scraper/lib/log.ts';
import type { ScrapeItem } from '../../scraper/scrape.ts';

const DATE = '2026-11-30';
const KEY = 'test-fake-api-key-123';
const tmpRoots: string[] = [];
after(() => {
  for (const d of tmpRoots) rmSync(d, { recursive: true, force: true });
});

const silentLog = { info() {}, warn() {}, error() {} } as unknown as Logger;

function tempRoot(): string {
  const d = mkdtempSync(path.join(tmpdir(), 'impulsax-gemini-'));
  tmpRoots.push(d);
  return d;
}

function writeJson(file: string, value: unknown): void {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, JSON.stringify(value, null, 2));
}

function okResponse(text: string, model = 'gemini-test-001'): Response {
  return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }], usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 }, modelVersion: model }), { status: 200 });
}

/** Fake client: answers each generate() with the next scripted function. */
class FakeGemini implements GeminiLike {
  readonly requests: GeminiRequest[] = [];
  readonly checked: string[] = [];
  constructor(private readonly script: ((req: GeminiRequest) => string | Error)[]) {}
  async generate(req: GeminiRequest): Promise<GeminiResult> {
    this.requests.push(req);
    const next = this.script.shift();
    if (!next) throw new Error('respuesta no prevista');
    const out = next(req);
    if (out instanceof Error) throw out;
    return { text: out, model: req.model === 'draft-model' ? 'draft-model-001' : 'verify-model-001', usage: { prompt: 100, output: 50, thoughts: 0 } };
  }
  async checkModel(model: string): Promise<void> {
    this.checked.push(model);
  }
}

describe('cliente REST de Gemini', () => {
  it('pide JSON, con instrucciones de sistema y un único turno de usuario', () => {
    const body = requestBody({ model: 'm', system: 'S', parts: [{ text: 'U' }], maxOutputTokens: 100 }) as Record<string, any>;
    assert.deepEqual(body['systemInstruction'], { parts: [{ text: 'S' }] });
    assert.deepEqual(body['contents'], [{ role: 'user', parts: [{ text: 'U' }] }]);
    assert.equal(body['generationConfig'].responseMimeType, 'application/json');
    assert.equal(body['generationConfig'].maxOutputTokens, 100);
  });

  it('descarta las partes de razonamiento y rechaza respuestas bloqueadas o cortadas', () => {
    const r = parseResponse({ candidates: [{ content: { parts: [{ text: 'pienso…', thought: true }, { text: '{"a":1}' }] }, finishReason: 'STOP' }], modelVersion: 'gemini-x-002' }, 'gemini-x');
    assert.equal(r.text, '{"a":1}');
    assert.equal(r.model, 'gemini-x-002');
    assert.throws(() => parseResponse({ candidates: [{ content: { parts: [{ text: '{' }] }, finishReason: 'MAX_TOKENS' }] }, 'm'), /máximo de tokens/);
    assert.throws(() => parseResponse({ promptFeedback: { blockReason: 'SAFETY' } }, 'm'), /bloqueó/);
    assert.throws(() => parseResponse({ candidates: [] }, 'm'), /ninguna respuesta/);
  });

  it('lee JSON con o sin bloque de código y el retraso que sugiere el servidor', () => {
    assert.deepEqual(parseJsonText('```json\n{"a":1}\n```'), { a: 1 });
    assert.deepEqual(parseJsonText(' {"a":2} '), { a: 2 });
    assert.equal(serverRetryDelayMs('{"error":{"details":[{"retryDelay":"37s"}]}}'), 37_000);
    assert.equal(serverRetryDelayMs('{}'), null);
  });

  it('espera con retroceso exponencial y jitter, nunca menos de lo que pide el servidor ni más del tope', () => {
    assert.equal(backoffMs(1, null, () => 0), 1_000);
    assert.equal(backoffMs(3, null, () => 1), 8_000);
    assert.equal(backoffMs(1, 30_000, () => 0), 30_000);
    assert.equal(backoffMs(20, null, () => 1), 120_000);
  });

  it('reintenta un 429 y manda la clave solo en la cabecera', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const responses = [new Response('{"error":{"message":"Resource exhausted","details":[{"retryDelay":"3s"}]}}', { status: 429 }), okResponse('{"ok":true}')];
    const waits: number[] = [];
    const client = new GeminiClient({
      apiKey: KEY,
      fetchImpl: (async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        return responses.shift()!;
      }) as unknown as typeof fetch,
      sleep: async (ms) => {
        waits.push(ms);
      },
      random: () => 0,
    });
    const r = await client.generate({ model: 'gemini-test', system: 's', parts: [{ text: 'u' }], maxOutputTokens: 10 });
    assert.equal(r.text, '{"ok":true}');
    assert.equal(calls.length, 2);
    assert.ok(waits[0]! >= 3_000);
    assert.ok(calls.every((c) => !c.url.includes(KEY)));
    assert.equal((calls[0]!.init.headers as Record<string, string>)['x-goog-api-key'], KEY);
    assert.match(calls[0]!.url, /\/models\/gemini-test:generateContent$/);
  });

  it('no reintenta un 404 y el error no contiene la clave', async () => {
    let n = 0;
    const client = new GeminiClient({
      apiKey: KEY,
      fetchImpl: (async () => {
        n++;
        return new Response('{"error":{"message":"models/x is not found"}}', { status: 404 });
      }) as unknown as typeof fetch,
      sleep: async () => {},
    });
    await assert.rejects(
      client.checkModel('x'),
      (err: unknown) => err instanceof GeminiError && err.status === 404 && /no existe/.test(err.message) && !err.message.includes(KEY),
    );
    assert.equal(n, 1);
  });

  it('se rinde tras los reintentos ante errores de red', async () => {
    let n = 0;
    const client = new GeminiClient({
      apiKey: KEY,
      maxRetries: 2,
      fetchImpl: (async () => {
        n++;
        throw new TypeError('fetch failed');
      }) as unknown as typeof fetch,
      sleep: async () => {},
    });
    await assert.rejects(client.generate({ model: 'm', system: 's', parts: [], maxOutputTokens: 1 }), /error de red/);
    assert.equal(n, 3);
  });
});

describe('configuración de la IA del diario', () => {
  it('Gemini sin clave queda desactivado con un motivo claro; con clave usa los modelos indicados', () => {
    const off = aiConfig('gemini', true, { GITHUB_ACTIONS: 'true' }, 0);
    assert.equal(off.enabled, false);
    assert.match(off.reason, /GEMINI_API_KEY/);
    const on = aiConfig('gemini', true, { GEMINI_API_KEY: KEY, GEMINI_VERIFY_MODEL: 'otro-modelo' }, 0);
    assert.equal(on.enabled, true);
    assert.equal(on.gemini?.models.verify, 'otro-modelo');
    assert.ok(on.gemini?.models.draft);
    assert.equal(aiConfig('claude', true, {}, 0).gemini, undefined);
  });

  it('comprueba los modelos una sola vez e informa del fallo', async () => {
    let n = 0;
    const client: GeminiLike = {
      generate: async () => {
        throw new Error('no');
      },
      checkModel: async (m) => {
        n++;
        throw new GeminiError(`Gemini: HTTP 404 (el modelo no existe o no está disponible para esta clave): ${m}`, 404);
      },
    };
    const ai = { ...aiConfig('gemini', true, { GEMINI_API_KEY: KEY }, 0), gemini: { client, models: { draft: 'a', verify: 'b' } } };
    assert.match((await geminiReady(ai)) ?? '', /no existe/);
    assert.match((await geminiReady(ai)) ?? '', /no existe/);
    assert.equal(n, 1);
  });
});

function scrapeItem(key: string, title: string, cpv = '72212000'): ScrapeItem {
  return {
    key,
    feed: '643',
    decision: { section: 'candidate', review_flags: [] },
    relevance: { cpv_hits: [{ code: cpv, tier: 'core', label: 'Servicios de programación de software de aplicación.', where: 'project' }] },
    record: { title, project: { name: title, cpv: [cpv] }, lots: [], folder_id: key, party: { name: 'Ayuntamiento de Prueba' } },
  } as unknown as ScrapeItem;
}

function queueItem(s: ScrapeItem): QueueItem {
  return { key: s.key, section: 'candidate', title: s.record.title, project: s.record.project.name, lots: [], cpv: [{ code: '72212000', label: 'Servicios de programación de software de aplicación.', where: 'project' }], hints: { categories: [], subcategories: [] } } as unknown as QueueItem;
}

describe('revisión semántica con Gemini', () => {
  const judgmentA = { key: 'k-a', fits: 'yes', categories: ['desarrollo_web'], subcategories: [], exclusion_reason: null, rationale: 'Desarrollo de una sede electrónica.', evidence: [{ field: 'title', quote: 'nueva sede electrónica' }] };

  it('el pipeline fija la identidad y la revisión; el modelo no puede declararse verificado', () => {
    const built = buildJudgment({ ...judgmentA, key: 'otra', reviewer: 'verified', model: 'yo', changes: 'x' }, { key: 'k-a', stage: 'draft', model: 'm-001', reviewedAt: '2026-11-30T08:00:00+01:00' }) as Record<string, unknown>;
    assert.equal(built['key'], 'k-a');
    assert.equal(built['reviewer'], 'draft');
    assert.equal(built['model'], 'm-001');
    assert.equal('changes' in built, false);
  });

  it('rechaza una cita que no está en el registro oficial', () => {
    const item = scrapeItem('k-a', 'Desarrollo de la nueva sede electrónica municipal');
    const meta = { key: 'k-a', stage: 'draft' as const, model: 'm', reviewedAt: '2026-11-30T08:00:00+01:00' };
    assert.notEqual(checkJudgment(judgmentA, item, meta).judgment, null);
    const bad = checkJudgment({ ...judgmentA, evidence: [{ field: 'title', quote: 'inteligencia artificial' }] }, item, meta);
    assert.equal(bad.judgment, null);
    assert.match(bad.problems.join(' '), /no aparece literalmente/);
  });

  it('borrador, reparación y verificación: solo escribe juicios válidos y deja informe', async () => {
    const root = tempRoot();
    const dir = path.join(root, 'data', 'processed', DATE);
    const a = scrapeItem('k-a', 'Desarrollo de la nueva sede electrónica municipal');
    const b = scrapeItem('k-b', 'Servicio de limpieza de edificios municipales', '90910000');
    writeJson(path.join(dir, 'scrape-candidates.json'), { items: [a, b] });
    writeJson(path.join(dir, 'scrape-review.json'), { items: [] });
    writeJson(path.join(dir, 'classify', 'queue.json'), { items: [queueItem(a), queueItem(b)] });
    const judgmentB = { key: 'k-b', fits: 'no', categories: [], subcategories: [], exclusion_reason: 'no_tic', rationale: 'Limpieza de edificios: no es tecnológico.', evidence: [{ field: 'title', quote: 'limpieza de edificios municipales' }] };
    const client = new FakeGemini([
      // Draft: b with an invented quote → repair round with only b.
      () => JSON.stringify({ judgments: [{ ...judgmentA, reviewer: 'verified' }, { ...judgmentB, evidence: [{ field: 'title', quote: 'desarrollo de software' }] }] }),
      (req) => {
        const text = req.parts[0]!.text!;
        assert.match(text, /no superó la validación/);
        assert.match(text, /no aparece literalmente/);
        assert.ok(!text.includes('"k-a"'));
        return JSON.stringify({ judgments: [judgmentB] });
      },
      // Verification: receives both drafts.
      (req) => {
        assert.match(req.system, /Tu papel: supervisor/);
        assert.match(req.parts[0]!.text!, /"borrador"/);
        return JSON.stringify({ judgments: [{ ...judgmentA, changes: 'Sin cambios' }, { ...judgmentB, changes: 'Revisado el motivo de exclusión' }] });
      },
    ]);
    const outcome = await geminiClassify({ date: DATE, client, models: { draft: 'draft-model', verify: 'verify-model' }, deadline: Date.now() + 3_600_000, log: silentLog, root });
    assert.deepEqual({ pending: outcome.pending, verified: outcome.verified, failed: outcome.failed, stopped: outcome.stopped }, { pending: 2, verified: 2, failed: [], stopped: null });
    assert.equal(client.requests.length, 3);
    assert.equal(client.requests[0]!.model, 'draft-model');
    assert.match(client.requests[0]!.system, /Tu papel: borrador/);
    const draftA = JSON.parse(readFileSync(path.join(dir, 'ai', 'classification-draft', 'k-a.json'), 'utf8')) as Record<string, unknown>;
    assert.equal(draftA['reviewer'], 'draft');
    assert.equal(draftA['model'], 'draft-model-001');
    const verifiedB = JSON.parse(readFileSync(path.join(dir, 'ai', 'classification', 'k-b.json'), 'utf8')) as Record<string, unknown>;
    assert.equal(verifiedB['reviewer'], 'verified');
    assert.equal(verifiedB['model'], 'verify-model-001');
    assert.equal(verifiedB['changes'], 'Revisado el motivo de exclusión');
    // The pipeline's own check now accepts both.
    assert.equal(classifyItem(a, dir, false).status, 'selected');
    assert.equal(classifyItem(b, dir, false).status, 'excluded');
    const report = readFileSync(path.join(root, 'docs', 'agent-reports', 'daily', `${DATE}-classify.md`), 'utf8');
    assert.match(report, /2 de 2 expedientes/);
    assert.match(report, /Revisado el motivo de exclusión/);

    // A second run has nothing pending and makes no request.
    const again = new FakeGemini([]);
    const second = await geminiClassify({ date: DATE, client: again, models: { draft: 'draft-model', verify: 'verify-model' }, deadline: Date.now() + 3_600_000, log: silentLog, root });
    assert.equal(second.pending, 0);
    assert.equal(again.requests.length, 0);
  });

  it('una clave rechazada detiene la tarea sin escribir juicios', async () => {
    const root = tempRoot();
    const dir = path.join(root, 'data', 'processed', DATE);
    const a = scrapeItem('k-a', 'Desarrollo de la nueva sede electrónica municipal');
    writeJson(path.join(dir, 'scrape-candidates.json'), { items: [a] });
    writeJson(path.join(dir, 'scrape-review.json'), { items: [] });
    writeJson(path.join(dir, 'classify', 'queue.json'), { items: [queueItem(a)] });
    const client = new FakeGemini([() => new GeminiError('Gemini: HTTP 403 (revisa la clave GEMINI_API_KEY)', 403)]);
    const outcome = await geminiClassify({ date: DATE, client, models: { draft: 'draft-model', verify: 'verify-model' }, deadline: Date.now() + 3_600_000, log: silentLog, root });
    assert.equal(outcome.verified, 0);
    assert.match(outcome.stopped ?? '', /403/);
    assert.equal(client.requests.length, 1);
    assert.equal(existsSync(path.join(dir, 'ai', 'classification', 'k-a.json')), false);
    assert.match(readFileSync(path.join(root, 'docs', 'agent-reports', 'daily', `${DATE}-classify.md`), 'utf8'), /Detenido/);
  });

  it('reanuda una verificación pendiente con el borrador guardado', async () => {
    const root = tempRoot();
    const dir = path.join(root, 'data', 'processed', DATE);
    const item = scrapeItem('k-a', 'Desarrollo de la nueva sede electrónica municipal');
    writeJson(path.join(dir, 'scrape-candidates.json'), { items: [item] });
    writeJson(path.join(dir, 'scrape-review.json'), { items: [] });
    writeJson(path.join(dir, 'classify', 'queue.json'), { items: [queueItem(item)] });
    const options = { date: DATE, models: { draft: 'draft-model', verify: 'verify-model' }, deadline: Date.now() + 3_600_000, log: silentLog, root };
    const interrupted = new FakeGemini([
      () => JSON.stringify({ judgments: [judgmentA] }),
      () => new GeminiError('Gemini: HTTP 503', 503, true),
    ]);
    const first = await geminiClassify({ ...options, client: interrupted });
    assert.equal(first.verified, 0);
    assert.equal(classifyItem(item, dir, false).status, 'pending');

    const resumed = new FakeGemini([(req) => {
      assert.equal(req.model, 'verify-model');
      assert.match(req.parts[0]!.text!, /"borrador": \{/);
      return JSON.stringify({ judgments: [{ ...judgmentA, changes: 'Sin cambios' }] });
    }]);
    const second = await geminiClassify({ ...options, client: resumed });
    assert.equal(second.verified, 1);
    assert.equal(resumed.requests.length, 1);
    assert.equal(classifyItem(item, dir, false).status, 'selected');
  });

  it('el prompt de sistema queda completo: fecha, criterio, taxonomía, esquema y ejemplos', () => {
    const p = classifySystemPrompt(DATE, 'verified');
    assert.ok(!/\{\{[A-Z_]+\}\}/.test(p));
    assert.match(p, /publicada el 2026-11-30/);
    assert.match(p, /licencias_sin_servicios/);
    assert.match(p, /`desarrollo_web`/);
    assert.match(p, /"\$schema"/);
    assert.match(p, /no fiables/);
  });
});

describe('análisis de pliegos con Gemini', () => {
  const TEMPLATE_KEY = 'placsp-1044-20825532';
  const templateSrc = path.join(PATHS.processed, '2026-11-24', 'analysis', 'templates', `${TEMPLATE_KEY}.json`);

  function setup(): { root: string; dir: string; item: AnalysisQueueItem } {
    const root = tempRoot();
    const dir = path.join(root, 'data', 'processed', DATE);
    const txtRel = `data/processed/${DATE}/text/${TEMPLATE_KEY}/legal-x.txt`;
    mkdirSync(path.dirname(path.join(root, txtRel)), { recursive: true });
    writeFileSync(path.join(root, txtRel), '=== página 1 ===\nEl presupuesto base de licitación asciende a 45.000,00 euros.\n');
    const templateRel = `data/processed/${DATE}/analysis/templates/${TEMPLATE_KEY}.json`;
    mkdirSync(path.dirname(path.join(root, templateRel)), { recursive: true });
    copyFileSync(templateSrc, path.join(root, templateRel));
    const item: AnalysisQueueItem = {
      key: TEMPLATE_KEY,
      classification: { fits: 'yes' },
      xml: { budget_without_tax: 45000 },
      documents: [{ doc_id: 'legal-x', type: 'PCAP', title: 'pcap.pdf', pages: 1, has_text: true, needs_ocr: false, text: txtRel, pdf: `data/documents/${TEMPLATE_KEY}/legal-x.pdf`, note: null }],
      documents_unavailable: [],
      template: templateRel,
    };
    writeJson(path.join(dir, 'analysis', 'queue.json'), { items: [item] });
    writeJson(path.join(dir, 'text', 'index.json'), {
      items: {
        [TEMPLATE_KEY]: [
          { doc_id: 'legal-x', parent_doc_id: null, type: 'PCAP', title: 'pcap.pdf', url_official: 'https://example.org', local_path: item.documents[0]!.pdf, sha256: 'x', format: 'pdf', text_json: null, text_txt: txtRel, ok: true, pages: 1, has_text: true, needs_ocr: false, note: null },
        ],
      },
    });
    return { root, dir, item };
  }

  it('manda el texto extraído con sus marcas de página y adjunta el PDF solo si no hay texto', () => {
    const { root, item } = setup();
    const { parts } = documentParts(item, root);
    assert.equal(parts.length, 1);
    assert.match(parts[0]!.text!, /doc_id=legal-x/);
    assert.match(parts[0]!.text!, /=== página 1 ===/);
    const pdfRel = `data/documents/${TEMPLATE_KEY}/scan.pdf`;
    mkdirSync(path.dirname(path.join(root, pdfRel)), { recursive: true });
    writeFileSync(path.join(root, pdfRel), '%PDF-1.4 fake');
    const scanned = { ...item, documents: [{ ...item.documents[0]!, doc_id: 'scan', has_text: false, needs_ocr: true, text: null, pdf: pdfRel }] };
    const sp = documentParts(scanned, root).parts;
    assert.equal(sp.length, 2);
    assert.equal(sp[1]!.inlineData?.mimeType, 'application/pdf');
    assert.equal(Buffer.from(sp[1]!.inlineData!.data, 'base64').toString(), '%PDF-1.4 fake');
  });

  it('repara un doc_id inexistente y escribe borrador y versión verificada', async () => {
    const { root, dir } = setup();
    const template = JSON.parse(readFileSync(templateSrc, 'utf8')) as Record<string, unknown>;
    const options = { date: DATE, models: { draft: 'draft-model', verify: 'verify-model' }, deadline: Date.now() + 3_600_000, log: silentLog, root };
    const client = new FakeGemini([
      () => JSON.stringify({ ...template, documents_read: ['no-existe'] }),
      (req) => {
        assert.match(req.parts.at(-1)!.text!, /documents_read: "no-existe" no existe/);
        return JSON.stringify({ ...template, documents_read: ['legal-x'] });
      },
      () => new GeminiError('Gemini: HTTP 503', 503, true),
    ]);
    const first = await geminiAnalyze({ ...options, client });
    assert.equal(first.verified, 0);
    assert.equal(existsSync(path.join(dir, 'ai', 'analysis', `${TEMPLATE_KEY}.json`)), false);

    const resumed = new FakeGemini([(req) => {
      assert.equal(req.model, 'verify-model');
      assert.match(req.system, /Tu papel: supervisor/);
      assert.match(req.parts.at(-1)!.text!, /Borrador que debes revisar/);
      return JSON.stringify({ ...template, documents_read: ['legal-x'], changes: 'Sin cambios' });
    }]);
    const outcome = await geminiAnalyze({ ...options, client: resumed });
    assert.deepEqual({ pending: outcome.pending, verified: outcome.verified, stopped: outcome.stopped }, { pending: 1, verified: 1, stopped: null });
    assert.equal(resumed.requests.length, 1);
    const verified = JSON.parse(readFileSync(path.join(dir, 'ai', 'analysis', `${TEMPLATE_KEY}.json`), 'utf8')) as Record<string, unknown>;
    assert.equal(verified['reviewer'], 'verified');
    assert.equal(verified['model'], 'verify-model-001');
    assert.deepEqual(verified['documents_read'], ['legal-x']);
    assert.ok(existsSync(path.join(dir, 'ai', 'analysis-draft', `${TEMPLATE_KEY}.json`)));
    assert.match(readFileSync(path.join(root, 'docs', 'agent-reports', 'daily', `${DATE}-analyze.md`), 'utf8'), /1 de 1 expedientes/);
  });

  it('el prompt de sistema incluye la guía, el criterio y el esquema, sin marcadores', () => {
    const p = analyzeSystemPrompt(DATE, 'draft');
    assert.ok(!/\{\{[A-Z_]+\}\}/.test(p));
    assert.match(p, /Guía para los agentes de análisis de pliegos/);
    assert.match(p, /servicio_tic_fuera_de_objeto/);
    assert.match(p, /formula_original/);
    assert.match(p, /Tu papel: borrador/);
  });
});
