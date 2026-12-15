/**
 * Pure filtering and sorting logic of the explorer (src/scripts/filter-core.ts, SPEC §11):
 * the 13 filters, the 8 sort orders with their tie-breakers, the default order and the case
 * "closing date known, hour unknown" (it must keep its day and never be "Sin fecha de cierre").
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  DEADLINE_STATES,
  DEFAULT_SORT,
  EMPTY_FILTER_STATE,
  FIELD_NAMES,
  NO_COMMUNITY,
  SORT_KEYS,
  SORT_LABELS,
  applyFilters,
  closingKey,
  countActiveFilters,
  deadlineState,
  difficultyBand,
  durationBand,
  filterRecords,
  normalizeText,
  parseAmount,
  parseFilterState,
  sortRecords,
  type FilterRecord,
  type FilterState,
  type SortKey,
} from '../../src/scripts/filter-core.ts';

/** "Now" of every test: 1 December 2026, 10:00 in Madrid. */
const NOW = Date.parse('2026-12-01T10:00:00+01:00');

let seq = 0;
function rec(overrides: Partial<FilterRecord> = {}): FilterRecord {
  seq++;
  return {
    key: `k${String(seq).padStart(3, '0')}`,
    id: `id-${seq}`,
    title: `Título ${seq}`,
    titleFull: `Título oficial ${seq}`,
    expediente: `EXP-${seq}`,
    body: 'Órgano genérico',
    categories: [],
    subcategories: [],
    technical: null,
    administrative: null,
    global: null,
    budget: null,
    autonomousCommunity: null,
    durationMonths: null,
    status: 'PUB',
    deadline: null,
    closingDate: null,
    timezone: null,
    soloDifficult: false,
    ...overrides,
  };
}

function state(overrides: Partial<FilterState> = {}): FilterState {
  return { ...EMPTY_FILTER_STATE, ...overrides };
}

const keys = (list: readonly FilterRecord[]): string[] => list.map((r) => r.key);
const pick = (records: readonly FilterRecord[], s: Partial<FilterState>): string[] => keys(filterRecords(records, state(s), NOW));

// ─────────────────────────────────────────────────────────────────────────────
// Filters
// ─────────────────────────────────────────────────────────────────────────────

describe('filter-core · los 13 filtros de SPEC §11', () => {
  const portal = rec({
    key: 'portal',
    title: 'Portal web municipal accesible',
    titleFull: 'Servicio de desarrollo del portal web municipal',
    expediente: 'CONMIX-0310/2026',
    body: 'Ajuntament de Reus',
  });
  const chatbot = rec({
    key: 'chatbot',
    title: 'Chatbot de atención ciudadana',
    titleFull: 'Asistente conversacional con modelos de lenguaje',
    expediente: 'EXP 2026/77',
    body: 'Diputación Provincial de Ejemplo',
  });
  const etl = rec({ key: 'etl', title: 'Plataforma ETL', titleFull: 'Integración de datos', expediente: 'A/SUM-034878/2026', body: 'Cabildo Insular' });
  const all = [portal, chatbot, etl];

  it('1 · búsqueda por título (corto y oficial, sin tildes ni mayúsculas, todos los términos)', () => {
    assert.deepEqual(pick(all, { query: 'PORTAL', scope: 'titulo' }), ['portal']);
    assert.deepEqual(pick(all, { query: 'atencion ciudadana', scope: 'titulo' }), ['chatbot']);
    assert.deepEqual(pick(all, { query: 'lenguaje', scope: 'titulo' }), ['chatbot'], 'busca también en el título oficial');
    assert.deepEqual(pick(all, { query: 'portal chatbot', scope: 'titulo' }), [], 'todos los términos deben aparecer');
    assert.deepEqual(pick(all, { query: 'reus', scope: 'titulo' }), [], 'el ámbito título no mira el órgano');
  });

  it('2 · búsqueda por expediente', () => {
    assert.deepEqual(pick(all, { query: 'conmix-0310', scope: 'expediente' }), ['portal']);
    assert.deepEqual(pick(all, { query: '2026/77', scope: 'expediente' }), ['chatbot']);
    assert.deepEqual(pick(all, { query: 'sum-034878', scope: 'expediente' }), ['etl']);
    assert.deepEqual(pick(all, { query: 'portal', scope: 'expediente' }), []);
  });

  it('3 · búsqueda por órgano de contratación', () => {
    assert.deepEqual(pick(all, { query: 'diputacion', scope: 'organo' }), ['chatbot']);
    assert.deepEqual(pick(all, { query: 'AJUNTAMENT reus', scope: 'organo' }), ['portal']);
    assert.deepEqual(pick(all, { query: 'chatbot', scope: 'organo' }), []);
    // Default scope: title, file number and body at once.
    assert.deepEqual(pick(all, { query: 'cabildo' }), ['etl']);
    assert.deepEqual(pick(all, { query: '0310' }), ['portal']);
    assert.deepEqual(pick(all, { query: '   ' }), ['portal', 'chatbot', 'etl'], 'una búsqueda vacía no filtra');
  });

  it('4 · categoría', () => {
    const a = rec({ key: 'a', categories: ['software', 'datos'] });
    const b = rec({ key: 'b', categories: ['inteligencia_artificial'] });
    const c = rec({ key: 'c', categories: [] });
    assert.deepEqual(pick([a, b, c], { category: 'datos' }), ['a']);
    assert.deepEqual(pick([a, b, c], { category: 'inteligencia_artificial' }), ['b']);
    assert.deepEqual(pick([a, b, c], { category: '' }), ['a', 'b', 'c']);
  });

  it('5 · subcategoría', () => {
    const a = rec({ key: 'a', subcategories: ['chatbots', 'llm'] });
    const b = rec({ key: 'b', subcategories: ['etl'] });
    assert.deepEqual(pick([a, b], { subcategory: 'llm' }), ['a']);
    assert.deepEqual(pick([a, b], { subcategory: 'rpa' }), []);
  });

  it('6 · dificultad técnica por tramos (mismo redondeo que difficultyLabel) e indeterminada', () => {
    const r = [
      rec({ key: 't2.4', technical: 2.4 }),
      rec({ key: 't2.5', technical: 2.5 }),
      rec({ key: 't6.4', technical: 6.4 }),
      rec({ key: 't8.6', technical: 8.6 }),
      rec({ key: 'tnull', technical: null }),
    ];
    assert.deepEqual(pick(r, { technical: 'muy_facil' }), ['t2.4']);
    assert.deepEqual(pick(r, { technical: 'facil' }), ['t2.5'], '2,5 se redondea a 3');
    assert.deepEqual(pick(r, { technical: 'media' }), ['t6.4']);
    assert.deepEqual(pick(r, { technical: 'muy_dificil' }), ['t8.6']);
    assert.deepEqual(pick(r, { technical: 'indeterminada' }), ['tnull']);
  });

  it('7 · dificultad administrativa', () => {
    const r = [rec({ key: 'a', administrative: 7, technical: 2 }), rec({ key: 'b', administrative: 3, technical: 7 })];
    assert.deepEqual(pick(r, { administrative: 'dificil' }), ['a'], 'usa la puntuación administrativa, no la técnica');
    assert.deepEqual(pick(r, { administrative: 'facil' }), ['b']);
  });

  it('8 · dificultad global', () => {
    const r = [rec({ key: 'a', global: 9.2 }), rec({ key: 'b', global: 4.4 }), rec({ key: 'c', global: null })];
    assert.deepEqual(pick(r, { global: 'muy_dificil' }), ['a']);
    assert.deepEqual(pick(r, { global: 'facil' }), ['b']);
    assert.deepEqual(pick(r, { global: 'indeterminada' }), ['c']);
  });

  it('9 · presupuesto mínimo y máximo sin IVA (límites incluidos; sin importe queda fuera)', () => {
    const r = [rec({ key: 'b10', budget: 10_000 }), rec({ key: 'b45', budget: 45_000 }), rec({ key: 'b69', budget: 69_999.99 }), rec({ key: 'bnull', budget: null })];
    assert.deepEqual(pick(r, { budgetMin: 45_000 }), ['b45', 'b69']);
    assert.deepEqual(pick(r, { budgetMax: 45_000 }), ['b10', 'b45']);
    assert.deepEqual(pick(r, { budgetMin: 10_000, budgetMax: 45_000 }), ['b10', 'b45']);
    assert.deepEqual(pick(r, { budgetMin: 50_000, budgetMax: 40_000 }), [], 'mínimo mayor que máximo: nada');
    assert.deepEqual(pick(r, {}), ['b10', 'b45', 'b69', 'bnull'], 'sin límites no se excluye nada');
  });

  it('10 · comunidad autónoma, incluida «sin dato»', () => {
    const r = [rec({ key: 'cat', autonomousCommunity: 'Cataluña' }), rec({ key: 'can', autonomousCommunity: 'Canarias' }), rec({ key: 'none', autonomousCommunity: null })];
    assert.deepEqual(pick(r, { community: 'Canarias' }), ['can']);
    assert.deepEqual(pick(r, { community: NO_COMMUNITY }), ['none']);
  });

  it('11 · duración por tramos (3 → hasta 3; 24 → hasta 24; sin dato aparte)', () => {
    assert.equal(durationBand(3), 'hasta_3');
    assert.equal(durationBand(3.5), 'de_3_a_6');
    assert.equal(durationBand(12), 'de_6_a_12');
    assert.equal(durationBand(24), 'de_12_a_24');
    assert.equal(durationBand(25), 'mas_de_24');
    assert.equal(durationBand(null), 'sin_dato');
    assert.equal(durationBand(0), 'sin_dato');
    const r = [rec({ key: 'm6', durationMonths: 6 }), rec({ key: 'm18', durationMonths: 18 }), rec({ key: 'mnull' })];
    assert.deepEqual(pick(r, { duration: 'de_3_a_6' }), ['m6']);
    assert.deepEqual(pick(r, { duration: 'de_12_a_24' }), ['m18']);
    assert.deepEqual(pick(r, { duration: 'sin_dato' }), ['mnull']);
  });

  it('12 · estado del expediente', () => {
    const r = [rec({ key: 'pub', status: 'PUB' }), rec({ key: 'ev', status: 'EV' })];
    assert.deepEqual(pick(r, { status: 'EV' }), ['ev']);
    assert.deepEqual(pick(r, { status: 'ADJ' }), []);
  });

  it('13 · fecha de cierre (días incluidos; conserva el día aunque falte la hora)', () => {
    const r = [
      rec({ key: 'exact', deadline: '2026-12-10T14:00:00+01:00', closingDate: '2026-12-10', timezone: 'Europe/Madrid' }),
      rec({ key: 'dayOnly', deadline: null, closingDate: '2026-12-18', timezone: null }),
      rec({ key: 'isoOnly', deadline: '2026-12-15T14:00:00+01:00', closingDate: null }),
      rec({ key: 'none' }),
    ];
    assert.deepEqual(pick(r, { closingFrom: '2026-12-10', closingTo: '2026-12-10' }), ['exact']);
    assert.deepEqual(pick(r, { closingFrom: '2026-12-18' }), ['dayOnly'], 'la ficha con fecha y sin hora conserva su día');
    assert.deepEqual(pick(r, { closingTo: '2026-12-15' }), ['exact', 'isoOnly'], 'sin fecha local, se usa el día del instante en Madrid');
    assert.deepEqual(pick(r, { closingFrom: '2026-12-01', closingTo: '2026-12-31' }), ['exact', 'dayOnly', 'isoOnly'], 'sin fecha de cierre queda fuera');
  });

  it('extra · plazo de presentación: abierto, cierra hoy sin hora, cerrado, sin fecha', () => {
    assert.deepEqual([...DEADLINE_STATES], ['abierto', 'hoy_sin_hora', 'cerrado', 'sin_fecha']);
    const r = [
      rec({ key: 'open', deadline: '2026-12-01T10:00:01+01:00' }),
      rec({ key: 'closedNow', deadline: '2026-12-01T10:00:00+01:00' }),
      rec({ key: 'today', closingDate: '2026-12-01' }),
      rec({ key: 'tomorrow', closingDate: '2026-12-02' }),
      rec({ key: 'yesterday', closingDate: '2026-11-30' }),
      rec({ key: 'none' }),
    ];
    assert.deepEqual(pick(r, { deadlineState: 'abierto' }), ['open', 'tomorrow']);
    assert.deepEqual(pick(r, { deadlineState: 'cerrado' }), ['closedNow', 'yesterday'], 'cerrado desde el instante exacto');
    assert.deepEqual(pick(r, { deadlineState: 'hoy_sin_hora' }), ['today']);
    assert.deepEqual(pick(r, { deadlineState: 'sin_fecha' }), ['none']);
  });

  it('combina filtros (todas las condiciones a la vez)', () => {
    const r = [
      rec({ key: 'a', categories: ['software'], status: 'PUB', budget: 30_000, global: 3 }),
      rec({ key: 'b', categories: ['software'], status: 'EV', budget: 30_000, global: 3 }),
      rec({ key: 'c', categories: ['datos'], status: 'PUB', budget: 30_000, global: 3 }),
      rec({ key: 'd', categories: ['software'], status: 'PUB', budget: 90_000, global: 3 }),
    ];
    assert.deepEqual(pick(r, { category: 'software', status: 'PUB', budgetMax: 50_000, global: 'facil' }), ['a']);
  });
});

describe('filter-core · fecha de cierre sin hora (hallazgo del revisor)', () => {
  const dayOnly = rec({ key: 'd', deadline: null, closingDate: '2026-12-18', timezone: null });

  it('no se clasifica como «Sin fecha de cierre» ni se le supone una hora', () => {
    assert.equal(deadlineState(dayOnly, NOW), 'abierto');
    assert.equal(deadlineState(dayOnly, Date.parse('2026-12-18T00:00:00+01:00')), 'hoy_sin_hora');
    assert.equal(deadlineState(dayOnly, Date.parse('2026-12-18T23:59:00+01:00')), 'hoy_sin_hora', 'todo el día queda indeterminado');
    assert.equal(deadlineState(dayOnly, Date.parse('2026-12-19T00:00:00+01:00')), 'cerrado');
    assert.deepEqual(closingKey(dayOnly), { date: '2026-12-18', time: null });
  });

  it('compara días en la zona del plazo (Canarias va una hora por detrás)', () => {
    // 23:30 UTC of 17 Dec = 00:30 of the 18th in Madrid, but still 23:30 of the 17th in the Canaries.
    const t = Date.parse('2026-12-17T23:30:00Z');
    assert.equal(deadlineState({ ...dayOnly, timezone: 'Europe/Madrid' }, t), 'hoy_sin_hora');
    assert.equal(deadlineState({ ...dayOnly, timezone: 'Atlantic/Canary' }, t), 'abierto');
    assert.equal(deadlineState({ ...dayOnly, timezone: null }, t), 'hoy_sin_hora', 'sin zona: la del dataset (Europe/Madrid)');
    assert.equal(deadlineState({ ...dayOnly, timezone: 'Mars/Olympus' }, t), 'hoy_sin_hora', 'zona desconocida: la del dataset');
  });

  it('solo «sin fecha» cuando no hay ni fecha ni instante', () => {
    assert.equal(deadlineState(rec(), NOW), 'sin_fecha');
    assert.equal(closingKey(rec()), null);
  });
});

describe('filter-core · estado del formulario', () => {
  it('parseFilterState sanea valores desconocidos', () => {
    const values: Record<string, string> = {
      [FIELD_NAMES.query]: '  portal ',
      [FIELD_NAMES.scope]: 'cualquiera',
      [FIELD_NAMES.global]: 'facilisimo',
      [FIELD_NAMES.technical]: 'media',
      [FIELD_NAMES.budgetMin]: '45000,5',
      [FIELD_NAMES.budgetMax]: '-3',
      [FIELD_NAMES.closingFrom]: '2026-12-01',
      [FIELD_NAMES.closingTo]: '01/12/2026',
      [FIELD_NAMES.deadlineState]: 'hoy_sin_hora',
      [FIELD_NAMES.duration]: 'eterno',
      [FIELD_NAMES.sort]: 'al_azar',
    };
    const s = parseFilterState((name) => values[name]);
    assert.equal(s.query, '  portal ');
    assert.equal(s.scope, 'todo');
    assert.equal(s.global, '');
    assert.equal(s.technical, 'media');
    assert.equal(s.budgetMin, 45000.5);
    assert.equal(s.budgetMax, null);
    assert.equal(s.closingFrom, '2026-12-01');
    assert.equal(s.closingTo, null);
    assert.equal(s.deadlineState, 'hoy_sin_hora');
    assert.equal(s.duration, '');
    assert.equal(s.sort, DEFAULT_SORT);
    assert.equal(parseFilterState(() => null).sort, 'dificultad_asc');
  });

  it('parseAmount acepta enteros y decimales con punto o coma', () => {
    assert.equal(parseAmount('45000'), 45000);
    assert.equal(parseAmount(' 45000.25 '), 45000.25);
    assert.equal(parseAmount('45000,25'), 45000.25);
    assert.equal(parseAmount(''), null);
    assert.equal(parseAmount('abc'), null);
    assert.equal(parseAmount('-1'), null);
    assert.equal(parseAmount(undefined), null);
  });

  it('countActiveFilters cuenta filtros, no el ámbito ni el orden', () => {
    assert.equal(countActiveFilters(state()), 0);
    assert.equal(countActiveFilters(state({ scope: 'organo', sort: 'alfabetico', query: '   ' })), 0);
    assert.equal(countActiveFilters(state({ query: 'x', category: 'datos', budgetMin: 0, closingTo: '2026-12-31', deadlineState: 'abierto' })), 5);
  });

  it('normalizeText quita tildes, mayúsculas y espacios repetidos', () => {
    assert.equal(normalizeText('  Atención   CIUDADANA  Ñandú '), 'atencion ciudadana nandu');
  });

  it('difficultyBand coincide con las etiquetas de SPEC §10', () => {
    assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(difficultyBand), [
      'muy_facil', 'muy_facil', 'facil', 'facil', 'media', 'media', 'dificil', 'dificil', 'muy_dificil', 'muy_dificil',
    ]);
    assert.equal(difficultyBand(null), 'indeterminada');
    assert.equal(difficultyBand(Number.NaN), 'indeterminada');
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// Sorting
// ─────────────────────────────────────────────────────────────────────────────

describe('filter-core · las 8 ordenaciones', () => {
  it('ofrece exactamente las 8 ordenaciones de SPEC §11 y por defecto «Menor dificultad»', () => {
    assert.deepEqual(
      SORT_KEYS.map((k) => SORT_LABELS[k].replace(/ (\(.*\)|· .*)$/, '')),
      ['Menor dificultad', 'Mayor dificultad', 'Mayor presupuesto', 'Menor presupuesto', 'Cierre más próximo', 'Cierre más lejano', 'Orden alfabético', 'Duración del contrato'],
    );
    assert.equal(DEFAULT_SORT, 'dificultad_asc');
  });

  // Same difficulty for several records so that the tie-breakers are visible.
  const E = rec({ key: 'E', title: 'Eco', global: 1.5, budget: 60_000, durationMonths: 12, deadline: '2026-12-20T09:00:00+01:00', closingDate: '2026-12-20' });
  const B = rec({ key: 'B', title: 'Bravo', global: 3, budget: 40_000, durationMonths: 6, deadline: '2026-12-05T14:00:00+01:00', closingDate: '2026-12-05' });
  const G = rec({ key: 'G', title: 'Golf', global: 3, budget: 20_000, durationMonths: 6, deadline: null, closingDate: '2026-12-05' });
  const A = rec({ key: 'A', title: 'Alfa', global: 3, budget: 40_000, durationMonths: 6, deadline: '2026-12-10T14:00:00+01:00', closingDate: '2026-12-10' });
  const C = rec({ key: 'C', title: 'Charlie', global: 3, budget: null, durationMonths: null, deadline: '2026-11-28T14:00:00+01:00', closingDate: '2026-11-28' });
  const D = rec({ key: 'D', title: 'Delta', global: 3, budget: 10_000, durationMonths: 24 });
  const F = rec({ key: 'F', title: 'Foxtrot', global: null, budget: 5_000, durationMonths: 3, deadline: '2026-12-02T09:00:00+01:00', closingDate: '2026-12-02' });
  const set = [A, B, C, D, E, F, G];
  const order = (sort: SortKey, records: readonly FilterRecord[] = set): string[] => keys(sortRecords(records, sort, NOW));

  it('Menor dificultad (por defecto): global ascendente → cierre más próximo → indeterminadas al final', () => {
    // Tie at 3: open soonest (B 05/12 14:00, G 05/12 sin hora, A 10/12), then closed (C), then without date (D).
    assert.deepEqual(order('dificultad_asc'), ['E', 'B', 'G', 'A', 'C', 'D', 'F']);
    assert.deepEqual(keys(applyFilters(set, state(), NOW)), ['E', 'B', 'G', 'A', 'C', 'D', 'F'], 'applyFilters usa el orden por defecto');
  });

  it('D-032: por defecto, las difíciles para una persona sola van al final aunque sean más fáciles', () => {
    const hard = rec({ key: 'H', title: 'Hotel', global: 1, budget: 1_500, deadline: '2026-12-03T09:00:00+01:00', closingDate: '2026-12-03', soloDifficult: true });
    const withHard = [...set, hard];
    assert.deepEqual(order('dificultad_asc', withHard), ['E', 'B', 'G', 'A', 'C', 'D', 'F', 'H']);
    assert.equal(order('dificultad_desc', withHard).at(-2), 'H', 'los demás órdenes no cambian');
    assert.equal(order('presupuesto_asc', withHard)[0], 'H');
  });

  it('Mayor dificultad: global descendente, mismo desempate, indeterminadas también al final', () => {
    assert.deepEqual(order('dificultad_desc'), ['B', 'G', 'A', 'C', 'D', 'E', 'F']);
  });

  it('Mayor presupuesto: importe descendente, empate por cierre más próximo, sin importe al final', () => {
    assert.deepEqual(order('presupuesto_desc'), ['E', 'B', 'A', 'G', 'D', 'F', 'C']);
  });

  it('Menor presupuesto: importe ascendente, sin importe al final', () => {
    assert.deepEqual(order('presupuesto_asc'), ['F', 'D', 'G', 'B', 'A', 'E', 'C']);
  });

  it('Duración del contrato: de menor a mayor, empate por cierre más próximo, sin dato al final', () => {
    assert.deepEqual(order('duracion'), ['F', 'B', 'G', 'A', 'E', 'D', 'C']);
  });

  it('Orden alfabético: colación española (tildes, mayúsculas, números), luego expediente y clave', () => {
    const r = [
      rec({ key: 'r1', title: 'abeto', expediente: 'X-2' }),
      rec({ key: 'r2', title: 'Ábaco', expediente: 'X-1' }),
      rec({ key: 'r3', title: 'Lote 10', expediente: 'X-3' }),
      rec({ key: 'r4', title: 'Lote 2', expediente: 'X-4' }),
      rec({ key: 'r5', title: 'Mismo', expediente: 'B-1' }),
      rec({ key: 'r6', title: 'mismo', expediente: 'A-1' }),
      rec({ key: 'r8', title: 'Zeta', expediente: 'Z' }),
      rec({ key: 'r7', title: 'Zeta', expediente: 'Z' }),
    ];
    // Ábaco < abeto (accents and case ignored) · Lote 2 < Lote 10 (numeric) · equal titles → file number → key.
    assert.deepEqual(order('alfabetico', r), ['r2', 'r1', 'r4', 'r3', 'r6', 'r5', 'r7', 'r8']);
  });

  describe('Cierre más próximo / más lejano (con plazos exactos, sin hora y cerrados)', () => {
    const x = {
      openSoon: rec({ key: 'x1', title: 'Z1', deadline: '2026-12-02T09:00:00+01:00', closingDate: '2026-12-02' }),
      open5: rec({ key: 'x2', title: 'Z2', deadline: '2026-12-05T14:00:00+01:00', closingDate: '2026-12-05' }),
      day5: rec({ key: 'x3', title: 'Z3', closingDate: '2026-12-05' }),
      dayToday: rec({ key: 'x4', title: 'Z4', closingDate: '2026-12-01' }),
      closedToday: rec({ key: 'x5', title: 'Z5', deadline: '2026-12-01T09:00:00+01:00', closingDate: '2026-12-01' }),
      closed28: rec({ key: 'x6', title: 'Z6', deadline: '2026-11-28T14:00:00+01:00', closingDate: '2026-11-28' }),
      dayYesterday: rec({ key: 'x7', title: 'Z7', closingDate: '2026-11-30' }),
      none: rec({ key: 'x8', title: 'A8' }),
      openToday: rec({ key: 'x9', title: 'Z9', deadline: '2026-12-01T12:00:00+01:00', closingDate: '2026-12-01' }),
    };
    const records = Object.values(x);

    it('Cierre más próximo: abiertos o sin hora de hoy (el más cercano primero; sin hora tras los exactos del mismo día), luego cerrados (el más reciente primero), luego sin fecha', () => {
      assert.deepEqual(order('cierre_asc', records), ['x9', 'x4', 'x1', 'x2', 'x3', 'x5', 'x7', 'x6', 'x8']);
    });

    it('Cierre más lejano: fecha más lejana primero; sin hora tras los exactos del mismo día; sin fecha al final', () => {
      assert.deepEqual(order('cierre_desc', records), ['x2', 'x3', 'x1', 'x9', 'x5', 'x4', 'x7', 'x6', 'x8']);
    });

    it('desempate alfabético cuando el cierre coincide', () => {
      const a = rec({ key: 'q1', title: 'Beta', deadline: '2026-12-05T14:00:00+01:00', closingDate: '2026-12-05' });
      const b = rec({ key: 'q2', title: 'alfa', deadline: '2026-12-05T14:00:00+01:00', closingDate: '2026-12-05' });
      assert.deepEqual(order('cierre_asc', [a, b]), ['q2', 'q1']);
      assert.deepEqual(order('cierre_desc', [a, b]), ['q2', 'q1']);
    });
  });

  it('todos los órdenes son totales y deterministas (mismo resultado con la entrada barajada) y no mutan la entrada', () => {
    const shuffled = [G, D, F, A, C, E, B];
    const before = keys(shuffled);
    for (const sort of SORT_KEYS) {
      assert.deepEqual(order(sort, shuffled), order(sort, set), sort);
    }
    assert.deepEqual(keys(shuffled), before);
  });
});
