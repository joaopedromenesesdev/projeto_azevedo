/**
 * Definição oficial das 6 categorias do sistema (5 categorias da planilha
 * "Acompanhamento de Produção -  João.xlsx" + 6ª categoria "Fundos" autorizada via ADR-002).
 * Módulo ES puro (sem dependência de DOM).
 */

export const SPREADSHEET_TAX_NOTICE = '* Projeção aproximada de impostos';

export const CATEGORY_IDS = Object.freeze([
  'rf_terceiros',
  'rf_btg',
  'renda_variavel',
  'op_estruturadas',
  'coe',
  'fundos',
]);

export const DEFAULT_CATEGORY_RULES = Object.freeze({
  rf_terceiros: Object.freeze({
    id: 'rf_terceiros',
    name: 'Renda Fixa Terceiros',
    shortName: 'RF Terceiros',
    rateLabel: 'Fee',
    btgTaxRate: 0.0465,
    btgRepasseRate: 0.5,
    paceTaxRate: 0.2,
    advisorSplitRate: 0.6,
    defaultTaxCatalogId: 'btg-rf-cdb',
    color: '#2563EB',
  }),
  rf_btg: Object.freeze({
    id: 'rf_btg',
    name: 'Renda Fixa BTG',
    shortName: 'RF BTG',
    rateLabel: 'Fee',
    btgTaxRate: 0.0465,
    btgRepasseRate: 1.0,
    paceTaxRate: 0.2,
    advisorSplitRate: 0.6,
    defaultTaxCatalogId: 'btg-rf-titulos-publicos',
    color: '#0a1b37',
  }),
  renda_variavel: Object.freeze({
    id: 'renda_variavel',
    name: 'Renda Variável',
    shortName: 'Renda Variável',
    rateLabel: 'Corretagem',
    btgTaxRate: 0.0665,
    btgRepasseRate: 0.7,
    paceTaxRate: 0.2,
    advisorSplitRate: 0.4,
    defaultTaxCatalogId: 'btg-rv-bolsa',
    color: '#10B981',
  }),
  op_estruturadas: Object.freeze({
    id: 'op_estruturadas',
    name: 'Operações Estruturadas',
    shortName: 'Op. Estruturadas',
    rateLabel: 'Fee',
    btgTaxRate: 0.0965,
    btgRepasseRate: 0.5,
    paceTaxRate: 0.2,
    advisorSplitRate: 0.4,
    defaultTaxCatalogId: 'btg-rv-estruturada',
    color: '#F59E0B',
  }),
  coe: Object.freeze({
    id: 'coe',
    name: 'COE',
    shortName: 'COE',
    rateLabel: 'Fee',
    btgTaxRate: 0.0465,
    btgRepasseRate: 0.5,
    paceTaxRate: 0.2,
    advisorSplitRate: 0.6,
    defaultTaxCatalogId: 'btg-rf-coe',
    color: '#8B5CF6',
  }),
  fundos: Object.freeze({
    id: 'fundos',
    name: 'Fundos',
    shortName: 'Fundos',
    rateLabel: 'ROA Mensal (ROA/12)',
    btgTaxRate: 0.0665,
    btgRepasseRate: 1.0,
    paceTaxRate: 0.2,
    advisorSplitRate: 0.5,
    defaultTaxCatalogId: 'btg-fundos-adm',
    color: '#06B6D4',
  }),
});

/**
 * Retorna cópia mutável das 5 regras padrão da planilha.
 */
export function getDefaultCategoryRules() {
  const clone = {};
  for (const id of CATEGORY_IDS) {
    clone[id] = { ...DEFAULT_CATEGORY_RULES[id] };
  }
  return clone;
}

/**
 * Retorna a regra efetiva de uma categoria, combinando defaults com eventuais customizações (Q-003 / AC-017).
 */
export function getCategoryRule(categoryId, customRules = null) {
  const base = DEFAULT_CATEGORY_RULES[categoryId];
  if (!base) return null;
  const override = customRules && customRules[categoryId] ? customRules[categoryId] : null;
  if (!override) return { ...base };
  return {
    ...base,
    btgTaxRate: override.btgTaxRate ?? base.btgTaxRate,
    btgRepasseRate: override.btgRepasseRate ?? base.btgRepasseRate,
    paceTaxRate: override.paceTaxRate ?? base.paceTaxRate,
    advisorSplitRate: override.advisorSplitRate ?? base.advisorSplitRate,
  };
}
