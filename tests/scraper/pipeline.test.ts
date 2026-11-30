/**
 * Phases 4-9 helpers: semantic-review evidence check, document typing and format detection,
 * quote matching against extracted text, derived-field normalisation, amount merging,
 * CSV output and geography codes. No network.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { documentNamingProblems, findQuote, normalizeDerived, normalizeForQuote } from '../../analyzer/analysis/analyze.ts';
import { checkEvidence, dedupe, quoteForm } from '../../analyzer/classification/classify.ts';
import { ClassificationJudgmentSchema, type ClassificationJudgment } from '../../analyzer/schemas.ts';
import { docxXmlToText } from '../../analyzer/text/extract.ts';
import {
  alternateHostUrl,
  contentDispositionFilename,
  detectFormat,
  docTypeOf,
  failureCause,
  htmlToText,
  listedOnPage,
  pageFileEvidence,
  mergeDocumentItems,
  pageDocumentLinks,
  plannedFileName,
  type DocumentResult,
  type DocumentsItem,
} from '../../scraper/documents.ts';
import { contractTypeOf, countAnalyzedDocuments, deadlineTimezone, deriveVat, documentChecks, documentProblem, fitCheck, keyFieldsCheck, mergeAmount, shortTitle, toCsv } from '../../scraper/export.ts';
import { makeTender } from '../lib/helpers.ts';
import { geoOf } from '../../scraper/lib/codes.ts';
import type { ScrapeItem } from '../../scraper/scrape.ts';
import type { DocRef } from '../../scraper/types.ts';
import { DIFFICULTY_WEIGHTS, type Provenance } from '../../src/lib/schema.ts';

function item(over: Partial<{ key: string; feed: string; folder: string; body: string; title: string; lots: { id: string; name: string }[]; cpv: string[] }> = {}): ScrapeItem {
  return {
    key: over.key ?? 'placsp-643-1',
    feed: (over.feed ?? '643') as ScrapeItem['feed'],
    relevance: { cpv_hits: (over.cpv ?? ['72212000']).map((code) => ({ code, tier: 'core', label: 'Servicios de programación de software de aplicación.', where: 'project' })) },
    record: {
      title: over.title ?? 'Desarrollo de la nueva sede electrónica municipal',
      project: { name: over.title ?? 'Desarrollo de la nueva sede electrónica municipal', cpv: over.cpv ?? ['72212000'] },
      lots: (over.lots ?? []).map((l) => ({ ...l, cpv: [] })),
      folder_id: over.folder ?? 'EXP-1/2026',
      party: { name: over.body ?? 'Ayuntamiento de Prueba' },
    },
  } as unknown as ScrapeItem;
}

function judgment(evidence: ClassificationJudgment['evidence']): ClassificationJudgment {
  return ClassificationJudgmentSchema.parse({
    key: 'placsp-643-1',
    fits: 'yes',
    categories: ['desarrollo_web'],
    subcategories: [],
    exclusion_reason: null,
    rationale: 'Desarrollo de una sede electrónica.',
    evidence,
    reviewer: 'verified',
    model: 'test',
    reviewed_at: '2026-11-29T18:00:00+01:00',
  });
}

describe('classify · evidencias literales', () => {
  it('acepta citas literales (sin distinguir mayúsculas ni espacios) y rechaza las inventadas', () => {
    const it0 = item({ lots: [{ id: '2', name: 'Mantenimiento evolutivo del portal' }] });
    assert.deepEqual(checkEvidence(judgment([{ field: 'title', quote: 'nueva  SEDE electrónica' }, { field: 'cpv:72212000', quote: 'programación de software' }, { field: 'lot:2', quote: 'mantenimiento evolutivo' }]), it0), []);
    const bad = checkEvidence(judgment([{ field: 'title', quote: 'inteligencia artificial generativa' }, { field: 'cpv:48000000', quote: '48000000' }, { field: 'lot:9', quote: 'x' }]), it0);
    assert.equal(bad.length, 3, bad.join(' | '));
  });

  it('el esquema exige motivo de exclusión con fits = no y categorías con fits = yes', () => {
    const base = { key: 'k', subcategories: [], rationale: 'r', evidence: [{ field: 'title', quote: 'q' }], reviewer: 'draft', model: 'm', reviewed_at: '2026-11-29T18:00:00+01:00' };
    assert.equal(ClassificationJudgmentSchema.safeParse({ ...base, fits: 'no', categories: [], exclusion_reason: null }).success, false);
    assert.equal(ClassificationJudgmentSchema.safeParse({ ...base, fits: 'yes', categories: [], exclusion_reason: null }).success, false);
    assert.equal(ClassificationJudgmentSchema.safeParse({ ...base, fits: 'no', categories: [], exclusion_reason: 'hardware' }).success, true);
  });

  it('deduplica por expediente + órgano y prefiere el feed 643', () => {
    const { kept, removed } = dedupe([
      item({ key: 'placsp-1044-9', feed: '1044', folder: 'A/1', body: 'Órgano X' }),
      item({ key: 'placsp-643-5', feed: '643', folder: 'a/1 ', body: 'órgano x' }),
      item({ key: 'placsp-643-6', feed: '643', folder: 'A/1', body: 'Otro órgano' }),
    ]);
    assert.deepEqual(kept.map((k) => k.key), ['placsp-643-5', 'placsp-643-6']);
    assert.deepEqual(removed, [{ key: 'placsp-1044-9', duplicate_of: 'placsp-643-5' }]);
    assert.equal(quoteForm('  Hola\n MUNDO '), 'hola mundo');
  });
});

describe('documents · tipo y formato', () => {
  const ref = (over: Partial<DocRef>): DocRef => ({ kind: 'general', id: null, uri: 'https://x', hash: null, file_name: null, type_code: null, type_name: null, notice_type: null, ...over });
  it('tipo por la referencia y por el nombre', () => {
    assert.equal(docTypeOf(ref({ kind: 'legal' })), 'PCAP');
    assert.equal(docTypeOf(ref({ kind: 'technical' })), 'PPT');
    assert.equal(docTypeOf(ref({ kind: 'additional', id: 'Cuadro de características.pdf' })), 'CUADRO_CARACTERISTICAS');
    assert.equal(docTypeOf(ref({ kind: 'general', file_name: 'Memoria justificativa' })), 'MEMORIA');
    assert.equal(docTypeOf(ref({ kind: 'general', file_name: 'Estudio Económico.pdf' })), 'OTRO');
    // F10 R-2: a memoria linked in the PCAP or PPT slot is not a pliego.
    assert.equal(docTypeOf(ref({ kind: 'legal', file_name: '01 Memoria Justificativa CM_100_2026_Canal de denuncias_36125206.pdf' })), 'MEMORIA');
    assert.equal(docTypeOf(ref({ kind: 'technical', file_name: 'Informe de necesidad.pdf' })), 'MEMORIA');
    assert.equal(docTypeOf(ref({ kind: 'legal', file_name: 'PCAP firmado.pdf' })), 'PCAP');
    assert.equal(docTypeOf(ref({ kind: 'general', file_name: 'Pliego de prescripciones técnicas' })), 'PPT');
    assert.equal(docTypeOf(ref({ kind: 'notice', notice_type: 'DOC_CN' })), 'ANUNCIO');
    assert.equal(docTypeOf(ref({ kind: 'notice', notice_type: 'DOC_CAN_ADJ' })), null, 'los anuncios de adjudicación no se descargan');
  });
  it('formato por la firma', () => {
    assert.equal(detectFormat(Buffer.from('%PDF-1.7\n')), 'pdf');
    assert.equal(detectFormat(Buffer.from([0x50, 0x4b, 3, 4])), 'zip_or_office');
    assert.equal(detectFormat(Buffer.from('\n<!DOCTYPE html><html>Error 500</html>')), 'html');
    assert.equal(detectFormat(Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])), 'ole_office');
  });
  it('texto de un DOCX', () => {
    assert.equal(docxXmlToText('<w:p><w:r><w:t>Hola &amp; adiós</w:t></w:r></w:p><w:p><w:r><w:t>Segunda</w:t></w:r></w:p>'), 'Hola & adiós\nSegunda');
  });
  it('una ejecución con --keys conserva los demás expedientes y respeta el orden', () => {
    const it_ = (key: string, tag: string): DocumentsItem => ({ key, classification_status: tag, documents: [] });
    const previous = [it_('a', 'old'), it_('b', 'old'), it_('gone', 'old')];
    const merged = mergeDocumentItems(previous, [it_('b', 'new'), it_('c', 'new')], ['c', 'a', 'b']);
    assert.deepEqual(merged.map((x) => `${x.key}:${x.classification_status}`), ['c:new', 'a:old', 'b:new'], 'la nueva gana y la que ya no está en la cola se quita');
    assert.deepEqual(mergeDocumentItems([], [it_('a', 'new')], ['a', 'b']).map((x) => x.key), ['a'], 'sin ejecución previa solo quedan las nuevas');
  });
});

describe('analyze · citas y campos derivados', () => {
  const text = {
    ok: true,
    page_texts: [
      { page: 1, chars: 10, images: 0, text: 'Cláusula 4. El presupuesto base de\nlicitación   asciende a 45.000,00 euros, IVA ex-\ncluido.', tables: [] },
      { page: 2, chars: 10, images: 0, text: 'Criterios de adjudicación', tables: [[['Precio', '60 puntos']]] },
    ],
  };
  it('encuentra citas con saltos de línea, guiones de corte y tablas', () => {
    assert.deepEqual(findQuote(text, 'presupuesto base de licitación asciende a 45.000,00 euros'), [1]);
    assert.deepEqual(findQuote(text, 'IVA excluido'), [1]);
    assert.deepEqual(findQuote(text, 'Precio 60 puntos'), [2]);
    assert.deepEqual(findQuote(text, 'Criterios de adjudicación'), [2]);
    assert.deepEqual(findQuote(text, 'excluido. Criterios de adjudicación'), [1, 2]);
    assert.deepEqual(findQuote(text, '   '), []);
    assert.deepEqual(findQuote(text, 'cifra que no aparece'), []);
    assert.equal(normalizeForQuote('“Hola” – ‘x’'), '"hola" - \'x\'');
  });
  it('el texto corrido y las tablas se buscan por separado (sin coincidencias en la unión)', () => {
    // Page 2: body ends with "adjudicación" and its table starts with "Precio".
    assert.deepEqual(findQuote(text, 'adjudicación Precio'), []);
    // A table cell rebuilds a sentence that the body interleaves with another column (F10 R-3).
    const interleaved = {
      ok: true,
      page_texts: [{ page: 4, chars: 10, images: 0, text: 'Régimen de    A la entrega del servicio, una vez\ncertificación  implantado el sistema', tables: [[['Régimen de certificación', 'A la entrega del servicio, una vez implantado el sistema']]] }],
    };
    assert.deepEqual(findQuote(interleaved, 'una vez implantado el sistema'), [4]);
  });
  it('recalcula la suma de puntos y la dificultad a partir de los factores', () => {
    const raw = {
      criteria: { declared_total: { value: 100 }, items: [{ max_points: 60 }, { max_points: 40 }], points_check: { computed_sum: 0, declared_total: null, matches: null } },
      difficulty: {
        factors: [
          { key: 'technical_complexity', weight: 0.9, score: 4 },
          { key: 'solvency_admin', weight: 0, score: 6 },
          { key: 'integrations', weight: 0, score: 3 },
          { key: 'workload', weight: 0, score: 5 },
          { key: 'timeline', weight: 0, score: 4 },
          { key: 'bid_preparation', weight: 0, score: 5 },
        ],
      },
    };
    const out = normalizeDerived(raw) as typeof raw & { difficulty: Record<string, unknown> };
    assert.deepEqual(out.criteria.points_check, { computed_sum: 100, declared_total: 100, matches: true });
    assert.equal((out.difficulty['factors'] as { weight: number }[])[0]?.weight, DIFFICULTY_WEIGHTS.technical_complexity);
    assert.deepEqual(out.difficulty['global'], { score: 4.5, label: 'Dificultad media' });
    assert.equal(out.difficulty['status'], 'final');
    assert.equal(out.difficulty['origin'], 'ai_generated');
  });
});

describe('export · fusión de importes, títulos, CSV y geografía', () => {
  const xmlSrc: Provenance = { doc_type: 'XML_PLACSP', url: 'https://contrataciondelestado.es/x.atom', section: 'TaxExclusiveAmount' };
  const pcap: Provenance = { doc_id: 'legal-1', page: 3, quote: '45.000 euros' };
  it('XML y pliego iguales → verified con ambas fuentes; distintos → contradictory', () => {
    const same = mergeAmount({ raw: '45000', value: 45000, currency: 'EUR' }, xmlSrc, { value: 45000, status: 'verified', origin: 'official', sources: [pcap] }, 'Presupuesto');
    assert.equal(same.status, 'verified');
    assert.equal(same.sources.length, 2);
    const diff = mergeAmount({ raw: '45000', value: 45000, currency: 'EUR' }, xmlSrc, { value: 47000, status: 'verified', origin: 'official', sources: [pcap] }, 'Presupuesto');
    assert.equal(diff.status, 'contradictory');
    assert.equal(diff.value, 45000);
    assert.ok(diff.note?.includes('47000'));
  });
  it('sin pliego: XML verificado; 0 en el XML → pending_review; nada → not_available', () => {
    assert.equal(mergeAmount({ raw: '45000', value: 45000, currency: 'EUR' }, xmlSrc, undefined, 'P').status, 'verified');
    assert.equal(mergeAmount({ raw: '0', value: 0, currency: 'EUR' }, xmlSrc, undefined, 'P').status, 'pending_review');
    assert.equal(mergeAmount(null, xmlSrc, undefined, 'P').status, 'not_available');
  });
  it('título corto por palabra y CSV con BOM y comillas', () => {
    assert.equal(shortTitle('corto'), 'corto');
    const long = 'Servicio de desarrollo y mantenimiento evolutivo de la plataforma de administración electrónica del ayuntamiento y sus organismos';
    const s = shortTitle(long, 60);
    assert.ok(s.length <= 61 && s.endsWith('…'), s);
    const csv = toCsv([{ a: 'x,y', b: ['1', '2'], c: null, d: 'comillas "dobles"' }]);
    assert.ok(csv.startsWith('﻿a,b,c,d\r\n'));
    assert.ok(csv.includes('"x,y",1 | 2,,"comillas ""dobles"""'));
  });
  it('provincia y comunidad por código postal, o por NUTS si no hay', () => {
    assert.deepEqual(geoOf('28006', 'ES'), { province: 'Madrid', autonomous_community: 'Comunidad de Madrid', basis: 'postal_code' });
    assert.deepEqual(geoOf('38001', null), { province: 'Santa Cruz de Tenerife', autonomous_community: 'Canarias', basis: 'postal_code' });
    assert.deepEqual(geoOf(null, 'ES513'), { province: null, autonomous_community: 'Cataluña', basis: 'nuts' });
    assert.deepEqual(geoOf('99999', 'ES'), { province: null, autonomous_community: null, basis: null });
  });
});

describe('export · countAnalyzedDocuments', () => {
  type Inputs = Parameters<typeof countAnalyzedDocuments>[0];
  const doc = (id: string, status: string) => ({ id, status }) as unknown as Inputs['documents'] extends Map<string, (infer D)[]> ? D : never;
  const check = (status: string, read: string[]) =>
    ({ key: 'k', status, file: null, problems: [], warnings: [], analysis: status === 'valid' ? { documents_read: read } : null }) as unknown as Inputs['analysis'] extends Map<string, infer C> ? C : never;

  it('counts documents read by valid analyses over every queued record, not only the published ones', () => {
    const inp: Inputs = {
      documents: new Map([
        ['published', [doc('a1', 'downloaded'), doc('a2', 'downloaded')]],
        ['excluded-later', [doc('b1', 'downloaded'), doc('b2', 'error')]],
        ['not-analysed', [doc('c1', 'downloaded')]],
      ]),
      text: {
        'excluded-later': [{ doc_id: 'b1-zip-1', parent_doc_id: 'b1' } as unknown as Inputs['text'][string][number]],
      },
      analysis: new Map([
        ['published', check('valid', ['a1', 'a2', 'a1'])],
        // b2 was not downloaded and "ghost" does not exist: neither can count as analysed.
        ['excluded-later', check('valid', ['b1', 'b1-zip-1', 'b2', 'ghost'])],
        ['not-analysed', check('invalid', ['c1'])],
      ]),
    };
    assert.equal(countAnalyzedDocuments(inp), 4);
  });
});

describe('export · comprobaciones de verificación (auditoría F10)', () => {
  type Judgment = Parameters<typeof fitCheck>[0];
  const judgment = (fits: string, reviewer = 'verified') => ({ judgment: { fits, reviewer, rationale: 'motivo' } }) as unknown as Judgment;

  it('encaje: manda el veredicto confirmado al leer los pliegos y dice qué decía la clasificación inicial', () => {
    const c = fitCheck(judgment('uncertain'), { fits_confirmed: 'yes', reviewer: 'verified' });
    assert.equal(c.passed, true);
    assert.match(c.detail, /^yes · confirmado al leer los pliegos/);
    assert.match(c.detail, /decía «uncertain»/);
    assert.equal(fitCheck(judgment('yes'), { fits_confirmed: 'uncertain', reviewer: 'verified' }).passed, false);
    assert.equal(fitCheck(judgment('yes'), { fits_confirmed: 'yes', reviewer: 'draft' }).passed, false);
    // Without analysis: the supervised classification decides, and "uncertain" never passes.
    assert.equal(fitCheck(judgment('yes'), null).passed, true);
    assert.equal(fitCheck(judgment('uncertain'), null).passed, false);
    assert.equal(fitCheck({ judgment: null } as unknown as Judgment, null).passed, false);
  });

  it('documentos: el hash solo se comprueba si hay algo que comparar; un PPT idéntico al PCAP no cuenta', () => {
    type D = Parameters<typeof documentChecks>[0][number];
    const d = (type: string, sha256: string, hash_check: string) => ({ type, title: `${type}.pdf`, status: 'downloaded', sha256, hash_check }) as unknown as D;
    const noHash = documentChecks([d('PCAP', 'a', 'absent'), d('PPT', 'b', 'absent')]);
    assert.deepEqual(noHash.map((c) => [c.name, c.passed]), [['PCAP descargado', true], ['PPT descargado', true]]);
    const withHash = documentChecks([d('PCAP', 'a', 'match'), d('PPT', 'b', 'mismatch')]);
    assert.deepEqual(withHash.at(-1), { name: 'Hash de los documentos (DocumentHash del XML)', passed: false, detail: '1 coinciden, 1 no coinciden' });
    const memo = documentChecks([{ ...d('MEMORIA', 'm', 'match'), kind: 'legal', title: '01 Memoria Justificativa.pdf' } as D]);
    assert.equal(memo[0]?.passed, false);
    assert.equal(memo[0]?.detail, 'no hay PCAP: el XML enlaza en su lugar «01 Memoria Justificativa.pdf», que no es un pliego');
    assert.equal(memo[1]?.detail, 'el XML no enlaza PPT');
    const twin = documentChecks([d('PCAP', 'same', 'absent'), d('PPT', 'same', 'absent')]);
    assert.equal(twin[1]?.passed, false);
    assert.match(twin[1]?.detail ?? '', /mismo archivo \(SHA-256\) que el PCAP/);
  });

  /** A tender whose ten key data are all verified (makeTender() is a skeleton with only the budget). */
  function keyVerifiedTender() {
    const t = makeTender();
    const ok = <F extends { status: string }>(field: F): F => ({ ...field, status: 'verified' });
    t.what.summary = ok(t.what.summary);
    t.money.budget_with_tax = ok(t.money.budget_with_tax);
    t.money.estimated_value = ok(t.money.estimated_value);
    t.criteria.declared_total = ok(t.criteria.declared_total);
    t.criteria.price_formula = ok(t.criteria.price_formula);
    t.criteria.abnormal_low = ok(t.criteria.abnormal_low);
    t.deadline.date = ok(t.deadline.date);
    t.deadline.time = ok(t.deadline.time);
    t.deadline.deadline_iso = ok(t.deadline.deadline_iso);
    return t;
  }

  it('datos clave: un campo pendiente o contradictorio impide «completamente verificado»', () => {
    const t = keyVerifiedTender();
    assert.equal(keyFieldsCheck(t).passed, true);
    t.criteria.declared_total = { ...t.criteria.declared_total, status: 'pending_review' };
    t.money.budget_with_tax = { ...t.money.budget_with_tax, status: 'contradictory' };
    const c = keyFieldsCheck(t);
    assert.equal(c.passed, false);
    assert.equal(c.detail, 'presupuesto con IVA (contradictorio); puntuación total del pliego (pendiente de revisión)');
  });

  it('datos clave: «no disponible» también lo impide; «no especificado» (ausencia comprobada) no', () => {
    const t = keyVerifiedTender();
    t.criteria.abnormal_low = { ...t.criteria.abnormal_low, value: null, status: 'not_specified' };
    assert.equal(keyFieldsCheck(t).passed, true);
    t.criteria.price_formula = { ...t.criteria.price_formula, value: null, status: 'not_available' };
    assert.deepEqual(keyFieldsCheck(t), {
      name: 'Datos clave de los cuatro bloques disponibles, sin campos pendientes de revisión ni contradictorios',
      passed: false,
      detail: 'fórmula económica (no disponible)',
    });
  });

  it('tipo de contrato: MixContractIndicator = true se indica en la etiqueta', () => {
    assert.deepEqual(contractTypeOf('1', false), { code: '1', label: 'Suministros' });
    assert.deepEqual(contractTypeOf('1', true), { code: '1', label: 'Suministros (contrato mixto)' });
    assert.deepEqual(contractTypeOf(null, true), { label: 'Contrato mixto' });
  });
});

describe('cierre y denominaciones (problemas abiertos del informe de calidad)', () => {
  const src = [{ doc_type: 'XML_PLACSP' as const, url: 'https://example.org/feed.atom', section: 'EndTime' }];

  it('zona horaria: se deduce de la sede del órgano; Canarias o sede desconocida quedan pendientes', () => {
    const madrid = deadlineTimezone({ canary: false, place: 'Madrid, Comunidad de Madrid' }, src);
    assert.equal(madrid.value, 'Europe/Madrid');
    assert.equal(madrid.status, 'verified');
    assert.equal(madrid.origin, 'computed');
    assert.match(madrid.note ?? '', /sede en Madrid, Comunidad de Madrid, fuera de Canarias/);
    const canarias = deadlineTimezone({ canary: true, place: 'Las Palmas, Canarias' }, src);
    assert.deepEqual([canarias.value, canarias.status], ['Atlantic/Canary', 'pending_review']);
    const unknown = deadlineTimezone({ canary: false, place: null }, src);
    assert.deepEqual([unknown.value, unknown.status], ['Europe/Madrid', 'pending_review'], 'sin sede conocida no se supone la zona');
  });

  it('document_naming: la denominación del pliego debe estar dentro de una de sus citas', () => {
    const quote = 'A ADJUDICAR POR PROCEDIMIENTO ABIERTO SIMPLIFICADO SUMARIO.';
    assert.deepEqual(documentNamingProblems([{ in_documents: 'abierto simplificado sumario', sources: [{ quote }] }]), []);
    assert.deepEqual(documentNamingProblems([{ in_documents: 'procedimiento negociado', sources: [{ quote }] }]), [
      'document_naming.0: «procedimiento negociado» no aparece en ninguna de sus citas',
    ]);
    assert.equal(documentNamingProblems([{ in_documents: 'sumario', sources: [{}] }]).length, 1, 'sin cita no hay prueba');
  });
});

describe('export · IVA derivado', () => {
  const s = (value: number | null, status: 'verified' | 'pending_review' | 'not_available') =>
    ({ value, status, origin: 'official', sources: [{ doc_type: 'XML_PLACSP', url: 'https://example.org/feed.atom' }] }) as Parameters<typeof deriveVat>[0];

  it('calcula importe y tipo cuando los dos presupuestos están verificados (Reus: 28.181,76 y 34.099,93)', () => {
    const { amount, rate } = deriveVat(s(28181.76, 'verified'), s(34099.93, 'verified'));
    assert.deepEqual([amount?.value, amount?.status, amount?.origin], [5918.17, 'verified', 'computed']);
    assert.equal(rate?.value, 21);
  });

  it('no calcula nada si alguno no está verificado o los importes no cuadran', () => {
    assert.deepEqual(deriveVat(s(100, 'verified'), s(121, 'pending_review')), { amount: null, rate: null });
    assert.deepEqual(deriveVat(s(100, 'verified'), s(null, 'not_available')), { amount: null, rate: null });
    assert.deepEqual(deriveVat(s(121, 'verified'), s(100, 'verified')), { amount: null, rate: null });
  });
});

describe('documentos con incidencias (enlaces rotos, mal subidos)', () => {
  const PLACSP = 'https://contrataciondelestado.es/wps/wcm/connect/PLACE_es/Site/area/docAccCmpnt?srv=cmpnt&DocumentIdParam=2026-x';
  const doc = (over: Partial<DocumentResult>): DocumentResult => ({
    id: 'general-1', type: 'OTRO', kind: 'general', title: 'Estudio Económico (Memoria economica firmada_20261023.pdf)', url_official: PLACSP,
    xml_hash: null, notice_type: null, status: 'downloaded', local_path: 'x.pdf', sha256: 'a'.repeat(64), sha1_base64: null, hash_check: 'absent',
    bytes: 1, format: 'pdf', content_type: 'application/pdf', http_status: 200, from_cache: false, fetched_at: null, note: null, ...over,
  });

  it('un diagnóstico antiguo conserva la incertidumbre cuando faltan los nombres de los enlaces', () => {
    for (const counts of [{}, { files_checked: 3 }]) {
      const d = doc({
        status: 'unavailable',
        diagnosis: {
          checked_at: '2026-11-30T00:15:38.000Z', cause: 'not_found', http_status: 404, server_message: null,
          history: { requests: 0, first: null, last: null, ok: 0, waf: 0, statuses: [] }, alternate: null,
          official_page: { url: PLACSP, checked: true, listed: false, error: null, ...counts },
        },
      });
      const problem = documentProblem(d, []);
      assert.match(problem!.attempts.join(' '), /no permite identificar/);
      assert.doesNotMatch(JSON.stringify(problem), /undefined|no está publicado|Ninguno de los archivos identificados/);
    }
  });

  it('dominio alternativo oficial, causa del fallo y presencia en la página oficial', () => {
    assert.equal(alternateHostUrl(PLACSP), PLACSP.replace('contrataciondelestado.es', 'contrataciondelsectorpublico.gob.es'));
    assert.equal(alternateHostUrl(PLACSP.replace('contrataciondelestado.es', 'contrataciondelsectorpublico.gob.es')), PLACSP);
    assert.equal(alternateHostUrl('https://contractaciopublica.cat/doc/1'), null);
    assert.equal(failureCause({ kind: 'status', status: 500 }, null), 'origin_server_error');
    assert.equal(failureCause({ kind: 'status', status: 404 }, null), 'not_found');
    assert.equal(failureCause({ kind: 'waf', status: 200 }, null), 'waf');
    assert.equal(failureCause(null, 'html'), 'html_instead_of_document');
    const page = htmlToText('<table><tr><td>19/11/2026</td><td><a href="#">Memoria justificativa</a></td></tr></table><script>var estudio="Estudio Económico";</script>');
    assert.equal(listedOnPage('Memoria justificativa', page), true);
    assert.equal(listedOnPage('Estudio Económico (Memoria economica firmada_20261023.pdf)', page), false, 'el texto de los scripts no cuenta');
    assert.equal(listedOnPage('Anexo', 'Anexo I'), false, 'un nombre genérico corto nunca cuenta como coincidencia');
  });

  it('enlace roto: qué pasó, por qué y qué se intentó, todo con datos registrados', () => {
    const p = documentProblem(
      doc({
        status: 'unavailable', local_path: null, sha256: null, http_status: 500,
        diagnosis: {
          checked_at: '2026-11-29T23:42:29.298Z', cause: 'origin_server_error', http_status: 500, server_message: 'Error 500: java.lang.NullPointerException',
          history: { requests: 24, first: '2026-11-29T17:06:03.706Z', last: '2026-11-29T23:42:29.296Z', ok: 0, waf: 2, statuses: [500] },
          alternate: { url: PLACSP.replace('contrataciondelestado.es', 'contrataciondelsectorpublico.gob.es'), status: 500, server_message: 'Error 500: java.lang.NullPointerException', ok: false },
          official_page: { url: 'https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=x', checked: true, listed: false, files_checked: 9, files_identified: 9, match: null, error: null },
        },
      }),
      [],
    );
    assert.ok(p !== null);
    assert.equal(p.kind, 'broken_link');
    assert.equal(p.resolved, false);
    assert.match(p.why, /HTTP 500 \(«Error 500: java\.lang\.NullPointerException»\).*no encuentra\. No es un bloqueo de acceso\./);
    assert.match(p.why, /Ninguno de los archivos identificados/);
    assert.equal(p.attempts.length, 3);
    assert.match(p.attempts[0] ?? '', /^24 peticiones .* entre el 29\/11\/2026 18:06 y el 30\/11\/2026 00:42.*ninguna devolvió el documento; respuestas del servidor: HTTP 500; 2 rechazos del WAF/);
    assert.match(p.attempts[1] ?? '', /contrataciondelsectorpublico\.gob\.es\): HTTP 500/);
    assert.match(p.attempts[2] ?? '', /nombre de archivo de los 9 documentos enlazados y ninguno es este\.$/);
  });

  it('si algún enlace de la página no respondió, no se afirma que el documento no figure', () => {
    const p = documentProblem(
      doc({
        status: 'error', local_path: null, sha256: null, http_status: 200,
        diagnosis: {
          checked_at: '2026-11-30T00:15:40.000Z', cause: 'waf', http_status: 200, server_message: null,
          history: { requests: 3, first: '2026-11-30T00:15:38.000Z', last: '2026-11-30T00:15:40.000Z', ok: 0, waf: 3, statuses: [] },
          alternate: null,
          official_page: { url: 'https://contrataciondelestado.es/wps/poc?x', checked: true, listed: null, files_checked: 3, files_identified: 1, match: null, error: null },
        },
      }),
      [],
    );
    assert.equal(p?.kind, 'blocked');
    assert.doesNotMatch(p?.why ?? '', /tampoco figura/);
    assert.match(p?.attempts.at(-1) ?? '', /de 3 documentos enlazados solo 1 dieron su nombre de archivo .* no se puede descartar/);
  });

  it('memoria subida en el lugar del PCAP y el mismo archivo otra vez en el del PPT', () => {
    const memo = doc({ id: 'legal-1', kind: 'legal', type: 'MEMORIA', title: '01 Memoria Justificativa CM_100_2026.pdf', sha256: 'b'.repeat(64) });
    const copy = doc({ ...memo, id: 'technical-1', kind: 'technical' });
    const misfiled = documentProblem(memo, [memo, copy]);
    assert.equal(misfiled?.kind, 'misfiled');
    assert.match(misfiled?.why ?? '', /El expediente no tiene ningún PCAP publicado\./);
    const duplicate = documentProblem(copy, [memo, copy], memo);
    assert.equal(duplicate?.kind, 'duplicate');
    assert.match(duplicate?.what ?? '', /esta vez en el lugar del pliego de prescripciones técnicas \(PPT\)/);
  });

  it('archivo distinto del hash del registro y documento sin incidencias', () => {
    assert.equal(documentProblem(doc({ hash_check: 'mismatch', sha1_base64: 'AAA=', xml_hash: 'BBB=' }), [])?.kind, 'changed');
    assert.equal(documentProblem(doc({}), []), null);
  });
});

describe('página oficial: documentos identificados por el nombre que da el servidor', () => {
  it('lee el nombre de Content-Disposition y los enlaces de la página', () => {
    assert.equal(contentDispositionFilename('inline;filename=DOC_CN2026-000860164.pdf'), 'DOC_CN2026-000860164.pdf');
    assert.equal(contentDispositionFilename('attachment; filename="41 PCAP AM ATLANTIS N2.pdf"'), '41 PCAP AM ATLANTIS N2.pdf');
    assert.equal(contentDispositionFilename("attachment; filename*=UTF-8''Memoria%20econ%C3%B3mica.pdf"), 'Memoria económica.pdf');
    assert.equal(contentDispositionFilename(null), null);
    const html =
      '<a href="/FileSystem/servlet/GetDocumentByIdServlet?cifrado=a&amp;DocumentIdParam=1">x</a>' +
      '<A HREF=\'/FileSystem/servlet/GetDocumentByIdServlet?cifrado=a&amp;DocumentIdParam=1\'>y</A><a href="/otra">z</a>' +
      '<a href="https://external.example/GetDocumentByIdServlet">externo</a>' +
      '<!-- <a href="/GetDocumentByIdServlet?old"> -->';
    assert.deepEqual(pageDocumentLinks(html, 'https://contrataciondelestado.es/wps/portal/x'), [
      'https://contrataciondelestado.es/FileSystem/servlet/GetDocumentByIdServlet?cifrado=a&DocumentIdParam=1',
    ]);
  });

  it('empareja el documento planificado con el archivo de la página por su nombre de archivo', () => {
    assert.equal(plannedFileName('Estudio Económico (Memoria economica firmada_20261023.pdf)'), 'Memoria economica firmada_20261023.pdf');
    assert.equal(plannedFileName('41 PCAP AM ATLANTIS N2.pdf'), '41 PCAP AM ATLANTIS N2.pdf');
    assert.equal(plannedFileName('Memoria justificativa'), null);
    const files = [
      { url: 'https://x/1', status: 200, filename: 'DOC_CN2026-000860164.pdf', ok: true },
      { url: 'https://x/2', status: 200, filename: '41 PCAP AM ATLANTIS N2.PDF', ok: true },
    ];
    assert.equal(pageFileEvidence('41 PCAP AM ATLANTIS N2.pdf', files, 2).match?.url, 'https://x/2');
    assert.deepEqual(pageFileEvidence('41 PCAP AM ATLANTIS N2.docx', files, 2), { match: null, listed: false });
    assert.deepEqual(pageFileEvidence('12 PPT AM Simulacion 2026 UME.pdf', files, 16), { match: null, listed: null });
    assert.deepEqual(pageFileEvidence('Memoria justificativa', files, 2), { match: null, listed: null });
    assert.deepEqual(pageFileEvidence('41 PCAP AM ATLANTIS N2.pdf', [...files, { ...files[1]!, url: 'https://x/3' }], 3), { match: null, listed: true });
  });
});
