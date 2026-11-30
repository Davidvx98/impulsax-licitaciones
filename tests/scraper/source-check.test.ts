import assert from 'node:assert/strict';
import { test } from 'node:test';
import { galiciaKey, galiciaNotices } from '../../scraper/source-check.ts';
import { andaluciaPublication, readAndalucia, type AndaluciaRecord } from '../../scraper/sources/andalucia.ts';

test('Galicia resolves the two official link formats and rejects another host', () => {
  assert.equal(galiciaKey('https://www.contratosdegalicia.gal//licitacion?N=829685'), '829685');
  assert.equal(galiciaKey('https://contratosdegalicia.gal/829685'), '829685');
  assert.equal(galiciaKey('https://example.org/?N=829685'), null);
});

test('Galicia RSS decodes ISO-8859-1 and preserves an amount whose tax basis is unknown', () => {
  const xml = Buffer.from(`<?xml version="1.0" encoding="ISO-8859-1"?>
  <rss><channel><item><title>Aplicación contable - ID: 123</title>
  <link>https://www.contratosdegalicia.gal//licitacion?N=123</link>
  <description><![CDATA[<p><b>Estado:</b> En curso</p><p><b>Data de publicación na plataforma:</b> 24-11-2026 09:01</p><p><b>Importe:</b> 12.000,00 &euro;</p>]]></description>
  </item></channel></rss>`, 'latin1');
  const result = galiciaNotices(xml, '2026-11-24');
  assert.equal(result.notices[0]?.title, 'Aplicación contable');
  assert.equal(result.notices[0]?.reported_amount, '12.000,00 €');
  assert.equal(result.notices[0]?.budget_without_tax, null);
  assert.equal(result.notices[0]?.date_kind, 'portal_publication');
  assert.equal(galiciaNotices(xml, '2026-11-25').notices.length, 0);
});

const row: AndaluciaRecord = {
  idExpediente: 123, numeroExpediente: 'CONTR 2026 00000123', titulo: 'Desarrollo de portal web', codigoProcedimiento: '9',
  fechaLimitePresentacion: '2026-12-01T14:00:00+0100',
  anuncios: [
    { codigoTipoAnuncio: 'CONTNOT', fechaPublicacion: '2026-11-24T10:00:00+0100' },
    { codigoTipoAnuncio: 'CONTNOT', fechaPublicacion: '2026-11-25T09:00:00+0100', correccion: true },
  ],
};

function mockSearch(items: AndaluciaRecord[], total = items.length): typeof fetch {
  return async () => Response.json({ hits: { total: { value: total, relation: 'eq' }, hits: items.map((_source) => ({ _source })) } });
}

test('Andalucía selects the first call for tenders and ignores later corrections', async () => {
  assert.equal(andaluciaPublication(row), '2026-11-24');
  assert.deepEqual(await readAndalucia('2026-11-24', mockSearch([row])), [row]);
  assert.deepEqual(await readAndalucia('2026-11-25', mockSearch([row])), []);
  await assert.rejects(readAndalucia('2026-11-24', mockSearch([row], 2)), /incompleta/);
});
