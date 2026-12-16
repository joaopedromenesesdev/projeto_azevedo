import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ValidationError,
  calculateConsolidatedResult,
  calculateOperation,
} from '../src/core/calculator.js';

test('calculator: rejeita categoria desconhecida com ValidationError', () => {
  assert.throws(
    () => calculateOperation({ categoryId: 'inexistente', valor: 1000, taxa: 0.01 }),
    ValidationError,
  );
});

test('calculator: aplica override explícito de alíquota BTG e soma margem Pace corretamente', () => {
  const res = calculateOperation({
    categoryId: 'rf_terceiros',
    valor: 100_000,
    taxa: 0.02,
    btgTaxRateOverride: 0.0965,
  });
  assert.equal(res.taxSource, 'override');
  assert.ok(Math.abs(res.impostosBtg - 193) < 1e-9);
  assert.ok(Math.abs(res.liquido - (res.assessor + res.margemPace)) < 1e-9);
});

test('calculator: consolidação vazia retorna zeros em todas as 5 categorias', () => {
  const res = calculateConsolidatedResult([]);
  assert.equal(res.categoryList.length, 5);
  assert.equal(res.totals.assessor, 0);
  assert.equal(res.totals.count, 0);
});
