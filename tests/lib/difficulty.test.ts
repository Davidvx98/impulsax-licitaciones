import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  CRITICAL_DIFFICULTY_FACTORS,
  DIFFICULTY_FACTOR_KEYS,
  DIFFICULTY_WEIGHTS,
  computeDimensionDifficulty,
  computeGlobalDifficulty,
  difficultyLabel,
  type DifficultyFactorInput,
  type DifficultyFactorKey,
} from '../../src/lib/schema.ts';

function factors(scores: Partial<Record<DifficultyFactorKey, number | null>>): DifficultyFactorInput[] {
  return DIFFICULTY_FACTOR_KEYS.map((key) => ({ key, score: scores[key] ?? null }));
}

describe('dificultad · pesos', () => {
  it('son los de SPEC §10 y suman 1', () => {
    assert.deepEqual(DIFFICULTY_WEIGHTS, {
      technical_complexity: 0.3,
      solvency_admin: 0.2,
      integrations: 0.15,
      workload: 0.15,
      timeline: 0.1,
      bid_preparation: 0.1,
    });
    const sum = Object.values(DIFFICULTY_WEIGHTS).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-12);
    assert.deepEqual([...CRITICAL_DIFFICULTY_FACTORS], ['technical_complexity', 'solvency_admin']);
  });
});

describe('dificultad · etiquetas', () => {
  it('bandas 1-2, 3-4, 5-6, 7-8, 9-10', () => {
    const expected = ['Muy fácil', 'Muy fácil', 'Fácil', 'Fácil', 'Dificultad media', 'Dificultad media', 'Difícil', 'Difícil', 'Muy difícil', 'Muy difícil'];
    for (let s = 1; s <= 10; s++) assert.equal(difficultyLabel(s), expected[s - 1], `puntuación ${s}`);
  });

  it('decimales: redondeo al entero más próximo (x,5 hacia arriba)', () => {
    assert.equal(difficultyLabel(2.4), 'Muy fácil');
    assert.equal(difficultyLabel(2.5), 'Fácil');
    assert.equal(difficultyLabel(4.5), 'Dificultad media');
    assert.equal(difficultyLabel(8.49), 'Difícil');
    assert.equal(difficultyLabel(8.5), 'Muy difícil');
  });

  it('null → Indeterminada', () => {
    assert.equal(difficultyLabel(null), 'Indeterminada');
  });
});

describe('dificultad · computeGlobalDifficulty', () => {
  it('media ponderada con los seis factores → final', () => {
    // 0.3·4 + 0.2·6 + 0.15·3 + 0.15·5 + 0.1·2 + 0.1·7 = 4.5
    const r = computeGlobalDifficulty(factors({ technical_complexity: 4, solvency_admin: 6, integrations: 3, workload: 5, timeline: 2, bid_preparation: 7 }));
    assert.equal(r.score, 4.5);
    assert.equal(r.label, 'Dificultad media');
    assert.equal(r.status, 'final');
    assert.equal(r.covered_weight, 1);
    assert.deepEqual(r.missing, []);
  });

  it('todo 1 → 1 (Muy fácil); todo 10 → 10 (Muy difícil)', () => {
    const all = (n: number) => Object.fromEntries(DIFFICULTY_FACTOR_KEYS.map((k) => [k, n])) as Record<DifficultyFactorKey, number>;
    assert.equal(computeGlobalDifficulty(factors(all(1))).score, 1);
    assert.equal(computeGlobalDifficulty(factors(all(10))).label, 'Muy difícil');
  });

  it('falta un factor no crítico → provisional con pesos renormalizados', () => {
    // sin timeline: (1.2 + 1.2 + 0.45 + 0.75 + 0.7) / 0.9 = 4.777… → 4.8
    const r = computeGlobalDifficulty(factors({ technical_complexity: 4, solvency_admin: 6, integrations: 3, workload: 5, bid_preparation: 7 }));
    assert.equal(r.score, 4.8);
    assert.equal(r.status, 'provisional');
    assert.deepEqual(r.missing, ['timeline']);
    assert.equal(r.covered_weight, 0.9);
  });

  it('falta un factor crítico → null (indeterminada)', () => {
    const sinTecnica = computeGlobalDifficulty(factors({ solvency_admin: 6, integrations: 3, workload: 5, timeline: 2, bid_preparation: 7 }));
    assert.equal(sinTecnica.score, null);
    assert.equal(sinTecnica.status, 'undetermined');
    assert.equal(sinTecnica.label, 'Indeterminada');
    const sinSolvencia = computeGlobalDifficulty(factors({ technical_complexity: 4, integrations: 3, workload: 5, timeline: 2, bid_preparation: 7 }));
    assert.equal(sinSolvencia.score, null);
  });

  it('cobertura de pesos inferior al 70 % → null aunque estén los críticos', () => {
    // críticos (0.5) + integraciones (0.15) = 0.65
    const r = computeGlobalDifficulty(factors({ technical_complexity: 4, solvency_admin: 6, integrations: 3 }));
    assert.equal(r.score, null);
    assert.equal(r.status, 'undetermined');
    // críticos + timeline + bid_preparation = 0.70 → sí hay puntuación
    const ok = computeGlobalDifficulty(factors({ technical_complexity: 4, solvency_admin: 6, timeline: 2, bid_preparation: 7 }));
    assert.notEqual(ok.score, null);
    assert.equal(ok.status, 'provisional');
  });

  it('sin factores → indeterminada', () => {
    assert.equal(computeGlobalDifficulty([]).score, null);
  });

  it('factores duplicados o fuera de rango lanzan error', () => {
    assert.throws(() => computeGlobalDifficulty([{ key: 'workload', score: 3 }, { key: 'workload', score: 4 }]), /duplicado/);
    assert.throws(() => computeGlobalDifficulty([{ key: 'workload', score: 11 }]), RangeError);
    assert.throws(() => computeGlobalDifficulty([{ key: 'workload', score: 0 }]), RangeError);
  });

  it('un presupuesto alto o la IA no cambian nada: solo cuentan los factores', () => {
    const a = computeGlobalDifficulty(factors({ technical_complexity: 3, solvency_admin: 3, integrations: 3, workload: 3, timeline: 3, bid_preparation: 3 }));
    assert.equal(a.score, 3);
    assert.equal(a.label, 'Fácil');
  });
});

describe('dificultad · dimensiones técnica y administrativa', () => {
  it('técnica: media renormalizada de complejidad, integraciones, carga y plazo', () => {
    // (0.3·4 + 0.15·3 + 0.15·5 + 0.1·2) / 0.7 = 2.6 / 0.7 = 3.714… → 3.7
    const r = computeDimensionDifficulty(factors({ technical_complexity: 4, integrations: 3, workload: 5, timeline: 2 }), 'technical');
    assert.deepEqual(r, { score: 3.7, label: 'Fácil' });
  });

  it('administrativa: solvencia y preparación de la oferta', () => {
    // (0.2·9 + 0.1·6) / 0.3 = 8
    const r = computeDimensionDifficulty(factors({ solvency_admin: 9, bid_preparation: 6 }), 'administrative');
    assert.deepEqual(r, { score: 8, label: 'Difícil' });
  });

  it('sin su factor crítico → indeterminada', () => {
    assert.deepEqual(computeDimensionDifficulty(factors({ integrations: 3 }), 'technical'), { score: null, label: 'Indeterminada' });
    assert.deepEqual(computeDimensionDifficulty(factors({ bid_preparation: 3 }), 'administrative'), { score: null, label: 'Indeterminada' });
  });
});
