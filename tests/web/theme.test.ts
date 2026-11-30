/**
 * Theme switch (src/scripts/theme.ts, D-024 and D-029): dark is the default; only an explicit
 * "light" stored in the browser turns the light version on.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { DEFAULT_THEME, THEME_COLORS, THEME_STORAGE_KEY, parseTheme } from '../../src/scripts/theme.ts';

describe('parseTheme', () => {
  it('turns the light version on only for "light"', () => {
    assert.equal(parseTheme('light'), 'light');
  });

  it('falls back to dark for missing, unknown, malformed or old "dark" values', () => {
    for (const v of [null, undefined, '', 'dark', 'LIGHT', ' light', 'auto', 1, {}]) assert.equal(parseTheme(v), 'dark');
  });
});

describe('theme constants', () => {
  it('defaults to dark', () => {
    assert.equal(DEFAULT_THEME, 'dark');
  });

  it('keeps a namespaced storage key and one browser colour per theme', () => {
    assert.equal(THEME_STORAGE_KEY, 'impulsax-theme');
    assert.deepEqual(Object.keys(THEME_COLORS).sort(), ['dark', 'light']);
    for (const c of Object.values(THEME_COLORS)) assert.match(c, /^#[0-9a-f]{6}$/);
  });
});
