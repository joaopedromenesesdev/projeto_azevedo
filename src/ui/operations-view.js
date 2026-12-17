/**
 * View unificada de Lançamentos com seletor único das 6 categorias oficiais
 * (5 categorias da planilha + 6ª categoria Fundos), card destacado de importação CSV Power BI BTG,
 * input direto de % do Assessor, preview instantâneo, produto do catálogo PDF e toggle ISS RJ/SP.
 */

import { CATEGORY_IDS, DEFAULT_CATEGORY_RULES, getCategoryRule } from '../core/categories.js';
import { calculateOperation } from '../core/calculator.js';
import { getTaxItemById, getTaxItemsForCategory } from '../core/tax-catalog.js';
import {
  escapeHtml,
  formatCurrency,
  formatDateBR,
  formatNumber,
  formatPercent,
  parseNumberInput,
  parsePercentInput,
} from './formatters.js';

export function computeLivePreview(categoryId, formState, customRules) {
  const valor = parseNumberInput(formState.valorRaw);
  const taxa = parsePercentInput(formState.taxaRaw);
  if (!Number.isFinite(valor) || valor < 0 || !Number.isFinite(taxa) || taxa < 0 || taxa > 1) {
    return null;
  }
  try {
    return calculateOperation(
      {
        categoryId,
        valor,
        taxa,
        taxCatalogId: formState.taxCatalogId || null,
        issMunicipio: formState.issMunicipio || null,
      },
      customRules,
    );
  } catch {
    return null;
  }
}

/**
 * Renderiza o card destacado "Importar Planilha de Fundos (Power BI BTG)" (AC-021, AC-024, AC-025).
 * Todos os textos oriundos do CSV (Fundo, Categoria, ISIN, Liquidez) passam por escapeHtml.
 */
export function renderFundsImportCard({
  fundRule,
  fundsImportState = {},
  existingFundsCount = 0,
}) {
  const splitPctValue =
    fundsImportState.advisorSplitRaw !== undefined && fundsImportState.advisorSplitRaw !== null
      ? String(fundsImportState.advisorSplitRaw)
      : String(Number((fundRule.advisorSplitRate * 100).toFixed(2)));
  const importMode = fundsImportState.mode === 'append' ? 'append' : 'replace';
  const showPasteArea = Boolean(fundsImportState.showPasteArea);
  const pasteText = fundsImportState.pasteText ?? '';
  const fileName = fundsImportState.fileName ?? '';
  const preview = fundsImportState.preview ?? null;
  const lastLaunchSummary = fundsImportState.lastLaunchSummary ?? null;
  const errorMsg = fundsImportState.error ?? '';

  const previewSectionHtml = preview
    ? `
      <div class="funds-preview-box" id="funds-preview-box" aria-live="polite">
        <div class="funds-stats-grid">
          <div class="funds-stat-pill">
            <span>Fundos lidos na planilha</span>
            <strong class="number-font">${preview.stats.totalFundsRead}</strong>
          </div>
          <div class="funds-stat-pill pill-success">
            <span>Com ROA (geram resultado)</span>
            <strong class="number-font">${preview.stats.eligibleCount}</strong>
            <small>${escapeHtml(formatCurrency(preview.stats.eligibleValorAlocado))}</small>
          </div>
          <div class="funds-stat-pill pill-muted">
            <span>Sem ROA (sem resultado)</span>
            <strong class="number-font">${preview.stats.skippedNoRoaCount}</strong>
            <small>${escapeHtml(formatCurrency(preview.stats.skippedValorAlocado))} ignorados</small>
          </div>
          <div class="funds-stat-pill pill-info">
            <span>Linha TOTAL / Filtros ignorados</span>
            <strong class="number-font">${preview.stats.totalRowsIgnored} total · ${preview.stats.filterRowsIgnored} filtro${preview.stats.filterRowsIgnored === 1 ? '' : 's'}</strong>
            <small>${preview.stats.totalRowValor > 0 ? `Total ${escapeHtml(formatCurrency(preview.stats.totalRowValor))} não duplicado` : 'Sem duplicação de total'}</small>
          </div>
        </div>

        <div class="live-preview funds-live-totals" id="funds-import-totals">
          <div class="live-preview-item">
            <span>Volume Elegível (${preview.totals.count} fundos)</span>
            <strong>${escapeHtml(formatCurrency(preview.totals.valor))}</strong>
          </div>
          <div class="live-preview-item">
            <span>Receita Bruta (ROA / 12)</span>
            <strong>${escapeHtml(formatCurrency(preview.totals.receitaBruta))}</strong>
          </div>
          <div class="live-preview-item">
            <span>Impostos BTG (${escapeHtml(formatPercent(preview.appliedRule.btgTaxRate))})</span>
            <strong class="cell-tax">${escapeHtml(formatCurrency(preview.totals.impostosBtg))}</strong>
          </div>
          <div class="live-preview-item">
            <span>Repasse Pace (${escapeHtml(formatPercent(preview.appliedRule.btgRepasseRate, 0))})</span>
            <strong>${escapeHtml(formatCurrency(preview.totals.repassePaceBruto))}</strong>
          </div>
          <div class="live-preview-item">
            <span>Impostos Pace (${escapeHtml(formatPercent(preview.appliedRule.paceTaxRate, 0))})</span>
            <strong class="cell-tax">${escapeHtml(formatCurrency(preview.totals.impostosPace))}</strong>
          </div>
          <div class="live-preview-item">
            <span>Líquido Pace</span>
            <strong>${escapeHtml(formatCurrency(preview.totals.liquido))}</strong>
          </div>
          <div class="live-preview-item em">
            <span>Assessor (${escapeHtml(formatPercent(preview.appliedRule.advisorSplitRate, 2))})</span>
            <strong>${escapeHtml(formatCurrency(preview.totals.assessor))}</strong>
          </div>
        </div>

        <div class="funds-launch-bar">
          <div class="funds-mode-group" role="radiogroup" aria-label="Modo de lançamento em Fundos">
            <label class="funds-radio-pill ${importMode === 'replace' ? 'active' : ''}">
              <input type="radio" name="funds-import-mode" value="replace" ${importMode === 'replace' ? 'checked' : ''} />
              <span>Substituir lançamentos anteriores de Fundos${existingFundsCount > 0 ? ` (${existingFundsCount})` : ''}</span>
            </label>
            <label class="funds-radio-pill ${importMode === 'append' ? 'active' : ''}">
              <input type="radio" name="funds-import-mode" value="append" ${importMode === 'append' ? 'checked' : ''} />
              <span>Acrescentar aos existentes</span>
            </label>
          </div>
          <div class="toolbar-group">
            <button type="button" id="btn-clear-funds-preview" class="btn btn-outline btn-sm">Descartar prévia</button>
            <button type="button" id="btn-launch-funds" class="btn btn-success" ${preview.totals.count === 0 ? 'disabled' : ''}>
              Lançar Automaticamente (${preview.totals.count} fundo${preview.totals.count === 1 ? '' : 's'})
            </button>
          </div>
        </div>

        ${
          preview.items.length > 0
            ? `
          <details class="funds-details-block">
            <summary>Ver pré-visualização detalhada dos ${preview.items.length} fundos com ROA (&gt; 0)</summary>
            <div class="table-wrap-fit" style="margin-top:10px;">
              <table class="table-compact">
                <thead>
                  <tr>
                    <th>Fundo / ISIN</th>
                    <th>Subcategoria</th>
                    <th class="num">Valor Alocado</th>
                    <th class="num">ROA ADM / Mensal</th>
                    <th class="num">Rec. Bruta</th>
                    <th class="num">Líquido Pace</th>
                    <th class="num">Assessor</th>
                  </tr>
                </thead>
                <tbody>
                  ${preview.items
                    .map(
                      ({ fund, calc }) => `
                    <tr>
                      <td class="cell-text-wrap">
                        <strong>${escapeHtml(fund.fundo)}</strong>
                        ${
                          fund.isin || fund.liquidezMax
                            ? `<span class="cell-sub">${escapeHtml([fund.isin, fund.liquidezMax].filter(Boolean).join(' · '))}</span>`
                            : ''
                        }
                      </td>
                      <td class="cell-text-wrap">${escapeHtml(fund.categoria || 'Fundos BTG')}</td>
                      <td class="num">${escapeHtml(formatCurrency(fund.valorAlocado))}</td>
                      <td class="num">
                        ${escapeHtml(formatPercent(fund.taxaMensal, 4))}
                        <span class="cell-sub">ROA ${escapeHtml(formatPercent(fund.roaAdm, 2))} a.a.</span>
                      </td>
                      <td class="num">${escapeHtml(formatCurrency(calc.receitaBruta))}</td>
                      <td class="num">${escapeHtml(formatCurrency(calc.liquido))}</td>
                      <td class="num cell-assessor">${escapeHtml(formatCurrency(calc.assessor))}</td>
                    </tr>
                  `,
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </details>
        `
            : ''
        }

        ${
          preview.skippedNoRoaFunds.length > 0
            ? `
          <details class="funds-details-block funds-details-muted">
            <summary>Ver os ${preview.skippedNoRoaFunds.length} fundos sem ROA (ignorados — sem atribuição de resultado)</summary>
            <div class="table-wrap-fit" style="margin-top:10px;">
              <table class="table-compact">
                <thead>
                  <tr>
                    <th>Fundo / ISIN</th>
                    <th>Subcategoria</th>
                    <th class="num">Valor Alocado</th>
                    <th>Motivo</th>
                  </tr>
                </thead>
                <tbody>
                  ${preview.skippedNoRoaFunds
                    .map(
                      (fund) => `
                    <tr>
                      <td class="cell-text-wrap">
                        <strong>${escapeHtml(fund.fundo)}</strong>
                        ${
                          fund.isin || fund.liquidezMax
                            ? `<span class="cell-sub">${escapeHtml([fund.isin, fund.liquidezMax].filter(Boolean).join(' · '))}</span>`
                            : ''
                        }
                      </td>
                      <td class="cell-text-wrap">${escapeHtml(fund.categoria || '—')}</td>
                      <td class="num">${escapeHtml(formatCurrency(fund.valorAlocado))}</td>
                      <td><span class="badge badge-gold">Sem ROA ADM — sem resultado</span></td>
                    </tr>
                  `,
                    )
                    .join('')}
                </tbody>
              </table>
            </div>
          </details>
        `
            : ''
        }
      </div>
    `
    : '';

  const lastSummaryBannerHtml =
    !preview && lastLaunchSummary
      ? `
      <div class="funds-last-summary" id="funds-last-summary">
        <strong>Última importação aplicada (${escapeHtml(lastLaunchSummary.fileName || 'CSV Power BI')}):</strong>
        <span>
          ${lastLaunchSummary.importedCount} fundos com ROA lançados
          (${escapeHtml(formatCurrency(lastLaunchSummary.receitaBruta))} bruto · ${escapeHtml(formatCurrency(lastLaunchSummary.liquido))} líquido),
          ${lastLaunchSummary.skippedNoRoaCount} fundos sem ROA ignorados e
          ${lastLaunchSummary.totalRowsIgnored} linha(s) de total descartada(s).
        </span>
      </div>
    `
      : '';

  return `
    <section class="funds-import-card" id="funds-import-card" aria-label="Importar Planilha de Fundos do Power BI BTG">
      <div class="funds-import-header">
        <div>
          <div class="funds-import-eyebrow">AUTOMAÇÃO POWER BI BTG · MENSALIZADO (ROA ADM ÷ 12)</div>
          <h3 class="funds-import-title">Importar Planilha de Fundos (Power BI)</h3>
          <p class="funds-import-sub">
            Suba o arquivo <code>.xlsx</code> (Excel) ou <code>.csv</code> exportado do Power BI BTG. O sistema descarta automaticamente a linha de TOTAL e o bloco de filtros, ignora fundos sem ROA e calcula <strong>ROA ADM / 12</strong> com BTG <strong>${escapeHtml(formatPercent(fundRule.btgTaxRate))}</strong>, Repasse <strong>${escapeHtml(formatPercent(fundRule.btgRepasseRate, 0))}</strong> e Pace <strong>${escapeHtml(formatPercent(fundRule.paceTaxRate, 0))}</strong>.
          </p>
        </div>
        <div class="funds-split-box">
          <label for="funds-advisor-split">% do Assessor (Fundos)</label>
          <div class="funds-split-input-wrap">
            <input
              id="funds-advisor-split"
              name="fundsAdvisorSplit"
              type="text"
              inputmode="decimal"
              autocomplete="off"
              value="${escapeHtml(splitPctValue)}"
              placeholder="Ex.: 50"
              aria-label="Porcentagem do assessor para Fundos"
            />
            <span class="funds-split-suffix">%</span>
          </div>
          <small>Recalcula preview e lançamentos de Fundos em tempo real</small>
        </div>
      </div>

      <div class="funds-upload-row">
        <label class="funds-file-drop" for="funds-csv-file">
          <input
            id="funds-csv-file"
            type="file"
            accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/plain"
          />
          <span class="funds-file-btn">Escolher arquivo .XLSX ou .CSV</span>
          <span class="funds-file-name" id="funds-csv-filename">
            ${fileName ? escapeHtml(fileName) : 'Nenhum arquivo selecionado (Excel .xlsx ou .csv do Power BI BTG)'}
          </span>
        </label>

        <button type="button" id="btn-toggle-paste-csv" class="btn btn-outline btn-sm">
          ${showPasteArea ? 'Ocultar campo de colar CSV' : 'Ou colar CSV manualmente'}
        </button>
      </div>

      ${
        showPasteArea
          ? `
        <div class="funds-paste-box">
          <label for="funds-csv-paste">Cole o conteúdo CSV exportado do Power BI (com cabeçalho ROA ADM, Fundo, Valor Alocado...)</label>
          <textarea
            id="funds-csv-paste"
            rows="5"
            placeholder="ROA ADM,ROA PERF,Fundo,Valor Alocado,Qtd Cotistas,Categoria,Liquidez Max,ISIN&#10;0.0018,0.04,ABS HIDRA FIC FM PCO,43202.1,1,Inflação,D+31,-"
          >${escapeHtml(pasteText)}</textarea>
          <div class="toolbar-group" style="justify-content:flex-end;">
            <button type="button" id="btn-parse-pasted-csv" class="btn btn-primary btn-sm">Pré-visualizar CSV colado</button>
          </div>
        </div>
      `
          : ''
      }

      ${
        errorMsg
          ? `<div class="alert-banner error" role="alert" style="margin-top:12px;margin-bottom:0;"><span>${escapeHtml(errorMsg)}</span></div>`
          : ''
      }

      ${previewSectionHtml}
      ${lastSummaryBannerHtml}
    </section>
  `;
}

export function renderCategoryOperationsView({
  categoryId,
  customRules,
  filteredResult,
  formState,
  filters,
  listScope = 'selected',
  countsByCategory = {},
  fundsImportState = {},
}) {
  const rule = getCategoryRule(categoryId, customRules);
  const fundRule = getCategoryRule('fundos', customRules);
  const catalogOptions = getTaxItemsForCategory(categoryId);
  const selectedCatalogItem = getTaxItemById(formState.taxCatalogId);
  const showIssToggle =
    categoryId === 'renda_variavel' && (!selectedCatalogItem || selectedCatalogItem.issVariavelCorretagem);

  const preview = computeLivePreview(categoryId, formState, customRules);
  const isEditing = Boolean(formState.editingId);
  const showAllCategories = listScope === 'all';
  const isFundosSelected = categoryId === 'fundos';

  const previewHtml = preview
    ? `
      <div class="live-preview" id="live-preview-strip" aria-live="polite">
        <div class="live-preview-item">
          <span>Receita Bruta</span>
          <strong>${escapeHtml(formatCurrency(preview.receitaBruta))}</strong>
        </div>
        <div class="live-preview-item">
          <span>Impostos BTG (${escapeHtml(formatPercent(preview.appliedRates.btgTaxRate))})</span>
          <strong class="cell-tax">${escapeHtml(formatCurrency(preview.impostosBtg))}</strong>
        </div>
        <div class="live-preview-item">
          <span>Repasse Pace (${escapeHtml(formatPercent(preview.appliedRates.btgRepasseRate, 0))})</span>
          <strong>${escapeHtml(formatCurrency(preview.repassePaceBruto))}</strong>
        </div>
        <div class="live-preview-item">
          <span>Impostos Pace (${escapeHtml(formatPercent(preview.appliedRates.paceTaxRate, 0))})</span>
          <strong class="cell-tax">${escapeHtml(formatCurrency(preview.impostosPace))}</strong>
        </div>
        <div class="live-preview-item">
          <span>Líquido Pace</span>
          <strong>${escapeHtml(formatCurrency(preview.liquido))}</strong>
        </div>
        <div class="live-preview-item em">
          <span>Assessor (${escapeHtml(formatPercent(preview.appliedRates.advisorSplitRate, 0))})</span>
          <strong>${escapeHtml(formatCurrency(preview.assessor))}</strong>
        </div>
      </div>
    `
    : `
      <div class="live-preview" id="live-preview-strip" aria-live="polite">
        <div class="live-preview-item">
          <span>Pré-visualização em tempo real</span>
          <strong style="color:#64748b;font-weight:500;">Informe Valor e ${escapeHtml(rule.rateLabel)} válidos para calcular instantaneamente.</strong>
        </div>
      </div>
    `;

  const totalCols = showAllCategories ? 11 : 10;

  const rowsHtml =
    filteredResult.operations.length === 0
      ? `<tr><td colspan="${totalCols}" class="empty-state"><strong>Nenhuma operação encontrada</strong><span>${isFundosSelected ? 'Importe a planilha CSV do Power BI acima ou use o formulário para adicionar um lançamento manual em Fundos.' : `Use o formulário acima para adicionar um novo lançamento em ${escapeHtml(rule.name)}.`}</span></td></tr>`
      : filteredResult.operations
          .map((op) => {
            const opCat = DEFAULT_CATEGORY_RULES[op.categoryId];
            const isFundOp = op.categoryId === 'fundos';
            const rateDecimals = isFundOp ? 4 : 2;
            const fundExtraMeta = [op.isin, op.liquidez].filter(Boolean).join(' · ');
            const vencBadgeHtml = isFundOp
              ? op.vencimento
                ? `<span class="badge badge-gold">Venc. ${escapeHtml(op.vencimento.split('-').reverse().join('/'))}</span>`
                : '<span class="badge badge-cyan">Recorrente</span>'
              : '';
            return `
          <tr>
            ${
              showAllCategories
                ? `<td><span class="badge badge-navy">${escapeHtml(opCat?.shortName ?? op.categoryId)}</span></td>`
                : ''
            }
            <td class="cell-text-wrap">
              <strong>${escapeHtml(op.cliente || '—')}</strong>
              ${op.data ? `<span class="cell-sub">${escapeHtml(formatDateBR(op.data))}</span>` : ''}
            </td>
            <td class="cell-text-wrap">
              ${escapeHtml(op.produto || '—')}
              ${op.issMunicipio ? `<span class="badge badge-gold">${escapeHtml(op.issMunicipio)}</span>` : ''}
              ${vencBadgeHtml}
              ${fundExtraMeta ? `<span class="cell-sub">${escapeHtml(fundExtraMeta)}</span>` : ''}
            </td>
            <td class="num">${escapeHtml(formatCurrency(op.valor))}</td>
            <td class="num">
              ${escapeHtml(formatPercent(op.taxa, rateDecimals))}
              <span class="cell-sub">${
                op.roaAdmAnual
                  ? `ROA ${escapeHtml(formatPercent(op.roaAdmAnual, 2))} a.a. · BTG ${escapeHtml(formatPercent(op.appliedRates.btgTaxRate))}`
                  : `BTG ${escapeHtml(formatPercent(op.appliedRates.btgTaxRate))}`
              }</span>
            </td>
            <td class="num">${escapeHtml(formatCurrency(op.receitaBruta))}</td>
            <td class="num cell-tax">${escapeHtml(formatCurrency(op.impostosBtg))}</td>
            <td class="num cell-tax">${escapeHtml(formatCurrency(op.impostosPace))}</td>
            <td class="num">${escapeHtml(formatCurrency(op.liquido))}</td>
            <td class="num cell-assessor">${escapeHtml(formatCurrency(op.assessor))}</td>
            <td class="num">
              <div class="row-actions">
                <button type="button" class="btn btn-outline btn-sm" data-action="edit" data-id="${escapeHtml(op.id)}" title="Editar">Editar</button>
                <button type="button" class="btn btn-outline btn-sm" data-action="duplicate" data-id="${escapeHtml(op.id)}" title="Duplicar">Dup.</button>
                <button type="button" class="btn btn-danger-ghost btn-sm" data-action="delete" data-id="${escapeHtml(op.id)}" title="Excluir">✕</button>
              </div>
            </td>
          </tr>
        `;
          })
          .join('');

  const fundsSectionHtml = isFundosSelected
    ? renderFundsImportCard({
        fundRule,
        fundsImportState,
        existingFundsCount: countsByCategory.fundos ?? 0,
      })
    : `
      <div class="funds-shortcut-bar">
        <div>
          <strong>Planilha de Fundos do Power BI BTG?</strong>
          <span>Importe o arquivo Excel (<code>.xlsx</code>) ou <code>.csv</code> com mensalização automática (ROA ADM ÷ 12) e input direto de % do assessor.</span>
        </div>
        <button type="button" id="btn-open-funds-import" class="btn btn-gold btn-sm">
          Importar Planilha de Fundos (.XLSX / .CSV)
        </button>
      </div>
    `;

  return `
    <div class="panel">
      <div class="category-selector-bar">
        <div class="category-selector-control">
          <label for="lancamento-category">Categoria de Operação *</label>
          <select id="lancamento-category" class="category-select" required aria-label="Selecione a categoria de operação">
            ${CATEGORY_IDS.map((cid) => {
              const c = DEFAULT_CATEGORY_RULES[cid];
              const qtd = countsByCategory[cid] ?? 0;
              return `<option value="${escapeHtml(cid)}" ${cid === categoryId ? 'selected' : ''}>${escapeHtml(c.name)} (${qtd})</option>`;
            }).join('')}
          </select>
        </div>

        <div class="category-rules-pills" aria-label="Regras ativas da categoria selecionada">
          <span class="badge badge-blue">BTG: ${escapeHtml(formatPercent(rule.btgTaxRate))}</span>
          <span class="badge badge-navy">Repasse: ${escapeHtml(formatPercent(rule.btgRepasseRate, 0))}</span>
          <span class="badge badge-gold">Pace aprox.: ${escapeHtml(formatPercent(rule.paceTaxRate, 0))}</span>
          <span class="badge badge-green">Assessor: ${escapeHtml(formatPercent(rule.advisorSplitRate, 2))}</span>
        </div>
      </div>

      ${fundsSectionHtml}

      <form id="op-form" class="op-form" novalidate>
        <div class="field">
          <label for="op-cliente">${isFundosSelected ? 'Subcategoria / Cliente (opcional)' : 'Cliente (opcional)'}</label>
          <input id="op-cliente" name="cliente" type="text" value="${escapeHtml(formState.cliente)}" placeholder="${isFundosSelected ? 'Ex.: Crédito Pós / Inflação' : 'Ex.: Empresa Alpha'}" />
        </div>

        <div class="field">
          <label for="op-tax-catalog">Produto PDF BTG (opcional)</label>
          <select id="op-tax-catalog" name="taxCatalogId">
            <option value="">Padrão da categoria (${escapeHtml(formatPercent(rule.btgTaxRate))})</option>
            ${catalogOptions
              .map(
                (item) =>
                  `<option value="${escapeHtml(item.id)}" ${formState.taxCatalogId === item.id ? 'selected' : ''}>${escapeHtml(item.produto)} (${escapeHtml(item.filial)} · ${escapeHtml(formatPercent(item.total))})</option>`,
              )
              .join('')}
          </select>
        </div>

        <div class="field">
          <label for="op-produto">${isFundosSelected ? 'Nome do Fundo' : 'Descrição do Produto'}</label>
          <input id="op-produto" name="produto" type="text" value="${escapeHtml(formState.produto)}" placeholder="${isFundosSelected ? 'Ex.: ABS HIDRA FIC FM PCO' : 'Ex.: CDB Banco X / Ações'}" />
        </div>

        ${
          showIssToggle
            ? `
          <div class="field">
            <label for="op-iss-municipio">ISS Corretagem*</label>
            <select id="op-iss-municipio" name="issMunicipio">
              <option value="RJ" ${(formState.issMunicipio || 'RJ') === 'RJ' ? 'selected' : ''}>RJ (2% → 6,65%)</option>
              <option value="SP" ${formState.issMunicipio === 'SP' ? 'selected' : ''}>SP (5% → 9,65%)</option>
            </select>
          </div>
        `
            : ''
        }

        <div class="field">
          <label for="op-data">Data (opcional)</label>
          <input id="op-data" name="data" type="date" value="${escapeHtml(formState.data)}" />
        </div>

        ${
          isFundosSelected
            ? `
          <div class="field">
            <label for="op-vencimento">Vencimento (opcional)</label>
            <input id="op-vencimento" name="vencimento" type="month" value="${escapeHtml(formState.vencimento || '')}" title="Deixe em branco para recorrência contínua (prazo indeterminado)" />
          </div>
        `
            : ''
        }

        <div class="field">
          <label for="op-valor">${isFundosSelected ? 'Valor Alocado (R$) *' : 'Valor (R$) *'}</label>
          <input id="op-valor" name="valor" type="text" inputmode="numeric" value="${escapeHtml(formState.valorRaw)}" placeholder="Ex.: 1.000.000,00" required />
        </div>

        <div class="field">
          <label for="op-taxa">${escapeHtml(rule.rateLabel)} (%) *</label>
          <input id="op-taxa" name="taxa" type="text" inputmode="decimal" value="${escapeHtml(formState.taxaRaw)}" placeholder="${categoryId === 'renda_variavel' ? 'Ex.: 0,5' : isFundosSelected ? 'Ex.: 0,015' : 'Ex.: 2,0'}" required />
        </div>

        <div class="field field-actions${isEditing ? ' is-editing' : ''}">
          <button type="submit" class="btn btn-primary">
            ${isEditing ? 'Salvar Alteração' : '+ Adicionar Operação'}
          </button>
          ${isEditing ? '<button type="button" id="btn-cancel-edit" class="btn btn-outline">Cancelar</button>' : ''}
        </div>
      </form>

      ${previewHtml}

      <div class="toolbar">
        <div class="toolbar-group">
          <select id="cat-list-scope" class="search-input" style="min-width:210px;" aria-label="Escopo da listagem">
            <option value="selected" ${!showAllCategories ? 'selected' : ''}>Mostrar apenas: ${escapeHtml(rule.shortName)}</option>
            <option value="all" ${showAllCategories ? 'selected' : ''}>Mostrar todas as categorias</option>
          </select>
          <input id="cat-search" class="search-input" type="search" placeholder="Filtrar por cliente, fundo ou produto..." value="${escapeHtml(filters.search)}" />
          <input id="cat-date-from" class="search-input" style="min-width:135px;" type="date" value="${escapeHtml(filters.dateFrom)}" title="Data inicial" />
          <input id="cat-date-to" class="search-input" style="min-width:135px;" type="date" value="${escapeHtml(filters.dateTo)}" title="Data final" />
          ${
            filters.search || filters.dateFrom || filters.dateTo
              ? '<button type="button" id="btn-clear-cat-filters" class="btn btn-outline btn-sm">Limpar filtros</button>'
              : ''
          }
        </div>
        <div class="toolbar-group" style="font-size:12.5px;color:#64748b;">
          Total Assessor exibido: <strong style="color:#059669;font-size:14px;" class="num">${escapeHtml(formatCurrency(filteredResult.totals.assessor))}</strong>
        </div>
      </div>

      <div class="table-wrap-fit">
        <table class="table-compact">
          <thead>
            <tr>
              ${showAllCategories ? '<th>Categoria</th>' : ''}
              <th>${isFundosSelected ? 'Subcat. / Data' : 'Cliente / Data'}</th>
              <th>${isFundosSelected ? 'Fundo / ISIN' : 'Produto'}</th>
              <th class="num">Valor</th>
              <th class="num">${escapeHtml(showAllCategories ? 'Taxa / BTG' : `${rule.rateLabel} / BTG`)}</th>
              <th class="num">Rec. Bruta</th>
              <th class="num">Imp. BTG</th>
              <th class="num">Imp. Pace</th>
              <th class="num">Líquido</th>
              <th class="num">Assessor</th>
              <th class="num">Ações</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
          <tfoot>
            <tr>
              <td colspan="${showAllCategories ? 3 : 2}">Subtotal (${filteredResult.totals.count} registro${filteredResult.totals.count === 1 ? '' : 's'})</td>
              <td class="num">${escapeHtml(formatCurrency(filteredResult.totals.valor))}</td>
              <td></td>
              <td class="num">${escapeHtml(formatCurrency(filteredResult.totals.receitaBruta))}</td>
              <td class="num cell-tax">${escapeHtml(formatCurrency(filteredResult.totals.impostosBtg))}</td>
              <td class="num cell-tax">${escapeHtml(formatCurrency(filteredResult.totals.impostosPace))}</td>
              <td class="num">${escapeHtml(formatCurrency(filteredResult.totals.liquido))}</td>
              <td class="num cell-assessor">${escapeHtml(formatCurrency(filteredResult.totals.assessor))}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  `;
}
