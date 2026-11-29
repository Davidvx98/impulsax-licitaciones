/**
 * The command dispatcher, run as a real child process (same as `pnpm run <command>`).
 * Commands that are not implemented must exit with 2 and say so; never pretend success.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { COMMANDS, PIPELINE_ORDER } from '../../scraper/main.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

function run(...args: string[]): { code: number | null; stdout: string; stderr: string } {
  const r = spawnSync(process.execPath, ['--import', 'tsx', path.join('scraper', 'main.ts'), ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 60_000,
  });
  return { code: r.status, stdout: r.stdout, stderr: r.stderr };
}

describe('main · despachador', () => {
  it('--help muestra todos los comandos y sale con 0', () => {
    const r = run('--help');
    assert.equal(r.code, 0);
    for (const name of [...COMMANDS.map((c) => c.name), 'pipeline']) assert.ok(r.stdout.includes(name), name);
  });

  it('sin comando: ayuda y código de uso 64', () => {
    assert.equal(run().code, 64);
  });

  it('comando desconocido u opción mal escrita → 64', () => {
    assert.equal(run('scrapear').code, 64);
    assert.equal(run('scrape', '--date', '2026-11-24').code, 64);
  });

  it('--date y --max-budget se validan antes que nada (también en pipeline)', () => {
    const badDate = run('scrape', '--date=24/11/2026');
    assert.equal(badDate.code, 64);
    assert.ok(badDate.stderr.includes('no es una fecha válida'), badDate.stderr);
    assert.equal(run('pipeline', '--date=2026-11-24', '--max-budget=70.000').code, 64);
  });

  it('cada comando no implementado sale con 2 y lo dice', () => {
    for (const spec of COMMANDS.filter((c) => !c.load)) {
      const r = run(spec.name, '--date=2026-11-24', '--max-budget=70000');
      assert.equal(r.code, 2, spec.name);
      assert.ok(r.stderr.includes(`No implementado todavía (Fase ${spec.phase})`), `${spec.name}: ${r.stderr}`);
    }
  });

  it('pipeline --help muestra todas las etapas en orden y sale antes de ejecutar el pipeline', () => {
    const r = run('pipeline', '--help');
    assert.equal(r.code, 0);
    assert.ok(r.stdout.includes(PIPELINE_ORDER.join(' → ')), r.stdout);
  });

  it('ayuda de un comando concreto', () => {
    const r = run('scrape', '--help');
    assert.equal(r.code, 0);
    assert.ok(r.stdout.includes('--date=AAAA-MM-DD'));
  });
});
