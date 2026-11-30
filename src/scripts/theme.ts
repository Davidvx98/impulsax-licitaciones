/**
 * Dark / light theme switch (D-024, D-029; user requests).
 *
 * Dark is the default (D-029): the server renders <html data-theme="dark">, so the page is dark
 * even without JavaScript. The light version is opt-in from the sun / moon switch under the
 * filters and is remembered per browser in localStorage. BaseLayout.astro applies a stored
 * "light" with a tiny inline script before the first paint, so there is no flash of the dark
 * theme. Storage can be unavailable (private mode, blocked site data): every access is guarded
 * and the page simply stays dark.
 */

export const THEME_STORAGE_KEY = 'impulsax-theme';

/** <meta name="theme-color"> per theme: the top colour of the header gradient. */
export const THEME_COLORS = { light: '#0f2a4a', dark: '#000000' } as const;

export type Theme = keyof typeof THEME_COLORS;

export const DEFAULT_THEME: Theme = 'dark';

/**
 * Only an explicit "light" turns the light version on. Anything else (missing, corrupted, or the
 * "dark" that D-024 stored when light was the default) means the default dark theme.
 */
export function parseTheme(value: unknown): Theme {
  return value === 'light' ? 'light' : 'dark';
}

function readStored(): Theme {
  try {
    return parseTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME;
  }
}

function store(theme: Theme): void {
  try {
    if (theme === 'light') localStorage.setItem(THEME_STORAGE_KEY, theme);
    else localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    // Not persisted: the choice still applies to this page view.
  }
}

function currentTheme(): Theme {
  return document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light';
}

function apply(theme: Theme, buttons: readonly HTMLButtonElement[]): void {
  const root = document.documentElement;
  if (theme === 'dark') root.dataset['theme'] = 'dark';
  else delete root.dataset['theme'];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
  document.querySelector('meta[name="color-scheme"]')?.setAttribute('content', theme);
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset['themeSet'] === theme));
}

/** Wires every [data-theme-set="light" | "dark"] button (aria-pressed = that theme is on). */
export function initThemeToggle(): void {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-theme-set]')];
  apply(currentTheme(), buttons);
  for (const b of buttons) {
    b.addEventListener('click', () => {
      const next = parseTheme(b.dataset['themeSet']);
      if (next === currentTheme()) return;
      apply(next, buttons);
      store(next);
    });
  }
  // Same choice in every open tab of the explorer.
  window.addEventListener('storage', (e) => {
    if (e.key === THEME_STORAGE_KEY || e.key === null) apply(readStored(), buttons);
  });
}
