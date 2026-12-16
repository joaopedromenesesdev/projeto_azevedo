/**
 * View unificada de Lançamentos com seletor único das 5 categorias oficiais da planilha,
 * preview instantâneo, seleção opcional de produto do catálogo PDF, toggle ISS RJ/SP
 * e opção de visualizar apenas a categoria selecionada ou todas (AC-001..AC-006, AC-009..AC-011).
 */

import { CATEGORY_IDS, DEFAULT_CATEGORY_RULES, getCategoryRule } from '../core/categories.js';
import { calculateOperation } from '../core/calculator.js';
import { getTaxItemById, getTaxItemsForCategory } from '../core/tax-catalog.js';
import {
  escapeHtml,
  formatCurrency,
  formatDateBR,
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

export function renderCategoryOperationsView({
  categoryId,
  customRules,
  filteredResult,
  formState,
  filters,
  listScope = 'selected',
  countsByCategory = {},
}) {
  const rule = getCategoryRule(categoryId, customRules);
  const catalogOptions = getTaxItemsForCategory(categoryId);
  const selectedCatalogItem = getTaxItemById(formState.taxCatalogId);
  const showIssToggle =
    categoryId === 'renda_variavel' && (!selectedCatalogItem || selectedCatalogItem.issVariavelCorretagem);

  const preview = computeLivePreview(categoryId, formState, customRules);
  const isEditing = Boolean(formState.editingId);
  const showAllCategories = listScope === 'all';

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
      ? `<tr><td colspan="${totalCols}" class="empty-state"><strong>Nenhuma operação encontrada</strong><span>Use o formulário acima para adicionar um novo lançamento em ${escapeHtml(rule.name)}.</span></td></tr>`
      : filteredResult.operations
          .map((op) => {
            const opCat = DEFAULT_CATEGORY_RULES[op.categoryId];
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
            </td>
            <td class="num">${escapeHtml(formatCurrency(op.valor))}</td>
            <td class="num">
              ${escapeHtml(formatPercent(op.taxa))}
              <span class="cell-sub">BTG ${escapeHtml(formatPercent(op.appliedRates.btgTaxRate))}</span>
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
          <span class="badge badge-green">Assessor: ${escapeHtml(formatPercent(rule.advisorSplitRate, 0))}</span>
        </div>
      </div>

      <form id="op-form" class="op-form" novalidate>
        <div class="field">
          <label for="op-cliente">Cliente (opcional)</label>
          <input id="op-cliente" name="cliente" type="text" value="${escapeHtml(formState.cliente)}" placeholder="Ex.: Empresa Alpha" />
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
          <label for="op-produto">Descrição do Produto</label>
          <input id="op-produto" name="produto" type="text" value="${escapeHtml(formState.produto)}" placeholder="Ex.: CDB Banco X / Ações" />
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

        <div class="field">
          <label for="op-valor">Valor (R$) *</label>
          <input id="op-valor" name="valor" type="text" inputmode="numeric" value="${escapeHtml(formState.valorRaw)}" placeholder="Ex.: 1.000.000,00" required />
        </div>

        <div class="field">
          <label for="op-taxa">${escapeHtml(rule.rateLabel)} (%) *</label>
          <input id="op-taxa" name="taxa" type="text" inputmode="decimal" value="${escapeHtml(formState.taxaRaw)}" placeholder="${categoryId === 'renda_variavel' ? 'Ex.: 0,5' : 'Ex.: 2,0'}" required />
        </div>

        <div class="field" style="flex-direction:row;gap:8px;align-items:center;">
          <button type="submit" class="btn btn-primary" style="flex:1;">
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
          <input id="cat-search" class="search-input" type="search" placeholder="Filtrar por cliente ou produto..." value="${escapeHtml(filters.search)}" />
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
              <th>Cliente / Data</th>
              <th>Produto</th>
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
