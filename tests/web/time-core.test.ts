/**
 * Pure "time remaining" logic (src/scripts/time-core.ts): exact countdown, and the closing
 * date without exact instant, which only counts calendar days and never assumes an hour.
 */
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calendarDateIn,
  calendarDaysBetween,
  closingDayState,
  closingDayStatus,
  exactDeadlineState,
  formatClosingDay,
  formatDeadlineState,
  formatRemaining,
  remainingTime,
  urgencyOf,
  urgencyOfClosingDay,
  type ClosingDayStatus,
} from '../../src/scripts/time-core.ts';

const NOW = Date.parse('2026-12-01T10:00:00+01:00');
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const iso = (t: number): string => new Date(t).toISOString();

describe('time-core · plazo exacto (cuenta atrás)', () => {
  it('remainingTime descompone en días, horas y minutos (redondeo hacia abajo)', () => {
    const r = remainingTime(iso(NOW + 2 * DAY + 5 * HOUR + 7 * MIN + 59_000), NOW);
    assert.deepEqual(r, { closed: false, totalMinutes: 2 * 1440 + 5 * 60 + 7, days: 2, hours: 5, minutes: 7 });
    assert.equal(remainingTime('no es una fecha', NOW), null);
  });

  it('cerrado desde el instante exacto del cierre', () => {
    assert.equal(remainingTime(iso(NOW), NOW)?.closed, true);
    assert.equal(remainingTime(iso(NOW + 1), NOW)?.closed, false);
    assert.equal(remainingTime('2026-12-01T09:00:00+01:00', NOW)?.closed, true);
    // The offset of the ISO string is honoured: 09:30 in the Canaries is 10:30 in Madrid.
    assert.equal(remainingTime('2026-12-01T09:30:00+00:00', NOW)?.closed, false);
  });

  it('formatRemaining en español con singular y plural', () => {
    const f = (ms: number): string => formatRemaining(remainingTime(iso(NOW + ms), NOW)!);
    assert.equal(f(12 * DAY + 5 * HOUR), 'Quedan 12 días y 5 horas');
    assert.equal(f(1 * DAY), 'Queda 1 día');
    assert.equal(f(1 * DAY + 1 * HOUR), 'Queda 1 día y 1 hora');
    assert.equal(f(1 * HOUR + 3 * MIN), 'Queda 1 hora y 3 minutos');
    assert.equal(f(5 * MIN), 'Quedan 5 minutos');
    assert.equal(f(30_000), 'Cierra en menos de 1 minuto');
    assert.equal(f(-2 * DAY - HOUR), 'Plazo cerrado hace 2 días');
    assert.equal(f(-1 * HOUR), 'Plazo cerrado hace 1 hora');
    assert.equal(f(-3 * MIN), 'Plazo cerrado hace 3 minutos');
    assert.equal(f(0), 'Plazo cerrado');
  });

  it('urgencyOf: menos de 48 h urgente, menos de 7 días pronto', () => {
    const u = (ms: number): string => urgencyOf(remainingTime(iso(NOW + ms), NOW)!);
    assert.equal(u(-MIN), 'closed');
    assert.equal(u(48 * HOUR - MIN), 'urgent');
    assert.equal(u(48 * HOUR), 'soon');
    assert.equal(u(7 * DAY - MIN), 'soon');
    assert.equal(u(7 * DAY), 'normal');
  });

  it('estado del plazo exacto', () => {
    assert.equal(exactDeadlineState(remainingTime(iso(NOW + MIN), NOW)), 'open');
    assert.equal(exactDeadlineState(remainingTime(iso(NOW), NOW)), 'closed');
    assert.equal(exactDeadlineState(null), null);
    assert.equal(formatDeadlineState('open'), 'Abierto');
    assert.equal(formatDeadlineState('closed'), 'Cerrado');
    assert.equal(formatDeadlineState(null), 'No determinable');
  });
});

describe('time-core · fecha de cierre sin hora (solo días naturales)', () => {
  it('calendarDateIn da la fecha local de cada zona', () => {
    const t = Date.parse('2026-12-17T23:30:00Z');
    assert.equal(calendarDateIn(t, 'Europe/Madrid'), '2026-12-18');
    assert.equal(calendarDateIn(t, 'Atlantic/Canary'), '2026-12-17');
    assert.equal(calendarDateIn(t, 'UTC'), '2026-12-17');
    assert.equal(calendarDateIn(t, 'Mars/Olympus'), null, 'zona desconocida');
    assert.equal(calendarDateIn(Number.NaN, 'Europe/Madrid'), null);
  });

  it('calendarDaysBetween cuenta días naturales (también al cambiar de hora) y rechaza fechas imposibles', () => {
    assert.equal(calendarDaysBetween('2026-12-01', '2026-12-18'), 17);
    assert.equal(calendarDaysBetween('2026-12-18', '2026-12-01'), -17);
    assert.equal(calendarDaysBetween('2026-03-28', '2026-03-30'), 2, 'cambio de hora de marzo');
    assert.equal(calendarDaysBetween('2026-12-31', '2027-01-01'), 1);
    assert.equal(calendarDaysBetween('2026-02-31', '2026-03-01'), null);
    assert.equal(calendarDaysBetween('18/12/2026', '2026-12-18'), null);
  });

  it('closingDayStatus: antes, el mismo día o después, en la zona del plazo', () => {
    assert.deepEqual(closingDayStatus('2026-12-18', NOW, 'Europe/Madrid'), { relation: 'before', days: 17 });
    assert.deepEqual(closingDayStatus('2026-12-01', NOW, 'Europe/Madrid'), { relation: 'on', days: 0 });
    assert.deepEqual(closingDayStatus('2026-11-28', NOW, 'Europe/Madrid'), { relation: 'after', days: -3 });
    const lateNight = Date.parse('2026-12-17T23:30:00Z');
    assert.equal(closingDayStatus('2026-12-18', lateNight, 'Europe/Madrid')?.relation, 'on');
    assert.equal(closingDayStatus('2026-12-18', lateNight, 'Atlantic/Canary')?.relation, 'before');
    assert.equal(closingDayStatus('2026-12-18', NOW, 'Mars/Olympus'), null);
    assert.equal(closingDayStatus('fecha', NOW, 'Europe/Madrid'), null);
  });

  it('formatClosingDay nunca da una cuenta atrás en horas ni supone una hora', () => {
    const s = (relation: ClosingDayStatus['relation'], days: number): ClosingDayStatus => ({ relation, days });
    assert.equal(formatClosingDay(s('before', 17)), 'Faltan 17 días naturales (hora de cierre desconocida)');
    assert.equal(formatClosingDay(s('before', 1)), 'Cierra mañana (hora de cierre desconocida)');
    assert.equal(formatClosingDay(s('on', 0)), 'Cierra hoy (hora de cierre desconocida)');
    assert.equal(formatClosingDay(s('after', -1)), 'Plazo cerrado hace 1 día natural');
    assert.equal(formatClosingDay(s('after', -3)), 'Plazo cerrado hace 3 días naturales');
    assert.equal(formatClosingDay(s('before', 4), '14:00'), 'Faltan 4 días naturales (cierre a las 14:00 h, sin instante exacto)');
    for (const text of [formatClosingDay(s('before', 17)), formatClosingDay(s('on', 0)), formatClosingDay(s('after', -2))]) {
      assert.doesNotMatch(text, /Queda|\d+ horas?\b|minuto/, text);
    }
  });

  it('urgencia: solo el nivel que es seguro sin conocer la hora', () => {
    const u = (relation: ClosingDayStatus['relation'], days: number): string => urgencyOfClosingDay({ relation, days });
    assert.equal(u('after', -1), 'closed');
    assert.equal(u('on', 0), 'urgent');
    assert.equal(u('before', 1), 'urgent', 'mañana: como mucho 48 h');
    assert.equal(u('before', 2), 'soon', 'pasado mañana: puede haber más de 48 h');
    assert.equal(u('before', 6), 'soon');
    assert.equal(u('before', 7), 'normal', 'puede haber más de 7 días');
  });

  it('estado del plazo: abierto antes del día, sin determinar el mismo día, cerrado después', () => {
    assert.equal(closingDayState({ relation: 'before', days: 3 }), 'open');
    assert.equal(closingDayState({ relation: 'on', days: 0 }), 'unknown');
    assert.equal(closingDayState({ relation: 'after', days: -1 }), 'closed');
    assert.equal(formatDeadlineState('unknown'), 'Sin determinar: cierra hoy (hora de cierre desconocida)');
    assert.equal(formatDeadlineState('unknown', '13:00'), 'Sin determinar: cierra hoy (cierre a las 13:00 h, sin instante exacto)');
  });
});
