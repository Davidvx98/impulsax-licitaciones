/**
 * Browser wiring of the explorer (vanilla TypeScript, bundled by Astro).
 *
 * - Reads the filter records embedded as JSON (#datos-filtro).
 * - Applies search, filters and sorting instantly on every change, using the pure logic of
 *   filter-core.ts, by hiding and reordering the server-rendered cards (no reload).
 * - Updates the "time remaining" texts and the open/closed state every minute.
 * - Expands/collapses the full record of each card (button with aria-expanded).
 */
import {
  DEFAULT_TIMEZONE,
  FIELD_NAMES,
  applyFilters,
  countActiveFilters,
  parseFilterState,
  type FilterRecord,
  type FilterState,
} from './filter-core.ts';
import {
  closingDayState,
  closingDayStatus,
  exactDeadlineState,
  formatClosingDay,
  formatDeadlineState,
  formatRemaining,
  remainingTime,
  urgencyOf,
  urgencyOfClosingDay,
} from './time-core.ts';

const REFRESH_MS = 60_000;

function readRecords(): FilterRecord[] {
  const el = document.getElementById('datos-filtro');
  if (el === null || el.textContent === null || el.textContent.trim() === '') return [];
  try {
    const data: unknown = JSON.parse(el.textContent);
    return Array.isArray(data) ? (data as FilterRecord[]) : [];
  } catch {
    return [];
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Time remaining
// ─────────────────────────────────────────────────────────────────────────────

/** Closing-day status of an element with data-closing-date/-state and optional data-timezone. */
function closingDayOf(el: HTMLElement, date: string, now: number) {
  const zone = el.dataset['timezone'];
  return (
    (zone !== undefined && zone !== '' ? closingDayStatus(date, now, zone) : null) ??
    closingDayStatus(date, now, DEFAULT_TIMEZONE)
  );
}

function setState(el: HTMLElement, state: ReturnType<typeof exactDeadlineState>, text: string): void {
  el.textContent = text;
  if (state === null) delete el.dataset['state'];
  else el.dataset['state'] = state;
}

function updateDeadlines(now: number): void {
  // Exact deadline: countdown in days, hours and minutes.
  for (const el of document.querySelectorAll<HTMLElement>('[data-deadline]')) {
    const r = remainingTime(el.dataset['deadline'] ?? '', now);
    if (r === null) {
      el.textContent = 'Fecha no válida';
      delete el.dataset['urgency'];
      continue;
    }
    el.textContent = formatRemaining(r);
    el.dataset['urgency'] = urgencyOf(r);
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-deadline-state]')) {
    const state = exactDeadlineState(remainingTime(el.dataset['deadlineState'] ?? '', now));
    setState(el, state, formatDeadlineState(state));
  }
  // Closing date without exact instant: calendar days only, never an assumed hour.
  for (const el of document.querySelectorAll<HTMLElement>('[data-closing-date]')) {
    const s = closingDayOf(el, el.dataset['closingDate'] ?? '', now);
    if (s === null) {
      el.textContent = 'Fecha no válida';
      delete el.dataset['urgency'];
      continue;
    }
    el.textContent = formatClosingDay(s, el.dataset['time'] ?? null);
    el.dataset['urgency'] = urgencyOfClosingDay(s);
  }
  for (const el of document.querySelectorAll<HTMLElement>('[data-closing-state]')) {
    const s = closingDayOf(el, el.dataset['closingState'] ?? '', now);
    const state = s === null ? null : closingDayState(s);
    setState(el, state, formatDeadlineState(state, el.dataset['time'] ?? null));
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Expandable records
// ─────────────────────────────────────────────────────────────────────────────

function setExpanded(button: HTMLButtonElement, open: boolean): void {
  const panel = document.getElementById(button.getAttribute('aria-controls') ?? '');
  if (panel === null) return;
  button.setAttribute('aria-expanded', String(open));
  panel.hidden = !open;
  const text = button.querySelector('[data-toggle-text]');
  const label = open ? button.dataset['labelOpen'] : button.dataset['labelClosed'];
  if (text !== null && label !== undefined) text.textContent = label;
}

function initToggles(): void {
  document.addEventListener('click', (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    // In-card links to a section of the (maybe collapsed) record: "hashchange" opens it, but it
    // does not fire when the hash is already the same, so that case is handled here.
    const jump = target.closest<HTMLAnchorElement>('a[data-open-detail]');
    if (jump !== null && jump.hash !== '' && jump.hash === window.location.hash) {
      event.preventDefault();
      revealHashTarget();
      return;
    }
    const button = target.closest<HTMLButtonElement>('button[data-toggle-detail]');
    if (button === null) return;
    setExpanded(button, button.getAttribute('aria-expanded') !== 'true');
  });
}

/**
 * Opens what hides the element targeted by the URL hash (e.g. #licitacion-t0-s7): the collapsed
 * section accordions around it and the record it belongs to.
 */
function revealHashTarget(): void {
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (id === '') return;
  const target = document.getElementById(id);
  if (target === null) return;
  let revealed = false;
  for (let d = target.parentElement?.closest('details:not([open])'); d instanceof HTMLDetailsElement; d = d.parentElement?.closest('details:not([open])')) {
    d.open = true;
    revealed = true;
  }
  const panel = target.closest<HTMLElement>('.tender__detail[hidden]');
  if (panel !== null) {
    const button = document.querySelector<HTMLButtonElement>(`button[aria-controls="${CSS.escape(panel.id)}"]`);
    if (button !== null) {
      setExpanded(button, true);
      revealed = true;
    }
  }
  // The layout has just changed (an expanded card takes a whole row): jump instead of a long
  // smooth scroll over content that is still moving.
  if (revealed) target.scrollIntoView({ behavior: 'instant' });
}

// ─────────────────────────────────────────────────────────────────────────────
// Filters
// ─────────────────────────────────────────────────────────────────────────────

function initFilters(records: FilterRecord[]): (() => void) | null {
  const form = document.getElementById('filtros');
  const list = document.getElementById('lista-licitaciones');
  if (!(form instanceof HTMLFormElement) || list === null) return null;
  const counter = document.getElementById('contador-resultados');
  const noResults = document.getElementById('sin-resultados');
  const badge = form.querySelector<HTMLElement>('[data-active-count]');
  const sortSelect = form.elements.namedItem(FIELD_NAMES.sort);
  const search = form.elements.namedItem(FIELD_NAMES.query);

  const cards = new Map<string, HTMLElement>();
  for (const el of list.querySelectorAll<HTMLElement>(':scope > [data-key]')) {
    const key = el.dataset['key'];
    if (key !== undefined) cards.set(key, el);
  }
  const total = records.length;
  let lastSignature = '';
  let frame = 0;

  const readState = (): FilterState => {
    const data = new FormData(form);
    return parseFilterState((name) => {
      const v = data.get(name);
      return typeof v === 'string' ? v : null;
    });
  };

  const render = (): void => {
    frame = 0;
    const state = readState();
    const result = applyFilters(records, state, Date.now());
    const signature = result.map((r) => r.key).join('|');
    if (signature !== lastSignature) {
      lastSignature = signature;
      const visible = new Set(result.map((r) => r.key));
      const fragment = document.createDocumentFragment();
      for (const r of result) {
        const el = cards.get(r.key);
        if (el !== undefined) fragment.append(el);
      }
      for (const [key, el] of cards) {
        const show = visible.has(key);
        el.hidden = !show;
        if (!show) fragment.append(el);
      }
      list.append(fragment);
    }
    const active = countActiveFilters(state);
    if (counter !== null) {
      const noun = total === 1 ? 'licitación' : 'licitaciones';
      counter.textContent = active === 0 && result.length === total ? `${total} ${noun}` : `Mostrando ${result.length} de ${total} ${noun}`;
    }
    if (noResults !== null) noResults.hidden = result.length > 0;
    if (badge !== null) {
      badge.hidden = active === 0;
      badge.textContent = active === 1 ? '1 activo' : `${active} activos`;
    }
  };

  const schedule = (): void => {
    if (frame === 0) frame = requestAnimationFrame(render);
  };

  const clear = (): void => {
    const sort = sortSelect instanceof HTMLSelectElement ? sortSelect.value : null;
    form.reset();
    if (sort !== null && sortSelect instanceof HTMLSelectElement) sortSelect.value = sort;
    render();
  };

  // Filtering while the results accordion is collapsed would show nothing: open it.
  const group = list.closest('details');
  const onEdit = (): void => {
    if (group !== null && !group.open) group.open = true;
    schedule();
  };
  form.addEventListener('input', onEdit);
  form.addEventListener('change', onEdit);
  form.addEventListener('submit', (event) => event.preventDefault());
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-clear-filters]')) {
    button.addEventListener('click', () => {
      const fromNoResults = noResults?.contains(button) ?? false;
      clear();
      // The "no results" box disappears after clearing: keep the focus somewhere useful.
      if (fromNoResults && search instanceof HTMLInputElement) search.focus();
    });
  }
  // Browsers may restore form values when coming back to the page.
  window.addEventListener('pageshow', () => render());

  // Without the side column (below 64rem the filters sit above the results): start with the
  // advanced filters collapsed so that the results are visible.
  const more = document.getElementById('filtros-avanzados');
  if (more instanceof HTMLDetailsElement && window.matchMedia('(max-width: 63.99rem)').matches) more.open = false;

  render();
  return render;
}

// ─────────────────────────────────────────────────────────────────────────────
// Start
// ─────────────────────────────────────────────────────────────────────────────

function start(): void {
  initToggles();
  const rerender = initFilters(readRecords());
  updateDeadlines(Date.now());
  revealHashTarget();
  window.addEventListener('hashchange', revealHashTarget);
  window.setInterval(() => {
    updateDeadlines(Date.now());
    // Open/closed state and "cierre más próximo" depend on the current time.
    rerender?.();
  }, REFRESH_MS);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
