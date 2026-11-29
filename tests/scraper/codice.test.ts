/**
 * CODICE parser against the real PLACSP samples of data/raw/samples (SOURCES.md §4).
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { entryNumber, parseFeedPage } from '../../scraper/parsers/codice.ts';
import { readNamespaceDeclarations, XmlNamespaceError } from '../../scraper/parsers/xml.ts';
import type { FeedId } from '../../scraper/types.ts';

const SAMPLES = path.join('data', 'raw', 'samples');

function sample(file: string, feed: FeedId) {
  return parseFeedPage(readFileSync(path.join(SAMPLES, file), 'utf8'), feed);
}

describe('codice · muestra 643 con lotes (01)', () => {
  const page = sample('01_643_PUB_con_lotes_LOT21-27.xml', '643');
  const r = page.entries[0]!;

  it('lee los enlaces del feed y una entrada sin errores', () => {
    assert.equal(page.entries.length, 1);
    assert.deepEqual(page.entry_errors, []);
    assert.equal(page.next, 'https://contrataciondelestado.es/sindicacion/sindicacion_643/licitacionesPerfilesContratanteCompleto3_20261128_200244.atom');
  });

  it('datos básicos literales y entidades XML decodificadas', () => {
    assert.equal(r.entry_num, '21025097');
    assert.equal(r.folder_id, 'LOT21/27');
    assert.equal(r.status_code, 'PUB');
    assert.equal(r.updated, '2026-11-28T19:11:46.268+01:00');
    assert.equal(r.link, 'https://contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=BGZhYKQyO7pVq4S9zvaQpQ%3D%3D');
    assert.ok(r.title?.startsWith('Servicio de mantenimiento, conservación y limpieza de jardines'));
  });

  it('órgano: identificadores por esquema y jerarquía de padres', () => {
    assert.equal(r.party.nif, 'Q2818002D');
    assert.equal(r.party.dir3, 'EA0020951');
    assert.equal(r.party.platform_id, '61707810214541');
    assert.equal(r.party.city, 'Madrid');
    assert.deepEqual(r.party.parents.slice(-2), ['ADMINISTRACIÓN GENERAL DEL ESTADO', 'Sector Público']);
  });

  it('importes: sin IVA, con IVA y valor estimado, con el literal', () => {
    assert.deepEqual(r.project.budget.tax_exclusive, { raw: '242946', value: 242946, currency: 'EUR' });
    assert.equal(r.project.budget.total?.value, 293964.66);
    assert.equal(r.project.budget.estimated?.value, 583070.4);
    assert.deepEqual(r.project.cpv, ['77311000']);
    assert.deepEqual(r.project.duration, { value: '18', unit: 'MON' });
  });

  it('lotes con importe, CPV y NUTS propios', () => {
    assert.deepEqual(
      r.lots.map((l) => [l.id, l.budget.tax_exclusive?.value, l.nuts?.code]),
      [
        ['1', 168156, 'ES300'],
        ['2', 3672, 'ES523'],
        ['3', 71118, 'ES30'],
      ],
    );
  });

  it('plazo, criterios, garantías y documentos', () => {
    assert.equal(r.process.deadline_date, '2027-01-13');
    assert.equal(r.process.deadline_time, '14:00:00');
    assert.equal(r.process.over_threshold, true);
    assert.deepEqual(
      r.terms.criteria.map((c) => [c.description, c.weight]),
      [
        ['Oferta económica', 70],
        ['Bolsa de horas', 10],
        ['Sistemas de control y seguimiento que utilizará para garantizar para la correcta ejecución del contrato', 20],
      ],
    );
    assert.equal(r.terms.guarantees.length, 2);
    assert.equal(r.terms.submission_endpoint, 'https://contrataciondelestado.es');
    const ppt = r.documents.find((d) => d.kind === 'technical');
    assert.equal(ppt?.id, 'PPT.pdf');
    assert.equal(ppt?.hash, '9g9R/I2mYhfBQK1P4MZq10H4THE=');
    assert.ok(ppt?.uri?.includes('GetDocumentByIdServlet?cifrado=QUC1GjXXSiLkydRHJBmbpw%3D%3D&DocumentIdParam='), 'URI tal cual la entrega el parser');
    assert.equal(r.documents.filter((d) => d.kind === 'general').length, 6);
  });

  it('anuncios: DOC_CN en el perfil con su IssueDate', () => {
    assert.deepEqual(r.notices, [{ type_code: 'DOC_CN', medias: [{ name: 'Perfil del contratante', issue_dates: ['2026-11-28'] }] }]);
  });
});

describe('codice · otras muestras reales', () => {
  it('1044 (Cataluña): AgentParty, lotes sin importe, sin importe con IVA', () => {
    const r = sample('11_1044_PUB_con_lotes_Cataluna.xml', '1044').entries[0]!;
    assert.equal(r.party.agent, 'Generalitat de Catalunya');
    assert.equal(r.party.nif, null);
    assert.equal(r.project.budget.total, null);
    assert.equal(r.project.budget.tax_exclusive?.value, 45927.12);
    assert.equal(r.lots.length, 2);
    assert.ok(r.lots.every((l) => l.budget.tax_exclusive === null && l.cpv.length === 0));
    assert.ok(r.link?.startsWith('https://contractaciopublica.cat/'));
    assert.equal(r.process.procedure_code, '999');
  });

  it('varios ValidNoticeInfo: medios y fechas de cada anuncio (07)', () => {
    const r = sample('07_643_ADJ_varios_ValidNoticeInfo_1197-2026.xml', '643').entries[0]!;
    const cn = r.notices.filter((n) => n.type_code === 'DOC_CN');
    assert.deepEqual(
      cn.flatMap((n) => n.medias.map((m) => [m.name, m.issue_dates])),
      [
        ['DOUE', ['2026-06-09', '2026-06-18']],
        ['Perfil del contratante', ['2026-06-07', '2026-06-17']],
      ],
    );
    assert.ok(r.documents.some((d) => d.kind === 'notice' && d.notice_type === 'DOC_FORM' && d.file_name === 'CONTRATO -.pdf'));
  });

  it('tombstones at:deleted-entry con ref, when y tipo (10)', () => {
    const page = sample('10_643_tombstones_at_deleted-entry.xml', '643');
    assert.ok(page.tombstones.length >= 3);
    assert.deepEqual(page.tombstones[0], {
      ref: 'https://contrataciondelestado.es/sindicacion/licitacionesPerfilContratante/20897229',
      when: '2026-11-27T13:53:38.665+01:00',
      comment: 'ANULADA',
    });
  });

  it('todas las muestras se leen sin errores de entrada', () => {
    const manifest = JSON.parse(readFileSync(path.join(SAMPLES, 'manifest.json'), 'utf8')) as { file: string; source_page: string; entries: number }[];
    for (const m of manifest) {
      const feed = (m.source_page.match(/^(643|1044|1143)/)?.[1] ?? '643') as FeedId;
      const page = sample(m.file, feed);
      assert.deepEqual(page.entry_errors, [], m.file);
      assert.equal(page.entries.length, m.entries, m.file);
    }
  });
});

describe('codice · espacios de nombres por URI', () => {
  const CBC = 'urn:dgpe:names:draft:codice:schema:xsd:CommonBasicComponents-2';
  const CAC_EXT = 'urn:dgpe:names:draft:codice-place-ext:schema:xsd:CommonAggregateComponents-2';
  const CBC_EXT = 'urn:dgpe:names:draft:codice-place-ext:schema:xsd:CommonBasicComponents-2';

  it('prefijos distintos de los habituales se leen igual', () => {
    const xml = `<?xml version="1.0"?><a:feed xmlns:a="http://www.w3.org/2005/Atom" xmlns:b="${CBC}" xmlns:x="${CAC_EXT}" xmlns:y="${CBC_EXT}">
      <a:entry><a:id>https://contrataciondelestado.es/sindicacion/licitacionesPerfilContratante/123</a:id><a:updated>2026-11-24T10:00:00+01:00</a:updated>
      <x:ContractFolderStatus><b:ContractFolderID>0123/2026</b:ContractFolderID><y:ContractFolderStatusCode>PUB</y:ContractFolderStatusCode></x:ContractFolderStatus></a:entry></a:feed>`;
    const page = parseFeedPage(xml, '643');
    assert.equal(page.entries[0]?.folder_id, '0123/2026', 'literal, sin convertir a número');
    assert.equal(page.entries[0]?.status_code, 'PUB');
  });

  it('un prefijo declarado con dos URI distintas se rechaza', () => {
    assert.throws(() => readNamespaceDeclarations(`<feed xmlns:c="${CBC}"><x xmlns:c="urn:otra"/></feed>`), XmlNamespaceError);
  });

  it('número de entrada a partir del id Atom', () => {
    assert.equal(entryNumber('https://contrataciondelestado.es/sindicacion/datosAbiertosMenores/987654'), '987654');
    assert.equal(entryNumber('sin-numero'), null);
  });
});
