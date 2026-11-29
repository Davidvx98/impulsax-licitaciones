import assert from 'node:assert/strict';
import { it } from 'node:test';
import { baselineIssues } from '../../scraper/audit.ts';

const row = { feed: '643', ContractFolderID: 'A-1', organo: 'Organismo de prueba', referencia: 'urn:test:1', bajo_umbral: true };
const match = { feed: row.feed, folder: row.ContractFolderID, body: row.organo, entryId: row.referencia, destination: 'review' };

it('identifica por entrada Atom incluso cuando coincide el expediente de otro registro', () => {
  assert.deepEqual(baselineIssues([row], [match], true), []);
  assert.match(baselineIssues([row], [{ ...match, entryId: 'urn:test:2' }], true).join(), /no encontrado/);
  assert.match(baselineIssues([row], [match, match], true).join(), /ambigua/);
});

it('contrasta el motivo del descarte con la señal TIC y con un límite comparable', () => {
  for (const filterReason of ['sin_senal_tic', 'solo_cpv_exclusion', 'presupuesto_superior'] as const) {
    assert.match(baselineIssues([row], [{ ...match, filterReason }], true).join(), /revisar descarte/);
  }
  assert.deepEqual(baselineIssues([row], [{ ...match, filterReason: 'presupuesto_superior' }], false), []);
  assert.deepEqual(baselineIssues([row], [{ ...match, filterReason: 'anulada' }], true), []);
  assert.match(baselineIssues([{ ...row, bajo_umbral: false }], [{ ...match, destination: null }], true).join(), /sin destino/);
});

it('admite líneas base anteriores sin referencia solo si expediente y órgano son inequívocos', () => {
  const legacy = { feed: row.feed, ContractFolderID: row.ContractFolderID, organo: row.organo, bajo_umbral: true };
  assert.deepEqual(baselineIssues([legacy], [match], true), []);
  assert.match(baselineIssues([legacy], [match, { ...match, entryId: 'urn:test:2' }], true).join(), /ambigua/);
});
