/**
 * Motor de cálculo financeiro puro do Acompanhamento de Produção.
 * Replica exatamente as fórmulas das 6 abas de "Acompanhamento de Produção -  João.xlsx",
 * preservando precisão IEEE-754 completa nos somatórios (ASM-001).
 * Módulo ES puro (sem dependência de DOM — importável no navegador e no node --test).
 */

import { CATEGORY_IDS, DEFAULT_CATEGORY_RULES, getCategoryRule } from './categories.js';
import { resolveCatalogTaxRate } from './tax-catalog.js';

export class ValidationError extends Error {
  constructor(message, field = null, code = 'VALIDATION_ERROR') {
    super(message);
    this.name = 'ValidationError';
    this.field = field;
    this.code = code;
  }
}

function assertFiniteRate(value, field, label) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new ValidationError(`${label} deve ser um número válido.`, field, 'INVALID_NUMBER');
  }
  if (value < 0 || value > 1) {
    throw new ValidationError(`${label} deve estar entre 0% e 100%.`, field, 'RATE_OUT_OF_RANGE');
  }
}

/**
 * Valida os dados de entrada de uma operação antes do cálculo (AC-006).
 */
export function validateOperationInput(input) {
  if (!input || typeof input !== 'object') {
    throw new ValidationError('Operação inválida: objeto esperado.', 'operation', 'INVALID_INPUT');
  }

  if (!CATEGORY_IDS.includes(input.categoryId)) {
    throw new ValidationError(
      `Categoria inválida: "${input.categoryId}".`,
      'categoryId',
      'INVALID_CATEGORY',
    );
  }

  if (typeof input.valor !== 'number' || !Number.isFinite(input.valor)) {
    throw new ValidationError('Valor da operação deve ser um número válido.', 'valor', 'INVALID_VALUE');
  }
  if (input.valor < 0) {
    throw new ValidationError('Valor da operação não pode ser negativo.', 'valor', 'NEGATIVE_VALUE');
  }

  const rule = DEFAULT_CATEGORY_RULES[input.categoryId];
  assertFiniteRate(input.taxa, 'taxa', rule.rateLabel);

  if (input.btgTaxRateOverride !== undefined && input.btgTaxRateOverride !== null) {
    assertFiniteRate(input.btgTaxRateOverride, 'btgTaxRateOverride', 'Alíquota BTG');
  }

  if (input.roaAdmAnual !== undefined && input.roaAdmAnual !== null) {
    assertFiniteRate(input.roaAdmAnual, 'roaAdmAnual', 'ROA ADM anual');
  }

  if (input.qtdCotistas !== undefined && input.qtdCotistas !== null) {
    if (typeof input.qtdCotistas !== 'number' || !Number.isFinite(input.qtdCotistas) || input.qtdCotistas < 0) {
      throw new ValidationError('Quantidade de cotistas inválida.', 'qtdCotistas', 'INVALID_COTISTAS');
    }
  }

  if (input.vencimento !== undefined && input.vencimento !== null && input.vencimento !== '') {
    if (typeof input.vencimento !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(input.vencimento.trim())) {
      throw new ValidationError(
        'Vencimento inválido. Utilize o formato AAAA-MM (ex.: 2026-12) ou deixe em branco.',
        'vencimento',
        'INVALID_VENCIMENTO',
      );
    }
  }

  return true;
}

/**
 * Valida regras customizadas de uma categoria (AC-017).
 */
export function validateCategoryRulePatch(patch) {
  if (!patch || typeof patch !== 'object') {
    throw new ValidationError('Parâmetros de categoria inválidos.', 'rules', 'INVALID_RULES');
  }
  if (patch.btgTaxRate !== undefined) {
    assertFiniteRate(patch.btgTaxRate, 'btgTaxRate', 'Alíquota BTG');
  }
  if (patch.btgRepasseRate !== undefined) {
    assertFiniteRate(patch.btgRepasseRate, 'btgRepasseRate', 'Repasse BTG');
  }
  if (patch.paceTaxRate !== undefined) {
    assertFiniteRate(patch.paceTaxRate, 'paceTaxRate', 'Impostos Pace');
  }
  if (patch.advisorSplitRate !== undefined) {
    assertFiniteRate(patch.advisorSplitRate, 'advisorSplitRate', 'Split Assessor');
  }
  return true;
}

/**
 * Resolve a alíquota BTG efetiva de uma operação respeitando:
 * 1. btgTaxRateOverride explícito (quando informado)
 * 2. Produto selecionado do catálogo PDF (+ toggle de município RJ/SP para corretagem)
 * 3. Toggle de município RJ/SP na categoria Renda Variável (mesmo sem produto explícito)
 * 4. Alíquota padrão da categoria (ou customizada via painel de parâmetros)
 */
export function resolveEffectiveRates(input, customRules = null) {
  const rule = getCategoryRule(input.categoryId, customRules);
  let btgTaxRate = rule.btgTaxRate;
  let taxSource = 'categoria';
  let taxDetails = null;

  if (input.btgTaxRateOverride !== undefined && input.btgTaxRateOverride !== null) {
    btgTaxRate = input.btgTaxRateOverride;
    taxSource = 'override';
  } else if (input.taxCatalogId) {
    const resolved = resolveCatalogTaxRate(input.taxCatalogId, input.issMunicipio ?? null);
    if (resolved) {
      btgTaxRate = resolved.total;
      taxSource = 'catalogo';
      taxDetails = resolved;
    }
  } else if (
    input.categoryId === 'renda_variavel' &&
    (input.issMunicipio === 'RJ' || input.issMunicipio === 'SP')
  ) {
    const resolved = resolveCatalogTaxRate(rule.defaultTaxCatalogId, input.issMunicipio);
    if (resolved) {
      btgTaxRate = resolved.total;
      taxSource = 'iss_municipio';
      taxDetails = resolved;
    }
  }

  return {
    btgTaxRate,
    btgRepasseRate: rule.btgRepasseRate,
    paceTaxRate: rule.paceTaxRate,
    advisorSplitRate: rule.advisorSplitRate,
    taxSource,
    taxDetails,
  };
}

/**
 * Calcula todos os outputs de uma operação individual conforme as fórmulas da planilha:
 *   F = D * E                     (Receita Bruta)
 *   G = F * btgTaxRate            (Impostos BTG)
 *   BaseRepasse = (F - G) * repasse
 *   H = BaseRepasse * paceTaxRate (Impostos Pace aprox.)
 *   I = BaseRepasse - H           (Líquido)
 *   J = I * advisorSplitRate      (Assessor)
 */
export function calculateOperation(input, customRules = null) {
  validateOperationInput(input);
  const rates = resolveEffectiveRates(input, customRules);

  const receitaBruta = input.valor * input.taxa;
  const impostosBtg = receitaBruta * rates.btgTaxRate;
  const receitaAposBtg = receitaBruta - impostosBtg;
  const repassePaceBruto = receitaAposBtg * rates.btgRepasseRate;
  const retencaoBtg = receitaAposBtg - repassePaceBruto;
  const impostosPace = repassePaceBruto * rates.paceTaxRate;
  const liquido = repassePaceBruto - impostosPace;
  const assessor = liquido * rates.advisorSplitRate;
  const margemPace = liquido - assessor;

  return {
    id: input.id ?? null,
    categoryId: input.categoryId,
    cliente: input.cliente ?? '',
    produto: input.produto ?? '',
    taxCatalogId: input.taxCatalogId ?? null,
    issMunicipio: input.issMunicipio ?? null,
    data: input.data ?? '',
    valor: input.valor,
    taxa: input.taxa,
    ...(input.roaAdmAnual !== undefined && input.roaAdmAnual !== null
      ? { roaAdmAnual: input.roaAdmAnual }
      : {}),
    ...(input.isin ? { isin: String(input.isin) } : {}),
    ...(input.liquidez ? { liquidez: String(input.liquidez) } : {}),
    ...(input.qtdCotistas !== undefined && input.qtdCotistas !== null
      ? { qtdCotistas: input.qtdCotistas }
      : {}),
    ...(typeof input.vencimento === 'string' && input.vencimento.trim()
      ? { vencimento: input.vencimento.trim() }
      : {}),
    receitaBruta,
    impostosBtg,
    receitaAposBtg,
    repassePaceBruto,
    retencaoBtg,
    impostosPace,
    liquido,
    assessor,
    margemPace,
    appliedRates: {
      btgTaxRate: rates.btgTaxRate,
      btgRepasseRate: rates.btgRepasseRate,
      paceTaxRate: rates.paceTaxRate,
      advisorSplitRate: rates.advisorSplitRate,
    },
    taxSource: rates.taxSource,
    taxDetails: rates.taxDetails,
  };
}

/**
 * Simula o impacto de uma alíquota alternativa (ex.: ISS RJ 2% vs SP 5% ou produto do PDF)
 * sem alterar os parâmetros padrão da categoria (AC-009).
 */
export function simulateTaxScenario(input, scenario = {}, customRules = null) {
  const baseInput = {
    ...input,
    taxCatalogId: null,
    issMunicipio: null,
    btgTaxRateOverride: undefined,
  };
  const base = calculateOperation(baseInput, customRules);

  const simInput = {
    ...input,
    taxCatalogId: scenario.taxCatalogId ?? input.taxCatalogId ?? null,
    issMunicipio: scenario.issMunicipio ?? input.issMunicipio ?? null,
    btgTaxRateOverride:
      scenario.btgTaxRate !== undefined ? scenario.btgTaxRate : input.btgTaxRateOverride,
  };
  const simulated = calculateOperation(simInput, customRules);

  return {
    label: scenario.label ?? 'Simulação tributária',
    base,
    simulated,
    delta: {
      btgTaxRate: simulated.appliedRates.btgTaxRate - base.appliedRates.btgTaxRate,
      impostosBtg: simulated.impostosBtg - base.impostosBtg,
      impostosPace: simulated.impostosPace - base.impostosPace,
      liquido: simulated.liquido - base.liquido,
      assessor: simulated.assessor - base.assessor,
      margemPace: simulated.margemPace - base.margemPace,
    },
  };
}

function createEmptyTotals() {
  return {
    count: 0,
    valor: 0,
    receitaBruta: 0,
    impostosBtg: 0,
    receitaAposBtg: 0,
    repassePaceBruto: 0,
    retencaoBtg: 0,
    impostosPace: 0,
    liquido: 0,
    assessor: 0,
    margemPace: 0,
  };
}

function accumulateTotals(acc, item) {
  acc.count += 1;
  acc.valor += item.valor;
  acc.receitaBruta += item.receitaBruta;
  acc.impostosBtg += item.impostosBtg;
  acc.receitaAposBtg += item.receitaAposBtg;
  acc.repassePaceBruto += item.repassePaceBruto;
  acc.retencaoBtg += item.retencaoBtg;
  acc.impostosPace += item.impostosPace;
  acc.liquido += item.liquido;
  acc.assessor += item.assessor;
  acc.margemPace += item.margemPace;
}

/**
 * Calcula os resultados e subtotais de uma única categoria.
 */
export function calculateCategorySummary(operations, categoryId, customRules = null) {
  const rule = getCategoryRule(categoryId, customRules);
  if (!rule) {
    throw new ValidationError(`Categoria inválida: "${categoryId}".`, 'categoryId', 'INVALID_CATEGORY');
  }

  const calculated = [];
  const totals = createEmptyTotals();

  for (const op of operations) {
    if (op.categoryId !== categoryId) continue;
    const result = calculateOperation(op, customRules);
    calculated.push(result);
    accumulateTotals(totals, result);
  }

  return {
    categoryId,
    name: rule.name,
    shortName: rule.shortName,
    rateLabel: rule.rateLabel,
    rule,
    operations: calculated,
    totals,
  };
}

/**
 * Calcula o resultado consolidado das 5 categorias + Total Geral (equivalente à aba "Resultado").
 */
export function calculateConsolidatedResult(operations = [], customRules = null) {
  const byCategory = {};
  const categoryList = [];
  const totals = createEmptyTotals();
  const calculatedOperations = [];

  for (const categoryId of CATEGORY_IDS) {
    const summary = calculateCategorySummary(operations, categoryId, customRules);
    byCategory[categoryId] = summary;
    categoryList.push(summary);
    for (const calc of summary.operations) {
      calculatedOperations.push(calc);
      accumulateTotals(totals, calc);
    }
  }

  return {
    byCategory,
    categoryList,
    totals,
    operations: calculatedOperations,
  };
}
