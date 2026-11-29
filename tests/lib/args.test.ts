import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ArgError,
  assertKnownFlags,
  getBool,
  getDate,
  getEnum,
  getInt,
  getList,
  getMaxBudget,
  parseArgs,
  requireDate,
  requireMaxBudget,
} from '../../scraper/lib/args.ts';

describe('args · parseArgs', () => {
  it('comando + --clave=valor + flags booleanos', () => {
    const a = parseArgs(['scrape', '--date=2026-11-24', '--max-budget=70000', '--refresh', '--no-cache']);
    assert.equal(a.command, 'scrape');
    assert.equal(a.flags.get('date'), '2026-11-24');
    assert.equal(a.flags.get('max-budget'), '70000');
    assert.equal(a.flags.get('refresh'), true);
    assert.equal(a.flags.get('cache'), false);
    assert.deepEqual(a.raw, ['scrape', '--date=2026-11-24', '--max-budget=70000', '--refresh', '--no-cache']);
  });

  it('ignora el separador -- y acepta -h', () => {
    const a = parseArgs(['scrape', '--', '--date=2026-11-24', '-h']);
    assert.equal(a.flags.get('date'), '2026-11-24');
    assert.equal(a.flags.get('help'), true);
  });

  it('sin comando', () => {
    assert.equal(parseArgs([]).command, null);
  });

  it('rechaza argumentos sueltos, opciones repetidas y nombres raros', () => {
    assert.throws(() => parseArgs(['scrape', '--date', '2026-11-24']), ArgError, '--date con espacio deja un argumento suelto');
    assert.throws(() => parseArgs(['scrape', '--date=2026-11-24', '--date=2026-11-25']), /repetida/);
    assert.throws(() => parseArgs(['scrape', '--Fecha=1']), ArgError);
    assert.throws(() => parseArgs(['scrape', '-x']), ArgError);
  });

  it('el valor puede contener "=" y comas', () => {
    const a = parseArgs(['x', '--filter=a=b,c']);
    assert.equal(a.flags.get('filter'), 'a=b,c');
  });
});

describe('args · --date', () => {
  it('acepta fechas reales AAAA-MM-DD', () => {
    assert.equal(getDate(parseArgs(['s', '--date=2026-11-24'])), '2026-11-24');
    assert.equal(getDate(parseArgs(['s', '--date=2028-02-29'])), '2028-02-29');
    assert.equal(getDate(parseArgs(['s'])), undefined);
  });

  it('rechaza formatos y fechas imposibles', () => {
    for (const bad of ['24/11/2026', '2026-11-31', '2026-02-29', '2026-13-01', '20261124', '2026-1-5']) {
      assert.throws(() => getDate(parseArgs(['s', `--date=${bad}`])), ArgError, bad);
    }
    assert.throws(() => getDate(parseArgs(['s', '--date'])), /necesita un valor/);
    assert.throws(() => getDate(parseArgs(['s', '--date='])), /vacío/);
  });

  it('requireDate exige la opción', () => {
    assert.throws(() => requireDate(parseArgs(['s'])), /Falta --date/);
  });
});

describe('args · --max-budget', () => {
  it('acepta cifras con decimales opcionales', () => {
    assert.equal(getMaxBudget(parseArgs(['s', '--max-budget=70000'])), 70000);
    assert.equal(getMaxBudget(parseArgs(['s', '--max-budget=69999.99'])), 69999.99);
    assert.equal(getMaxBudget(parseArgs(['s'])), undefined);
  });

  it('rechaza separadores de miles, negativos, cero y texto', () => {
    for (const bad of ['70.000', '70,000', '-5', '0', 'abc', '7e4', '1.500']) {
      assert.throws(() => getMaxBudget(parseArgs(['s', `--max-budget=${bad}`])), ArgError, bad);
    }
  });

  it('requireMaxBudget exige la opción', () => {
    assert.throws(() => requireMaxBudget(parseArgs(['s'])), /Falta --max-budget/);
  });
});

describe('args · flags genéricos', () => {
  it('getInt con límites', () => {
    assert.equal(getInt(parseArgs(['s', '--max-pages=3']), 'max-pages', { min: 1 }), 3);
    assert.throws(() => getInt(parseArgs(['s', '--max-pages=0']), 'max-pages', { min: 1 }), /≥ 1/);
    assert.throws(() => getInt(parseArgs(['s', '--max-pages=2.5']), 'max-pages'), /entero/);
  });

  it('getBool', () => {
    assert.equal(getBool(parseArgs(['s', '--refresh']), 'refresh'), true);
    assert.equal(getBool(parseArgs(['s', '--no-refresh']), 'refresh', true), false);
    assert.equal(getBool(parseArgs(['s', '--refresh=no']), 'refresh'), false);
    assert.equal(getBool(parseArgs(['s']), 'refresh'), false);
    assert.throws(() => getBool(parseArgs(['s', '--refresh=quizá']), 'refresh'), ArgError);
  });

  it('getList', () => {
    assert.deepEqual(getList(parseArgs(['s', '--sources=643, 1044,,1143']), 'sources'), ['643', '1044', '1143']);
    assert.throws(() => getList(parseArgs(['s', '--sources=,']), 'sources'), ArgError);
  });

  it('getEnum', () => {
    assert.equal(getEnum(parseArgs(['s', '--mode=zip']), 'mode', ['feed', 'zip', 'auto'] as const), 'zip');
    assert.throws(() => getEnum(parseArgs(['s', '--mode=ftp']), 'mode', ['feed', 'zip', 'auto'] as const), /Valores posibles/);
  });

  it('assertKnownFlags detecta erratas', () => {
    const a = parseArgs(['s', '--date=2026-11-24', '--max-budjet=70000']);
    assert.throws(() => assertKnownFlags(a, ['date', 'max-budget']), /--max-budjet/);
    assert.doesNotThrow(() => assertKnownFlags(parseArgs(['s', '--date=2026-11-24', '--help']), ['date']));
  });
});
