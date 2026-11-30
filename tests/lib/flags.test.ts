/**
 * Flags per command (scraper/lib/flags.ts) and how `pipeline` distributes them among its steps.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { parseArgs } from '../../scraper/lib/args.ts';
import { argsForStep, COMMAND_FLAGS, flagsUnknownToSteps, isCommandName } from '../../scraper/lib/flags.ts';
import { COMMANDS, PIPELINE_ORDER } from '../../scraper/main.ts';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

describe('flags por comando', () => {
  it('cada comando del despachador y cada paso del pipeline tiene su lista de flags', () => {
    for (const c of COMMANDS) assert.ok(isCommandName(c.name), c.name);
    for (const s of PIPELINE_ORDER) assert.ok(isCommandName(s), s);
    for (const [command, flags] of Object.entries(COMMAND_FLAGS)) {
      assert.ok(flags.includes('date' as never) && flags.includes('help' as never), command);
    }
    for (const command of PIPELINE_ORDER.filter(isCommandName)) {
      assert.ok(COMMAND_FLAGS[command].includes('max-budget' as never), command);
    }
  });

  it('pipeline: cada paso recibe solo sus flags, con los mismos valores', () => {
    const args = parseArgs(['pipeline', '--date=2026-11-24', '--max-budget=70000', '--offline', '--keys=a,b', '--no-links']);
    const scrape = argsForStep(args, 'scrape');
    assert.equal(scrape.command, 'scrape');
    assert.deepEqual([...scrape.flags.keys()].sort(), ['date', 'max-budget', 'offline']);
    assert.deepEqual([...argsForStep(args, 'classify').flags.keys()].sort(), ['date', 'max-budget']);
    assert.equal(argsForStep(args, 'analyze').flags.get('keys'), 'a,b');
    assert.equal(argsForStep(args, 'download-documents').flags.get('keys'), 'a,b');
    assert.equal(argsForStep(args, 'audit').flags.get('links'), false);
    assert.equal(args.flags.size, 5, 'los argumentos originales no se modifican');
  });

  it('pipeline: un flag que no acepta ningún paso se detecta antes de ejecutar', () => {
    const steps = PIPELINE_ORDER.filter(isCommandName);
    assert.deepEqual(flagsUnknownToSteps(parseArgs(['pipeline', '--date=2026-11-24', '--offline']), steps), []);
    assert.deepEqual(flagsUnknownToSteps(parseArgs(['pipeline', '--date=2026-11-24', '--bogus-flag']), steps), ['bogus-flag']);
  });

  it('pipeline con un flag desconocido sale con 64 sin ejecutar ningún paso', () => {
    const r = spawnSync(process.execPath, ['--import', 'tsx', path.join('scraper', 'main.ts'), 'pipeline', '--date=2026-11-24', '--max-budget=70000', '--bogus-flag'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 60_000,
    });
    assert.equal(r.status, 64);
    assert.ok(r.stderr.includes('ningún paso del pipeline acepta --bogus-flag'), r.stderr);
  });
});
