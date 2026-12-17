/**
 * View do Dashboard Consolidado (KPIs, Tabela espelho da aba "Resultado" e Gráficos SVG).
 * Tabela compacta responsiva: 100% das colunas visíveis lado a lado sem corte horizontal.
 */

import { buildAnalyticsData } from '../core/analytics.js';
import {
  renderAnnualLineChart,
  renderCategoryBarChart,
  renderCategoryDonutChart,
  renderRankingChart,
  renderRevenueWaterfallChart,
} from './charts.js';
import { escapeHtml, formatCurrency, formatPercent } from './formatters.js';

export function renderDashboardView(consolidated, options = {}) {
  const selectedYear = options.year ?? '2026';
  const selectedPeriodoLabel = options.periodoLabel ?? `Dezembro / ${selectedYear}`;
  const monthlyHistory = options.monthlyHistory ?? {};
  const fundsSnapshots = options.fundsSnapshots ?? {};
  const analytics = buildAnalyticsData(consolidated, {
    year: selectedYear,
    monthlyHistory,
    fundsSnapshots,
  });
  const annualSeries = analytics.annualSeries;
  const t = consolidated.totals;
  const effRate = t.receitaBruta > 0 ? t.assessor / t.receitaBruta : 0;

  const rowsHtml = analytics.categories
    .map(
      (cat) => `
      <tr>
        <td class="cell-text-wrap">
          <button type="button" class="cat-link-btn" data-goto-category="${escapeHtml(cat.categoryId)}" title="Abrir Lançamentos em ${escapeHtml(cat.name)}">
            <span class="legend-swatch" style="background:${cat.color}"></span>
            <span>${escapeHtml(cat.name)}</span>
          </button>
        </td>
        <td class="num">${cat.count}</td>
        <td class="num">${escapeHtml(formatCurrency(cat.valor))}</td>
        <td class="num">${escapeHtml(formatCurrency(cat.receitaBruta))}</td>
        <td class="num cell-tax">${escapeHtml(formatCurrency(cat.impostosBtg))}</td>
        <td class="num">${escapeHtml(formatCurrency(cat.repassePaceBruto))}</td>
        <td class="num cell-tax">${escapeHtml(formatCurrency(cat.impostosPace))}</td>
        <td class="num">${escapeHtml(formatCurrency(cat.liquido))}</td>
        <td class="num cell-assessor">${escapeHtml(formatCurrency(cat.assessor))}</td>
        <td class="num">${escapeHtml(formatPercent(cat.shareAssessor, 1))}</td>
      </tr>
    `,
    )
    .join('');

  return `
    <div class="metrics-grid kpi-grid">
      <div class="metric-card kpi-card highlight">
        <div class="metric-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
        </div>
        <div class="metric-info">
          <span class="kpi-label">Resultado Acumulado — Assessor</span>
          <span class="kpi-value valor-card number-font">${escapeHtml(formatCurrency(t.assessor))}</span>
          <span class="kpi-sub">${escapeHtml(formatPercent(effRate))} efetivo sobre Receita Bruta</span>
        </div>
      </div>
      <div class="metric-card kpi-card">
        <div class="metric-icon icon-blue" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/></svg>
        </div>
        <div class="metric-info">
          <span class="kpi-label">Volume Financeiro Total</span>
          <span class="kpi-value valor-card number-font">${escapeHtml(formatCurrency(t.valor))}</span>
          <span class="kpi-sub">${t.count} operaç${t.count === 1 ? 'ão' : 'ões'} nas ${analytics.categories.length} categorias</span>
        </div>
      </div>
      <div class="metric-card kpi-card">
        <div class="metric-icon icon-gold" aria-hidden="true">
          <svg viewBox="0 0 24 24"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
        </div>
        <div class="metric-info">
          <span class="kpi-label">Receita Bruta</span>
          <span class="kpi-value valor-card number-font">${escapeHtml(formatCurrency(t.receitaBruta))}</span>
          <span class="kpi-sub">Repasse Bruto Pace: ${escapeHtml(formatCurrency(t.repassePaceBruto))}</span>
        </div>
      </div>
      <div class="metric-card kpi-card">
        <div class="metric-icon icon-red" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/><path d="m14.5 9.5-5 5"/><path d="m9.5 9.5 5 5"/></svg>
        </div>
        <div class="metric-info">
          <span class="kpi-label">Impostos Estimados (BTG + Pace)</span>
          <span class="kpi-value valor-card number-font negative">${escapeHtml(formatCurrency(t.impostosBtg + t.impostosPace))}</span>
          <span class="kpi-sub">BTG ${escapeHtml(formatCurrency(t.impostosBtg))} · Pace ${escapeHtml(formatCurrency(t.impostosPace))}</span>
        </div>
      </div>
      <div class="metric-card kpi-card">
        <div class="metric-icon icon-green" aria-hidden="true">
          <svg viewBox="0 0 24 24"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/></svg>
        </div>
        <div class="metric-info">
          <span class="kpi-label">Líquido Escritório (Pace)</span>
          <span class="kpi-value valor-card number-font">${escapeHtml(formatCurrency(t.liquido))}</span>
          <span class="kpi-sub">Margem Líquida Pace: ${escapeHtml(formatCurrency(t.margemPace))}</span>
        </div>
      </div>
    </div>

    <div class="panel card-premium">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Resultado Acumulado por Categoria</h2>
          <p class="panel-subtitle">Espelho em tempo real da aba "Resultado" da planilha. Clique em uma categoria para abrir Lançamentos já pré-selecionada.</p>
        </div>
        <div class="toolbar-group">
          <button type="button" class="btn btn-accent btn-sm" id="dash-btn-lancamentos">+ Novo Lançamento</button>
          <button type="button" class="btn btn-primary btn-sm" id="dash-btn-report">Abrir Relatório Final</button>
        </div>
      </div>

      <div class="table-wrap-fit">
        <table class="table-compact">
          <thead>
            <tr>
              <th>Categoria</th>
              <th class="num">Qtd.</th>
              <th class="num">Volume</th>
              <th class="num">Rec. Bruta</th>
              <th class="num">Imp. BTG</th>
              <th class="num">Repasse Pace</th>
              <th class="num">Imp. Pace</th>
              <th class="num">Líquido</th>
              <th class="num">Assessor</th>
              <th class="num">Part. %</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
          <tfoot>
            <tr>
              <td>Total Consolidado</td>
              <td class="num">${t.count}</td>
              <td class="num">${escapeHtml(formatCurrency(t.valor))}</td>
              <td class="num">${escapeHtml(formatCurrency(t.receitaBruta))}</td>
              <td class="num cell-tax">${escapeHtml(formatCurrency(t.impostosBtg))}</td>
              <td class="num">${escapeHtml(formatCurrency(t.repassePaceBruto))}</td>
              <td class="num cell-tax">${escapeHtml(formatCurrency(t.impostosPace))}</td>
              <td class="num">${escapeHtml(formatCurrency(t.liquido))}</td>
              <td class="num cell-assessor">${escapeHtml(formatCurrency(t.assessor))}</td>
              <td class="num">${t.assessor > 0 ? '100,0%' : '0,0%'}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <div class="grid-2">
      <div class="panel chart-card">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Comissão do Assessor por Categoria</h3>
            <p class="panel-subtitle">Comparativo absoluto e participação percentual.</p>
          </div>
        </div>
        ${renderCategoryBarChart(analytics.categories)}
      </div>

      <div class="panel chart-card">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Decomposição da Receita Bruta</h3>
            <p class="panel-subtitle">Fluxo completo: Impostos BTG → Retenção → Impostos Pace → Margem Pace → Assessor.</p>
          </div>
        </div>
        ${renderRevenueWaterfallChart(analytics.waterfall)}
      </div>
    </div>

    <div class="grid-2">
      <div class="panel chart-card">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Participação por Categoria (Donut)</h3>
            <p class="panel-subtitle">Mix da remuneração acumulada do assessor.</p>
          </div>
        </div>
        ${renderCategoryDonutChart(analytics.categories)}
      </div>

      <div class="panel chart-card">
        <div class="panel-header">
          <div>
            <h3 class="panel-title">Top Clientes por Comissão</h3>
            <p class="panel-subtitle">Ranking das maiores contribuições no período.</p>
          </div>
        </div>
        ${renderRankingChart(analytics.rankings.byClient, 'Nenhum cliente lançado ainda')}
      </div>
    </div>

    <div class="panel chart-card annual-line-card">
      <div class="panel-header">
        <div>
          <h3 class="panel-title">Evolução Anual Mês a Mês — Ganhos do Assessor (${escapeHtml(annualSeries.year)})</h3>
          <p class="panel-subtitle">Exibe meses registrados e projeta automaticamente Fundos recorrentes ativos até o vencimento.</p>
        </div>
        <button type="button" class="btn btn-success btn-sm" id="dash-btn-register-month">
          Registrar ${escapeHtml(selectedPeriodoLabel)}
        </button>
      </div>
      ${renderAnnualLineChart(annualSeries)}
    </div>
  `;
}
