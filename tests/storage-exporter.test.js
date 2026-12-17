import { test } from 'node:test';
import assert from 'node:assert/strict';

import { createProductionStore } from '../src/core/store.js';
import {
  createMemoryStorage,
  loadStateFromStorage,
  saveStateToStorage,
} from '../src/core/storage.js';
import { exportOperationsToCsv, exportStateToJson, importStateFromJson, neutralizeCsvFormula } from '../src/core/exporter.js';
import { ValidationError } from '../src/core/calculator.js';

test('storage-exporter: escapa ponto e vírgula em nomes de cliente no CSV', () => {
  const store = createProductionStore();
  store.addOperation({
    categoryId: 'coe',
    cliente: 'Holding; S/A',
    produto: 'COE "Especial"',
    valor: 100_000,
    taxa: 0.02,
  });

  const csv = exportOperationsToCsv(store.getConsolidated());
  assert.ok(csv.includes('"Holding; S/A"'));
  assert.ok(csv.includes('"COE ""Especial"""'));
});

test('storage-exporter: neutraliza CSV/Formula Injection (=, +, -, @, tab, cr)', () => {
  assert.equal(neutralizeCsvFormula('=CMD|" /C calc"!A0'), '\'=CMD|" /C calc"!A0');
  assert.equal(neutralizeCsvFormula('+SUM(A1:A2)'), '\'+SUM(A1:A2)');
  assert.equal(neutralizeCsvFormula('-1+1'), '\'-1+1');
  assert.equal(neutralizeCsvFormula('@SUM(1,2)'), '\'@SUM(1,2)');
  assert.equal(neutralizeCsvFormula('\t=1+1'), '\'\t=1+1');
  assert.equal(neutralizeCsvFormula('\r=1+1'), '\'\r=1+1');
  assert.equal(neutralizeCsvFormula('Cliente Normal'), 'Cliente Normal');

  const store = createProductionStore();
  store.addOperation({
    categoryId: 'rf_terceiros',
    cliente: '=HYPERLINK("http://evil.example")',
    produto: '+2+3',
    valor: 10_000,
    taxa: 0.01,
  });
  const csv = exportOperationsToCsv(store.getConsolidated());
  assert.ok(csv.includes('\'=HYPERLINK(""http://evil.example"")'));
  assert.ok(csv.includes(';\'+2+3;'));
});

test('storage-exporter: bloqueia prototype pollution (__proto__, constructor), chaves desconhecidas e valores inválidos', () => {
  const protoPayload = '{"schemaVersion":1,"state":{"operations":[],"__proto__":{"polluted":true}}}';
  assert.throws(() => importStateFromJson(protoPayload), ValidationError);

  const ctorPayload = '{"schemaVersion":1,"state":{"operations":[{"categoryId":"coe","valor":100,"taxa":0.01,"constructor":{}}]}}';
  assert.throws(() => importStateFromJson(ctorPayload), ValidationError);

  const unknownKeyPayload = '{"schemaVersion":1,"state":{"operations":[],"extraMalicioso":123}}';
  assert.throws(() => importStateFromJson(unknownKeyPayload), ValidationError);

  const negativeValPayload = '{"schemaVersion":1,"state":{"operations":[{"categoryId":"coe","valor":-500,"taxa":0.01}]}}';
  assert.throws(() => importStateFromJson(negativeValPayload), ValidationError);

  const adapter = createMemoryStorage();
  adapter.setItem('pace_acompanhamento_producao_v1', protoPayload);
  const res = loadStateFromStorage(adapter);
  assert.equal(res.ok, false);
  assert.equal(res.recovered, true);
  assert.equal(({}).polluted, undefined);
});

test('storage-exporter: preserva regras customizadas no ciclo JSON e Storage', () => {
  const adapter = createMemoryStorage();
  const store = createProductionStore();
  store.updateCategoryRule('coe', { advisorSplitRate: 0.55 });
  store.addOperation({ categoryId: 'coe', valor: 100_000, taxa: 0.02 });

  saveStateToStorage(adapter, store.getState());
  const loaded = loadStateFromStorage(adapter);
  assert.equal(loaded.state.customRules.coe.advisorSplitRate, 0.55);

  const roundTrip = importStateFromJson(exportStateToJson(store.getState()));
  assert.equal(roundTrip.customRules.coe.advisorSplitRate, 0.55);

  // Preserva monthlyHistory no ciclo JSON e rejeita chaves inválidas
  store.registerMonth('2026-12');
  const jsonWithHistory = exportStateToJson(store.getState());
  const importedWithHistory = importStateFromJson(jsonWithHistory);
  assert.ok(importedWithHistory.monthlyHistory['2026-12']);
  assert.throws(
    () =>
      importStateFromJson(
        JSON.stringify({
          schemaVersion: 1,
          state: { operations: [], monthlyHistory: { '2026-13': { assessor: 100 } } },
        }),
      ),
    ValidationError,
  );

  // Preserva fundsSnapshots e vencimento no ciclo JSON e Storage, rejeitando payloads inválidos
  store.addOperation({
    categoryId: 'fundos',
    produto: 'Fundo Persistido',
    valor: 100_000,
    taxa: 0.001,
    vencimento: '2026-08',
  });
  store.saveFundsSnapshot('2026-01');
  saveStateToStorage(adapter, store.getState());
  const loadedSnap = loadStateFromStorage(adapter);
  assert.equal(loadedSnap.ok, true);
  assert.equal(loadedSnap.state.fundsSnapshots['2026-01'].items.length, 1);
  assert.equal(loadedSnap.state.fundsSnapshots['2026-01'].items[0].vencimento, '2026-08');

  const roundTripSnap = importStateFromJson(exportStateToJson(store.getState()));
  assert.equal(roundTripSnap.fundsSnapshots['2026-01'].items[0].vencimento, '2026-08');

  assert.throws(
    () =>
      importStateFromJson(
        JSON.stringify({
          schemaVersion: 1,
          state: {
            operations: [],
            fundsSnapshots: { '2026-13': { yearMonth: '2026-13', items: [], updatedAt: '' } },
          },
        }),
      ),
    ValidationError,
  );

  assert.throws(
    () =>
      importStateFromJson(
        JSON.stringify({
          schemaVersion: 1,
          state: {
            operations: [],
            fundsSnapshots: {
              '2026-01': {
                yearMonth: '2026-01',
                items: [{ valor: 100, taxa: 0.01, receitaBruta: 1, assessor: 0.5, vencimento: '2026-99' }],
              },
            },
          },
        }),
      ),
    ValidationError,
  );
});
