/**
 * Light / black theme switch (D-024, user request).
 *
 * Light is the default because SPEC §11 fixes the aesthetic (D-012); the black version is
 * opt-in from the header button and remembered per browser in localStorage. BaseLayout.astro
 * applies the stored choice with a tiny inline script before the first paint, so there is no
 * flash of the light theme. Storage can be unavailable (private mode, blocked site data): every
 * access is guarded and the page simply stays light.
 */

export const THEME_STORAGE_KEY = 'impulsax-theme';

/** <meta name="theme-color"> per theme: the top colour of the header gradient. */
export const THEME_COLORS = { light: '#0f2a4a', dark: '#000000' } as const;

export type Theme = keyof typeof THEME_COLORS;

/** Any stored value other than "dark" (missing, corrupted, old) means the default light theme. */
export function parseTheme(value: unknown): Theme {
  return value === 'dark' ? 'dark' : 'light';
}

function readStored(): Theme {
  try {
    return parseTheme(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'light';
  }
}

function store(theme: Theme): void {
  try {
    if (theme === 'dark') localStorage.setItem(THEME_STORAGE_KEY, theme);
    else localStorage.removeItem(THEME_STORAGE_KEY);
  } catch {
    // Not persisted: the choice still applies to this page view.
  }
}

function currentTheme(): Theme {
  return parseTheme(document.documentElement.dataset['theme']);
}

function apply(theme: Theme, buttons: readonly HTMLButtonElement[]): void {
  const root = document.documentElement;
  if (theme === 'dark') root.dataset['theme'] = 'dark';
  else delete root.dataset['theme'];
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
  for (const b of buttons) b.setAttribute('aria-pressed', String(theme === 'dark'));
}

/** Wires every [data-theme-toggle] button (aria-pressed = black version on). */
export function initThemeToggle(): void {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]')];
  apply(currentTheme(), buttons);
  for (const b of buttons) {
    b.addEventListener('click', () => {
      const next: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
      apply(next, buttons);
      store(next);
    });
  }
  // Same choice in every open tab of the explorer.
  window.addEventListener('storage', (e) => {
    if (e.key === THEME_STORAGE_KEY || e.key === null) apply(readStored(), buttons);
  });
}
