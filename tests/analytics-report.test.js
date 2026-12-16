import { test } from 'node:test';
import assert from 'node:assert/strict';

import { readFileSync } from 'node:fs';
import { calculateConsolidatedResult } from '../src/core/calculator.js';
import { buildAnalyticsData } from '../src/core/analytics.js';
import { buildExecutiveReport } from '../src/core/report-model.js';
import {
  renderCategoryBarChart,
  renderPdfDonutLegendHtml,
  renderRevenueWaterfallChart,
} from '../src/ui/charts.js';
import { renderDashboardView } from '../src/ui/dashboard-view.js';
import {
  renderPageNotesHtml,
  renderPdfReportPages,
  renderReportView,
} from '../src/ui/report-view.js';
import { createProductionStore } from '../src/core/store.js';

test('analytics-report: ranking ordena clientes por maior comissão', () => {
  const consolidated = calculateConsolidatedResult([
    { categoryId: 'rf_terceiros', cliente: 'Menor', valor: 100_000, taxa: 0.01 },
    { categoryId: 'rf_terceiros', cliente: 'Maior', valor: 1_000_000, taxa: 0.02 },
  ]);

  const analytics = buildAnalyticsData(consolidated);
  assert.equal(analytics.rankings.byClient[0].label, 'Maior');
  assert.equal(analytics.rankings.byClient[1].label, 'Menor');

  // Verifica que os renderizadores SVG geram marcação vetorial válida
  const barSvg = renderCategoryBarChart(analytics.categories);
  const wfSvg = renderRevenueWaterfallChart(analytics.waterfall);
  assert.ok(barSvg.includes('<svg'));
  assert.ok(wfSvg.includes('<svg'));
  assert.ok(barSvg.includes('viewBox="0 0 556'));
});

test('analytics-report: relatório vazio mantém 6 categorias e notas obrigatórias', () => {
  const report = buildExecutiveReport({ operations: [] });
  assert.equal(report.consolidatedRows.length, 6);
  assert.equal(report.kpis.comissaoAssessor, 0);
  assert.equal(report.kpis.taxaEfetivaAssessorSobreBruta, 0);
  assert.equal(report.notices.btgFootnotes.length, 2);
});

test('analytics-report: relatório usa 6 colunas consolidadas, 7 no detalhamento, pluralização correta e print A4 portrait', () => {
  const store = createProductionStore();
  store.loadSampleData();

  const dashHtml = renderDashboardView(store.getConsolidated());
  const reportHtml = renderReportView(store.getState());
  const reportHtmlNoCover = renderReportView(store.getState(), { includeCover: false });
  assert.ok(dashHtml.includes('2 operações nas 6 categorias'));
  assert.ok(reportHtml.includes('2 operações registradas'));
  assert.ok(reportHtml.includes('1 OPERAÇÃO'));
  assert.ok(!dashHtml.includes('operaçãoões') && !dashHtml.includes('operaçoões'));
  assert.ok(!reportHtml.includes('operaçãoões') && !reportHtml.includes('operaçoões'));

  // Verifica padrão editorial Pace Capital (capa navy + toggle + cabeçalhos + callout + cartões semânticos)
  assert.ok(reportHtml.includes('report-cover'));
  assert.ok(reportHtml.includes('<span class="cover-eyebrow">PACE CAPITAL</span>'));
  assert.ok(reportHtml.includes('<div class="editorial-brand-line">PACE CAPITAL</div>'));
  assert.ok(!reportHtml.includes('RITMO'));
  assert.ok(!reportHtml.includes('Ritmo'));
  assert.ok(reportHtml.includes('id="toggle-report-cover"'));
  assert.ok(reportHtmlNoCover.includes('report-cover cover-excluded'));
  assert.ok(reportHtml.includes('RESUMO EXECUTIVO'));
  assert.ok(reportHtml.includes('ANÁLISE GRÁFICA'));
  assert.ok(reportHtml.includes('DETALHAMENTO OPERACIONAL'));
  assert.ok(reportHtml.includes('PARÂMETROS E TRIBUTAÇÃO'));
  assert.ok(!reportHtml.includes('editorial-callout'));
  assert.ok(reportHtml.includes('ritmo-legend-bar'));
  assert.ok(reportHtml.includes('semantic-card'));
  assert.ok(!reportHtml.includes('signature-card'));
  assert.ok(!reportHtml.includes('official-disclaimer-banner'));

  // Verifica agrupamento em 6 colunas na tabela consolidada e 7 no detalhamento
  assert.ok(reportHtml.includes('BTG: -R$'));
  assert.ok(reportHtml.includes('Imp. Pace: -R$'));
  assert.ok(reportHtml.includes('<th class="num">Valor / Taxa</th>'));
  assert.ok(reportHtml.includes('<th class="num">Receita Bruta</th>'));
  assert.ok(reportHtml.includes('chart-card-donut'));

  const printCss = readFileSync(new URL('../styles/print.css', import.meta.url), 'utf8');
  assert.match(printCss, /@page\s*\{[^}]*size:\s*A4\s+portrait\s*;/);
  assert.match(printCss, /@page\s+cover-page\s*\{[^}]*margin:\s*0\s*;/);
  assert.match(printCss, /margin:\s*10mm\s*;/);
  assert.match(printCss, /report-cover[\s\S]*page:\s*cover-page/);
  assert.match(printCss, /report-cover[\s\S]*border-radius:\s*0/);
  assert.match(printCss, /report-cover[\s\S]*break-after:\s*page/);
  assert.match(printCss, /chart-card-donut[\s\S]*break-inside:\s*avoid/);

  // Verifica navbar limpa (Limpar + Imprimir / PDF à direita) e Exportar Excel (CSV) no relatório
  const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const navActionsMatch = indexHtml.match(/<div class="navbar-actions">([\s\S]*?)<\/div>/);
  assert.ok(navActionsMatch, 'navbar-actions presente em index.html');
  const navButtons = navActionsMatch[1].match(/<button\b/g) ?? [];
  assert.equal(navButtons.length, 2);
  assert.ok(!navActionsMatch[1].includes('id="btn-nav-load-sample"'));
  assert.ok(navActionsMatch[1].includes('id="btn-clear-all"'));
  assert.ok(navActionsMatch[1].includes('id="btn-print-report"'));
  assert.ok(indexHtml.includes('id="meta-periodo-mes"'));
  assert.ok(indexHtml.includes('id="meta-periodo-ano"'));
  assert.ok(indexHtml.includes('id="btn-register-month"'));
  assert.ok(reportHtml.includes('Exportar Excel (CSV)'));
  assert.ok(reportHtml.includes('Evolução Anual Mês a Mês'));
  assert.ok(reportHtml.includes('id="btn_visualizar_relatorio_on"'));
  assert.ok(reportHtml.includes('id="btn_visualizar_relatorio_off"'));
  assert.ok(!reportHtml.includes('CARGA TRIBUTÁRIA ESTIMADA'));
  assert.ok(!reportHtml.includes('Decomposição da Receita Bruta'));
});

test('analytics-report: sistema clonado de Preview Modal e Download PDF folha a folha (html2canvas + jsPDF + Chart.js)', () => {
  const store = createProductionStore();
  store.loadSampleData();
  store.registerMonth('2026-12');

  const indexHtml = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(indexHtml.includes('id="area-relatorio"'));
  assert.ok(indexHtml.includes('top: -9999px'));
  assert.ok(indexHtml.includes('id="modal-preview"'));
  assert.ok(indexHtml.includes('id="modal-preview-titulo"'));
  assert.ok(indexHtml.includes('id="btn_fechar_preview_pdf"'));
  assert.ok(indexHtml.includes('id="btn_download_pdf_final"'));
  assert.ok(indexHtml.includes('id="modal-body-pdf"'));
  assert.ok(indexHtml.includes('chart.js'));
  assert.ok(indexHtml.includes('html2canvas'));
  assert.ok(indexHtml.includes('jspdf'));

  const notes = [
    { id: 'n-1', pagina: 2, conteudo: 'Nota <script>alert(1)</script> da página 2' },
  ];
  const pdfPagesHtml = renderPdfReportPages(store.getState(), notes);

  // Verifica páginas A4 (.pagina, .capa, .nova-pagina, data-ocultar-modo-off="true")
  assert.ok(pdfPagesHtml.includes('class="pagina capa"'));
  assert.ok(pdfPagesHtml.includes('class="pagina nova-pagina" data-pagina="2"'));
  assert.ok(pdfPagesHtml.includes('class="pagina nova-pagina" data-pagina="3"'));
  assert.ok(pdfPagesHtml.includes('class="pagina nova-pagina" data-pagina="4"'));
  assert.ok(pdfPagesHtml.includes('data-pagina="5" data-ocultar-modo-off="true"'));
  assert.ok(pdfPagesHtml.includes('data-pagina="6" data-ocultar-modo-off="true"'));
  assert.ok(pdfPagesHtml.includes('class="header-relatorio"'));
  assert.ok(pdfPagesHtml.includes('class="footer-relatorio"'));
  assert.ok(pdfPagesHtml.includes('class="container-notas-pagina" data-pagina="2"'));
  assert.ok(pdfPagesHtml.includes('class="btn-add-nota-pagina no-print"'));
  assert.ok(pdfPagesHtml.includes('data-chart="category-bar" data-width="640" data-height="195"'));
  assert.ok(!pdfPagesHtml.includes('data-chart="waterfall-bar"'));
  assert.ok(!pdfPagesHtml.includes('CARGA TRIBUTÁRIA ESTIMADA'));
  assert.ok(!pdfPagesHtml.includes('Decomposição da Receita Bruta'));
  assert.ok(pdfPagesHtml.includes('data-chart="category-donut" data-width="200" data-height="200"'));
  assert.ok(pdfPagesHtml.includes('data-chart="annual-line" data-width="640" data-height="320"'));
  assert.ok(pdfPagesHtml.includes('class="pdf-chart-legend-col"'));
  assert.ok(!pdfPagesHtml.includes('editorial-callout'));

  // Escape seguro XSS nas notas editáveis
  const notesHtml = renderPageNotesHtml(notes, 2);
  assert.ok(notesHtml.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
  assert.ok(!notesHtml.includes('<script>alert(1)</script>'));
  assert.ok(notesHtml.includes('class="btn-delete-nota no-print"'));

  // Legenda customizada do donut omite categorias com valor 0
  const legendHtml = renderPdfDonutLegendHtml(buildAnalyticsData(store.getConsolidated()).categories);
  assert.ok(legendHtml.includes('Renda Fixa Terceiros'));
  assert.ok(legendHtml.includes('Renda Variável'));
  assert.ok(!legendHtml.includes('Renda Fixa BTG'));
  assert.ok(!legendHtml.includes('COE'));

  // CSS do modal e modo de exportação A4 exato (794px x 1123px) — garante que #modal-preview NÃO tenha .no-print
  assert.ok(!indexHtml.includes('class="modal-preview no-print"'));
  const mainCss = readFileSync(new URL('../styles/main.css', import.meta.url), 'utf8');
  assert.match(mainCss, /\.modal-preview\s*\{[\s\S]*z-index:\s*999999/);
  assert.match(mainCss, /\.pdf-container\s+\.pagina\s*\{[\s\S]*width:\s*210mm/);
  assert.match(mainCss, /body\.pdf-exporting\s+\.pagina\s*\{[\s\S]*width:\s*794px\s*!important/);
  assert.match(mainCss, /body\.pdf-exporting\s+\.pagina\.capa\s*\{[\s\S]*height:\s*1123px\s*!important/);
  assert.match(mainCss, /body\.pdf-exporting\s+#area-relatorio-clone\s+\.no-print/);
});
