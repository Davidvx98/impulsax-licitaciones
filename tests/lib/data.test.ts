import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, describe, it } from 'node:test';
import { DatasetValidationError, loadDataset, resolveDatasetPath } from '../../src/lib/data.ts';
import { makeDataset, makeTender } from './helpers.ts';

const tmp = mkdtempSync(path.join(tmpdir(), 'impulsax-data-'));
after(() => rmSync(tmp, { recursive: true, force: true }));

describe('data · loadDataset', () => {
  it('ruta por defecto data/processed/tenders.json, o IMPULSAX_DATA relativa al cwd', () => {
    assert.equal(resolveDatasetPath({ env: {}, cwd: tmp }), path.join(tmp, 'data', 'processed', 'tenders.json'));
    assert.equal(resolveDatasetPath({ env: { IMPULSAX_DATA: 'x/y.json' }, cwd: tmp }), path.join(tmp, 'x', 'y.json'));
    assert.equal(resolveDatasetPath({ env: { IMPULSAX_DATA: '  ' }, cwd: tmp }), path.join(tmp, 'data', 'processed', 'tenders.json'));
  });

  it('devuelve null si el archivo no existe', () => {
    assert.equal(loadDataset({ env: {}, cwd: tmp }), null);
  });

  it('carga y valida un dataset correcto (también con BOM)', () => {
    const file = path.join(tmp, 'ok.json');
    writeFileSync(file, '﻿' + JSON.stringify(makeDataset()));
    const d = loadDataset({ env: { IMPULSAX_DATA: file } });
    assert.ok(d);
    assert.equal(d.tenders.length, 1);
    assert.equal(d.meta.analysis_date, '2026-11-24');
  });

  it('lanza DatasetValidationError si no es JSON', () => {
    const file = path.join(tmp, 'roto.json');
    writeFileSync(file, '{ no es json');
    assert.throws(() => loadDataset({ path: file }), (err: unknown) => err instanceof DatasetValidationError && /no es JSON válido/.test(err.message));
  });

  it('lanza DatasetValidationError con la ruta del campo si no cumple el contrato', () => {
    const file = path.join(tmp, 'invalido.json');
    writeFileSync(file, JSON.stringify(makeDataset([makeTender({}, 90_000)])));
    assert.throws(
      () => loadDataset({ path: file }),
      (err: unknown) =>
        err instanceof DatasetValidationError &&
        err.message.includes('tenders.0.money.budget_without_tax.value') &&
        err.message.includes('src/lib/schema.ts'),
    );
  });
});
