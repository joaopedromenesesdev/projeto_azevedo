/**
 * Exportação/importação de backup JSON validado e exportação tabular CSV pt-BR.
 * Módulo ES puro (sem dependência de DOM).
 */

import { DEFAULT_CATEGORY_RULES } from './categories.js';
import { ValidationError } from './calculator.js';
import { SCHEMA_VERSION, validatePersistedPayload } from './storage.js';

/**
 * Exporta o estado completo para string JSON versionada (backup portável).
 */
export function exportStateToJson(state) {
  const envelope = {
    app: 'Pace Capital - Acompanhamento de Produção',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    state,
  };
  return JSON.stringify(envelope, null, 2);
}

/**
 * Importa e valida uma string JSON de backup. Rejeita arquivos corrompidos ou
 * incompatíveis lançando ValidationError sem corromper o estado atual (AC-014).
 */
export function importStateFromJson(jsonText) {
  if (typeof jsonText !== 'string' || !jsonText.trim()) {
    throw new ValidationError('Arquivo JSON vazio ou inválido.', 'json', 'EMPTY_JSON');
  }

  let parsed;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    throw new ValidationError('Arquivo JSON malformado ou corrompido.', 'json', 'INVALID_JSON');
  }

  try {
    return validatePersistedPayload(parsed);
  } catch (err) {
    throw new ValidationError(
      `Schema de backup incompatível: ${err instanceof Error ? err.message : String(err)}`,
      'schema',
      'INVALID_SCHEMA',
    );
  }
}

const CSV_FORMULA_PREFIX_RE = /^[\t\r]*[=+\-@]|^[\t\r]/;

/**
 * Neutraliza CSV/Formula Injection (OWASP) prefixando apóstrofo simples em células textuais
 * que iniciem com '=', '+', '-', '@', '\t' ou '\r' antes de abrir no Excel/Calc.
 */
export function neutralizeCsvFormula(value) {
  const str = String(value ?? '');
  if (!str) return '';
  return CSV_FORMULA_PREFIX_RE.test(str) ? `'${str}` : str;
}

function escapeCsvCell(value) {
  const safe = neutralizeCsvFormula(value);
  if (safe.includes(';') || safe.includes('"') || safe.includes('\n') || safe.includes('\r')) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function formatCsvNumber(num, decimals = 2) {
  const n = typeof num === 'number' && Number.isFinite(num) ? num : 0;
  return n.toFixed(decimals).replace('.', ',');
}

/**
 * Gera CSV compatível com abertura direta no Microsoft Excel pt-BR (UTF-8 BOM + separador ';').
 * Cabeçalho conforme AC-014:
 * Categoria;Cliente;Produto;Valor;Taxa;Receita Bruta;Impostos BTG;Impostos Pace;Líquido;Assessor
 */
export function exportOperationsToCsv(consolidatedResult) {
  const header = [
    'Categoria',
    'Cliente',
    'Produto',
    'Valor',
    'Taxa',
    'Receita Bruta',
    'Impostos BTG',
    'Impostos Pace',
    'Líquido',
    'Assessor',
    'Data',
    'Alíquota BTG',
  ];

  const rows = [header.join(';')];
  const ops = consolidatedResult?.operations ?? [];

  for (const op of ops) {
    const catName = DEFAULT_CATEGORY_RULES[op.categoryId]?.name ?? op.categoryId;
    rows.push(
      [
        escapeCsvCell(catName),
        escapeCsvCell(op.cliente),
        escapeCsvCell(op.produto),
        formatCsvNumber(op.valor, 2),
        `${formatCsvNumber(op.taxa * 100, 4)}%`,
        formatCsvNumber(op.receitaBruta, 2),
        formatCsvNumber(op.impostosBtg, 2),
        formatCsvNumber(op.impostosPace, 2),
        formatCsvNumber(op.liquido, 2),
        formatCsvNumber(op.assessor, 3),
        escapeCsvCell(op.data),
        `${formatCsvNumber(op.appliedRates.btgTaxRate * 100, 2)}%`,
      ].join(';'),
    );
  }

  return `\uFEFF${rows.join('\r\n')}`;
}
