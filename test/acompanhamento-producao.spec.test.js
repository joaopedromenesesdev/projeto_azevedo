// Testes de spec da feature acompanhamento-producao — provas executáveis de AC-001 a AC-017
import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ValidationError,
  calculateConsolidatedResult,
  calculateOperation,
  simulateTaxScenario,
} from '../src/core/calculator.js';
import {
  DEFAULT_CATEGORY_RULES,
  SPREADSHEET_TAX_NOTICE,
} from '../src/core/categories.js';
import {
  BTG_ENTITIES,
  TAX_CATALOG,
  TAX_CATALOG_FOOTNOTES,
  filterTaxCatalog,
  resolveCatalogTaxRate,
} from '../src/core/tax-catalog.js';
import { createProductionStore } from '../src/core/store.js';
import {
  createMemoryStorage,
  loadStateFromStorage,
  saveStateToStorage,
} from '../src/core/storage.js';
import {
  exportOperationsToCsv,
  exportStateToJson,
  importStateFromJson,
} from '../src/core/exporter.js';
import { buildAnalyticsData, buildAnnualMonthlySeries } from '../src/core/analytics.js';
import { buildExecutiveReport } from '../src/core/report-model.js';
import {
  formatCurrency,
  formatPeriodoString,
  parsePeriodoString,
} from '../src/ui/formatters.js';
import { renderAnnualLineChart } from '../src/ui/charts.js';

function assertClose(actual, expected, eps = 1e-9, label = '') {
  assert.ok(
    Math.abs(actual - expected) < eps,
    `${label ? `${label}: ` : ''}esperado ${expected}, obtido ${actual} (diff=${Math.abs(actual - expected)})`,
  );
}

// US-001 — Lançamento e cálculo em tempo real nas 5 categorias da planilha
test('AC-001: Cálculo exato de Renda Fixa Terceiros (caso de prova da planilha) @spec:AC-001', () => {
  const res = calculateOperation({
    categoryId: 'rf_terceiros',
    valor: 1_000_000,
    taxa: 0.02,
  });

  assertClose(res.receitaBruta, 20_000, 1e-9, 'Receita Bruta');
  assertClose(res.impostosBtg, 930, 1e-9, 'Impostos BTG');
  assertClose(res.impostosPace, 1_907, 1e-9, 'Impostos Pace');
  assertClose(res.liquido, 7_628, 1e-9, 'Líquido');
  assertClose(res.assessor, 4_576.8, 1e-9, 'Assessor');
  assert.equal(formatCurrency(res.assessor), 'R$\u00a04.576,80');
});

// US-001 — Lançamento e cálculo em tempo real nas 5 categorias da planilha
test('AC-002: Cálculo exato de Renda Fixa BTG (repasse integral 100%) @spec:AC-002', () => {
  const res = calculateOperation({
    categoryId: 'rf_btg',
    valor: 1_000_000,
    taxa: 0.02,
  });

  assertClose(res.receitaBruta, 20_000, 1e-9, 'Receita Bruta');
  assertClose(res.impostosBtg, 930, 1e-9, 'Impostos BTG');
  assertClose(res.repassePaceBruto, 19_070, 1e-9, 'Repasse Pace 100%');
  assertClose(res.impostosPace, 3_814, 1e-9, 'Impostos Pace');
  assertClose(res.liquido, 15_256, 1e-9, 'Líquido');
  assertClose(res.assessor, 9_153.6, 1e-9, 'Assessor');
});

// US-001 — Lançamento e cálculo em tempo real nas 5 categorias da planilha
test('AC-003: Cálculo exato de Renda Variável com input de Corretagem (caso de prova da planilha) @spec:AC-003', () => {
  assert.equal(DEFAULT_CATEGORY_RULES.renda_variavel.rateLabel, 'Corretagem');

  const res = calculateOperation({
    categoryId: 'renda_variavel',
    valor: 100_000,
    taxa: 0.005,
  });

  assertClose(res.receitaBruta, 500, 1e-9, 'Receita Bruta');
  assertClose(res.impostosBtg, 33.25, 1e-9, 'Impostos BTG');
  assertClose(res.impostosPace, 65.345, 1e-9, 'Impostos Pace');
  assertClose(res.liquido, 261.38, 1e-9, 'Líquido');
  assertClose(res.assessor, 104.552, 1e-9, 'Assessor');
  assert.equal(formatCurrency(res.assessor), 'R$\u00a0104,55');
});

// US-001 — Lançamento e cálculo em tempo real nas 5 categorias da planilha
test('AC-004: Cálculo exato de Operações Estruturadas @spec:AC-004', () => {
  const res = calculateOperation({
    categoryId: 'op_estruturadas',
    valor: 500_000,
    taxa: 0.015,
  });

  assertClose(res.receitaBruta, 7_500, 1e-9, 'Receita Bruta');
  assertClose(res.impostosBtg, 723.75, 1e-9, 'Impostos BTG');
  assertClose(res.impostosPace, 677.625, 1e-9, 'Impostos Pace');
  assertClose(res.liquido, 2_710.5, 1e-9, 'Líquido');
  assertClose(res.assessor, 1_084.2, 1e-9, 'Assessor');
});

// US-001 — Lançamento e cálculo em tempo real nas 5 categorias da planilha
test('AC-005: Cálculo exato de COE @spec:AC-005', () => {
  const res = calculateOperation({
    categoryId: 'coe',
    valor: 200_000,
    taxa: 0.03,
  });

  assertClose(res.receitaBruta, 6_000, 1e-9, 'Receita Bruta');
  assertClose(res.impostosBtg, 279, 1e-9, 'Impostos BTG');
  assertClose(res.impostosPace, 572.1, 1e-9, 'Impostos Pace');
  assertClose(res.liquido, 2_288.4, 1e-9, 'Líquido');
  assertClose(res.assessor, 1_373.04, 1e-9, 'Assessor');
});

// US-001 — Lançamento e cálculo em tempo real nas 5 categorias da planilha
test('AC-006: Validação de valores inválidos antes do cálculo @spec:AC-006', () => {
  assert.throws(
    () => calculateOperation({ categoryId: 'rf_terceiros', valor: -100, taxa: 0.02 }),
    ValidationError,
  );
  assert.throws(
    () => calculateOperation({ categoryId: 'rf_terceiros', valor: Number.NaN, taxa: 0.02 }),
    ValidationError,
  );
  assert.throws(
    () => calculateOperation({ categoryId: 'rf_terceiros', valor: 1000, taxa: -0.01 }),
    ValidationError,
  );
  assert.throws(
    () => calculateOperation({ categoryId: 'rf_terceiros', valor: 1000, taxa: 1.05 }),
    ValidationError,
  );

  const zeroVal = calculateOperation({ categoryId: 'rf_terceiros', valor: 0, taxa: 0.02 });
  assert.equal(zeroVal.receitaBruta, 0);
  assert.equal(zeroVal.impostosBtg, 0);
  assert.equal(zeroVal.impostosPace, 0);
  assert.equal(zeroVal.liquido, 0);
  assert.equal(zeroVal.assessor, 0);

  const zeroRate = calculateOperation({ categoryId: 'coe', valor: 50_000, taxa: 0 });
  assert.equal(zeroRate.assessor, 0);
});

// US-002 — Consolidação de resultados por categoria e visão executiva
test('AC-007: Resultado consolidado fiel à aba Resultado da planilha @spec:AC-007', () => {
  const consolidated = calculateConsolidatedResult([
    { categoryId: 'rf_terceiros', valor: 1_000_000, taxa: 0.02 },
    { categoryId: 'renda_variavel', valor: 100_000, taxa: 0.005 },
  ]);

  assertClose(consolidated.byCategory.rf_terceiros.totals.assessor, 4_576.8, 1e-9);
  assertClose(consolidated.byCategory.rf_btg.totals.assessor, 0, 1e-9);
  assertClose(consolidated.byCategory.renda_variavel.totals.assessor, 104.552, 1e-9);
  assertClose(consolidated.byCategory.op_estruturadas.totals.assessor, 0, 1e-9);
  assertClose(consolidated.byCategory.coe.totals.assessor, 0, 1e-9);

  assertClose(consolidated.totals.assessor, 4_681.352, 1e-9, 'Total Assessor');
  assertClose(consolidated.totals.valor, 1_100_000, 1e-9, 'Total Volume');
  assertClose(consolidated.totals.receitaBruta, 20_500, 1e-9, 'Total Receita Bruta');
  assertClose(consolidated.totals.impostosBtg, 963.25, 1e-9, 'Total Impostos BTG');
  assertClose(consolidated.totals.impostosPace, 1_972.345, 1e-9, 'Total Impostos Pace');
  assertClose(consolidated.totals.liquido, 7_889.38, 1e-9, 'Total Líquido');
});

// US-003 — Catálogo e simulação da tributação por produto BTG
test('AC-008: Catálogo tributário integral fiel ao PDF oficial BTG @spec:AC-008', () => {
  assert.equal(TAX_CATALOG.length, 17);
  assert.equal(BTG_ENTITIES.length, 4);
  assert.equal(filterTaxCatalog({ entidade: 'Banco BTG Pactual S.A.' }).length, 12);
  assert.equal(filterTaxCatalog({ entidade: 'BTG Pactual C T V M S.A.' }).length, 3);
  assert.equal(filterTaxCatalog({ entidade: 'BTGP Corretora de Seguros' }).length, 1);
  assert.equal(filterTaxCatalog({ entidade: 'BTGP Vida e Prev SA' }).length, 1);

  for (const item of TAX_CATALOG) {
    assertClose(item.pis + item.cofins + item.iss, item.total, 1e-9, `Soma tributos ${item.id}`);
    assert.ok(item.filial === 'RJ' || item.filial === 'SP');
  }

  assert.equal(TAX_CATALOG_FOOTNOTES.length, 2);
  assert.match(TAX_CATALOG_FOOTNOTES[0], /2% a 5%/);
  assert.match(TAX_CATALOG_FOOTNOTES[1], /Mudanças nas regras tributárias/);

  const searchResult = filterTaxCatalog({ search: 'debenture' });
  assert.equal(searchResult.length, 1);
  assert.equal(searchResult[0].produto, 'Debênture');
});

// US-003 — Catálogo e simulação da tributação por produto BTG
test('AC-009: Simulação de alíquota do catálogo e variação de ISS na corretagem @spec:AC-009', () => {
  const rjRate = resolveCatalogTaxRate('btg-rv-bolsa', 'RJ');
  const spRate = resolveCatalogTaxRate('btg-rv-bolsa', 'SP');
  assertClose(rjRate.total, 0.0665, 1e-9);
  assertClose(spRate.total, 0.0965, 1e-9);

  const simSp = simulateTaxScenario(
    { categoryId: 'renda_variavel', valor: 100_000, taxa: 0.005 },
    { taxCatalogId: 'btg-rv-bolsa', issMunicipio: 'SP' },
  );

  assertClose(simSp.base.appliedRates.btgTaxRate, 0.0665, 1e-9);
  assertClose(simSp.simulated.appliedRates.btgTaxRate, 0.0965, 1e-9);
  assertClose(simSp.base.assessor, 104.552, 1e-9);
  assertClose(simSp.simulated.assessor, 101.192, 1e-9);
  assertClose(simSp.delta.assessor, -3.36, 1e-9);
  assertClose(DEFAULT_CATEGORY_RULES.renda_variavel.btgTaxRate, 0.0665, 1e-9);

  // Produto Renda Fixa SP (Colocação/Distribuição = 9,65%)
  const simColocacao = simulateTaxScenario(
    { categoryId: 'rf_terceiros', valor: 1_000_000, taxa: 0.02 },
    { taxCatalogId: 'btg-rf-colocacao' },
  );
  assertClose(simColocacao.simulated.appliedRates.btgTaxRate, 0.0965, 1e-9);
  assertClose(simColocacao.simulated.impostosBtg, 1_930, 1e-9);
});

// US-004 — Gestão completa de operações e filtros
test('AC-010: CRUD de operações com recálculo instantâneo @spec:AC-010', () => {
  const store = createProductionStore();
  assert.equal(store.getOperations().length, 0);

  // Mais de 100 operações em uma mesma categoria (sem limite de 96 linhas do Excel)
  for (let i = 0; i < 105; i += 1) {
    store.addOperation({
      categoryId: 'coe',
      cliente: `Cliente ${i + 1}`,
      produto: 'COE Autocal',
      valor: 10_000,
      taxa: 0.01,
    });
  }
  assert.equal(store.getOperations().length, 105);
  const firstOp = store.getOperations()[0];

  // Editar
  store.updateOperation(firstOp.id, { valor: 20_000 });
  const afterEdit = store.getConsolidated();
  assertClose(afterEdit.byCategory.coe.totals.valor, 1_060_000, 1e-9);

  // Duplicar
  const dup = store.duplicateOperation(firstOp.id);
  assert.equal(store.getOperations().length, 106);
  assert.notEqual(dup.id, firstOp.id);

  // Remover
  const removed = store.removeOperation(dup.id);
  assert.equal(removed, true);
  assert.equal(store.getOperations().length, 105);
});

// US-004 — Gestão completa de operações e filtros
test('AC-011: Busca e filtragem de operações com subtotais coerentes @spec:AC-011', () => {
  const store = createProductionStore();
  store.addOperation({
    categoryId: 'rf_terceiros',
    cliente: 'João Gonçalves',
    produto: 'Debênture Incentivada',
    valor: 500_000,
    taxa: 0.02,
  });
  store.addOperation({
    categoryId: 'renda_variavel',
    cliente: 'Maria Silva',
    produto: 'Corretagem Bolsa',
    valor: 100_000,
    taxa: 0.005,
  });
  store.addOperation({
    categoryId: 'rf_terceiros',
    cliente: 'Carlos Souza',
    produto: 'CDB Banco X',
    valor: 200_000,
    taxa: 0.01,
  });

  // Busca sem acento e insensível a maiúsculas
  const filtered = store.getFilteredOperations({ search: 'joao goncalves' });
  assert.equal(filtered.operations.length, 1);
  assertClose(filtered.totals.assessor, 2_288.4, 1e-9);

  const byCatAndProd = store.getFilteredOperations({
    categoryId: 'rf_terceiros',
    search: 'debenture',
  });
  assert.equal(byCatAndProd.operations.length, 1);
  assertClose(byCatAndProd.totals.valor, 500_000, 1e-9);
});

// US-004 — Gestão completa de operações e filtros
test('AC-012: Cenário de exemplo da planilha e limpeza segura @spec:AC-012', () => {
  const store = createProductionStore();
  store.loadSampleData({ resetRules: true });

  assert.equal(store.getOperations().length, 2);
  assertClose(store.getConsolidated().totals.assessor, 4_681.352, 1e-9);

  store.clearOperations();
  assert.equal(store.getOperations().length, 0);
  assert.equal(store.getConsolidated().totals.assessor, 0);
  assert.equal(store.getConsolidated().totals.valor, 0);
});

// US-004 — Gestão completa de operações e filtros
test('AC-017: Parâmetros editáveis de repasse, imposto Pace e split com restauração do padrão @spec:AC-017', () => {
  const store = createProductionStore();
  store.addOperation({
    categoryId: 'rf_terceiros',
    cliente: 'Cliente Split',
    produto: 'CDB',
    valor: 1_000_000,
    taxa: 0.02,
  });

  assertClose(store.getConsolidated().totals.assessor, 4_576.8, 1e-9);

  // Altera Split do Assessor de 60% para 70%
  store.updateCategoryRule('rf_terceiros', { advisorSplitRate: 0.7 });
  assertClose(store.getConsolidated().totals.assessor, 5_339.6, 1e-9);

  // Restaura padrão da planilha
  store.resetRules();
  assertClose(store.getConsolidated().totals.assessor, 4_576.8, 1e-9);
});

// US-005 — Persistência local e portabilidade de dados (JSON e CSV)
test('AC-013: Persistência automática em armazenamento local versionado @spec:AC-013', () => {
  const storage = createMemoryStorage();
  const storeA = createProductionStore();
  storeA.loadSampleData();
  storeA.setMetadata({ assessor: 'João Pedro', periodo: 'Dezembro / 2026' });

  const saveRes = saveStateToStorage(storage, storeA.getState());
  assert.equal(saveRes.ok, true);

  const loadRes = loadStateFromStorage(storage);
  assert.equal(loadRes.ok, true);
  const storeB = createProductionStore(loadRes.state);
  assert.equal(storeB.getOperations().length, 2);
  assert.equal(storeB.getMetadata().assessor, 'João Pedro');
  assertClose(storeB.getConsolidated().totals.assessor, 4_681.352, 1e-9);

  // Recuperação segura de conteúdo corrompido
  storage.setItem('pace_acompanhamento_producao_v1', '{json-quebrado');
  const recovered = loadStateFromStorage(storage);
  assert.equal(recovered.ok, false);
  assert.equal(recovered.recovered, true);
  assert.deepEqual(recovered.state.operations, []);
});

// US-005 — Persistência local e portabilidade de dados (JSON e CSV)
test('AC-014: Exportação/importação de backup JSON e exportação CSV @spec:AC-014', () => {
  const store = createProductionStore();
  store.loadSampleData();

  const json = exportStateToJson(store.getState());
  const imported = importStateFromJson(json);
  const restored = createProductionStore(imported);
  assertClose(restored.getConsolidated().totals.assessor, 4_681.352, 1e-9);

  // Rejeição de JSON inválido ou schema incompatível
  assert.throws(() => importStateFromJson('{corrompido'), ValidationError);
  assert.throws(
    () => importStateFromJson(JSON.stringify({ schemaVersion: 99, state: { operations: [] } })),
    ValidationError,
  );

  // Exportação CSV pt-BR com cabeçalho esperado
  const csv = exportOperationsToCsv(store.getConsolidated());
  assert.ok(csv.startsWith('\uFEFF'));
  assert.ok(
    csv.includes('Categoria;Cliente;Produto;Valor;Taxa;Receita Bruta;Impostos BTG;Impostos Pace;Líquido;Assessor'),
  );
  const lines = csv.trim().split(/\r?\n/);
  assert.equal(lines.length, 3); // header + 2 operações
});

// US-006 — Visualização gráfica da produção e decomposição tributária
test('AC-015: Séries de dados consistentes para os gráficos interativos @spec:AC-015', () => {
  const consolidated = calculateConsolidatedResult([
    { categoryId: 'rf_terceiros', cliente: 'Alpha', produto: 'CDB', valor: 1_000_000, taxa: 0.02 },
    { categoryId: 'renda_variavel', cliente: 'Beta', produto: 'Bolsa', valor: 100_000, taxa: 0.005 },
  ]);

  const analytics = buildAnalyticsData(consolidated);
  assert.equal(analytics.hasData, true);
  assertClose(analytics.waterfall.sumValues, consolidated.totals.receitaBruta, 1e-9);

  const sumShares = analytics.categories.reduce((acc, c) => acc + c.shareAssessor, 0);
  assertClose(sumShares, 1, 1e-9);

  // Estado vazio sem NaN ou Infinity
  const emptyAnalytics = buildAnalyticsData(calculateConsolidatedResult([]));
  assert.equal(emptyAnalytics.hasData, false);
  for (const cat of emptyAnalytics.categories) {
    assert.equal(cat.shareAssessor, 0);
    assert.ok(Number.isFinite(cat.shareAssessor));
  }
  for (const slice of emptyAnalytics.waterfall.slices) {
    assert.equal(slice.shareOfGross, 0);
    assert.ok(Number.isFinite(slice.shareOfGross));
  }
});

// US-007 — Relatório final executivo exportável e imprimível
test('AC-016: Montagem completa do relatório final executivo @spec:AC-016', () => {
  const store = createProductionStore();
  store.loadSampleData();
  store.setMetadata({
    titulo: 'Fechamento de Produção — Pace Capital',
    assessor: 'João',
    periodo: 'Dezembro / 2026',
  });

  const report = buildExecutiveReport({
    operations: store.getOperations(),
    customRules: store.getRules(),
    metadata: store.getMetadata(),
    generatedAt: '2026-12-16T12:00:00.000Z',
  });

  assert.equal(report.header.assessor, 'João');
  assert.equal(report.header.periodo, 'Dezembro / 2026');
  assert.equal(report.consolidatedRows.length, 6);
  for (const id of ['rf_terceiros', 'rf_btg', 'renda_variavel', 'op_estruturadas', 'coe', 'fundos']) {
    assert.ok(report.consolidatedRows.some((r) => r.categoryId === id));
  }
  assertClose(report.totalRow.assessor, 4_681.352, 1e-9);
  assertClose(report.kpis.comissaoAssessor, 4_681.352, 1e-9);
  assert.equal(report.appliedTaxReference.length, 6);
  assert.equal(report.notices.spreadsheetNotice, SPREADSHEET_TAX_NOTICE);
  assert.equal(report.notices.btgFootnotes.length, 2);
});

// US-006 — Seletor de período Mês/Ano, registro explícito de mês e evolução anual mês a mês
test('AC-018: Seletor de Período (Mês/Ano), registro explícito de mês e gráfico em linha anual @spec:AC-018', () => {
  assert.equal(formatPeriodoString('12', '2026'), 'Dezembro / 2026');
  assert.deepEqual(parsePeriodoString('Janeiro/ 2026'), { mes: '01', ano: '2026' });

  const store = createProductionStore();
  store.loadSampleData({ resetRules: true });

  // Antes de clicar em "Registrar Mês", nenhum valor entra automaticamente no gráfico anual
  const beforeRegister = buildAnnualMonthlySeries(store.getMonthlyHistory(), '2026');
  assert.equal(beforeRegister.totalAssessor, 0);
  assert.equal(beforeRegister.activeMonthsCount, 0);

  // Registra explicitamente Dezembro/2026 (R$ 4.681,352)
  store.registerMonth('2026-12');
  // Limpa operações para lançar Janeiro/2026 — Dezembro permanece registrado no histórico anual
  store.clearOperations();
  store.addOperation({ categoryId: 'rf_terceiros', valor: 500_000, taxa: 0.02 }); // 2.288,40
  store.registerMonth('2026-01');

  const annual = buildAnnualMonthlySeries(store.getMonthlyHistory(), '2026');
  assert.equal(annual.year, '2026');
  assert.equal(annual.months.length, 12);
  assertClose(annual.months[0].assessor, 2_288.4, 1e-9); // Jan
  assert.equal(annual.months[10].assessor, 0); // Nov permanece 0 (não registrado)
  assertClose(annual.months[11].assessor, 4_681.352, 1e-9); // Dez
  assert.equal(annual.activeMonthsCount, 2);
  assert.equal(annual.bestMonth.monthKey, '12');
  assertClose(annual.totalAssessor, 4_681.352 + 2_288.4, 1e-9);

  const lineSvg = renderAnnualLineChart(annual);
  assert.ok(lineSvg.includes('<svg'));
  assert.ok(lineSvg.includes('<path'));
  assert.ok(lineSvg.includes('Jan'));
  assert.ok(lineSvg.includes('Dez'));

  // Remover mês registrado retira-o do gráfico anual
  store.removeRegisteredMonth('2026-01');
  const afterRemove = buildAnnualMonthlySeries(store.getMonthlyHistory(), '2026');
  assert.equal(afterRemove.activeMonthsCount, 1);
  assertClose(afterRemove.totalAssessor, 4_681.352, 1e-9);
});
