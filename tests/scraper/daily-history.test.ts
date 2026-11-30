import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { datasetJson, datasetSha256, rebuildMainDataset } from '../../scraper/daily/datasets.ts';
import { makeDataset, makeTender } from '../lib/helpers.ts';

function dataset(date: string) {
  const tender = makeTender({ id: date, publication_date_initial: date });
  const data = makeDataset([tender]);
  data.meta.analysis_date = date;
  return data;
}
function save(root: string, date: string) {
  const dir = path.join(root, date);
  mkdirSync(dir, { recursive: true });
  const json = datasetJson(dataset(date));
  writeFileSync(path.join(dir, 'tenders.json'), json);
  writeFileSync(path.join(dir, 'quality-checks.json'), JSON.stringify({ analysis_date: date, dataset_sha256: datasetSha256(json), summary: { failed_errors: 0 } }));
}

test('preserves published history when a previously accepted day loses its audit', async () => {
  const root = mkdtempSync(path.join(tmpdir(), 'impulsax-merge-history-'));
  try {
    const target = path.join(root, 'published.json');
    save(root, '2026-11-24');
    save(root, '2026-11-25');
    await rebuildMainDataset(root, target);
    const published = readFileSync(target, 'utf8');
    rmSync(path.join(root, '2026-11-24', 'quality-checks.json'));
    save(root, '2026-11-26');
    const blocked = await rebuildMainDataset(root, target);
    assert.equal(readFileSync(target, 'utf8'), published);
    assert.deepEqual(blocked.dates, ['2026-11-24', '2026-11-25']);
    assert.deepEqual(blocked.blocked.map((b) => b.date), ['2026-11-24']);
    assert.equal(blocked.changed, false);
    assert.equal(blocked.tenders, 2);
    save(root, '2026-11-24');
    const recovered = await rebuildMainDataset(root, target);
    assert.deepEqual(recovered.blocked, []);
    assert.deepEqual(recovered.dates, ['2026-11-24', '2026-11-25', '2026-11-26']);
    assert.equal(recovered.changed, true);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});