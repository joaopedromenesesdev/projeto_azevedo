import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createProductionStore } from '../src/core/store.js';

test('store: notifica inscritos ao adicionar e remover operações', () => {
  const store = createProductionStore();
  let calls = 0;
  const unsub = store.subscribe(() => {
    calls += 1;
  });

  const op = store.addOperation({
    categoryId: 'rf_btg',
    cliente: 'Cliente Teste',
    produto: 'Tesouro',
    data: '2026-12-10',
    valor: 50_000,
    taxa: 0.01,
  });
  assert.equal(calls, 1);

  const byDate = store.getFilteredOperations({ dateFrom: '2026-12-01', dateTo: '2026-12-31' });
  assert.equal(byDate.operations.length, 1);

  const outOfRange = store.getFilteredOperations({ dateFrom: '2026-11-01', dateTo: '2026-11-30' });
  assert.equal(outOfRange.operations.length, 0);

  store.removeOperation(op.id);
  assert.equal(calls, 2);
  unsub();
});

test('store: loadSampleData acompanha o ano selecionado no período', () => {
  const store = createProductionStore();
  store.setMetadata({ periodo: 'Janeiro / 2027' });
  store.loadSampleData({ resetRules: true });
  const ops = store.getOperations();
  assert.equal(ops.length, 2);
  assert.ok(ops.every((op) => op.data.startsWith('2027-')));
});
