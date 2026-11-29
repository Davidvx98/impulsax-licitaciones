import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addDays,
  isOnZonedDate,
  isValidIsoDate,
  madridDate,
  madridDateTime,
  madridLocalToInstant,
  offsetMinutesAt,
  parseCodiceDateTime,
  parseInstant,
  toZonedDateTime,
  zonedDayRange,
  zonedLocalToInstant,
} from '../../scraper/lib/dates.ts';

describe('dates · fechas de calendario', () => {
  it('isValidIsoDate', () => {
    assert.equal(isValidIsoDate('2026-11-24'), true);
    assert.equal(isValidIsoDate('2028-02-29'), true);
    assert.equal(isValidIsoDate('2026-02-29'), false);
    assert.equal(isValidIsoDate('2026-11-31'), false);
    assert.equal(isValidIsoDate('2026-11-24T00:00'), false);
  });

  it('addDays cruza meses, años y bisiestos', () => {
    assert.equal(addDays('2026-11-30', 1), '2026-12-01');
    assert.equal(addDays('2026-12-31', 1), '2027-01-01');
    assert.equal(addDays('2028-02-28', 1), '2028-02-29');
    assert.equal(addDays('2026-11-24', -24), '2026-10-31');
  });
});

describe('dates · instantes → Europe/Madrid', () => {
  it('invierno (CET, +01:00)', () => {
    assert.equal(offsetMinutesAt('2026-11-24T12:00:00Z'), 60);
    assert.equal(madridDateTime('2026-11-24T12:00:00Z'), '2026-11-24T13:00:00+01:00');
  });

  it('verano (CEST, +02:00)', () => {
    assert.equal(offsetMinutesAt('2026-07-01T10:00:00Z'), 120);
    assert.equal(madridDateTime('2026-07-01T10:00:00Z'), '2026-07-01T12:00:00+02:00');
  });

  it('el día de Madrid no coincide con el día UTC cerca de medianoche', () => {
    assert.equal(madridDate('2026-11-23T23:30:00Z'), '2026-11-24');
    assert.equal(madridDate('2026-11-24T22:59:59Z'), '2026-11-24');
    assert.equal(madridDate('2026-11-24T23:00:00Z'), '2026-11-25');
    assert.equal(isOnZonedDate('2026-11-24T00:30:00+01:00', '2026-11-24'), true);
  });

  it('acepta entradas ATOM con milisegundos y offset', () => {
    assert.equal(madridDateTime('2026-11-24T13:45:12.345+01:00'), '2026-11-24T13:45:12+01:00');
  });

  it('parseInstant exige zona horaria', () => {
    assert.throws(() => parseInstant('2026-11-24T10:00:00'), /zona horaria/);
    assert.throws(() => parseInstant('24/11/2026'), Error);
    assert.equal(parseInstant('2026-11-24T10:00:00Z').toISOString(), '2026-11-24T10:00:00.000Z');
  });
});

describe('dates · hora local de Madrid → instante', () => {
  it('hora normal de invierno', () => {
    assert.equal(madridLocalToInstant('2026-11-24', '14:00').toISOString(), '2026-11-24T13:00:00.000Z');
    assert.equal(madridLocalToInstant('2026-12-10', '23:59:59').toISOString(), '2026-12-10T22:59:59.000Z');
  });

  it('hora normal de verano', () => {
    assert.equal(madridLocalToInstant('2026-07-15', '09:30').toISOString(), '2026-07-15T07:30:00.000Z');
  });

  it('hueco del cambio de primavera (29/03/2026, 02:30 no existe) → se adelanta', () => {
    const t = madridLocalToInstant('2026-03-29', '02:30');
    assert.equal(t.toISOString(), '2026-03-29T01:30:00.000Z');
    assert.equal(madridDateTime(t), '2026-03-29T03:30:00+02:00');
  });

  it('hora ambigua del cambio de otoño (25/10/2026, 02:30 ocurre dos veces) → la primera', () => {
    assert.equal(madridLocalToInstant('2026-10-25', '02:30').toISOString(), '2026-10-25T00:30:00.000Z');
  });

  it('días de 23 y 25 horas', () => {
    const spring = zonedDayRange('2026-03-29');
    assert.equal(spring.start.toISOString(), '2026-03-28T23:00:00.000Z');
    assert.equal(spring.end.toISOString(), '2026-03-29T22:00:00.000Z');
    assert.equal((spring.end.getTime() - spring.start.getTime()) / 3_600_000, 23);
    const autumn = zonedDayRange('2026-10-25');
    assert.equal((autumn.end.getTime() - autumn.start.getTime()) / 3_600_000, 25);
    const normal = zonedDayRange('2026-11-24');
    assert.equal(normal.start.toISOString(), '2026-11-23T23:00:00.000Z');
    assert.equal(normal.end.toISOString(), '2026-11-24T23:00:00.000Z');
  });

  it('otras zonas: Canarias va una hora por detrás de la península', () => {
    assert.equal(zonedLocalToInstant('2026-11-24', '14:00', 'Atlantic/Canary').toISOString(), '2026-11-24T14:00:00.000Z');
    assert.equal(toZonedDateTime('2026-11-24T14:00:00Z', 'Atlantic/Canary'), '2026-11-24T14:00:00+00:00');
  });

  it('rechaza horas y fechas inválidas', () => {
    assert.throws(() => madridLocalToInstant('2026-11-24', '24:00'), /Hora no válida/);
    assert.throws(() => madridLocalToInstant('2026-02-30', '10:00'), /Fecha no válida/);
  });
});

describe('dates · fechas CODICE', () => {
  it('fecha y hora sin offset → hora de Madrid', () => {
    const r = parseCodiceDateTime('2026-12-10', '14:00:00');
    assert.equal(r.date, '2026-12-10');
    assert.equal(r.time, '14:00:00');
    assert.equal(r.offsetExplicit, false);
    assert.equal(r.iso, '2026-12-10T14:00:00+01:00');
    assert.equal(r.instant?.toISOString(), '2026-12-10T13:00:00.000Z');
  });

  it('con offset explícito en la hora o en la fecha', () => {
    const a = parseCodiceDateTime('2026-12-10', '14:00:00.000+01:00');
    assert.equal(a.offsetExplicit, true);
    assert.equal(a.instant?.toISOString(), '2026-12-10T13:00:00.000Z');
    const b = parseCodiceDateTime('2026-12-10+01:00', '14:00');
    assert.equal(b.date, '2026-12-10');
    assert.equal(b.offsetExplicit, true);
    assert.equal(b.instant?.toISOString(), '2026-12-10T13:00:00.000Z');
    const z = parseCodiceDateTime('2026-12-10Z', '14:00:00Z');
    assert.equal(z.instant?.toISOString(), '2026-12-10T14:00:00.000Z');
  });

  it('sin hora: solo fecha, sin instante', () => {
    const r = parseCodiceDateTime('2026-11-24');
    assert.equal(r.date, '2026-11-24');
    assert.equal(r.time, null);
    assert.equal(r.instant, null);
    assert.equal(r.iso, null);
  });

  it('valores mal formados lanzan error', () => {
    assert.throws(() => parseCodiceDateTime('24-11-2026'), /Fecha CODICE/);
    assert.throws(() => parseCodiceDateTime('2026-11-24', '14h'), /Hora CODICE/);
  });
});
