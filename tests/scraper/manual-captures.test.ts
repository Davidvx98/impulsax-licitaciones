import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findManualMatches } from '../../scraper/manual-captures.ts';

const item = {
  title: 'Desarrollo web', expediente: 'A/001', organo: 'Ayuntamiento de Madrid', fields: [], documents: [],
  url: 'https://www.contratos-publicos.comunidad.madrid/contrato-publico/desarrollo-web/',
};
const record = { ...item, url: 'https://contratos-publicos.comunidad.madrid/contrato-publico/desarrollo-web',
  key: 'placsp-1044-1', initial: '2026-11-24' };

test('the canonical Madrid detail link is sufficient evidence', () => {
  const result = findManualMatches({ ...item, expediente: null }, [record]);
  assert.equal(result.method, 'url');
  assert.deepEqual(result.matches, [record]);
});

test('an official PLACSP deeplink matches across domains and encoding variants', () => {
  const result = findManualMatches({
    ...item, url: 'https://www.contrataciondelestado.es/wps/poc?uri=deeplink:detalle_licitacion&idEvl=ABC%3D',
  }, [{ ...record, url: 'https://contrataciondelsectorpublico.gob.es/wps/poc?idEvl=ABC=&uri=deeplink%3Adetalle_licitacion' }]);
  assert.equal(result.method, 'url');
  assert.equal(result.matches.length, 1);
});

test('a recurring number requires corroboration and ambiguous matches stay available for review', () => {
  const elsewhere = { ...record, url: null, title: 'Compra de equipos', organo: 'Otra entidad' };
  const capture = { ...item, url: 'https://example.org/ficha' };
  assert.equal(findManualMatches(capture, [elsewhere]).method, 'solo_expediente');
  assert.equal(findManualMatches(capture, [elsewhere, record]).method, 'expediente_y_titulo_u_organo');
  assert.equal(findManualMatches(capture, [elsewhere, record]).matches.length, 1);
  assert.equal(findManualMatches(capture, [record, { ...record, key: 'placsp-643-2' }]).matches.length, 2);
  assert.deepEqual(findManualMatches({ ...capture, expediente: 'A/002' }, [record]), { method: null, matches: [] });
});
