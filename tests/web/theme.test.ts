/**
 * Theme switch (src/scripts/theme.ts, D-024): only an explicit "dark" turns the black version
 * on; anything else stored keeps the default light theme required by SPEC §11.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { THEME_COLORS, THEME_STORAGE_KEY, parseTheme } from '../../src/scripts/theme.ts';

describe('parseTheme', () => {
  it('turns the black version on only for "dark"', () => {
    assert.equal(parseTheme('dark'), 'dark');
  });

  it('falls back to light for missing, unknown or malformed values', () => {
    for (const v of [null, undefined, '', 'light', 'DARK', ' dark', 'auto', 1, {}]) assert.equal(parseTheme(v), 'light');
  });
});

describe('theme constants', () => {
  it('keeps a namespaced storage key and one browser colour per theme', () => {
    assert.equal(THEME_STORAGE_KEY, 'impulsax-theme');
    assert.deepEqual(Object.keys(THEME_COLORS).sort(), ['dark', 'light']);
    for (const c of Object.values(THEME_COLORS)) assert.match(c, /^#[0-9a-f]{6}$/);
  });
});
