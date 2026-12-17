// Testes de spec da feature importacao-fundos — provas executáveis de AC-019 a AC-026
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  CATEGORY_IDS,
  DEFAULT_CATEGORY_RULES,
  SPREADSHEET_TAX_NOTICE,
} from '../src/core/categories.js';
import {
  ValidationError,
  calculateConsolidatedResult,
  calculateOperation,
} from '../src/core/calculator.js';
import { getTaxItemsForCategory } from '../src/core/tax-catalog.js';
import {
  buildFundsImportPreview,
  importFundsFromCsvText,
  importFundsFromXlsxBuffer,
  parsePowerBiFundsCsv,
  parsePowerBiFundsFile,
  parseRfc4180Csv,
} from '../src/core/funds-csv-importer.js';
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
  renderCategoryOperationsView,
  renderFundsImportCard,
} from '../src/ui/operations-view.js';
import { renderDashboardView } from '../src/ui/dashboard-view.js';
import {
  renderAnnualLineChart,
  renderCategoryBarChart,
  renderCategoryDonutChart,
} from '../src/ui/charts.js';
import { renderPdfReportPages, renderReportView } from '../src/ui/report-view.js';

const REAL_POWERBI_CSV = readFileSync(
  new URL('../tests/fixtures/base-fundos-powerbi.csv', import.meta.url),
  'utf8',
);

function assertClose(actual, expected, eps = 1e-9, label = '') {
  assert.ok(
    Math.abs(actual - expected) < eps,
    `${label ? `${label}: ` : ''}esperado ${expected}, obtido ${actual} (diff=${Math.abs(actual - expected)})`,
  );
}

// US-008 — Categoria Fundos e cálculo mensalizado (ROA ADM / 12)
test('AC-019: Nova categoria Fundos com parâmetros padrão oficiais e preservação das 5 categorias originais @spec:AC-019', () => {
  assert.equal(CATEGORY_IDS.length, 6);
  assert.deepEqual([...CATEGORY_IDS], [
    'rf_terceiros',
    'rf_btg',
    'renda_variavel',
    'op_estruturadas',
    'coe',
    'fundos',
  ]);

  const fundos = DEFAULT_CATEGORY_RULES.fundos;
  assert.equal(fundos.name, 'Fundos');
  assertClose(fundos.btgTaxRate, 0.0665, 1e-12, 'Fundos Impostos BTG 6,65%');
  assertClose(fundos.btgRepasseRate, 1.0, 1e-12, 'Fundos Repasse BTG 100%');
  assertClose(fundos.paceTaxRate, 0.2, 1e-12, 'Fundos Impostos Pace 20%');
  assertClose(fundos.advisorSplitRate, 0.5, 1e-12, 'Fundos Split padrão 50%');

  // Catálogo BTG vinculado aos produtos de Fundos (6,65%)
  const fundTaxItems = getTaxItemsForCategory('fundos');
  assert.ok(fundTaxItems.some((item) => item.id === 'btg-fundos-adm' && item.total === 0.0665));
  assert.ok(fundTaxItems.some((item) => item.id === 'btg-fundos-rebate' && item.total === 0.0665));

  // As 5 categorias originais permanecem intactas
  assertClose(DEFAULT_CATEGORY_RULES.rf_terceiros.btgTaxRate, 0.0465, 1e-12);
  assertClose(DEFAULT_CATEGORY_RULES.rf_terceiros.btgRepasseRate, 0.5, 1e-12);
  assertClose(DEFAULT_CATEGORY_RULES.rf_terceiros.advisorSplitRate, 0.6, 1e-12);
  assertClose(DEFAULT_CATEGORY_RULES.rf_btg.btgRepasseRate, 1.0, 1e-12);
  assertClose(DEFAULT_CATEGORY_RULES.renda_variavel.btgTaxRate, 0.0665, 1e-12);
  assertClose(DEFAULT_CATEGORY_RULES.renda_variavel.btgRepasseRate, 0.7, 1e-12);
  assertClose(DEFAULT_CATEGORY_RULES.renda_variavel.advisorSplitRate, 0.4, 1e-12);
  assertClose(DEFAULT_CATEGORY_RULES.op_estruturadas.btgTaxRate, 0.0965, 1e-12);
  assertClose(DEFAULT_CATEGORY_RULES.op_estruturadas.advisorSplitRate, 0.4, 1e-12);
  assertClose(DEFAULT_CATEGORY_RULES.coe.btgTaxRate, 0.0465, 1e-12);
  assertClose(DEFAULT_CATEGORY_RULES.coe.advisorSplitRate, 0.6, 1e-12);
});

// US-008 — Caso unitário exato ABS HIDRA FIC FM PCO
test('AC-020: Cálculo mensalizado exato de fundo importado (ABS HIDRA FIC FM PCO) @spec:AC-020', () => {
  const valor = 43_202.1;
  const roaAdm = 0.0018;
  const taxaMensal = roaAdm / 12;

  const res = calculateOperation({
    categoryId: 'fundos',
    cliente: 'Inflação',
    produto: 'ABS HIDRA FIC FM PCO',
    valor,
    taxa: taxaMensal,
    roaAdmAnual: roaAdm,
  });

  assertClose(res.taxa, 0.00015, 1e-12, 'Fee mensal efetivo');
  assertClose(res.receitaBruta, 6.480315, 1e-9, 'Receita Bruta');
  assertClose(res.impostosBtg, 0.4309409475, 1e-9, 'Impostos BTG 6,65%');
  assertClose(res.repassePaceBruto, 6.0493740525, 1e-9, 'Repasse Pace 100%');
  assertClose(res.impostosPace, 1.2098748105, 1e-9, 'Impostos Pace 20%');
  assertClose(res.liquido, 4.839499242, 1e-9, 'Líquido Pace');
  assertClose(res.assessor, 2.419749621, 1e-9, 'Assessor 50%');

  // Também valida via pipeline completo CSV -> preview
  const singleCsv = [
    '\uFEFFROA ADM,ROA PERF,Fundo,Valor Alocado,Qtd Cotistas,Categoria,Liquidez Max,ISIN',
    '0.0018,0.04,ABS HIDRA FIC FM PCO,43202.1,1,Inflação,D+31,-',
  ].join('\r\n');
  const preview = importFundsFromCsvText(singleCsv, { advisorSplitRate: 0.5 });
  assert.equal(preview.items.length, 1);
  assertClose(preview.totals.receitaBruta, 6.480315, 1e-9);
  assertClose(preview.totals.impostosBtg, 0.4309409475, 1e-9);
  assertClose(preview.totals.repassePaceBruto, 6.0493740525, 1e-9);
  assertClose(preview.totals.impostosPace, 1.2098748105, 1e-9);
  assertClose(preview.totals.liquido, 4.839499242, 1e-9);
  assertClose(preview.totals.assessor, 2.419749621, 1e-9);
});

// US-008 — Input numérico direto de % do Assessor recalculando preview e lançamentos
test('AC-021: Input numérico direto de % do Assessor recalcula preview e lançamentos de Fundos em tempo real @spec:AC-021', () => {
  const store = createProductionStore();
  const parsed = parsePowerBiFundsCsv(REAL_POWERBI_CSV);

  // Preview inicial com 50%
  const preview50 = buildFundsImportPreview(parsed, { customRules: store.getRules() });
  assertClose(preview50.totals.assessor, preview50.totals.liquido * 0.5, 1e-9);

  // Altera diretamente o split de Fundos para 65% (equivalente ao input numérico % do Assessor)
  store.updateCategoryRule('fundos', { advisorSplitRate: 0.65 });
  const preview65 = buildFundsImportPreview(parsed, { customRules: store.getRules() });
  assertClose(preview65.totals.assessor, preview65.totals.liquido * 0.65, 1e-9);

  // Lança os fundos e altera novamente para 40% — lançamentos já gravados recalculam imediatamente
  store.importCategoryOperations('fundos', preview65.operationsToImport, { mode: 'replace' });
  assertClose(store.getConsolidated().byCategory.fundos.totals.assessor, preview65.totals.liquido * 0.65, 1e-9);

  store.updateCategoryRule('fundos', { advisorSplitRate: 0.4 });
  assertClose(store.getConsolidated().byCategory.fundos.totals.assessor, preview65.totals.liquido * 0.4, 1e-9);
  // Demais categorias não são afetadas
  assertClose(store.getRules().rf_terceiros.advisorSplitRate, 0.6, 1e-12);

  // Extremos válidos (0% e 100%) e rejeição fora de faixa
  assertClose(
    buildFundsImportPreview(parsed, { advisorSplitRate: 0 }).totals.assessor,
    0,
    1e-9,
  );
  assertClose(
    buildFundsImportPreview(parsed, { advisorSplitRate: 1 }).totals.assessor,
    preview50.totals.liquido,
    1e-9,
  );
  assert.throws(() => buildFundsImportPreview(parsed, { advisorSplitRate: -0.05 }), ValidationError);
  assert.throws(() => buildFundsImportPreview(parsed, { advisorSplitRate: 1.2 }), ValidationError);
  assert.throws(() => buildFundsImportPreview(parsed, { advisorSplitRate: Number.NaN }), ValidationError);

  // Renderização do input numérico visível no card de Fundos
  const cardHtml = renderFundsImportCard({
    fundRule: store.getRules().fundos,
    fundsImportState: { preview: preview65 },
  });
  assert.ok(cardHtml.includes('id="funds-advisor-split"'));
  assert.ok(cardHtml.includes('inputmode="decimal"'));
  assert.ok(cardHtml.includes('id="funds-csv-file"'));
});

// US-009 — Parsing RFC 4180 do CSV real do Power BI
test('AC-022: Parsing RFC 4180 do CSV real do Power BI descarta linha de TOTAL, vazias e rodapé multilinhas @spec:AC-022', () => {
  assert.ok(REAL_POWERBI_CSV.startsWith('\uFEFF'), 'Fixture real começa com BOM UTF-8');

  const rawRows = parseRfc4180Csv(REAL_POWERBI_CSV);
  // Cabeçalho + 34 fundos + 1 total + 1 vazia + 1 bloco multilinhas "Filtros aplicados:\n..." = 38 registros RFC 4180
  assert.equal(rawRows.length, 38);
  assert.ok(rawRows[37][0].includes('Filtros aplicados:\n') || rawRows[37][0].includes('Filtros aplicados:\r\n'));

  const parsed = parsePowerBiFundsCsv(REAL_POWERBI_CSV);
  assert.equal(parsed.stats.totalFundsRead, 34);
  assert.equal(parsed.stats.totalRowsIgnored, 1);
  assert.equal(parsed.stats.emptyRowsIgnored, 1);
  assert.equal(parsed.stats.filterRowsIgnored, 1);
  assertClose(parsed.stats.totalRowValor, 11_071_516.78, 1e-4, 'Linha de TOTAL descartada');

  // Soma do volume dos 34 fundos fecha exatamente os 11.071.516,78 (sem duplicar para 22 milhões!)
  const sum34 = parsed.stats.eligibleValorAlocado + parsed.stats.skippedValorAlocado;
  assertClose(sum34, 11_071_516.78, 1e-4, 'Volume dos 34 fundos sem duplicação do total');

  // Normalização segura de "-" e vazios em ISIN, Categoria, ROA PERF e Qtd Cotistas
  const absHidra = parsed.eligibleFunds.find((f) => f.fundo === 'ABS HIDRA FIC FM PCO');
  assert.ok(absHidra);
  assert.equal(absHidra.isin, ''); // "-" normalizado para ""
  assert.equal(absHidra.categoria, 'Inflação');
  assert.equal(absHidra.liquidezMax, 'D+31');
  assert.equal(absHidra.qtdCotistas, 1);
  assertClose(absHidra.roaPerf, 0.04, 1e-9);

  const autoinvest = parsed.eligibleFunds.find((f) => f.fundo === 'BTG AUTOINVEST MODERADO FICFIM');
  assert.ok(autoinvest);
  assert.equal(autoinvest.categoria, ''); // Categoria vazia normalizada
  assert.equal(autoinvest.isin, '');
});

// US-009 — Exclusão de atribuição de resultado para fundos sem ROA e consolidação dos 21 elegíveis
test('AC-023: Fundos sem ROA não recebem atribuição de resultado e os 21 fundos com ROA > 0 consolidam exatamente @spec:AC-023', () => {
  const preview = importFundsFromCsvText(REAL_POWERBI_CSV, { advisorSplitRate: 0.5 });

  assert.equal(preview.stats.totalFundsRead, 34);
  assert.equal(preview.stats.eligibleCount, 21);
  assert.equal(preview.stats.skippedNoRoaCount, 13);
  assert.equal(preview.items.length, 21);
  assert.equal(preview.operationsToImport.length, 21);
  assert.equal(preview.skippedNoRoaFunds.length, 13);

  // Nenhum fundo sem ROA aparece nas operações a importar
  const importedNames = new Set(preview.operationsToImport.map((op) => op.produto));
  for (const skipped of preview.skippedNoRoaFunds) {
    assert.equal(importedNames.has(skipped.fundo), false, `Fundo sem ROA não deve ser lançado: ${skipped.fundo}`);
    assert.equal(skipped.hasRoa, false);
  }
  assert.equal(importedNames.has('BTG Capital Performance FIFCFIRF'), false);
  assert.equal(importedNames.has('FIAGRO BTG I A2'), false);

  // Consolidação exata dos 21 fundos com ROA > 0
  assertClose(preview.totals.receitaBruta, 940.7696296667, 1e-4, 'Receita Bruta ≈ 940.7696');
  assertClose(preview.totals.liquido, 702.5667594351, 1e-4, 'Líquido ≈ 702.5668');
  assertClose(preview.totals.assessor, 702.5667594351 * 0.5, 1e-4, 'Assessor 50%');

  // Também garante que ROA = 0 explícito é tratado como sem ROA (sem atribuição de resultado)
  const zeroRoaCsv = [
    'ROA ADM,ROA PERF,Fundo,Valor Alocado,Qtd Cotistas,Categoria,Liquidez Max,ISIN',
    '0,0,FUNDO TAXA ZERO,500000,3,Pós-fixado,D+0,-',
    '0.0018,0,ABS HIDRA FIC FM PCO,43202.1,1,Inflação,D+31,-',
  ].join('\n');
  const zeroPreview = importFundsFromCsvText(zeroRoaCsv, { advisorSplitRate: 0.5 });
  assert.equal(zeroPreview.stats.eligibleCount, 1);
  assert.equal(zeroPreview.stats.skippedNoRoaCount, 1);
  assert.equal(zeroPreview.operationsToImport[0].produto, 'ABS HIDRA FIC FM PCO');
});

// US-009 — Cibersegurança: limites, NaN/Infinity/negativos, prototype pollution, XSS e CSV Injection
test('AC-024: Proteção cibernética, validação defensiva, escapeHtml e neutralizeCsvFormula @spec:AC-024', () => {
  // 1. Limite de tamanho em bytes
  assert.throws(
    () => parsePowerBiFundsCsv(REAL_POWERBI_CSV, { maxBytes: 100 }),
    (err) => err instanceof ValidationError && err.code === 'CSV_TOO_LARGE',
  );

  // 2. Limite de quantidade máxima de linhas
  assert.throws(
    () => parsePowerBiFundsCsv(REAL_POWERBI_CSV, { maxRows: 5 }),
    (err) => err instanceof ValidationError && err.code === 'CSV_TOO_MANY_ROWS',
  );

  // 3. Rejeição de NaN, Infinity e valores negativos
  const badCases = [
    'ROA ADM,Fundo,Valor Alocado\n0.0018,Fundo A,NaN',
    'ROA ADM,Fundo,Valor Alocado\n0.0018,Fundo A,Infinity',
    'ROA ADM,Fundo,Valor Alocado\n0.0018,Fundo A,-1000',
    'ROA ADM,Fundo,Valor Alocado\n-0.001,Fundo A,1000',
    'ROA ADM,Fundo,Valor Alocado\n1.5,Fundo A,1000',
    'ROA ADM,Fundo,Valor Alocado\nNaN,Fundo A,1000',
    'ColunaA,ColunaB\n1,2',
    'ROA ADM,Fundo,Valor Alocado\n0.0018,"Fundo sem fechar aspas,1000',
  ];
  for (const badCsv of badCases) {
    assert.throws(() => parsePowerBiFundsCsv(badCsv), ValidationError);
  }

  // 4. Proteção contra Prototype Pollution via cabeçalho malicioso
  assert.throws(
    () => parsePowerBiFundsCsv('__proto__,ROA ADM,Fundo,Valor Alocado\nx,0.0018,Fundo A,1000'),
    (err) => err instanceof ValidationError && err.code === 'FORBIDDEN_HEADER',
  );
  assert.throws(
    () => parsePowerBiFundsCsv('constructor,ROA ADM,Fundo,Valor Alocado\nx,0.0018,Fundo A,1000'),
    (err) => err instanceof ValidationError && err.code === 'FORBIDDEN_HEADER',
  );
  assert.equal(({}).polluted, undefined);

  // 5. XSS via nome de fundo, categoria e ISIN -> escapado com escapeHtml na UI
  //    e CSV Formula Injection -> neutralizado com neutralizeCsvFormula ao reexportar
  const hostileCsv = [
    'ROA ADM,ROA PERF,Fundo,Valor Alocado,Qtd Cotistas,Categoria,Liquidez Max,ISIN',
    '0.0018,0,"=CMD|"" /C calc""!A0 <script>alert(1)</script>",43202.1,1,"+SUM(1,2) <img src=x onerror=alert(2)>",D+1,"@ISIN<b>X</b>"',
  ].join('\n');
  const hostilePreview = importFundsFromCsvText(hostileCsv, { advisorSplitRate: 0.5 });

  const cardHtml = renderFundsImportCard({
    fundRule: DEFAULT_CATEGORY_RULES.fundos,
    fundsImportState: { preview: hostilePreview },
  });
  assert.ok(!cardHtml.includes('<script>alert(1)</script>'));
  assert.ok(!cardHtml.includes('<img src=x onerror=alert(2)>'));
  assert.ok(cardHtml.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(cardHtml.includes('&lt;img src=x onerror=alert(2)&gt;'));
  assert.ok(cardHtml.includes('&lt;b&gt;X&lt;/b&gt;'));

  const store = createProductionStore();
  store.importCategoryOperations('fundos', hostilePreview.operationsToImport, { mode: 'replace' });
  const exportedCsv = exportOperationsToCsv(store.getConsolidated());
  assert.ok(exportedCsv.includes("'+SUM(1,2)"));
  assert.ok(exportedCsv.includes("'=CMD|"));
});

// US-010 — Lançamento automático em lote (Substituir vs Acrescentar) + Persistência + JSON/CSV
test('AC-025: Lançamento automático em lote com substituir ou acrescentar sem duplicação acidental e persistência @spec:AC-025', () => {
  const store = createProductionStore();
  // Operação pré-existente em outra categoria (deve permanecer intacta!)
  store.addOperation({
    categoryId: 'rf_terceiros',
    cliente: 'Cliente RF',
    produto: 'CDB',
    valor: 1_000_000,
    taxa: 0.02,
  });

  const preview = importFundsFromCsvText(REAL_POWERBI_CSV, {
    advisorSplitRate: 0.5,
    data: '2026-12-16',
  });

  // 1ª importação em modo replace
  const first = store.importCategoryOperations('fundos', preview.operationsToImport, { mode: 'replace' });
  assert.equal(first.importedCount, 21);
  assert.equal(first.replacedCount, 0);
  assert.equal(store.getOperations().length, 22); // 1 RF + 21 Fundos

  // 2ª importação em modo replace -> substitui os 21 fundos sem duplicar e sem apagar RF Terceiros!
  const second = store.importCategoryOperations('fundos', preview.operationsToImport, { mode: 'replace' });
  assert.equal(second.importedCount, 21);
  assert.equal(second.replacedCount, 21);
  assert.equal(store.getOperations().length, 22);
  assert.equal(store.getConsolidated().byCategory.rf_terceiros.totals.count, 1);
  assert.equal(store.getConsolidated().byCategory.fundos.totals.count, 21);

  // Modo append acrescenta explicitamente
  const appended = store.importCategoryOperations('fundos', [preview.operationsToImport[0]], { mode: 'append' });
  assert.equal(appended.importedCount, 1);
  assert.equal(store.getConsolidated().byCategory.fundos.totals.count, 22);

  // Volta para os 21 exatos e testa persistência localStorage + JSON + CSV
  store.importCategoryOperations('fundos', preview.operationsToImport, { mode: 'replace' });
  const storage = createMemoryStorage();
  assert.equal(saveStateToStorage(storage, store.getState()).ok, true);
  const loaded = loadStateFromStorage(storage);
  assert.equal(loaded.ok, true);
  assert.equal(loaded.state.operations.length, 22);

  const restored = createProductionStore(importStateFromJson(exportStateToJson(store.getState())));
  assertClose(restored.getConsolidated().byCategory.fundos.totals.receitaBruta, 940.7696296667, 1e-4);
  assertClose(restored.getConsolidated().byCategory.fundos.totals.liquido, 702.5667594351, 1e-4);

  const csvOut = exportOperationsToCsv(restored.getConsolidated());
  assert.ok(csvOut.includes('Fundos;'));
  assert.ok(csvOut.includes('ABS HIDRA FIC FM PCO'));
});

// US-010 — Integração completa de Fundos no Resultado Consolidado, Gráficos e Relatório Final A4
test('AC-026: Integração completa de Fundos no Resultado Consolidado, Gráficos SVG e Relatório Final A4 @spec:AC-026', () => {
  const store = createProductionStore();
  store.loadSampleData({ resetRules: true });
  const preview = importFundsFromCsvText(REAL_POWERBI_CSV, {
    advisorSplitRate: 0.5,
    data: '2026-12-16',
  });
  store.importCategoryOperations('fundos', preview.operationsToImport, { mode: 'replace' });

  const consolidated = store.getConsolidated();
  assert.equal(consolidated.categoryList.length, 6);
  assert.equal(consolidated.byCategory.fundos.totals.count, 21);
  assertClose(
    consolidated.totals.assessor,
    4_681.352 + 702.5667594351 * 0.5,
    1e-4,
    'Total Consolidado (5 originais + Fundos)',
  );

  // Analytics & Gráficos SVG fecham em 100% com erro < 1e-9
  const analytics = buildAnalyticsData(consolidated);
  assert.equal(analytics.categories.length, 6);
  assertClose(analytics.waterfall.sumValues, consolidated.totals.receitaBruta, 1e-9);
  const sumShares = analytics.categories.reduce((acc, c) => acc + c.shareAssessor, 0);
  assertClose(sumShares, 1, 1e-9);

  const barSvg = renderCategoryBarChart(analytics.categories);
  const donutSvg = renderCategoryDonutChart(analytics.categories);
  assert.ok(barSvg.includes('Fundos'));
  assert.ok(donutSvg.includes('Fundos'));

  // Dashboard exibe 6 categorias e linha de Fundos
  const dashHtml = renderDashboardView(consolidated);
  assert.ok(dashHtml.includes('23 operações nas 6 categorias'));
  assert.ok(dashHtml.includes('data-goto-category="fundos"'));

  // Aba Lançamentos em Fundos exibe card de importação e 4 casas no ROA Mensal
  const opsHtml = renderCategoryOperationsView({
    categoryId: 'fundos',
    customRules: store.getRules(),
    filteredResult: store.getFilteredOperations({ categoryId: 'fundos' }),
    formState: { cliente: '', produto: '', taxCatalogId: '', issMunicipio: '', data: '', valorRaw: '', taxaRaw: '' },
    filters: { search: '', dateFrom: '', dateTo: '' },
    countsByCategory: { fundos: 21 },
    fundsImportState: { preview },
  });
  assert.ok(opsHtml.includes('Importar Planilha de Fundos (Power BI)'));
  assert.ok(opsHtml.includes('0,0150%'));
  assert.ok(opsHtml.includes('ROA 0,18% a.a.'));

  // Relatório Final (modelo + HTML + páginas PDF A4 paginadas sem estouro)
  const report = buildExecutiveReport({
    operations: store.getOperations(),
    customRules: store.getRules(),
    metadata: store.getMetadata(),
  });
  assert.equal(report.consolidatedRows.length, 6);
  assert.equal(report.appliedTaxReference.length, 6);
  assert.equal(report.notices.spreadsheetNotice, SPREADSHEET_TAX_NOTICE);

  const reportHtml = renderReportView(store.getState());
  assert.ok(reportHtml.includes('6 categorias oficiais'));
  assert.ok(reportHtml.includes('6 CATEGORIAS'));
  assert.ok(reportHtml.includes('Fundos'));

  // PDF A4 divide os 21+ lançamentos de detalhamento em páginas limpas (5 e 5-2) sem cortar
  const pdfHtml = renderPdfReportPages(store.getState(), []);
  assert.ok(pdfHtml.includes('data-pagina="5" data-ocultar-modo-off="true"'));
  assert.ok(pdfHtml.includes('data-pagina="5-2" data-ocultar-modo-off="true"'));
  assert.ok(pdfHtml.includes('data-pagina="6" data-ocultar-modo-off="true"'));
});

// US-009 — Importação nativa de planilhas Excel (.xlsx) do Power BI com paridade exata e segurança
test('AC-027: Importação nativa de planilhas Excel (.xlsx) do Power BI com paridade exata e segurança @spec:AC-027', async () => {
  const realXlsxBuffer = readFileSync(
    new URL('../Base de Fundos Assessor (admin).xlsx', import.meta.url),
  );

  // 1. Paridade 100% exata entre o arquivo real .xlsx e o .csv do Power BI
  const csvPreview = importFundsFromCsvText(REAL_POWERBI_CSV, { advisorSplitRate: 0.5 });
  const xlsxPreview = await importFundsFromXlsxBuffer(realXlsxBuffer, { advisorSplitRate: 0.5 });

  assert.equal(xlsxPreview.stats.totalFundsRead, 34);
  assert.equal(xlsxPreview.stats.eligibleCount, 21);
  assert.equal(xlsxPreview.stats.skippedNoRoaCount, 13);
  assert.equal(xlsxPreview.stats.totalRowsIgnored, 1);
  assert.equal(xlsxPreview.stats.filterRowsIgnored, 1);
  assertClose(xlsxPreview.stats.totalRowValor, 11_071_516.78, 1e-4, 'Total descartado no .xlsx');
  assertClose(xlsxPreview.totals.receitaBruta, csvPreview.totals.receitaBruta, 1e-9, 'Paridade Bruto XLSX vs CSV');
  assertClose(xlsxPreview.totals.liquido, csvPreview.totals.liquido, 1e-9, 'Paridade Líquido XLSX vs CSV');
  assertClose(xlsxPreview.totals.assessor, csvPreview.totals.assessor, 1e-9, 'Paridade Assessor XLSX vs CSV');

  // Caso unitário ABS HIDRA FIC FM PCO direto do Excel .xlsx
  const absItem = xlsxPreview.items.find((i) => i.fund.fundo === 'ABS HIDRA FIC FM PCO');
  assert.ok(absItem);
  assertClose(absItem.calc.receitaBruta, 6.480315, 1e-9);
  assertClose(absItem.calc.liquido, 4.839499242, 1e-9);
  assertClose(absItem.calc.assessor, 2.419749621, 1e-9);

  // 2. Detecção automática por parsePowerBiFundsFile (tanto .xlsx quanto .csv)
  const parsedFromAutoXlsx = await parsePowerBiFundsFile(realXlsxBuffer, {
    fileName: 'Base de Fundos Assessor (admin).xlsx',
  });
  assert.equal(parsedFromAutoXlsx.stats.eligibleCount, 21);

  // 3. Rejeição segura de .xls legado, .xlsx corrompido e excesso de tamanho
  await assert.rejects(
    () => parsePowerBiFundsFile(realXlsxBuffer, { fileName: 'legado.xls' }),
    (err) => err instanceof ValidationError && err.code === 'LEGACY_XLS_UNSUPPORTED',
  );
  await assert.rejects(
    () => importFundsFromXlsxBuffer(new Uint8Array([1, 2, 3, 4, 5])),
    (err) => err instanceof ValidationError && err.code === 'INVALID_XLSX_SIGNATURE',
  );
  await assert.rejects(
    () => importFundsFromXlsxBuffer(realXlsxBuffer, { maxBytes: 100 }),
    (err) => err instanceof ValidationError && err.code === 'XLSX_TOO_LARGE',
  );

  // 4. UI do card aceita .xlsx e .csv no input file
  const cardHtml = renderFundsImportCard({
    fundRule: DEFAULT_CATEGORY_RULES.fundos,
    fundsImportState: { preview: xlsxPreview },
  });
  assert.ok(cardHtml.includes('accept=".xlsx,.csv'));
  assert.ok(cardHtml.includes('Escolher arquivo .XLSX ou .CSV'));
});

test('AC-028: Recorrência automática de Fundos no gráfico anual, soma com novos ativos sem duplicar e vencimento opcional @spec:AC-028', () => {
  const store = createProductionStore();

  // 1. Subiu planilha/lançamento de Fundos em Janeiro/2026 (2 fundos: um indeterminado + um com vencimento em Jun/2026)
  const f1 = store.addOperation({
    categoryId: 'fundos',
    cliente: 'Pós-fixado',
    produto: 'Fundo Aberto Recorrente',
    valor: 1_000_000,
    taxa: 0.001, // ROA mensal 0.1% -> bruto 1000 -> assessor 373.40
  });
  const f2 = store.addOperation({
    categoryId: 'fundos',
    cliente: 'FIP Fechado',
    produto: 'Fundo Com Vencimento Jun/2026',
    valor: 500_000,
    taxa: 0.001, // assessor 186.70
    vencimento: '2026-06',
  });
  assert.ok(f1.id && f2.id);
  const f1Assessor = calculateOperation(f1).assessor;
  const f2Assessor = calculateOperation(f2).assessor;
  const janFundsTotal = f1Assessor + f2Assessor;

  store.saveFundsSnapshot('2026-01');

  // Sem registrar meses ainda, Jan..Jun projetam os 2 fundos e Jul..Dez projetam apenas o fundo aberto
  const projectedSeries = buildAnnualMonthlySeries(store.getMonthlyHistory(), '2026', {
    fundsSnapshots: store.getFundsSnapshots(),
  });
  assert.equal(projectedSeries.projectedMonthsCount, 12);
  assert.equal(projectedSeries.months[0].projected, true);
  assertClose(projectedSeries.months[0].assessor, janFundsTotal, 1e-9, 'Jan projetado');
  assertClose(projectedSeries.months[5].assessor, janFundsTotal, 1e-9, 'Jun projetado (ainda ativo)');
  assertClose(projectedSeries.months[6].assessor, f1Assessor, 1e-9, 'Jul projetado (f2 venceu em Jun)');
  assertClose(projectedSeries.months[11].assessor, f1Assessor, 1e-9, 'Dez projetado');

  const chartSvg = renderAnnualLineChart(projectedSeries);
  assert.ok(chartSvg.includes('Projeção recorrente (Fundos ativos)'));
  assert.ok(chartSvg.includes('Base recorrente de Fundos:'));

  // 2. Fevereiro/2026: usuário limpa tela, lança Renda Fixa nova e registra Fevereiro -> soma automática com os fundos de Jan
  store.clearOperations();
  const rfFev = store.addOperation({
    categoryId: 'rf_terceiros',
    cliente: 'Cliente Novo',
    produto: 'CDB',
    valor: 1_000_000,
    taxa: 0.02, // assessor 4.576,80
  });
  const rfFevAssessor = calculateOperation(rfFev).assessor;
  const fevRecord = store.registerMonth('2026-02');
  assertClose(fevRecord.assessor, rfFevAssessor + janFundsTotal, 1e-9, 'Fev soma RF + Fundos recorrentes');
  assertClose(fevRecord.recurringFundsAssessor, janFundsTotal, 1e-9);

  // 3. Março/2026: se os mesmos fundos estiverem em operations junto com novo ativo, NÃO duplica ao registrar
  store.clearOperations();
  store.addOperation({
    categoryId: 'fundos',
    cliente: 'Pós-fixado',
    produto: 'Fundo Aberto Recorrente',
    valor: 1_000_000,
    taxa: 0.001,
  });
  store.addOperation({
    categoryId: 'fundos',
    cliente: 'FIP Fechado',
    produto: 'Fundo Com Vencimento Jun/2026',
    valor: 500_000,
    taxa: 0.001,
    vencimento: '2026-06',
  });
  store.addOperation({
    categoryId: 'rf_terceiros',
    cliente: 'Cliente Mar',
    produto: 'LCI',
    valor: 500_000,
    taxa: 0.02, // assessor 2.288,40
  });
  const marRecord = store.registerMonth('2026-03');
  assertClose(marRecord.assessor, 2_288.4 + janFundsTotal, 1e-9, 'Mar não duplica fundos já presentes');

  // 4. Abril/2026: sobe nova planilha de Fundos atualizada -> Jan/Fev/Mar ficam intactos e Abr..Dez usam nova base
  const updatedCsv = [
    'ROA ADM,ROA PERF,Fundo,Valor Alocado,Qtd Cotistas,Categoria,Liquidez Max,ISIN,Vencimento',
    '0.012,0,Fundo Atualizado Abril,2000000,3,Crédito Pós,D+1,BRTEST0001,',
  ].join('\n');
  const updatedPreview = importFundsFromCsvText(updatedCsv, { advisorSplitRate: 0.5 });
  store.importCategoryOperations('fundos', updatedPreview.operationsToImport, { mode: 'replace' });
  store.saveFundsSnapshot('2026-04');

  const abrFundAssessor = updatedPreview.totals.assessor;
  const seriesAfterAbr = buildAnnualMonthlySeries(store.getMonthlyHistory(), '2026', {
    fundsSnapshots: store.getFundsSnapshots(),
  });
  assertClose(seriesAfterAbr.months[1].assessor, rfFevAssessor + janFundsTotal, 1e-9, 'Fev preservado');
  assertClose(seriesAfterAbr.months[2].assessor, 2_288.4 + janFundsTotal, 1e-9, 'Mar preservado');
  assertClose(seriesAfterAbr.months[3].assessor, abrFundAssessor, 1e-9, 'Abr usa nova carteira');
  assertClose(seriesAfterAbr.months[11].assessor, abrFundAssessor, 1e-9, 'Dez usa nova carteira');

  // 5. Campo opcional Vencimento aparece apenas em Fundos na UI e rejeita formato inválido
  const fundsFormHtml = renderCategoryOperationsView({
    categoryId: 'fundos',
    customRules: store.getRules(),
    filteredResult: store.getFilteredOperations({ categoryId: 'fundos' }),
    formState: { cliente: '', produto: '', taxCatalogId: '', issMunicipio: '', data: '', vencimento: '', valorRaw: '', taxaRaw: '' },
    filters: { search: '', dateFrom: '', dateTo: '' },
    countsByCategory: { fundos: 1 },
    fundsImportState: {},
  });
  assert.ok(fundsFormHtml.includes('id="op-vencimento"'));

  const rfFormHtml = renderCategoryOperationsView({
    categoryId: 'rf_terceiros',
    customRules: store.getRules(),
    filteredResult: store.getFilteredOperations({ categoryId: 'rf_terceiros' }),
    formState: { cliente: '', produto: '', taxCatalogId: '', issMunicipio: '', data: '', vencimento: '', valorRaw: '', taxaRaw: '' },
    filters: { search: '', dateFrom: '', dateTo: '' },
    countsByCategory: { rf_terceiros: 1 },
    fundsImportState: {},
  });
  assert.ok(!rfFormHtml.includes('id="op-vencimento"'));

  assert.throws(
    () =>
      store.addOperation({
        categoryId: 'fundos',
        produto: 'Inválido',
        valor: 1000,
        taxa: 0.001,
        vencimento: '2026-13',
      }),
    (err) => err instanceof ValidationError && err.code === 'INVALID_VENCIMENTO',
  );
});
