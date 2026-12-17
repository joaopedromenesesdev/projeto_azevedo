/**
 * Construtor do modelo estruturado do Relatório Final Executivo (AC-016).
 * Módulo ES puro (sem dependência de DOM — testável no node --test e renderizado em report-view.js).
 */

import { CATEGORY_IDS, SPREADSHEET_TAX_NOTICE, getCategoryRule } from './categories.js';
import { calculateConsolidatedResult } from './calculator.js';
import { buildAnalyticsData } from './analytics.js';
import { TAX_CATALOG_FOOTNOTES } from './tax-catalog.js';
import { createDefaultMetadata } from './store.js';

function safeRatio(part, total) {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return 0;
  return part / total;
}

/**
 * Monta todos os blocos de dados exigidos no Relatório Executivo imprimível/PDF.
 */
export function buildExecutiveReport({
  operations = [],
  customRules = null,
  metadata = null,
  monthlyHistory = {},
  fundsSnapshots = {},
  generatedAt = new Date().toISOString(),
} = {}) {
  const meta = {
    ...createDefaultMetadata(),
    ...(metadata || {}),
  };

  const consolidated = calculateConsolidatedResult(operations, customRules);
  const yearMatch = String(meta.periodo ?? '').match(/\b(20\d{2})\b/);
  const reportYear = yearMatch ? yearMatch[1] : '2026';
  const analytics = buildAnalyticsData(consolidated, {
    year: reportYear,
    monthlyHistory,
    fundsSnapshots,
  });
  const t = consolidated.totals;

  const kpis = {
    operacoes: t.count,
    volumeTotal: t.valor,
    receitaBruta: t.receitaBruta,
    impostosBtg: t.impostosBtg,
    repassePaceBruto: t.repassePaceBruto,
    retencaoBtg: t.retencaoBtg,
    impostosPace: t.impostosPace,
    liquidoPace: t.liquido,
    comissaoAssessor: t.assessor,
    margemPace: t.margemPace,
    taxaEfetivaAssessorSobreBruta: safeRatio(t.assessor, t.receitaBruta),
    cargaTributariaTotal: t.impostosBtg + t.impostosPace,
    aliquotaEfetivaTotal: safeRatio(t.impostosBtg + t.impostosPace, t.receitaBruta),
  };

  const consolidatedRows = CATEGORY_IDS.map((categoryId) => {
    const summary = consolidated.byCategory[categoryId];
    return {
      categoryId,
      name: summary.name,
      shortName: summary.shortName,
      rateLabel: summary.rateLabel,
      count: summary.totals.count,
      valor: summary.totals.valor,
      receitaBruta: summary.totals.receitaBruta,
      impostosBtg: summary.totals.impostosBtg,
      repassePaceBruto: summary.totals.repassePaceBruto,
      impostosPace: summary.totals.impostosPace,
      liquido: summary.totals.liquido,
      assessor: summary.totals.assessor,
      shareAssessor: safeRatio(summary.totals.assessor, t.assessor),
      rule: summary.rule,
    };
  });

  const categoryDetails = consolidated.categoryList.map((summary) => ({
    categoryId: summary.categoryId,
    name: summary.name,
    rateLabel: summary.rateLabel,
    rule: summary.rule,
    operations: summary.operations,
    totals: summary.totals,
  }));

  // Referência de parâmetros e alíquotas aplicadas por categoria
  const appliedTaxReference = CATEGORY_IDS.map((categoryId) => {
    const rule = getCategoryRule(categoryId, customRules);
    const opsInCat = consolidated.byCategory[categoryId].operations;
    const distinctBtgRates = [
      ...new Set(opsInCat.map((op) => Number(op.appliedRates.btgTaxRate.toFixed(6)))),
    ];
    return {
      categoryId,
      name: rule.name,
      defaultBtgTaxRate: rule.btgTaxRate,
      appliedBtgTaxRates: distinctBtgRates.length > 0 ? distinctBtgRates : [rule.btgTaxRate],
      btgRepasseRate: rule.btgRepasseRate,
      paceTaxRate: rule.paceTaxRate,
      advisorSplitRate: rule.advisorSplitRate,
    };
  });

  return {
    header: {
      titulo: meta.titulo,
      assessor: meta.assessor || 'Não informado',
      periodo: meta.periodo || 'Período atual',
      generatedAt,
    },
    kpis,
    consolidatedRows,
    totalRow: {
      label: 'Total',
      count: t.count,
      valor: t.valor,
      receitaBruta: t.receitaBruta,
      impostosBtg: t.impostosBtg,
      repassePaceBruto: t.repassePaceBruto,
      impostosPace: t.impostosPace,
      liquido: t.liquido,
      assessor: t.assessor,
      shareAssessor: t.assessor > 0 ? 1 : 0,
    },
    categoryDetails,
    appliedTaxReference,
    analytics,
    notices: {
      spreadsheetNotice: SPREADSHEET_TAX_NOTICE,
      btgFootnotes: [...TAX_CATALOG_FOOTNOTES],
    },
  };
}
