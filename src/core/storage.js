/**
 * Persistência local versionada com adapter injetável (localStorage no browser,
 * memória em testes Node ou fallback seguro quando localStorage está bloqueado).
 */

import { CATEGORY_IDS, getDefaultCategoryRules } from './categories.js';
import { validateCategoryRulePatch, validateOperationInput } from './calculator.js';
import { createEmptyState } from './store.js';

export const STORAGE_KEY = 'pace_acompanhamento_producao_v1';
export const SCHEMA_VERSION = 1;
export const MAX_OPERATIONS = 50_000;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const ALLOWED_ENVELOPE_KEYS = new Set(['app', 'schemaVersion', 'savedAt', 'exportedAt', 'state']);
const ALLOWED_STATE_KEYS = new Set([
  'operations',
  'customRules',
  'metadata',
  'monthlyHistory',
  'fundsSnapshots',
]);
const ALLOWED_HISTORY_KEYS = new Set([
  'yearMonth',
  'assessor',
  'receitaBruta',
  'valor',
  'count',
  'recurringFundsAssessor',
  'registeredAt',
]);
const ALLOWED_FUND_SNAPSHOT_KEYS = new Set(['yearMonth', 'items', 'updatedAt']);
const ALLOWED_FUND_SNAPSHOT_ITEM_KEYS = new Set([
  'id',
  'produto',
  'cliente',
  'valor',
  'taxa',
  'receitaBruta',
  'assessor',
  'vencimento',
]);
const ALLOWED_OP_KEYS = new Set([
  'id',
  'categoryId',
  'cliente',
  'produto',
  'taxCatalogId',
  'issMunicipio',
  'btgTaxRateOverride',
  'data',
  'valor',
  'taxa',
  'roaAdmAnual',
  'isin',
  'liquidez',
  'qtdCotistas',
  'vencimento',
]);
const ALLOWED_RULE_KEYS = new Set([
  'id',
  'name',
  'shortName',
  'rateLabel',
  'btgTaxRate',
  'btgRepasseRate',
  'paceTaxRate',
  'advisorSplitRate',
  'defaultTaxCatalogId',
  'color',
]);
const ALLOWED_META_KEYS = new Set(['titulo', 'assessor', 'periodo']);

/**
 * Verifica recursivamente se o objeto/array contém chaves de poluição de protótipo
 * (__proto__, constructor, prototype).
 */
export function assertNoPrototypePollution(value, depth = 0) {
  if (depth > 20) {
    throw new Error('Profundidade máxima de objeto excedida.');
  }
  if (value === null || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    for (const item of value) {
      assertNoPrototypePollution(item, depth + 1);
    }
    return;
  }
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) {
      throw new Error(`Chave proibida detectada no payload: "${key}".`);
    }
    assertNoPrototypePollution(value[key], depth + 1);
  }
}

function assertAllowedKeys(obj, allowedSet, contextName) {
  for (const key of Object.keys(obj)) {
    if (!allowedSet.has(key)) {
      throw new Error(`Chave desconhecida em ${contextName}: "${key}".`);
    }
  }
}

/**
 * Adapter de armazenamento em memória (compatível com a interface Storage do navegador).
 */
export function createMemoryStorage() {
  const map = new Map();
  return {
    getItem(key) {
      return map.has(key) ? map.get(key) : null;
    },
    setItem(key, value) {
      map.set(key, String(value));
    },
    removeItem(key) {
      map.delete(key);
    },
    clear() {
      map.clear();
    },
  };
}

/**
 * Valida e normaliza um payload desserializado antes de restaurar no store.
 */
export function validatePersistedPayload(payload) {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new Error('Payload de armazenamento inválido.');
  }
  assertNoPrototypePollution(payload);
  assertAllowedKeys(payload, ALLOWED_ENVELOPE_KEYS, 'envelope');

  if (payload.schemaVersion !== SCHEMA_VERSION) {
    throw new Error(`Versão de schema incompatível: ${payload.schemaVersion}.`);
  }
  if (!payload.state || typeof payload.state !== 'object' || Array.isArray(payload.state)) {
    throw new Error('Estado ausente no payload armazenado.');
  }
  assertAllowedKeys(payload.state, ALLOWED_STATE_KEYS, 'state');

  if (!Array.isArray(payload.state.operations)) {
    throw new Error('Lista de operações inválida no payload armazenado.');
  }
  if (payload.state.operations.length > MAX_OPERATIONS) {
    throw new Error(`Limite máximo de ${MAX_OPERATIONS} operações excedido.`);
  }

  const sanitizedOperations = [];
  for (const op of payload.state.operations) {
    if (!op || typeof op !== 'object' || Array.isArray(op)) {
      throw new Error('Item de operação inválido no payload.');
    }
    assertAllowedKeys(op, ALLOWED_OP_KEYS, 'operação');
    if (op.issMunicipio !== undefined && op.issMunicipio !== null && op.issMunicipio !== 'RJ' && op.issMunicipio !== 'SP') {
      throw new Error(`Município de ISS inválido: "${op.issMunicipio}".`);
    }
    validateOperationInput(op);
    sanitizedOperations.push({
      id: typeof op.id === 'string' ? op.id : undefined,
      categoryId: op.categoryId,
      cliente: typeof op.cliente === 'string' ? op.cliente : '',
      produto: typeof op.produto === 'string' ? op.produto : '',
      taxCatalogId: typeof op.taxCatalogId === 'string' ? op.taxCatalogId : null,
      issMunicipio: op.issMunicipio ?? null,
      btgTaxRateOverride:
        op.btgTaxRateOverride !== undefined && op.btgTaxRateOverride !== null
          ? op.btgTaxRateOverride
          : undefined,
      data: typeof op.data === 'string' ? op.data : '',
      valor: op.valor,
      taxa: op.taxa,
      ...(op.roaAdmAnual !== undefined && op.roaAdmAnual !== null
        ? { roaAdmAnual: op.roaAdmAnual }
        : {}),
      ...(typeof op.isin === 'string' && op.isin ? { isin: op.isin } : {}),
      ...(typeof op.liquidez === 'string' && op.liquidez ? { liquidez: op.liquidez } : {}),
      ...(op.qtdCotistas !== undefined && op.qtdCotistas !== null
        ? { qtdCotistas: Math.trunc(op.qtdCotistas) }
        : {}),
      ...(typeof op.vencimento === 'string' && op.vencimento.trim()
        ? { vencimento: op.vencimento.trim() }
        : {}),
    });
  }

  const normalizedRules = getDefaultCategoryRules();
  if (payload.state.customRules !== undefined) {
    if (!payload.state.customRules || typeof payload.state.customRules !== 'object' || Array.isArray(payload.state.customRules)) {
      throw new Error('Parâmetros customRules inválidos no payload.');
    }
    for (const key of Object.keys(payload.state.customRules)) {
      if (!CATEGORY_IDS.includes(key)) {
        throw new Error(`Categoria desconhecida em customRules: "${key}".`);
      }
      const rawRule = payload.state.customRules[key];
      if (!rawRule || typeof rawRule !== 'object' || Array.isArray(rawRule)) {
        throw new Error(`Regra inválida para categoria "${key}".`);
      }
      assertAllowedKeys(rawRule, ALLOWED_RULE_KEYS, `customRules.${key}`);
      validateCategoryRulePatch(rawRule);
      normalizedRules[key] = {
        ...normalizedRules[key],
        btgTaxRate: rawRule.btgTaxRate ?? normalizedRules[key].btgTaxRate,
        btgRepasseRate: rawRule.btgRepasseRate ?? normalizedRules[key].btgRepasseRate,
        paceTaxRate: rawRule.paceTaxRate ?? normalizedRules[key].paceTaxRate,
        advisorSplitRate: rawRule.advisorSplitRate ?? normalizedRules[key].advisorSplitRate,
      };
    }
  }

  const fallbackMeta = createEmptyState().metadata;
  let rawMeta = {};
  if (payload.state.metadata !== undefined) {
    if (!payload.state.metadata || typeof payload.state.metadata !== 'object' || Array.isArray(payload.state.metadata)) {
      throw new Error('Metadados inválidos no payload.');
    }
    assertAllowedKeys(payload.state.metadata, ALLOWED_META_KEYS, 'metadata');
    rawMeta = payload.state.metadata;
  }

  const normalizedHistory = {};
  if (payload.state.monthlyHistory !== undefined) {
    if (
      !payload.state.monthlyHistory ||
      typeof payload.state.monthlyHistory !== 'object' ||
      Array.isArray(payload.state.monthlyHistory)
    ) {
      throw new Error('Histórico mensal (monthlyHistory) inválido no payload.');
    }
    for (const [ym, entry] of Object.entries(payload.state.monthlyHistory)) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) {
        throw new Error(`Chave de mês inválida em monthlyHistory: "${ym}".`);
      }
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        throw new Error(`Registro mensal inválido em "${ym}".`);
      }
      assertAllowedKeys(entry, ALLOWED_HISTORY_KEYS, `monthlyHistory.${ym}`);
      for (const field of ['assessor', 'receitaBruta', 'valor', 'count', 'recurringFundsAssessor']) {
        const val = entry[field] ?? 0;
        if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
          throw new Error(`Valor inválido em monthlyHistory.${ym}.${field}.`);
        }
      }
      normalizedHistory[ym] = {
        yearMonth: ym,
        assessor: entry.assessor,
        receitaBruta: entry.receitaBruta ?? 0,
        valor: entry.valor ?? 0,
        count: Math.trunc(entry.count ?? 0),
        ...(entry.recurringFundsAssessor !== undefined
          ? { recurringFundsAssessor: entry.recurringFundsAssessor }
          : {}),
        registeredAt: typeof entry.registeredAt === 'string' ? entry.registeredAt : '',
      };
    }
  }

  const normalizedFundsSnapshots = {};
  if (payload.state.fundsSnapshots !== undefined) {
    if (
      !payload.state.fundsSnapshots ||
      typeof payload.state.fundsSnapshots !== 'object' ||
      Array.isArray(payload.state.fundsSnapshots)
    ) {
      throw new Error('Snapshots de fundos (fundsSnapshots) inválidos no payload.');
    }
    for (const [ym, snap] of Object.entries(payload.state.fundsSnapshots)) {
      if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(ym)) {
        throw new Error(`Chave de mês inválida em fundsSnapshots: "${ym}".`);
      }
      if (!snap || typeof snap !== 'object' || Array.isArray(snap)) {
        throw new Error(`Snapshot de fundos inválido em "${ym}".`);
      }
      assertAllowedKeys(snap, ALLOWED_FUND_SNAPSHOT_KEYS, `fundsSnapshots.${ym}`);
      if (!Array.isArray(snap.items)) {
        throw new Error(`Lista de itens inválida em fundsSnapshots.${ym}.`);
      }
      if (snap.items.length > MAX_OPERATIONS) {
        throw new Error(`Limite máximo de ${MAX_OPERATIONS} fundos por snapshot excedido.`);
      }
      const cleanItems = [];
      for (const item of snap.items) {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
          throw new Error(`Item inválido em fundsSnapshots.${ym}.`);
        }
        assertAllowedKeys(item, ALLOWED_FUND_SNAPSHOT_ITEM_KEYS, `fundsSnapshots.${ym}.items`);
        for (const numField of ['valor', 'taxa', 'receitaBruta', 'assessor']) {
          const val = item[numField];
          if (typeof val !== 'number' || !Number.isFinite(val) || val < 0) {
            throw new Error(`Valor inválido em fundsSnapshots.${ym}.items.${numField}.`);
          }
        }
        if (item.taxa > 1) {
          throw new Error(`Taxa fora de faixa em fundsSnapshots.${ym}.items.`);
        }
        const venc = typeof item.vencimento === 'string' ? item.vencimento.trim() : '';
        if (venc && !/^\d{4}-(0[1-9]|1[0-2])$/.test(venc)) {
          throw new Error(`Vencimento inválido em fundsSnapshots.${ym}.items: "${venc}".`);
        }
        cleanItems.push({
          id: typeof item.id === 'string' ? item.id : undefined,
          produto: typeof item.produto === 'string' ? item.produto : '',
          cliente: typeof item.cliente === 'string' ? item.cliente : '',
          valor: item.valor,
          taxa: item.taxa,
          receitaBruta: item.receitaBruta,
          assessor: item.assessor,
          ...(venc ? { vencimento: venc } : {}),
        });
      }
      normalizedFundsSnapshots[ym] = {
        yearMonth: ym,
        items: cleanItems,
        updatedAt: typeof snap.updatedAt === 'string' ? snap.updatedAt : '',
      };
    }
  }

  return {
    operations: sanitizedOperations,
    customRules: normalizedRules,
    metadata: {
      titulo: typeof rawMeta.titulo === 'string' ? rawMeta.titulo : fallbackMeta.titulo,
      assessor: typeof rawMeta.assessor === 'string' ? rawMeta.assessor : fallbackMeta.assessor,
      periodo: typeof rawMeta.periodo === 'string' ? rawMeta.periodo : fallbackMeta.periodo,
    },
    monthlyHistory: normalizedHistory,
    fundsSnapshots: normalizedFundsSnapshots,
  };
}

/**
 * Salva o estado completo no adapter com schemaVersion e timestamp.
 */
export function saveStateToStorage(adapter, state, key = STORAGE_KEY) {
  if (!adapter || typeof adapter.setItem !== 'function') {
    return { ok: false, error: 'Adapter de armazenamento indisponível.' };
  }
  try {
    const envelope = {
      schemaVersion: SCHEMA_VERSION,
      savedAt: new Date().toISOString(),
      state,
    };
    adapter.setItem(key, JSON.stringify(envelope));
    return { ok: true, savedAt: envelope.savedAt };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) };
  }
}

/**
 * Carrega e valida o estado salvo. Em caso de JSON corrompido ou schema inválido,
 * recupera com segurança retornando estado inicial vazio sem travar a aplicação (AC-013).
 */
export function loadStateFromStorage(adapter, key = STORAGE_KEY) {
  const empty = createEmptyState();
  if (!adapter || typeof adapter.getItem !== 'function') {
    return { ok: false, recovered: true, empty: true, error: 'Adapter indisponível.', state: empty };
  }

  try {
    const raw = adapter.getItem(key);
    if (!raw) {
      return { ok: true, recovered: false, empty: true, error: null, state: empty };
    }
    const parsed = JSON.parse(raw);
    const state = validatePersistedPayload(parsed);
    return { ok: true, recovered: false, empty: false, error: null, state };
  } catch (err) {
    return {
      ok: false,
      recovered: true,
      empty: true,
      error: err instanceof Error ? err.message : 'Dados locais corrompidos.',
      state: empty,
    };
  }
}
