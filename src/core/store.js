/**
 * Gerenciador de estado puro e reativo (CRUD, filtros, parâmetros editáveis e metadados).
 * Sem acoplamento ao DOM — compatível com browser e Node.js.
 */

import { CATEGORY_IDS, getDefaultCategoryRules } from './categories.js';
import {
  ValidationError,
  calculateConsolidatedResult,
  calculateOperation,
  validateCategoryRulePatch,
  validateOperationInput,
} from './calculator.js';
import { createSampleOperations } from './sample-data.js';
import { resolveRecurringFundsForMonth } from './analytics.js';

let idCounter = 0;

function generateId(prefix = 'op') {
  idCounter += 1;
  return `${prefix}-${Date.now()}-${idCounter}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalize(text) {
  return String(text ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function createDefaultMetadata() {
  return {
    titulo: 'Relatório de Acompanhamento de Produção',
    assessor: 'João',
    periodo: 'Dezembro / 2026',
  };
}

export function createEmptyState() {
  return {
    operations: [],
    customRules: getDefaultCategoryRules(),
    metadata: createDefaultMetadata(),
    monthlyHistory: {},
    fundsSnapshots: {},
  };
}

/**
 * Cria uma instância do store de acompanhamento de produção.
 */
export function createProductionStore(initialState = null) {
  const listeners = new Set();

  let state = createEmptyState();
  if (initialState) {
    state = sanitizeState(initialState);
  }

  function sanitizeState(raw) {
    const base = createEmptyState();
    const nextRules = getDefaultCategoryRules();
    if (raw.customRules && typeof raw.customRules === 'object') {
      for (const id of CATEGORY_IDS) {
        if (raw.customRules[id]) {
          validateCategoryRulePatch(raw.customRules[id]);
          nextRules[id] = {
            ...nextRules[id],
            btgTaxRate: raw.customRules[id].btgTaxRate ?? nextRules[id].btgTaxRate,
            btgRepasseRate: raw.customRules[id].btgRepasseRate ?? nextRules[id].btgRepasseRate,
            paceTaxRate: raw.customRules[id].paceTaxRate ?? nextRules[id].paceTaxRate,
            advisorSplitRate:
              raw.customRules[id].advisorSplitRate ?? nextRules[id].advisorSplitRate,
          };
        }
      }
    }

    const nextOps = Array.isArray(raw.operations)
      ? raw.operations.map((op) => {
          const normalizedOp = {
            id: op.id || generateId('op'),
            categoryId: op.categoryId,
            cliente: typeof op.cliente === 'string' ? op.cliente : '',
            produto: typeof op.produto === 'string' ? op.produto : '',
            taxCatalogId: op.taxCatalogId ?? null,
            issMunicipio: op.issMunicipio ?? null,
            btgTaxRateOverride:
              op.btgTaxRateOverride !== undefined && op.btgTaxRateOverride !== null
                ? Number(op.btgTaxRateOverride)
                : undefined,
            data: typeof op.data === 'string' ? op.data : '',
            valor: Number(op.valor),
            taxa: Number(op.taxa),
            ...(op.roaAdmAnual !== undefined && op.roaAdmAnual !== null
              ? { roaAdmAnual: Number(op.roaAdmAnual) }
              : {}),
            ...(typeof op.isin === 'string' && op.isin.trim() ? { isin: op.isin.trim() } : {}),
            ...(typeof op.liquidez === 'string' && op.liquidez.trim()
              ? { liquidez: op.liquidez.trim() }
              : {}),
            ...(op.qtdCotistas !== undefined && op.qtdCotistas !== null
              ? { qtdCotistas: Math.trunc(Number(op.qtdCotistas)) }
              : {}),
            ...(typeof op.vencimento === 'string' && op.vencimento.trim()
              ? { vencimento: op.vencimento.trim() }
              : {}),
          };
          validateOperationInput(normalizedOp);
          return normalizedOp;
        })
      : [];

    const nextMeta = {
      ...base.metadata,
      ...(raw.metadata && typeof raw.metadata === 'object'
        ? {
            titulo:
              typeof raw.metadata.titulo === 'string'
                ? raw.metadata.titulo
                : base.metadata.titulo,
            assessor:
              typeof raw.metadata.assessor === 'string'
                ? raw.metadata.assessor
                : base.metadata.assessor,
            periodo:
              typeof raw.metadata.periodo === 'string'
                ? raw.metadata.periodo
                : base.metadata.periodo,
          }
        : {}),
    };

    const nextHistory = {};
    if (raw.monthlyHistory && typeof raw.monthlyHistory === 'object' && !Array.isArray(raw.monthlyHistory)) {
      for (const [ym, entry] of Object.entries(raw.monthlyHistory)) {
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) continue;
        if (!entry || typeof entry !== 'object') continue;
        const assessor = Number(entry.assessor);
        const receitaBruta = Number(entry.receitaBruta ?? 0);
        const valor = Number(entry.valor ?? 0);
        const count = Number(entry.count ?? 0);
        if (!Number.isFinite(assessor) || assessor < 0) continue;
        const recurringFundsAssessor = Number(entry.recurringFundsAssessor ?? 0);
        nextHistory[ym] = {
          yearMonth: ym,
          assessor,
          receitaBruta: Number.isFinite(receitaBruta) && receitaBruta >= 0 ? receitaBruta : 0,
          valor: Number.isFinite(valor) && valor >= 0 ? valor : 0,
          count: Number.isFinite(count) && count >= 0 ? Math.trunc(count) : 0,
          ...(Number.isFinite(recurringFundsAssessor) && recurringFundsAssessor >= 0
            ? { recurringFundsAssessor }
            : {}),
          registeredAt: typeof entry.registeredAt === 'string' ? entry.registeredAt : '',
        };
      }
    }

    const nextFundsSnapshots = {};
    if (
      raw.fundsSnapshots &&
      typeof raw.fundsSnapshots === 'object' &&
      !Array.isArray(raw.fundsSnapshots)
    ) {
      for (const [ym, snap] of Object.entries(raw.fundsSnapshots)) {
        if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) continue;
        if (!snap || typeof snap !== 'object' || !Array.isArray(snap.items)) continue;
        const cleanItems = [];
        for (const item of snap.items) {
          if (!item || typeof item !== 'object') continue;
          const valor = Number(item.valor ?? 0);
          const taxa = Number(item.taxa ?? 0);
          const receitaBruta = Number(item.receitaBruta ?? 0);
          const assessor = Number(item.assessor ?? 0);
          if (
            !Number.isFinite(valor) ||
            valor < 0 ||
            !Number.isFinite(taxa) ||
            taxa < 0 ||
            taxa > 1 ||
            !Number.isFinite(receitaBruta) ||
            receitaBruta < 0 ||
            !Number.isFinite(assessor) ||
            assessor < 0
          ) {
            continue;
          }
          const venc = typeof item.vencimento === 'string' ? item.vencimento.trim() : '';
          if (venc && !/^\d{4}-(0[1-9]|1[0-2])$/.test(venc)) continue;
          cleanItems.push({
            id: typeof item.id === 'string' && item.id ? item.id : generateId('op'),
            produto: typeof item.produto === 'string' ? item.produto : '',
            cliente: typeof item.cliente === 'string' ? item.cliente : '',
            valor,
            taxa,
            receitaBruta,
            assessor,
            ...(venc ? { vencimento: venc } : {}),
          });
        }
        nextFundsSnapshots[ym] = {
          yearMonth: ym,
          items: cleanItems,
          updatedAt: typeof snap.updatedAt === 'string' ? snap.updatedAt : '',
        };
      }
    }

    return {
      operations: nextOps,
      customRules: nextRules,
      metadata: nextMeta,
      monthlyHistory: nextHistory,
      fundsSnapshots: nextFundsSnapshots,
    };
  }

  function notify() {
    const snapshot = getState();
    for (const fn of listeners) {
      fn(snapshot);
    }
  }

  function getState() {
    return {
      operations: state.operations.map((op) => ({ ...op })),
      customRules: Object.fromEntries(
        CATEGORY_IDS.map((id) => [id, { ...state.customRules[id] }]),
      ),
      metadata: { ...state.metadata },
      monthlyHistory: Object.fromEntries(
        Object.entries(state.monthlyHistory).map(([k, v]) => [k, { ...v }]),
      ),
      fundsSnapshots: getFundsSnapshots(),
    };
  }

  function getOperations() {
    return state.operations.map((op) => ({ ...op }));
  }

  function getRules() {
    return Object.fromEntries(CATEGORY_IDS.map((id) => [id, { ...state.customRules[id] }]));
  }

  function getMetadata() {
    return { ...state.metadata };
  }

  function setMetadata(patch = {}) {
    state = {
      ...state,
      metadata: {
        ...state.metadata,
        ...(patch.titulo !== undefined ? { titulo: String(patch.titulo) } : {}),
        ...(patch.assessor !== undefined ? { assessor: String(patch.assessor) } : {}),
        ...(patch.periodo !== undefined ? { periodo: String(patch.periodo) } : {}),
      },
    };
    notify();
    return getMetadata();
  }

  function buildNormalizedOperation(opInput, forcedCategoryId = null) {
    const candidate = {
      id: opInput.id || generateId('op'),
      categoryId: forcedCategoryId ?? opInput.categoryId,
      cliente: typeof opInput.cliente === 'string' ? opInput.cliente.trim() : '',
      produto: typeof opInput.produto === 'string' ? opInput.produto.trim() : '',
      taxCatalogId: opInput.taxCatalogId ?? null,
      issMunicipio: opInput.issMunicipio ?? null,
      btgTaxRateOverride:
        opInput.btgTaxRateOverride !== undefined && opInput.btgTaxRateOverride !== null
          ? Number(opInput.btgTaxRateOverride)
          : undefined,
      data: typeof opInput.data === 'string' ? opInput.data.trim() : '',
      valor: Number(opInput.valor),
      taxa: Number(opInput.taxa),
      ...(opInput.roaAdmAnual !== undefined && opInput.roaAdmAnual !== null
        ? { roaAdmAnual: Number(opInput.roaAdmAnual) }
        : {}),
      ...(typeof opInput.isin === 'string' && opInput.isin.trim()
        ? { isin: opInput.isin.trim() }
        : {}),
      ...(typeof opInput.liquidez === 'string' && opInput.liquidez.trim()
        ? { liquidez: opInput.liquidez.trim() }
        : {}),
      ...(opInput.qtdCotistas !== undefined && opInput.qtdCotistas !== null
        ? { qtdCotistas: Math.trunc(Number(opInput.qtdCotistas)) }
        : {}),
      ...(typeof opInput.vencimento === 'string' && opInput.vencimento.trim()
        ? { vencimento: opInput.vencimento.trim() }
        : {}),
    };
    validateOperationInput(candidate);
    return candidate;
  }

  function addOperation(opInput) {
    const candidate = buildNormalizedOperation(opInput);
    state = {
      ...state,
      operations: [...state.operations, candidate],
    };
    notify();
    return { ...candidate };
  }

  /**
   * Importa um lote de operações em uma categoria de forma atômica (AC-025).
   * - mode === 'replace': substitui apenas os lançamentos anteriores da categoria, preservando as demais.
   * - mode === 'append': acrescenta os novos lançamentos mantendo os anteriores.
   */
  function importCategoryOperations(categoryId, ops = [], { mode = 'replace' } = {}) {
    if (!CATEGORY_IDS.includes(categoryId)) {
      throw new ValidationError(`Categoria inválida: "${categoryId}".`, 'categoryId', 'INVALID_CATEGORY');
    }
    if (!Array.isArray(ops)) {
      throw new ValidationError('Lista de operações para importação inválida.', 'operations', 'INVALID_INPUT');
    }
    if (mode !== 'replace' && mode !== 'append') {
      throw new ValidationError(`Modo de importação inválido: "${mode}".`, 'mode', 'INVALID_MODE');
    }

    const validatedBatch = ops.map((item) => buildNormalizedOperation(item, categoryId));
    const previousInCategory = state.operations.filter((op) => op.categoryId === categoryId).length;
    const baseOperations =
      mode === 'replace'
        ? state.operations.filter((op) => op.categoryId !== categoryId)
        : state.operations;

    state = {
      ...state,
      operations: [...baseOperations, ...validatedBatch],
    };
    notify();

    return {
      mode,
      categoryId,
      importedCount: validatedBatch.length,
      replacedCount: mode === 'replace' ? previousInCategory : 0,
      operations: validatedBatch.map((op) => ({ ...op })),
    };
  }

  function updateOperation(id, patch = {}) {
    const idx = state.operations.findIndex((op) => op.id === id);
    if (idx === -1) {
      throw new ValidationError(`Operação não encontrada: "${id}".`, 'id', 'NOT_FOUND');
    }
    const current = state.operations[idx];
    const nextVencimento =
      patch.vencimento !== undefined
        ? String(patch.vencimento ?? '').trim()
        : (current.vencimento ?? '');
    const merged = {
      ...current,
      ...patch,
      id: current.id,
      cliente:
        patch.cliente !== undefined ? String(patch.cliente).trim() : current.cliente,
      produto:
        patch.produto !== undefined ? String(patch.produto).trim() : current.produto,
      data: patch.data !== undefined ? String(patch.data).trim() : current.data,
      valor: patch.valor !== undefined ? Number(patch.valor) : current.valor,
      taxa: patch.taxa !== undefined ? Number(patch.taxa) : current.taxa,
    };
    if (nextVencimento) {
      merged.vencimento = nextVencimento;
    } else {
      delete merged.vencimento;
    }
    validateOperationInput(merged);
    const nextOps = [...state.operations];
    nextOps[idx] = merged;
    state = { ...state, operations: nextOps };
    notify();
    return { ...merged };
  }

  function duplicateOperation(id) {
    const current = state.operations.find((op) => op.id === id);
    if (!current) {
      throw new ValidationError(`Operação não encontrada: "${id}".`, 'id', 'NOT_FOUND');
    }
    const copy = {
      ...current,
      id: generateId('op'),
    };
    state = {
      ...state,
      operations: [...state.operations, copy],
    };
    notify();
    return { ...copy };
  }

  function removeOperation(id) {
    const before = state.operations.length;
    const nextOps = state.operations.filter((op) => op.id !== id);
    if (nextOps.length === before) return false;
    state = { ...state, operations: nextOps };
    notify();
    return true;
  }

  function getMonthlyHistory() {
    return Object.fromEntries(
      Object.entries(state.monthlyHistory).map(([k, v]) => [k, { ...v }]),
    );
  }

  function getFundsSnapshots() {
    return Object.fromEntries(
      Object.entries(state.fundsSnapshots).map(([k, snap]) => [
        k,
        {
          yearMonth: snap.yearMonth,
          updatedAt: snap.updatedAt,
          items: (snap.items ?? []).map((item) => ({ ...item })),
        },
      ]),
    );
  }

  function buildFundsSnapshotRecord(yearMonth) {
    const fundOps = state.operations.filter((op) => op.categoryId === 'fundos');
    const items = fundOps.map((op) => {
      const calc = calculateOperation(op, state.customRules);
      const venc = typeof op.vencimento === 'string' ? op.vencimento.trim() : '';
      return {
        id: op.id,
        produto: op.produto || 'Fundo',
        cliente: op.cliente || '',
        valor: calc.valor,
        taxa: calc.taxa,
        receitaBruta: calc.receitaBruta,
        assessor: calc.assessor,
        ...(venc ? { vencimento: venc } : {}),
      };
    });
    return {
      yearMonth,
      items,
      updatedAt: new Date().toISOString(),
    };
  }

  /**
   * Salva (ou remove, se vazio) a fotografia recorrente de Fundos para a competência (AAAA-MM).
   */
  function saveFundsSnapshot(yearMonth) {
    if (typeof yearMonth !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(yearMonth)) {
      throw new ValidationError(
        `Mês de referência inválido: "${yearMonth}". Use o formato AAAA-MM.`,
        'yearMonth',
        'INVALID_YEAR_MONTH',
      );
    }
    const record = buildFundsSnapshotRecord(yearMonth);
    const nextSnapshots = { ...state.fundsSnapshots };
    if (record.items.length === 0) {
      delete nextSnapshots[yearMonth];
    } else {
      nextSnapshots[yearMonth] = record;
    }
    state = {
      ...state,
      fundsSnapshots: nextSnapshots,
    };
    notify();
    return record;
  }

  function removeFundsSnapshot(yearMonth) {
    if (!Object.prototype.hasOwnProperty.call(state.fundsSnapshots, yearMonth)) {
      return false;
    }
    const nextSnapshots = { ...state.fundsSnapshots };
    delete nextSnapshots[yearMonth];
    state = {
      ...state,
      fundsSnapshots: nextSnapshots,
    };
    notify();
    return true;
  }

  /**
   * Registra explicitamente o resultado consolidado atual no histórico anual do mês (YYYY-MM).
   * Soma automaticamente os Fundos recorrentes ativos caso não haja fundos na lista de trabalho atual,
   * sem duplicar quando os fundos já estão carregados em operations (AC-018).
   */
  function registerMonth(yearMonth) {
    if (typeof yearMonth !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(yearMonth)) {
      throw new ValidationError(
        `Mês de referência inválido: "${yearMonth}". Use o formato AAAA-MM.`,
        'yearMonth',
        'INVALID_YEAR_MONTH',
      );
    }
    const consolidated = getConsolidated();
    const nonFundOps = consolidated.operations.filter((op) => op.categoryId !== 'fundos');
    const fundOps = consolidated.operations.filter((op) => op.categoryId === 'fundos');

    let nonFundAssessor = 0;
    let nonFundReceita = 0;
    let nonFundValor = 0;
    for (const op of nonFundOps) {
      nonFundAssessor += op.assessor;
      nonFundReceita += op.receitaBruta;
      nonFundValor += op.valor;
    }

    let fundAssessor = 0;
    let fundReceita = 0;
    let fundValor = 0;
    let fundCount = 0;
    let nextSnapshots = state.fundsSnapshots;

    if (fundOps.length > 0) {
      for (const op of fundOps) {
        if (op.vencimento && op.vencimento < yearMonth) continue;
        fundAssessor += op.assessor;
        fundReceita += op.receitaBruta;
        fundValor += op.valor;
        fundCount += 1;
      }
      nextSnapshots = {
        ...state.fundsSnapshots,
        [yearMonth]: buildFundsSnapshotRecord(yearMonth),
      };
    } else {
      const recurring = resolveRecurringFundsForMonth(state.fundsSnapshots, yearMonth);
      fundAssessor = recurring.assessor;
      fundReceita = recurring.receitaBruta;
      fundValor = recurring.valor;
      fundCount = recurring.count;
    }

    const record = {
      yearMonth,
      assessor: nonFundAssessor + fundAssessor,
      receitaBruta: nonFundReceita + fundReceita,
      valor: nonFundValor + fundValor,
      count: nonFundOps.length + fundCount,
      recurringFundsAssessor: fundAssessor,
      registeredAt: new Date().toISOString(),
    };
    state = {
      ...state,
      fundsSnapshots: nextSnapshots,
      monthlyHistory: {
        ...state.monthlyHistory,
        [yearMonth]: record,
      },
    };
    notify();
    return { ...record };
  }

  function removeRegisteredMonth(yearMonth) {
    if (!Object.prototype.hasOwnProperty.call(state.monthlyHistory, yearMonth)) {
      return false;
    }
    const nextHistory = { ...state.monthlyHistory };
    delete nextHistory[yearMonth];
    state = {
      ...state,
      monthlyHistory: nextHistory,
    };
    notify();
    return true;
  }

  function clearOperations() {
    state = { ...state, operations: [] };
    notify();
  }

  function loadSampleData({ resetRules = false, year = null } = {}) {
    const inferredYear =
      year || String(state.metadata?.periodo ?? '').match(/\b(20\d{2})\b/)?.[1] || '2026';
    state = {
      ...state,
      operations: createSampleOperations(inferredYear),
      customRules: resetRules ? getDefaultCategoryRules() : state.customRules,
    };
    notify();
    return getOperations();
  }

  function updateCategoryRule(categoryId, patch) {
    if (!CATEGORY_IDS.includes(categoryId)) {
      throw new ValidationError(`Categoria inválida: "${categoryId}".`, 'categoryId', 'INVALID_CATEGORY');
    }
    validateCategoryRulePatch(patch);
    state = {
      ...state,
      customRules: {
        ...state.customRules,
        [categoryId]: {
          ...state.customRules[categoryId],
          ...(patch.btgTaxRate !== undefined ? { btgTaxRate: patch.btgTaxRate } : {}),
          ...(patch.btgRepasseRate !== undefined ? { btgRepasseRate: patch.btgRepasseRate } : {}),
          ...(patch.paceTaxRate !== undefined ? { paceTaxRate: patch.paceTaxRate } : {}),
          ...(patch.advisorSplitRate !== undefined
            ? { advisorSplitRate: patch.advisorSplitRate }
            : {}),
        },
      },
    };
    notify();
    return { ...state.customRules[categoryId] };
  }

  function resetRules() {
    state = {
      ...state,
      customRules: getDefaultCategoryRules(),
    };
    notify();
    return getRules();
  }

  function replaceState(nextState) {
    state = sanitizeState(nextState);
    notify();
    return getState();
  }

  function getConsolidated() {
    return calculateConsolidatedResult(state.operations, state.customRules);
  }

  /**
   * Filtra operações por categoria, termo de busca (cliente/produto, sem acento e case-insensitive)
   * e intervalo de data opcional, retornando as operações calculadas e os subtotais exatos do filtro (AC-011).
   */
  function getFilteredOperations(filters = {}) {
    const { categoryId = '', search = '', dateFrom = '', dateTo = '' } = filters;
    const term = normalize(search);

    const matched = state.operations.filter((op) => {
      if (categoryId && op.categoryId !== categoryId) return false;
      if (term) {
        const hay = normalize(`${op.cliente} ${op.produto}`);
        if (!hay.includes(term)) return false;
      }
      if (dateFrom && op.data && op.data < dateFrom) return false;
      if (dateTo && op.data && op.data > dateTo) return false;
      if ((dateFrom || dateTo) && !op.data) return false;
      return true;
    });

    const calculated = matched.map((op) => calculateOperation(op, state.customRules));
    const totals = calculated.reduce(
      (acc, item) => {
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
        return acc;
      },
      {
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
      },
    );

    return {
      operations: calculated,
      totals,
    };
  }

  function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return {
    getState,
    getOperations,
    getRules,
    getMetadata,
    setMetadata,
    addOperation,
    importCategoryOperations,
    updateOperation,
    duplicateOperation,
    removeOperation,
    clearOperations,
    getMonthlyHistory,
    registerMonth,
    removeRegisteredMonth,
    getFundsSnapshots,
    saveFundsSnapshot,
    removeFundsSnapshot,
    loadSampleData,
    updateCategoryRule,
    resetRules,
    replaceState,
    getConsolidated,
    getFilteredOperations,
    subscribe,
  };
}
