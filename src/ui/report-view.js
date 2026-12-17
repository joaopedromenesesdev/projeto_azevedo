/**
 * View do Relatório Final Executivo no padrão editorial Ritmo Wealth Pro / Pace Capital (AC-016).
 * Inclui Capa Institucional (toggleável no PDF), cabeçalhos e rodapés editoriais,
 * resumo executivo amplo, gráficos Ritmo, cartões semânticos com borda esquerda de 4px,
 * bloco final de assinatura e banner oficial de avisos tributários.
 */

import { DEFAULT_CATEGORY_RULES } from '../core/categories.js';
import { buildExecutiveReport } from '../core/report-model.js';
import {
  renderAnnualLineChart,
  renderCategoryBarChart,
  renderCategoryDonutChart,
  renderPdfDonutLegendHtml,
} from './charts.js';
import {
  escapeHtml,
  formatCurrency,
  formatDateBR,
  formatPercent,
} from './formatters.js';

function renderEditorialHeader(sectionLabel) {
  return `
    <div class="editorial-page-header">
      <div class="editorial-brand-line">PACE CAPITAL</div>
      <div class="editorial-section-sub">${escapeHtml(sectionLabel)}</div>
    </div>
  `;
}

function renderEditorialFooter(assessor, periodo, emissionDate) {
  return `
    <footer class="editorial-page-footer">
      <span>Relatório de Produção Pace Capital · Assessor: ${escapeHtml(assessor)}</span>
      <span>${escapeHtml(periodo)} · ${escapeHtml(emissionDate)}</span>
    </footer>
  `;
}

export function renderReportView(state, options = {}) {
  const includeCover = options.includeCover !== false;

  const report = buildExecutiveReport({
    operations: state.operations,
    customRules: state.customRules,
    metadata: state.metadata,
    monthlyHistory: state.monthlyHistory ?? {},
    fundsSnapshots: state.fundsSnapshots ?? {},
  });

  const emissionDate = new Date(report.header.generatedAt).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const summaryRowsHtml = report.consolidatedRows
    .map(
      (row) => `
      <tr>
        <td class="cell-text-wrap">
          <strong>${escapeHtml(row.name)}</strong>
          <span class="cell-sub">${row.count} op. · ${escapeHtml(formatPercent(row.shareAssessor, 1))} part.</span>
        </td>
        <td class="num">${escapeHtml(formatCurrency(row.valor))}</td>
        <td class="num">
          <strong>${escapeHtml(formatCurrency(row.receitaBruta))}</strong>
          <span class="cell-sub cell-tax">BTG: -${escapeHtml(formatCurrency(row.impostosBtg))}</span>
        </td>
        <td class="num">
          <strong>${escapeHtml(formatCurrency(row.repassePaceBruto))}</strong>
          <span class="cell-sub cell-tax">Imp. Pace: -${escapeHtml(formatCurrency(row.impostosPace))}</span>
        </td>
        <td class="num">${escapeHtml(formatCurrency(row.liquido))}</td>
        <td class="num cell-assessor"><strong>${escapeHtml(formatCurrency(row.assessor))}</strong></td>
      </tr>
    `,
    )
    .join('');

  const taxRefRowsHtml = report.appliedTaxReference
    .map(
      (ref) => `
      <tr>
        <td class="cell-text-wrap"><strong>${escapeHtml(ref.name)}</strong></td>
        <td class="num">${ref.appliedBtgTaxRates.map((r) => escapeHtml(formatPercent(r))).join(' / ')}</td>
        <td class="num">${escapeHtml(formatPercent(ref.btgRepasseRate, 0))}</td>
        <td class="num">${escapeHtml(formatPercent(ref.paceTaxRate, 0))}</td>
        <td class="num">${escapeHtml(formatPercent(ref.advisorSplitRate, 0))}</td>
      </tr>
    `,
    )
    .join('');

  const detailBlocksHtml = report.categoryDetails
    .filter((cat) => cat.operations.length > 0)
    .map((cat) => {
      const accentColor = DEFAULT_CATEGORY_RULES[cat.categoryId]?.color ?? '#0a1b37';
      return `
      <div class="semantic-card report-detail-block" style="border-left-color:${accentColor};">
        <div class="semantic-card-header">
          <div>
            <h4>${escapeHtml(cat.name)}</h4>
            <p class="semantic-card-sub">Base de cálculo conforme regras da categoria e alíquotas BTG aplicadas</p>
          </div>
          <div class="semantic-badges">
            <span class="badge-pill-editorial">${cat.operations.length} OPERAÇ${cat.operations.length === 1 ? 'ÃO' : 'ÕES'}</span>
            <span class="badge-pill-editorial badge-pill-soft">REPASSE ${escapeHtml(formatPercent(cat.rule.btgRepasseRate, 0))}</span>
            <span class="badge-pill-editorial badge-pill-green">SPLIT ${escapeHtml(formatPercent(cat.rule.advisorSplitRate, 0))}</span>
          </div>
        </div>

        <div class="table-wrap-fit">
          <table class="report-table">
            <thead>
              <tr>
                <th>Cliente / Data</th>
                <th>Produto</th>
                <th class="num">Valor / Taxa</th>
                <th class="num">Bruta / BTG</th>
                <th class="num">Repasse / Pace</th>
                <th class="num">Líquido</th>
                <th class="num">Assessor</th>
              </tr>
            </thead>
            <tbody>
              ${cat.operations
                .map(
                  (op) => `
                <tr>
                  <td class="cell-text-wrap">
                    <strong>${escapeHtml(op.cliente || '—')}</strong>
                    ${op.data ? `<span class="cell-sub">${escapeHtml(formatDateBR(op.data))}</span>` : ''}
                  </td>
                  <td class="cell-text-wrap">
                    ${escapeHtml(op.produto || '—')}
                    ${op.issMunicipio ? `<span class="badge badge-gold">${escapeHtml(op.issMunicipio)}</span>` : ''}
                  </td>
                  <td class="num">
                    <strong>${escapeHtml(formatCurrency(op.valor))}</strong>
                    <span class="cell-sub">${escapeHtml(cat.rateLabel)} ${escapeHtml(formatPercent(op.taxa, cat.categoryId === 'fundos' ? 4 : 2))}${op.roaAdmAnual ? ` · ROA ${escapeHtml(formatPercent(op.roaAdmAnual, 2))} a.a.` : ''} · BTG ${escapeHtml(formatPercent(op.appliedRates.btgTaxRate))}</span>
                  </td>
                  <td class="num">
                    <strong>${escapeHtml(formatCurrency(op.receitaBruta))}</strong>
                    <span class="cell-sub cell-tax">BTG: -${escapeHtml(formatCurrency(op.impostosBtg))}</span>
                  </td>
                  <td class="num">
                    <strong>${escapeHtml(formatCurrency(op.repassePaceBruto))}</strong>
                    <span class="cell-sub cell-tax">Imp. Pace: -${escapeHtml(formatCurrency(op.impostosPace))}</span>
                  </td>
                  <td class="num">${escapeHtml(formatCurrency(op.liquido))}</td>
                  <td class="num cell-assessor"><strong>${escapeHtml(formatCurrency(op.assessor))}</strong></td>
                </tr>
              `,
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div class="semantic-summary-subbox">
          <div class="subbox-item">
            <span>Volume</span>
            <strong class="number-font">${escapeHtml(formatCurrency(cat.totals.valor))}</strong>
          </div>
          <div class="subbox-item">
            <span>Receita Bruta</span>
            <strong class="number-font">${escapeHtml(formatCurrency(cat.totals.receitaBruta))}</strong>
          </div>
          <div class="subbox-item">
            <span>Impostos (BTG + Pace)</span>
            <strong class="number-font cell-tax">-${escapeHtml(formatCurrency(cat.totals.impostosBtg + cat.totals.impostosPace))}</strong>
          </div>
          <div class="subbox-item">
            <span>Líquido Pace</span>
            <strong class="number-font">${escapeHtml(formatCurrency(cat.totals.liquido))}</strong>
          </div>
          <div class="subbox-item">
            <span>Comissão Assessor</span>
            <strong class="number-font cell-assessor">${escapeHtml(formatCurrency(cat.totals.assessor))}</strong>
          </div>
        </div>
      </div>
    `;
    })
    .join('');

  return `
    <div class="toolbar no-print">
      <div>
        <h2 class="panel-title">Relatório Final — Pace Capital</h2>
        <p class="panel-subtitle">Visualize o relatório folha a folha em A4, adicione observações por página e baixe o PDF com captura de alta nitidez.</p>
      </div>
      <div class="toolbar-group">
        <label class="cover-toggle-pill" title="Inclui ou remove a capa institucional navy na página 1 do PDF">
          <input id="toggle-report-cover" type="checkbox" ${includeCover ? 'checked' : ''} />
          <span>Incluir capa no PDF</span>
        </label>
        <button id="btn-report-csv" class="btn btn-outline" type="button">Exportar Excel (CSV)</button>
        <button id="btn_visualizar_relatorio_off" class="btn btn-outline" type="button">Preview OFF (Pág. 1–4)</button>
        <button id="btn_visualizar_relatorio_on" class="btn btn-gold" type="button">Preview &amp; Baixar PDF (ON)</button>
      </div>
    </div>

    <article class="report-sheet report-editorial" aria-label="Relatório Final de Acompanhamento de Produção">
      <!-- PÁGINA 1: CAPA INSTITUCIONAL PACE CAPITAL -->
      <section class="report-cover ${includeCover ? '' : 'cover-excluded'}" aria-label="Capa do Relatório">
        <div class="cover-top-badge">
          <span class="cover-eyebrow">PACE CAPITAL</span>
        </div>

        <div class="cover-hero">
          <h1 class="cover-title">Acompanhamento de Produção</h1>
          <div class="cover-gold-divider" aria-hidden="true"></div>
          <p class="cover-subtitle">Consolidação de Receitas, Tributação BTG e Remuneração do Assessor</p>
        </div>

        <div class="cover-footer">
          <span class="cover-period-label">PERÍODO DE REFERÊNCIA</span>
          <strong class="cover-period-value">${escapeHtml(report.header.periodo)}</strong>
          <div class="cover-meta-line">
            <span>EMITIDO EM ${escapeHtml(emissionDate)}</span>
            <span aria-hidden="true">·</span>
            <span>ASSESSOR RESPONSÁVEL: ${escapeHtml(report.header.assessor)}</span>
          </div>
        </div>
      </section>

      <!-- BLOCO EDITORIAL 1: RESUMO EXECUTIVO -->
      <section class="editorial-page-block">
        ${renderEditorialHeader('RESUMO EXECUTIVO')}

        <div class="exec-summary-card">
          <div class="exec-kpi-grid">
            <div class="exec-kpi-item">
              <span class="exec-kpi-label">COMISSÃO TOTAL DO ASSESSOR</span>
              <strong class="exec-kpi-value positive number-font">${escapeHtml(formatCurrency(report.kpis.comissaoAssessor))}</strong>
              <span class="exec-kpi-sub">${escapeHtml(formatPercent(report.kpis.taxaEfetivaAssessorSobreBruta))} efetivo sobre Receita Bruta</span>
            </div>
            <div class="exec-kpi-item">
              <span class="exec-kpi-label">VOLUME FINANCEIRO TOTAL</span>
              <strong class="exec-kpi-value number-font">${escapeHtml(formatCurrency(report.kpis.volumeTotal))}</strong>
              <span class="exec-kpi-sub">${report.kpis.operacoes} operaç${report.kpis.operacoes === 1 ? 'ão' : 'ões'} registrada${report.kpis.operacoes === 1 ? '' : 's'}</span>
            </div>
            <div class="exec-kpi-item">
              <span class="exec-kpi-label">RECEITA BRUTA GERADA</span>
              <strong class="exec-kpi-value number-font">${escapeHtml(formatCurrency(report.kpis.receitaBruta))}</strong>
              <span class="exec-kpi-sub">Líquido Pace: ${escapeHtml(formatCurrency(report.kpis.liquidoPace))}</span>
            </div>
          </div>
        </div>

        <div class="ritmo-table-card">
          <div class="ritmo-card-heading">
            <h3>Resultado Acumulado por Categoria</h3>
            <span>Espelho consolidado das ${report.consolidatedRows.length} categorias oficiais</span>
          </div>
          <div class="table-wrap-fit">
            <table class="report-table">
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th class="num">Volume</th>
                  <th class="num">Receita Bruta</th>
                  <th class="num">Repasse Pace</th>
                  <th class="num">Líquido Pace</th>
                  <th class="num">Assessor</th>
                </tr>
              </thead>
              <tbody>${summaryRowsHtml}</tbody>
              <tfoot>
                <tr>
                  <td>
                    Total Consolidado
                    <span class="cell-sub">${report.totalRow.count} op. · ${escapeHtml(formatPercent(report.totalRow.shareAssessor, 1))} part.</span>
                  </td>
                  <td class="num">${escapeHtml(formatCurrency(report.totalRow.valor))}</td>
                  <td class="num">
                    <strong>${escapeHtml(formatCurrency(report.totalRow.receitaBruta))}</strong>
                    <span class="cell-sub cell-tax">BTG: -${escapeHtml(formatCurrency(report.totalRow.impostosBtg))}</span>
                  </td>
                  <td class="num">
                    <strong>${escapeHtml(formatCurrency(report.totalRow.repassePaceBruto))}</strong>
                    <span class="cell-sub cell-tax">Imp. Pace: -${escapeHtml(formatCurrency(report.totalRow.impostosPace))}</span>
                  </td>
                  <td class="num">${escapeHtml(formatCurrency(report.totalRow.liquido))}</td>
                  <td class="num cell-assessor"><strong>${escapeHtml(formatCurrency(report.totalRow.assessor))}</strong></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        ${renderEditorialFooter(report.header.assessor, report.header.periodo, emissionDate)}
      </section>

      <!-- BLOCO EDITORIAL 2: ANÁLISE GRÁFICA -->
      <section class="editorial-page-block editorial-page-break">
        ${renderEditorialHeader('ANÁLISE GRÁFICA')}

        <div class="report-charts-section">
          <div class="report-charts-row">
            <div class="ritmo-chart-card chart-card">
              <h4 class="ritmo-chart-title">Comissão por Categoria</h4>
              ${renderCategoryBarChart(report.analytics.categories)}
            </div>
          </div>

          <div class="ritmo-chart-card chart-card chart-card-donut">
            <h4 class="ritmo-chart-title">Participação Percentual no Resultado do Assessor</h4>
            ${renderCategoryDonutChart(report.analytics.categories)}
          </div>

          <div class="ritmo-chart-card chart-card annual-line-card">
            <h4 class="ritmo-chart-title">Evolução Anual Mês a Mês — Ganhos do Assessor (${escapeHtml(report.analytics.annualSeries.year)})</h4>
            ${renderAnnualLineChart(report.analytics.annualSeries)}
          </div>
        </div>

        ${renderEditorialFooter(report.header.assessor, report.header.periodo, emissionDate)}
      </section>

      <!-- BLOCO EDITORIAL 3: DETALHAMENTO OPERACIONAL -->
      <section class="editorial-page-block editorial-page-break">
        ${renderEditorialHeader('DETALHAMENTO OPERACIONAL')}

        ${
          detailBlocksHtml ||
          `<div class="ritmo-table-card"><div class="empty-state"><strong>Nenhuma operação lançada neste período.</strong></div></div>`
        }

        ${renderEditorialFooter(report.header.assessor, report.header.periodo, emissionDate)}
      </section>

      <!-- BLOCO EDITORIAL 4: PARÂMETROS, ASSINATURA E AVISOS OFICIAIS -->
      <section class="editorial-page-block">
        ${renderEditorialHeader('PARÂMETROS E TRIBUTAÇÃO')}

        <div class="semantic-card report-ref-section" style="border-left-color:#0a1b37;">
          <div class="semantic-card-header">
            <div>
              <h4>Parâmetros e Referência Tributária Aplicada</h4>
              <p class="semantic-card-sub">Alíquotas BTG (PIS + COFINS + ISS), repasses e splits ativos neste fechamento</p>
            </div>
            <div class="semantic-badges">
              <span class="badge-pill-editorial">${report.appliedTaxReference.length} CATEGORIAS</span>
            </div>
          </div>
          <div class="table-wrap-fit">
            <table class="report-table">
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th class="num">Alíquota(s) BTG</th>
                  <th class="num">Repasse BTG → Pace</th>
                  <th class="num">Impostos Pace (aprox.)</th>
                  <th class="num">Split Assessor</th>
                </tr>
              </thead>
              <tbody>${taxRefRowsHtml}</tbody>
            </table>
          </div>
        </div>

        ${renderEditorialFooter(report.header.assessor, report.header.periodo, emissionDate)}
      </section>
    </article>
  `;
}

/**
 * Renderiza os cards de observações editáveis de uma página específica do PDF.
 */
export function renderPageNotesHtml(notes = [], pageNumber) {
  const pageNotes = (Array.isArray(notes) ? notes : []).filter(
    (n) => Number(n.pagina) === Number(pageNumber),
  );
  if (pageNotes.length === 0) return '';

  return pageNotes
    .map(
      (note) => `
      <div class="nota-pagina-card" data-nota-card-id="${escapeHtml(note.id)}">
        <div class="nota-pagina-header">
          <span class="nota-pagina-label">OBSERVAÇÃO DO ASSESSOR</span>
          <button
            type="button"
            class="btn-delete-nota no-print"
            data-delete-nota-id="${escapeHtml(note.id)}"
            title="Apagar observação"
          >Apagar</button>
        </div>
        <textarea
          class="nota-pagina-textarea"
          data-nota-id="${escapeHtml(note.id)}"
          data-pagina="${escapeHtml(String(pageNumber))}"
          rows="2"
          placeholder="Digite uma observação executiva para esta página..."
        >${escapeHtml(note.conteudo ?? '')}</textarea>
      </div>
    `,
    )
    .join('');
}

function renderPdfPageHeader(sectionLabel) {
  return `
    <div class="header-relatorio">
      <div class="editorial-brand-line">PACE CAPITAL</div>
      <div class="editorial-section-sub">${escapeHtml(sectionLabel)}</div>
    </div>
  `;
}

function renderPdfPageNotesBlock(notes, pageNumber) {
  return `
    <div class="pdf-notes-section">
      <div class="container-notas-pagina" data-pagina="${pageNumber}">
        ${renderPageNotesHtml(notes, pageNumber)}
      </div>
      <div class="add-note-toolbar no-print">
        <button type="button" class="btn-add-nota-pagina no-print" data-pagina="${pageNumber}">
          + Adicionar Observação nesta Página
        </button>
      </div>
    </div>
  `;
}

function renderPdfPageFooter(assessor, periodo, emissionDate, pageLabel) {
  return `
    <div class="footer-relatorio">
      <span>Relatório de Produção Pace Capital · Assessor: <strong data-pdf-field="assessor">${escapeHtml(assessor)}</strong></span>
      <span><span data-pdf-field="periodo">${escapeHtml(periodo)}</span> · <span data-pdf-field="emissionDate">${escapeHtml(emissionDate)}</span> · ${escapeHtml(pageLabel)}</span>
    </div>
  `;
}

/**
 * Renderiza o template A4 folha a folha (.pagina) que alimenta #area-relatorio e é clonado no #modal-preview.
 * Páginas 5 e 6 recebem data-ocultar-modo-off="true" para o modo reduzido (OFF: Páginas 1 a 4).
 */
export function renderPdfReportPages(state, notes = [], options = {}) {
  const includeCover = options.includeCover !== false;
  const report = buildExecutiveReport({
    operations: state.operations,
    customRules: state.customRules,
    metadata: state.metadata,
    monthlyHistory: state.monthlyHistory ?? {},
    fundsSnapshots: state.fundsSnapshots ?? {},
  });

  const emissionDate = new Date(report.header.generatedAt).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });

  const summaryRowsHtml = report.consolidatedRows
    .map(
      (row) => `
      <tr>
        <td class="cell-text-wrap">
          <strong>${escapeHtml(row.name)}</strong>
          <span class="cell-sub">${row.count} op. · ${escapeHtml(formatPercent(row.shareAssessor, 1))} part.</span>
        </td>
        <td class="num">${escapeHtml(formatCurrency(row.valor))}</td>
        <td class="num">
          <strong>${escapeHtml(formatCurrency(row.receitaBruta))}</strong>
          <span class="cell-sub cell-tax">BTG: -${escapeHtml(formatCurrency(row.impostosBtg))}</span>
        </td>
        <td class="num">
          <strong>${escapeHtml(formatCurrency(row.repassePaceBruto))}</strong>
          <span class="cell-sub cell-tax">Imp. Pace: -${escapeHtml(formatCurrency(row.impostosPace))}</span>
        </td>
        <td class="num">${escapeHtml(formatCurrency(row.liquido))}</td>
        <td class="num cell-assessor"><strong>${escapeHtml(formatCurrency(row.assessor))}</strong></td>
      </tr>
    `,
    )
    .join('');

  const taxRefRowsHtml = report.appliedTaxReference
    .map(
      (ref) => `
      <tr>
        <td class="cell-text-wrap"><strong>${escapeHtml(ref.name)}</strong></td>
        <td class="num">${ref.appliedBtgTaxRates.map((r) => escapeHtml(formatPercent(r))).join(' / ')}</td>
        <td class="num">${escapeHtml(formatPercent(ref.btgRepasseRate, 0))}</td>
        <td class="num">${escapeHtml(formatPercent(ref.paceTaxRate, 0))}</td>
        <td class="num">${escapeHtml(formatPercent(ref.advisorSplitRate, 0))}</td>
      </tr>
    `,
    )
    .join('');

  // Cards condicionais paginados (máx. 12 linhas por folha A4 para nunca estourar altura/margens no PDF)
  const hasAnyOps = report.kpis.operacoes > 0;
  const MAX_ROWS_PER_PDF_PAGE = 12;

  function renderPdfDetailCardChunk(cat, opsSlice, { isFirstChunk, isLastChunk, partLabel = '' }) {
    const accentColor = DEFAULT_CATEGORY_RULES[cat.categoryId]?.color ?? '#0a1b37';
    return `
      <div class="semantic-card pdf-semantic-card" style="border-left-color:${accentColor};" data-cat-count="${cat.operations.length}">
        <div class="semantic-card-header">
          <div>
            <h4>${escapeHtml(cat.name)}${partLabel ? ` <span style="font-weight:500;color:#64748b;font-size:11.5px;">${escapeHtml(partLabel)}</span>` : ''}</h4>
            <p class="semantic-card-sub">${isFirstChunk ? 'Regras da categoria e alíquotas BTG aplicadas' : 'Continuação do detalhamento operacional'}</p>
          </div>
          <div class="semantic-badges">
            <span class="badge-pill-editorial">${cat.operations.length} OPERAÇ${cat.operations.length === 1 ? 'ÃO' : 'ÕES'}</span>
            <span class="badge-pill-editorial badge-pill-soft">REPASSE ${escapeHtml(formatPercent(cat.rule.btgRepasseRate, 0))}</span>
            <span class="badge-pill-editorial badge-pill-green">SPLIT ${escapeHtml(formatPercent(cat.rule.advisorSplitRate, 0))}</span>
          </div>
        </div>
        <div class="table-wrap-fit">
          <table class="report-table pdf-compact-table">
            <thead>
              <tr>
                <th>Cliente / Data</th>
                <th>Produto</th>
                <th class="num">Valor / Taxa</th>
                <th class="num">Bruta / BTG</th>
                <th class="num">Repasse / Pace</th>
                <th class="num">Líquido</th>
                <th class="num">Assessor</th>
              </tr>
            </thead>
            <tbody>
              ${opsSlice
                .map(
                  (op) => `
                <tr>
                  <td class="cell-text-wrap">
                    <strong>${escapeHtml(op.cliente || '—')}</strong>
                    ${op.data ? `<span class="cell-sub">${escapeHtml(formatDateBR(op.data))}</span>` : ''}
                  </td>
                  <td class="cell-text-wrap">
                    ${escapeHtml(op.produto || '—')}
                    ${op.issMunicipio ? `<span class="badge badge-gold">${escapeHtml(op.issMunicipio)}</span>` : ''}
                  </td>
                  <td class="num">
                    <strong>${escapeHtml(formatCurrency(op.valor))}</strong>
                    <span class="cell-sub">${escapeHtml(cat.rateLabel)} ${escapeHtml(formatPercent(op.taxa, cat.categoryId === 'fundos' ? 4 : 2))}</span>
                  </td>
                  <td class="num">
                    <strong>${escapeHtml(formatCurrency(op.receitaBruta))}</strong>
                    <span class="cell-sub cell-tax">BTG: -${escapeHtml(formatCurrency(op.impostosBtg))}</span>
                  </td>
                  <td class="num">
                    <strong>${escapeHtml(formatCurrency(op.repassePaceBruto))}</strong>
                    <span class="cell-sub cell-tax">Pace: -${escapeHtml(formatCurrency(op.impostosPace))}</span>
                  </td>
                  <td class="num">${escapeHtml(formatCurrency(op.liquido))}</td>
                  <td class="num cell-assessor"><strong>${escapeHtml(formatCurrency(op.assessor))}</strong></td>
                </tr>
              `,
                )
                .join('')}
            </tbody>
          </table>
        </div>
        ${
          isLastChunk
            ? `
        <div class="semantic-summary-subbox pdf-subbox">
          <div class="subbox-item"><span>Volume</span><strong class="number-font">${escapeHtml(formatCurrency(cat.totals.valor))}</strong></div>
          <div class="subbox-item"><span>Receita Bruta</span><strong class="number-font">${escapeHtml(formatCurrency(cat.totals.receitaBruta))}</strong></div>
          <div class="subbox-item"><span>Impostos</span><strong class="number-font cell-tax">-${escapeHtml(formatCurrency(cat.totals.impostosBtg + cat.totals.impostosPace))}</strong></div>
          <div class="subbox-item"><span>Líquido Pace</span><strong class="number-font">${escapeHtml(formatCurrency(cat.totals.liquido))}</strong></div>
          <div class="subbox-item"><span>Assessor</span><strong class="number-font cell-assessor">${escapeHtml(formatCurrency(cat.totals.assessor))}</strong></div>
        </div>`
            : ''
        }
      </div>
    `;
  }

  const detailPages = [];
  let currentPageHtml = [];
  let currentPageRowCount = 0;

  for (const cat of report.categoryDetails) {
    if (cat.operations.length === 0) continue;
    const totalChunks = Math.ceil(cat.operations.length / MAX_ROWS_PER_PDF_PAGE);
    for (let chunkIdx = 0; chunkIdx < totalChunks; chunkIdx += 1) {
      const slice = cat.operations.slice(
        chunkIdx * MAX_ROWS_PER_PDF_PAGE,
        (chunkIdx + 1) * MAX_ROWS_PER_PDF_PAGE,
      );
      const neededRows = slice.length + 2; // cabeçalho + subbox
      if (currentPageHtml.length > 0 && currentPageRowCount + neededRows > MAX_ROWS_PER_PDF_PAGE + 2) {
        detailPages.push(currentPageHtml.join(''));
        currentPageHtml = [];
        currentPageRowCount = 0;
      }
      currentPageHtml.push(
        renderPdfDetailCardChunk(cat, slice, {
          isFirstChunk: chunkIdx === 0,
          isLastChunk: chunkIdx === totalChunks - 1,
          partLabel: totalChunks > 1 ? `(Parte ${chunkIdx + 1}/${totalChunks})` : '',
        }),
      );
      currentPageRowCount += neededRows;
    }
  }
  if (currentPageHtml.length > 0) {
    detailPages.push(currentPageHtml.join(''));
  }

  const detailPagesHtml =
    detailPages.length === 0
      ? `
    <!-- PÁGINA 5: DETALHAMENTO OPERACIONAL (OCULTA NO MODO OFF) -->
    <div class="pagina nova-pagina" data-pagina="5" data-ocultar-modo-off="true" style="display:none;">
      ${renderPdfPageHeader('DETALHAMENTO OPERACIONAL')}
      ${renderPdfPageNotesBlock(notes, 5)}
      ${renderPdfPageFooter(report.header.assessor, report.header.periodo, emissionDate, 'Pág. 5')}
    </div>`
      : detailPages
          .map(
            (pageContent, idx) => `
    <!-- PÁGINA 5${idx > 0 ? `.${idx + 1}` : ''}: DETALHAMENTO OPERACIONAL (OCULTA NO MODO OFF) -->
    <div class="pagina nova-pagina" data-pagina="${idx === 0 ? '5' : `5-${idx + 1}`}" data-ocultar-modo-off="true" style="${hasAnyOps ? '' : 'display:none;'}">
      ${renderPdfPageHeader(idx === 0 ? 'DETALHAMENTO OPERACIONAL' : 'DETALHAMENTO OPERACIONAL (CONT.)')}
      ${pageContent}
      ${idx === detailPages.length - 1 ? renderPdfPageNotesBlock(notes, 5) : ''}
      ${renderPdfPageFooter(report.header.assessor, report.header.periodo, emissionDate, detailPages.length > 1 ? `Pág. 5.${idx + 1}` : 'Pág. 5')}
    </div>`,
          )
          .join('');

  const annual = report.analytics.annualSeries;
  const registeredChipsHtml =
    (annual.registeredMonths ?? []).length > 0
      ? `
      <div class="registered-months-bar pdf-months-bar">
        <span class="pdf-months-label">MESES REGISTRADOS:</span>
        ${annual.registeredMonths
          .map(
            (m) => `<span class="month-chip">${escapeHtml(m.label)}/${escapeHtml(annual.year)} · ${escapeHtml(formatCurrency(m.assessor))}</span>`,
          )
          .join('')}
      </div>
    `
      : '';

  return `
    <!-- PÁGINA 1: CAPA INSTITUCIONAL -->
    <div class="pagina capa" data-pagina="1" style="${includeCover ? '' : 'display:none;'}">
      <div class="capa-inner">
        <div class="cover-top-badge">
          <span class="cover-eyebrow">PACE CAPITAL</span>
        </div>
        <div class="cover-hero">
          <h1 class="cover-title">Acompanhamento de Produção</h1>
          <div class="cover-gold-divider" aria-hidden="true"></div>
          <p class="cover-subtitle">Consolidação de Receitas, Tributação BTG e Remuneração do Assessor</p>
        </div>
        <div class="cover-footer">
          <span class="cover-period-label">PERÍODO DE REFERÊNCIA</span>
          <strong class="cover-period-value" data-pdf-field="periodo">${escapeHtml(report.header.periodo)}</strong>
          <div class="cover-meta-line">
            <span>EMITIDO EM <span data-pdf-field="emissionDate">${escapeHtml(emissionDate)}</span></span>
            <span aria-hidden="true">·</span>
            <span>ASSESSOR RESPONSÁVEL: <span data-pdf-field="assessor">${escapeHtml(report.header.assessor)}</span></span>
          </div>
        </div>
      </div>
    </div>

    <!-- PÁGINA 2: RESUMO EXECUTIVO -->
    <div class="pagina nova-pagina" data-pagina="2">
      ${renderPdfPageHeader('RESUMO EXECUTIVO')}

      <div class="exec-summary-card pdf-exec-card">
        <div class="exec-kpi-grid pdf-kpi-grid">
          <div class="exec-kpi-item">
            <span class="exec-kpi-label">COMISSÃO TOTAL DO ASSESSOR</span>
            <strong class="exec-kpi-value positive number-font">${escapeHtml(formatCurrency(report.kpis.comissaoAssessor))}</strong>
            <span class="exec-kpi-sub">${escapeHtml(formatPercent(report.kpis.taxaEfetivaAssessorSobreBruta))} efetivo sobre Bruta</span>
          </div>
          <div class="exec-kpi-item">
            <span class="exec-kpi-label">VOLUME FINANCEIRO TOTAL</span>
            <strong class="exec-kpi-value number-font">${escapeHtml(formatCurrency(report.kpis.volumeTotal))}</strong>
            <span class="exec-kpi-sub">${report.kpis.operacoes} operaç${report.kpis.operacoes === 1 ? 'ão' : 'ões'} registrada${report.kpis.operacoes === 1 ? '' : 's'}</span>
          </div>
          <div class="exec-kpi-item">
            <span class="exec-kpi-label">RECEITA BRUTA GERADA</span>
            <strong class="exec-kpi-value number-font">${escapeHtml(formatCurrency(report.kpis.receitaBruta))}</strong>
            <span class="exec-kpi-sub">Líquido Pace: ${escapeHtml(formatCurrency(report.kpis.liquidoPace))}</span>
          </div>
        </div>
      </div>

      <div class="ritmo-table-card pdf-table-card">
        <div class="ritmo-card-heading">
          <h3>Resultado Acumulado por Categoria</h3>
          <span>Espelho consolidado das ${report.consolidatedRows.length} categorias oficiais</span>
        </div>
        <div class="table-wrap-fit">
          <table class="report-table pdf-compact-table">
            <thead>
              <tr>
                <th>Categoria</th>
                <th class="num">Volume</th>
                <th class="num">Receita Bruta</th>
                <th class="num">Repasse Pace</th>
                <th class="num">Líquido Pace</th>
                <th class="num">Assessor</th>
              </tr>
            </thead>
            <tbody>${summaryRowsHtml}</tbody>
            <tfoot>
              <tr>
                <td>
                  Total Consolidado
                  <span class="cell-sub">${report.totalRow.count} op. · ${escapeHtml(formatPercent(report.totalRow.shareAssessor, 1))} part.</span>
                </td>
                <td class="num">${escapeHtml(formatCurrency(report.totalRow.valor))}</td>
                <td class="num">
                  <strong>${escapeHtml(formatCurrency(report.totalRow.receitaBruta))}</strong>
                  <span class="cell-sub cell-tax">BTG: -${escapeHtml(formatCurrency(report.totalRow.impostosBtg))}</span>
                </td>
                <td class="num">
                  <strong>${escapeHtml(formatCurrency(report.totalRow.repassePaceBruto))}</strong>
                  <span class="cell-sub cell-tax">Imp. Pace: -${escapeHtml(formatCurrency(report.totalRow.impostosPace))}</span>
                </td>
                <td class="num">${escapeHtml(formatCurrency(report.totalRow.liquido))}</td>
                <td class="num cell-assessor"><strong>${escapeHtml(formatCurrency(report.totalRow.assessor))}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      ${renderPdfPageNotesBlock(notes, 2)}
      ${renderPdfPageFooter(report.header.assessor, report.header.periodo, emissionDate, 'Pág. 2')}
    </div>

    <!-- PÁGINA 3: ANÁLISE GRÁFICA (CHART.JS EM CANVAS + LEGENDA HTML CUSTOMIZADA) -->
    <div class="pagina nova-pagina" data-pagina="3">
      ${renderPdfPageHeader('ANÁLISE GRÁFICA')}

      <div class="pdf-charts-stack">
        <div class="ritmo-chart-card pdf-chart-card">
          <h4 class="ritmo-chart-title">Comissão por Categoria</h4>
          <div class="pdf-canvas-box">
            <canvas data-chart="category-bar" data-width="640" data-height="195" width="640" height="195" style="width:640px;height:195px;"></canvas>
            <div class="pdf-chart-empty" style="display:none;">Sem produção registrada ainda.</div>
          </div>
        </div>
      </div>

      <div class="ritmo-chart-card pdf-chart-card pdf-donut-card">
        <h4 class="ritmo-chart-title">Participação Percentual no Resultado do Assessor</h4>
        <div class="pdf-donut-row">
          <div class="pdf-donut-canvas-wrap">
            <canvas data-chart="category-donut" data-width="200" data-height="200" width="200" height="200" style="width:200px;height:200px;"></canvas>
            <div class="pdf-chart-empty" style="display:none;">Sem produção positiva no período.</div>
          </div>
          <div class="pdf-chart-legend-col" data-chart-legend="category-donut">
            ${renderPdfDonutLegendHtml(report.analytics.categories)}
          </div>
        </div>
      </div>

      ${renderPdfPageNotesBlock(notes, 3)}
      ${renderPdfPageFooter(report.header.assessor, report.header.periodo, emissionDate, 'Pág. 3')}
    </div>

    <!-- PÁGINA 4: EVOLUÇÃO ANUAL MÊS A MÊS -->
    <div class="pagina nova-pagina" data-pagina="4">
      ${renderPdfPageHeader('EVOLUÇÃO ANUAL')}

      <div class="ritmo-chart-card pdf-chart-card pdf-annual-card">
        <h4 class="ritmo-chart-title">Evolução Anual Mês a Mês — Ganhos do Assessor (${escapeHtml(annual.year)})</h4>
        <div class="annual-summary-strip pdf-annual-strip">
          <div class="annual-stat">
            <span>Total em ${escapeHtml(annual.year)}</span>
            <strong class="number-font">${escapeHtml(formatCurrency(annual.totalAssessor))}</strong>
          </div>
          <div class="annual-stat">
            <span>Média Mensal (${annual.activeMonthsCount} ${annual.activeMonthsCount === 1 ? 'mês ativo' : 'meses ativos'})</span>
            <strong class="number-font">${escapeHtml(formatCurrency(annual.averageActiveMonth))}</strong>
          </div>
          <div class="annual-stat">
            <span>Melhor Mês</span>
            <strong class="number-font" style="color:var(--status-success);">
              ${annual.bestMonth ? `${escapeHtml(annual.bestMonth.fullName)} (${escapeHtml(formatCurrency(annual.bestMonth.assessor))})` : '—'}
            </strong>
          </div>
        </div>
        <div class="pdf-canvas-box pdf-line-box">
          <canvas data-chart="annual-line" data-width="640" data-height="320" width="640" height="320" style="width:640px;height:320px;"></canvas>
          <div class="pdf-chart-empty" style="display:none;">Nenhum mês registrado em ${escapeHtml(annual.year)} via botão "Registrar Mês".</div>
        </div>
        ${registeredChipsHtml}
      </div>

      ${renderPdfPageNotesBlock(notes, 4)}
      ${renderPdfPageFooter(report.header.assessor, report.header.periodo, emissionDate, 'Pág. 4')}
    </div>

    ${detailPagesHtml}

    <!-- PÁGINA 6: PARÂMETROS E TRIBUTAÇÃO (OCULTA NO MODO OFF) -->
    <div class="pagina nova-pagina" data-pagina="6" data-ocultar-modo-off="true">
      ${renderPdfPageHeader('PARÂMETROS E TRIBUTAÇÃO')}

      <div class="semantic-card pdf-semantic-card" style="border-left-color:#0a1b37;">
        <div class="semantic-card-header">
          <div>
            <h4>Parâmetros e Referência Tributária Aplicada</h4>
            <p class="semantic-card-sub">Alíquotas BTG (PIS + COFINS + ISS), repasses e splits ativos neste fechamento</p>
          </div>
          <div class="semantic-badges">
            <span class="badge-pill-editorial">${report.appliedTaxReference.length} CATEGORIAS</span>
          </div>
        </div>
        <div class="table-wrap-fit">
          <table class="report-table pdf-compact-table">
            <thead>
              <tr>
                <th>Categoria</th>
                <th class="num">Alíquota(s) BTG</th>
                <th class="num">Repasse BTG → Pace</th>
                <th class="num">Impostos Pace (aprox.)</th>
                <th class="num">Split Assessor</th>
              </tr>
            </thead>
            <tbody>${taxRefRowsHtml}</tbody>
          </table>
        </div>
      </div>

      ${renderPdfPageNotesBlock(notes, 6)}
      ${renderPdfPageFooter(report.header.assessor, report.header.periodo, emissionDate, 'Pág. 6')}
    </div>
  `;
}

/**
 * Re-hidrata os campos dinâmicos de metadados (assessor, período e data de emissão) dentro de um scope.
 */
export function hydratePdfScopeMetadata(scope, report) {
  if (!scope || !report) return;
  const emissionDate = new Date(report.header.generatedAt).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  scope.querySelectorAll('[data-pdf-field="assessor"]').forEach((el) => {
    el.textContent = report.header.assessor;
  });
  scope.querySelectorAll('[data-pdf-field="periodo"]').forEach((el) => {
    el.textContent = report.header.periodo;
  });
  scope.querySelectorAll('[data-pdf-field="emissionDate"]').forEach((el) => {
    el.textContent = emissionDate;
  });
}
