/**
 * View do Catálogo Oficial de Tributação por Produto BTG + Simulador RJ/SP (AC-008, AC-009).
 */

import {
  BTG_ENTITIES,
  TAX_CATALOG_FOOTNOTES,
  filterTaxCatalog,
  getTaxCatalogMarkets,
  getTaxItemById,
  resolveCatalogTaxRate,
} from '../core/tax-catalog.js';
import { CATEGORY_IDS, DEFAULT_CATEGORY_RULES } from '../core/categories.js';
import { simulateTaxScenario } from '../core/calculator.js';
import { escapeHtml, formatCurrency, formatPercent } from './formatters.js';

export function renderTaxCatalogView({ filters, simState, customRules }) {
  const markets = getTaxCatalogMarkets();
  const items = filterTaxCatalog(filters);
  const selectedItem = getTaxItemById(simState.taxCatalogId) ?? items[0] ?? getTaxItemById('btg-rv-bolsa');

  const resolvedRate = resolveCatalogTaxRate(selectedItem, simState.issMunicipio);
  const simCategoryId = simState.categoryId || selectedItem?.mappedCategoryId || 'renda_variavel';

  let simHtml = '';
  if (selectedItem && Number.isFinite(simState.valor) && simState.valor >= 0 && Number.isFinite(simState.taxa) && simState.taxa >= 0 && simState.taxa <= 1) {
    const simResult = simulateTaxScenario(
      {
        categoryId: simCategoryId,
        valor: simState.valor,
        taxa: simState.taxa,
      },
      {
        taxCatalogId: selectedItem.id,
        issMunicipio: selectedItem.issVariavelCorretagem ? simState.issMunicipio : null,
        label: `${selectedItem.produto} (${resolvedRate.filial})`,
      },
      customRules,
    );

    const deltaClass = simResult.delta.assessor < -1e-9 ? 'negative' : simResult.delta.assessor > 1e-9 ? 'positive' : '';
    const deltaSign = simResult.delta.assessor > 0 ? '+' : '';

    simHtml = `
      <div class="sim-compare">
        <div class="sim-card">
          <div class="kpi-label">Padrão da Categoria (${escapeHtml(DEFAULT_CATEGORY_RULES[simCategoryId].shortName)})</div>
          <div style="margin-top:6px;font-size:12.5px;color:#64748b;">
            Alíquota BTG: <strong>${escapeHtml(formatPercent(simResult.base.appliedRates.btgTaxRate))}</strong>
          </div>
          <div style="margin-top:4px;font-size:13px;">Impostos BTG: <strong class="num cell-tax">${escapeHtml(formatCurrency(simResult.base.impostosBtg))}</strong></div>
          <div style="font-size:13px;">Líquido Pace: <strong class="num">${escapeHtml(formatCurrency(simResult.base.liquido))}</strong></div>
          <div style="font-size:15px;margin-top:6px;">Assessor: <strong class="num cell-assessor">${escapeHtml(formatCurrency(simResult.base.assessor))}</strong></div>
        </div>
        <div class="sim-card">
          <div class="kpi-label">Simulado: ${escapeHtml(selectedItem.produto)} (${escapeHtml(resolvedRate.filial)})</div>
          <div style="margin-top:6px;font-size:12.5px;color:#64748b;">
            PIS ${escapeHtml(formatPercent(resolvedRate.pis))} + COFINS ${escapeHtml(formatPercent(resolvedRate.cofins))} + ISS ${escapeHtml(formatPercent(resolvedRate.iss))} = <strong>${escapeHtml(formatPercent(resolvedRate.total))}</strong>
          </div>
          <div style="margin-top:4px;font-size:13px;">Impostos BTG: <strong class="num cell-tax">${escapeHtml(formatCurrency(simResult.simulated.impostosBtg))}</strong></div>
          <div style="font-size:13px;">Líquido Pace: <strong class="num">${escapeHtml(formatCurrency(simResult.simulated.liquido))}</strong></div>
          <div style="font-size:15px;margin-top:6px;">Assessor: <strong class="num cell-assessor">${escapeHtml(formatCurrency(simResult.simulated.assessor))}</strong></div>
        </div>
        <div class="sim-card delta">
          <div class="kpi-label">Impacto (Delta Simulado − Padrão)</div>
          <div style="margin-top:6px;font-size:12.5px;color:#64748b;">
            Diferença de alíquota: <strong>${simResult.delta.btgTaxRate >= 0 ? '+' : ''}${escapeHtml(formatPercent(simResult.delta.btgTaxRate))}</strong>
          </div>
          <div style="margin-top:4px;font-size:13px;">Δ Impostos BTG: <strong class="num">${simResult.delta.impostosBtg >= 0 ? '+' : ''}${escapeHtml(formatCurrency(simResult.delta.impostosBtg))}</strong></div>
          <div style="font-size:13px;">Δ Líquido Pace: <strong class="num">${simResult.delta.liquido >= 0 ? '+' : ''}${escapeHtml(formatCurrency(simResult.delta.liquido))}</strong></div>
          <div style="font-size:15px;margin-top:6px;">Δ Assessor: <strong class="num ${deltaClass}">${deltaSign}${escapeHtml(formatCurrency(simResult.delta.assessor))}</strong></div>
        </div>
      </div>
    `;
  }

  const rowsHtml =
    items.length === 0
      ? `<tr><td colspan="8" class="empty-state">Nenhum produto encontrado para os filtros aplicados.</td></tr>`
      : items
          .map(
            (item) => `
          <tr>
            <td><strong>${escapeHtml(item.entidade)}</strong></td>
            <td><span class="badge badge-navy">${escapeHtml(item.mercado)}</span></td>
            <td>
              ${escapeHtml(item.produto)}
              ${item.issVariavelCorretagem ? '<span class="badge badge-gold" title="Nota *: ISS pode variar entre 2% (RJ) e 5% (SP)">ISS 2%–5%*</span>' : ''}
            </td>
            <td><span class="badge ${item.filial === 'RJ' ? 'badge-blue' : 'badge-gold'}">${escapeHtml(item.filial)}</span></td>
            <td class="num">${escapeHtml(formatPercent(item.pis))}</td>
            <td class="num">${escapeHtml(formatPercent(item.cofins))}</td>
            <td class="num">${escapeHtml(formatPercent(item.iss, 0))}</td>
            <td class="num"><strong>${escapeHtml(formatPercent(item.total))}</strong></td>
          </tr>
        `,
          )
          .join('');

  return `
    <div class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Simulador de Impacto Tributário (PDF BTG × Planilha)</h2>
          <p class="panel-subtitle">Compare qualquer produto do catálogo BTG ou teste a variação de ISS de corretagem (RJ 2% vs SP 5%) sem alterar suas regras padrão.</p>
        </div>
      </div>
      <div class="sim-box">
        <div class="op-form" style="margin-bottom:0;padding:0;border:none;background:transparent;">
          <div class="field field-wide">
            <label for="sim-product">Produto do Catálogo BTG</label>
            <select id="sim-product">
              ${filterTaxCatalog({})
                .map(
                  (it) =>
                    `<option value="${escapeHtml(it.id)}" ${selectedItem && it.id === selectedItem.id ? 'selected' : ''}>${escapeHtml(it.produto)} — ${escapeHtml(it.entidade)} (${escapeHtml(it.filial)} · ${escapeHtml(formatPercent(it.total))})</option>`,
                )
                .join('')}
            </select>
          </div>
          <div class="field">
            <label for="sim-category">Regra de Repasse/Split</label>
            <select id="sim-category">
              ${CATEGORY_IDS.map(
                (cid) =>
                  `<option value="${cid}" ${simCategoryId === cid ? 'selected' : ''}>${escapeHtml(DEFAULT_CATEGORY_RULES[cid].shortName)}</option>`,
              ).join('')}
            </select>
          </div>
          <div class="field">
            <label for="sim-municipio">Município ISS (Corretagem*)</label>
            <select id="sim-municipio" ${selectedItem?.issVariavelCorretagem ? '' : 'disabled'}>
              <option value="RJ" ${simState.issMunicipio === 'RJ' ? 'selected' : ''}>RJ — ISS 2% (Total 6,65%)</option>
              <option value="SP" ${simState.issMunicipio === 'SP' ? 'selected' : ''}>SP — ISS 5% (Total 9,65%)</option>
            </select>
          </div>
          <div class="field">
            <label for="sim-valor">Valor Simulado (R$)</label>
            <input id="sim-valor" type="text" inputmode="numeric" value="${escapeHtml(String(simState.valorRaw))}" placeholder="100.000,00" />
          </div>
          <div class="field">
            <label for="sim-taxa">Fee / Corretagem (%)</label>
            <input id="sim-taxa" type="text" value="${escapeHtml(String(simState.taxaRaw))}" placeholder="0,5" />
          </div>
        </div>
        ${simHtml}
      </div>
    </div>

    <div class="panel">
      <div class="panel-header">
        <div>
          <h2 class="panel-title">Tabela Oficial: Tributação por Produto BTG</h2>
          <p class="panel-subtitle">Exibindo ${items.length} de 17 produtos oficiais nas 4 entidades BTG Pactual.</p>
        </div>
      </div>

      <div class="toolbar">
        <div class="toolbar-group">
          <input id="tax-search" class="search-input" type="search" placeholder="Buscar produto, mercado ou entidade..." value="${escapeHtml(filters.search)}" />
          <select id="tax-filter-entity" class="search-input" style="min-width:190px;">
            <option value="">Todas as entidades (4)</option>
            ${BTG_ENTITIES.map((ent) => `<option value="${escapeHtml(ent)}" ${filters.entidade === ent ? 'selected' : ''}>${escapeHtml(ent)}</option>`).join('')}
          </select>
          <select id="tax-filter-market" class="search-input" style="min-width:150px;">
            <option value="">Todos os mercados</option>
            ${markets.map((m) => `<option value="${escapeHtml(m)}" ${filters.mercado === m ? 'selected' : ''}>${escapeHtml(m)}</option>`).join('')}
          </select>
          <select id="tax-filter-branch" class="search-input" style="min-width:110px;">
            <option value="">RJ e SP</option>
            <option value="RJ" ${filters.filial === 'RJ' ? 'selected' : ''}>Filial RJ</option>
            <option value="SP" ${filters.filial === 'SP' ? 'selected' : ''}>Filial SP</option>
          </select>
        </div>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Entidade BTG</th>
              <th>Mercado</th>
              <th>Produto</th>
              <th>Filial</th>
              <th class="num">PIS</th>
              <th class="num">COFINS</th>
              <th class="num">ISS</th>
              <th class="num">Total</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
          </tbody>
        </table>
      </div>

      <div class="footnotes-box">
        ${TAX_CATALOG_FOOTNOTES.map((note) => `<p>${escapeHtml(note)}</p>`).join('')}
      </div>
    </div>
  `;
}
