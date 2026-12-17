/**
 * Parser RFC 4180 e importador mensalizado da planilha CSV de Fundos do Power BI BTG.
 * Módulo ES puro (sem dependência de DOM — testável em Node.js e executável no navegador).
 *
 * Regras de negócio (ADR-002 / AC-019..AC-024):
 * - Colunas esperadas: ROA ADM, ROA PERF, Fundo, Valor Alocado, Qtd Cotistas, Categoria, Liquidez Max, ISIN
 * - Mensalização: Fee mensal efetivo = ROA ADM / 12
 * - Descarte obrigatório da linha de TOTAL automático do Power BI (Fundo vazio), linhas vazias
 *   e bloco multilinhas "Filtros aplicados:..."
 * - Fundos com ROA ADM em branco, "-" ou <= 0 não recebem atribuição de resultado (ignorados e contabilizados)
 * - Proteção cibernética: limites de tamanho/linhas, rejeição de NaN/Infinity/negativos,
 *   prevenção de prototype pollution (Object.create(null) + bloqueio de chaves proibidas).
 */

import { getCategoryRule } from './categories.js';
import { ValidationError, calculateOperation } from './calculator.js';
import { isZipBuffer, parseXlsxFirstSheetRows } from './xlsx-reader.js';

export const MAX_FUNDS_CSV_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_FUNDS_CSV_ROWS = 10_000;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const STRICT_NUMBER_RE = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/;

function getUtf8ByteLength(text) {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return text.length * 2;
}

function normalizeHeaderKey(value) {
  return String(value ?? '')
    .replace(/^\uFEFF/, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

function cleanOptionalText(value) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed || trimmed === '-' || trimmed === '—' || trimmed === '–') {
    return '';
  }
  return trimmed;
}

function parseOptionalVencimento(value, lineNumber) {
  const trimmed = cleanOptionalText(value);
  if (!trimmed) return '';
  if (/^\d{4}-(0[1-9]|1[0-2])$/.test(trimmed)) {
    return trimmed;
  }
  const isoDate = trimmed.match(/^(\d{4})-(0[1-9]|1[0-2])-\d{2}$/);
  if (isoDate) {
    return `${isoDate[1]}-${isoDate[2]}`;
  }
  const brDate = trimmed.match(/^\d{2}\/(0[1-9]|1[0-2])\/(\d{4})$/);
  if (brDate) {
    return `${brDate[2]}-${brDate[1]}`;
  }
  const brMonthYear = trimmed.match(/^(0[1-9]|1[0-2])\/(\d{4})$/);
  if (brMonthYear) {
    return `${brMonthYear[2]}-${brMonthYear[1]}`;
  }
  throw new ValidationError(
    `Vencimento inválido ("${trimmed}") na linha ${lineNumber}. Use AAAA-MM ou DD/MM/AAAA.`,
    'vencimento',
    'INVALID_VENCIMENTO',
  );
}

function parseStrictNumber(raw, label, lineNumber, { allowBlank = false, allowPercent = false } = {}) {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed || trimmed === '-' || trimmed === '—' || trimmed === '–') {
    if (allowBlank) return null;
    throw new ValidationError(
      `${label} ausente na linha ${lineNumber}.`,
      label,
      'MISSING_NUMBER',
    );
  }

  let candidate = trimmed;
  let isPercent = false;
  if (allowPercent && candidate.endsWith('%')) {
    isPercent = true;
    candidate = candidate.slice(0, -1).trim();
  }

  if (!STRICT_NUMBER_RE.test(candidate)) {
    throw new ValidationError(
      `${label} inválido ("${trimmed}") na linha ${lineNumber}.`,
      label,
      'INVALID_NUMBER',
    );
  }

  const parsed = Number(candidate);
  if (!Number.isFinite(parsed)) {
    throw new ValidationError(
      `${label} fora de faixa finita ("${trimmed}") na linha ${lineNumber}.`,
      label,
      'NON_FINITE_NUMBER',
    );
  }

  return isPercent ? parsed / 100 : parsed;
}

function isEmptyRow(row) {
  if (!Array.isArray(row) || row.length === 0) return true;
  return row.every((cell) => String(cell ?? '').trim() === '');
}

function isFilterFooterRow(row) {
  if (!Array.isArray(row)) return false;
  const firstNonEmpty = row.find((cell) => String(cell ?? '').trim() !== '');
  if (!firstNonEmpty) return false;
  const norm = normalizeHeaderKey(firstNonEmpty);
  return norm.startsWith('filtros aplicados') || norm.startsWith('applied filters');
}

function isSummaryLabel(name) {
  const norm = normalizeHeaderKey(name);
  return norm === 'total' || norm === 'total geral' || norm === 'subtotal';
}

/**
 * Parser CSV compatível com RFC 4180:
 * - Remove BOM UTF-8 (\uFEFF)
 * - Suporta separador vírgula (`,`), ponto decimal (`.`), aspas escapadas (`""`)
 *   e campos entre aspas com múltiplas quebras de linha internas (`\n` / `\r\n`)
 * - Aplica limites de tamanho em bytes e número máximo de registros.
 */
export function parseRfc4180Csv(csvText, options = {}) {
  const maxBytes = options.maxBytes ?? MAX_FUNDS_CSV_BYTES;
  const maxRows = options.maxRows ?? MAX_FUNDS_CSV_ROWS;
  const delimiter = options.delimiter ?? ',';

  if (typeof csvText !== 'string') {
    throw new ValidationError('Conteúdo CSV inválido: texto esperado.', 'csv', 'INVALID_CSV_TYPE');
  }

  const byteLength = getUtf8ByteLength(csvText);
  if (byteLength > maxBytes) {
    throw new ValidationError(
      `Arquivo CSV excede o limite máximo permitido (${Math.round(maxBytes / (1024 * 1024))} MB).`,
      'csv',
      'CSV_TOO_LARGE',
    );
  }

  const text = csvText.startsWith('\uFEFF') ? csvText.slice(1) : csvText;
  if (!text.trim()) {
    throw new ValidationError('Arquivo CSV vazio.', 'csv', 'EMPTY_CSV');
  }

  const rows = [];
  let currentRow = [];
  let currentField = '';
  let inQuotes = false;
  let justClosedQuote = false;

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
          justClosedQuote = true;
        }
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      if (currentField.length === 0 && !justClosedQuote) {
        inQuotes = true;
      } else {
        throw new ValidationError(
          `Aspas malformadas encontradas na linha ${rows.length + 1} do CSV.`,
          'csv',
          'MALFORMED_QUOTE',
        );
      }
      continue;
    }

    if (ch === delimiter) {
      currentRow.push(currentField);
      currentField = '';
      justClosedQuote = false;
      continue;
    }

    if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') {
        i += 1;
      }
      currentRow.push(currentField);
      rows.push(currentRow);
      if (rows.length > maxRows) {
        throw new ValidationError(
          `Arquivo CSV excede o limite máximo de ${maxRows} linhas.`,
          'csv',
          'CSV_TOO_MANY_ROWS',
        );
      }
      currentRow = [];
      currentField = '';
      justClosedQuote = false;
      continue;
    }

    if (justClosedQuote) {
      if (ch === ' ' || ch === '\t') {
        continue;
      }
      throw new ValidationError(
        `Caractere inesperado após fechamento de aspas na linha ${rows.length + 1}.`,
        'csv',
        'MALFORMED_QUOTE',
      );
    }

    currentField += ch;
  }

  if (inQuotes) {
    throw new ValidationError(
      'Arquivo CSV malformado: campo entre aspas não foi fechado.',
      'csv',
      'UNCLOSED_QUOTE',
    );
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
    if (rows.length > maxRows) {
      throw new ValidationError(
        `Arquivo CSV excede o limite máximo de ${maxRows} linhas.`,
        'csv',
        'CSV_TOO_MANY_ROWS',
      );
    }
  }

  return rows;
}

/**
 * Processa a matriz tabular de linhas (vinda de CSV RFC 4180 ou de planilha Excel .xlsx)
 * exportada do Power BI BTG, aplicando os filtros estruturais obrigatórios e separando
 * fundos com ROA > 0 dos fundos sem ROA.
 */
export function parsePowerBiFundsRows(rows) {
  if (!Array.isArray(rows) || rows.length === 0) {
    throw new ValidationError('Arquivo de Fundos não contém linhas válidas.', 'csv', 'EMPTY_CSV');
  }

  let headerRowIdx = -1;
  for (let i = 0; i < rows.length; i += 1) {
    if (!isEmptyRow(rows[i])) {
      headerRowIdx = i;
      break;
    }
  }

  if (headerRowIdx === -1) {
    throw new ValidationError('Arquivo não contém cabeçalho válido.', 'csv', 'MISSING_HEADER');
  }

  const headerRow = rows[headerRowIdx];
  const colIndex = Object.create(null);
  for (let c = 0; c < headerRow.length; c += 1) {
    const rawHeader = String(headerRow[c] ?? '').replace(/^\uFEFF/, '').trim();
    if (FORBIDDEN_KEYS.has(rawHeader) || FORBIDDEN_KEYS.has(rawHeader.toLowerCase())) {
      throw new ValidationError(
        `Cabeçalho CSV proibido detectado: "${rawHeader}".`,
        'csv',
        'FORBIDDEN_HEADER',
      );
    }
    const key = normalizeHeaderKey(rawHeader);
    if (key && colIndex[key] === undefined) {
      colIndex[key] = c;
    }
  }

  const roaAdmIdx = colIndex['roa adm'];
  const roaPerfIdx = colIndex['roa perf'];
  const fundoIdx = colIndex['fundo'];
  const valorIdx = colIndex['valor alocado'];
  const cotistasIdx = colIndex['qtd cotistas'];
  const categoriaIdx = colIndex['categoria'];
  const liquidezIdx = colIndex['liquidez max'];
  const isinIdx = colIndex['isin'];
  const vencimentoIdx = colIndex['vencimento'] ?? colIndex['data vencimento'] ?? colIndex['data de vencimento'];

  if (roaAdmIdx === undefined || fundoIdx === undefined || valorIdx === undefined) {
    throw new ValidationError(
      'Cabeçalho CSV incompatível com o padrão Power BI BTG. Colunas obrigatórias: ROA ADM, Fundo e Valor Alocado.',
      'csv',
      'MISSING_REQUIRED_COLUMNS',
    );
  }

  const eligibleFunds = [];
  const skippedNoRoaFunds = [];
  let emptyRowsIgnored = 0;
  let filterRowsIgnored = 0;
  let totalRowsIgnored = 0;
  let totalRowValor = 0;
  let eligibleValorAlocado = 0;
  let skippedValorAlocado = 0;
  let inFilterBlock = false;

  for (let i = headerRowIdx + 1; i < rows.length; i += 1) {
    const row = rows[i];
    const lineNumber = i + 1;

    if (isEmptyRow(row)) {
      emptyRowsIgnored += 1;
      continue;
    }

    if (inFilterBlock || isFilterFooterRow(row)) {
      inFilterBlock = true;
      filterRowsIgnored += 1;
      continue;
    }

    const rawFundo = row[fundoIdx] ?? '';
    const fundo = cleanOptionalText(rawFundo);
    const rawValor = row[valorIdx] ?? '';
    const rawRoaAdm = row[roaAdmIdx] ?? '';

    // Descarte obrigatório da linha de TOTAL automático do Power BI (Fundo vazio ou rótulo Total)
    if (!fundo || isSummaryLabel(fundo)) {
      const hasAnyValue =
        String(rawValor).trim() !== '' ||
        String(rawRoaAdm).trim() !== '' ||
        row.some((cell) => String(cell ?? '').trim() !== '');
      if (hasAnyValue) {
        totalRowsIgnored += 1;
        try {
          const maybeTotal = parseStrictNumber(rawValor, 'Valor Alocado', lineNumber, {
            allowBlank: true,
          });
          if (maybeTotal !== null && maybeTotal >= 0) {
            totalRowValor += maybeTotal;
          }
        } catch {
          // Valor na linha de total não impede o descarte da linha de total
        }
      } else {
        emptyRowsIgnored += 1;
      }
      continue;
    }

    const valorAlocado = parseStrictNumber(rawValor, 'Valor Alocado', lineNumber, {
      allowBlank: false,
    });
    if (valorAlocado < 0) {
      throw new ValidationError(
        `Valor Alocado negativo na linha ${lineNumber} ("${fundo}").`,
        'valorAlocado',
        'NEGATIVE_VALUE',
      );
    }

    const roaAdm = parseStrictNumber(rawRoaAdm, 'ROA ADM', lineNumber, {
      allowBlank: true,
      allowPercent: true,
    });
    if (roaAdm !== null) {
      if (roaAdm < 0) {
        throw new ValidationError(
          `ROA ADM negativo na linha ${lineNumber} ("${fundo}").`,
          'roaAdm',
          'NEGATIVE_ROA',
        );
      }
      if (roaAdm > 1) {
        throw new ValidationError(
          `ROA ADM acima de 100% na linha ${lineNumber} ("${fundo}").`,
          'roaAdm',
          'ROA_OUT_OF_RANGE',
        );
      }
    }

    const rawRoaPerf = roaPerfIdx !== undefined ? row[roaPerfIdx] : '';
    const roaPerf =
      parseStrictNumber(rawRoaPerf, 'ROA PERF', lineNumber, {
        allowBlank: true,
        allowPercent: true,
      }) ?? 0;
    if (roaPerf < 0) {
      throw new ValidationError(
        `ROA PERF negativo na linha ${lineNumber} ("${fundo}").`,
        'roaPerf',
        'NEGATIVE_ROA_PERF',
      );
    }

    const rawCotistas = cotistasIdx !== undefined ? row[cotistasIdx] : '';
    const parsedCotistas =
      parseStrictNumber(rawCotistas, 'Qtd Cotistas', lineNumber, {
        allowBlank: true,
      }) ?? 0;
    if (parsedCotistas < 0) {
      throw new ValidationError(
        `Qtd Cotistas negativa na linha ${lineNumber} ("${fundo}").`,
        'qtdCotistas',
        'NEGATIVE_COTISTAS',
      );
    }
    const qtdCotistas = Math.trunc(parsedCotistas);

    const categoria = categoriaIdx !== undefined ? cleanOptionalText(row[categoriaIdx]) : '';
    const liquidezMax = liquidezIdx !== undefined ? cleanOptionalText(row[liquidezIdx]) : '';
    const isin = isinIdx !== undefined ? cleanOptionalText(row[isinIdx]) : '';
    const vencimento = vencimentoIdx !== undefined ? parseOptionalVencimento(row[vencimentoIdx], lineNumber) : '';

    const hasRoa = roaAdm !== null && roaAdm > 0;
    const fundRecord = {
      rowNumber: lineNumber,
      fundo,
      valorAlocado,
      roaAdm: hasRoa ? roaAdm : 0,
      hasRoa,
      taxaMensal: hasRoa ? roaAdm / 12 : 0,
      roaPerf,
      qtdCotistas,
      categoria,
      liquidezMax,
      isin,
      ...(vencimento ? { vencimento } : {}),
    };

    if (hasRoa) {
      eligibleFunds.push(fundRecord);
      eligibleValorAlocado += valorAlocado;
    } else {
      skippedNoRoaFunds.push(fundRecord);
      skippedValorAlocado += valorAlocado;
    }
  }

  const totalFundsRead = eligibleFunds.length + skippedNoRoaFunds.length;
  if (totalFundsRead === 0) {
    throw new ValidationError(
      'Nenhum fundo válido foi encontrado no CSV informado.',
      'csv',
      'NO_FUNDS_FOUND',
    );
  }

  return {
    eligibleFunds,
    skippedNoRoaFunds,
    stats: {
      totalDataRows: rows.length - (headerRowIdx + 1),
      totalFundsRead,
      eligibleCount: eligibleFunds.length,
      skippedNoRoaCount: skippedNoRoaFunds.length,
      totalRowsIgnored,
      emptyRowsIgnored,
      filterRowsIgnored,
      totalRowValor,
      eligibleValorAlocado,
      skippedValorAlocado,
    },
  };
}

/**
 * Processa o CSV exportado do Power BI BTG (Base de Fundos Assessor).
 */
export function parsePowerBiFundsCsv(csvText, options = {}) {
  const rows = parseRfc4180Csv(csvText, options);
  return parsePowerBiFundsRows(rows);
}

/**
 * Processa diretamente uma planilha Excel (.xlsx) exportada do Power BI BTG (Base de Fundos Assessor).
 */
export async function parsePowerBiFundsXlsx(buffer, options = {}) {
  const rows = await parseXlsxFirstSheetRows(buffer, options);
  return parsePowerBiFundsRows(rows);
}

/**
 * Detecta automaticamente o formato (.xlsx vs .csv) a partir do nome ou assinatura binária e processa.
 */
export async function parsePowerBiFundsFile(fileOrBuffer, options = {}) {
  const fileName = String(options.fileName ?? fileOrBuffer?.name ?? '').toLowerCase();
  if (fileName.endsWith('.xls') && !fileName.endsWith('.xlsx')) {
    throw new ValidationError(
      'Formato legado .xls não suportado. Exporte ou salve a planilha no Power BI/Excel como .xlsx ou .csv.',
      'file',
      'LEGACY_XLS_UNSUPPORTED',
    );
  }

  if (fileOrBuffer && typeof fileOrBuffer.arrayBuffer === 'function') {
    const buf = await fileOrBuffer.arrayBuffer();
    if (fileName.endsWith('.xlsx') || isZipBuffer(buf)) {
      return parsePowerBiFundsXlsx(buf, options);
    }
    const text = new TextDecoder('utf-8').decode(new Uint8Array(buf));
    return parsePowerBiFundsCsv(text, options);
  }

  if (fileOrBuffer instanceof ArrayBuffer || ArrayBuffer.isView(fileOrBuffer)) {
    if (fileName.endsWith('.xlsx') || isZipBuffer(fileOrBuffer)) {
      return parsePowerBiFundsXlsx(fileOrBuffer, options);
    }
    const bytes =
      fileOrBuffer instanceof Uint8Array
        ? fileOrBuffer
        : new Uint8Array(
            fileOrBuffer instanceof ArrayBuffer ? fileOrBuffer : fileOrBuffer.buffer,
          );
    return parsePowerBiFundsCsv(new TextDecoder('utf-8').decode(bytes), options);
  }

  return parsePowerBiFundsCsv(fileOrBuffer, options);
}

/**
 * Gera a pré-visualização financeira mensalizada dos fundos elegíveis (ROA ADM > 0)
 * usando exatamente a fórmula da categoria `fundos` e o `% do Assessor` informado.
 */
export function buildFundsImportPreview(parsedCsv, options = {}) {
  if (!parsedCsv || !Array.isArray(parsedCsv.eligibleFunds) || !Array.isArray(parsedCsv.skippedNoRoaFunds)) {
    throw new ValidationError('Resultado de parsing de fundos inválido.', 'parsedCsv', 'INVALID_PARSED_CSV');
  }

  const { customRules = null, advisorSplitRate = undefined, data = '' } = options;
  const baseRule = getCategoryRule('fundos', customRules);

  let effectiveSplit = baseRule.advisorSplitRate;
  if (advisorSplitRate !== undefined && advisorSplitRate !== null) {
    if (typeof advisorSplitRate !== 'number' || !Number.isFinite(advisorSplitRate) || advisorSplitRate < 0 || advisorSplitRate > 1) {
      throw new ValidationError(
        'Percentual do assessor deve estar entre 0% e 100%.',
        'advisorSplitRate',
        'RATE_OUT_OF_RANGE',
      );
    }
    effectiveSplit = advisorSplitRate;
  }

  const effectiveRules = {
    ...(customRules || {}),
    fundos: {
      ...baseRule,
      advisorSplitRate: effectiveSplit,
    },
  };

  const items = [];
  const operationsToImport = [];
  const totals = {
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

  for (const fund of parsedCsv.eligibleFunds) {
    const opInput = {
      categoryId: 'fundos',
      cliente: fund.categoria || 'Fundos BTG',
      produto: fund.fundo,
      taxCatalogId: 'btg-fundos-adm',
      issMunicipio: null,
      data: typeof data === 'string' ? data : '',
      valor: fund.valorAlocado,
      taxa: fund.taxaMensal, // ROA ADM / 12
      roaAdmAnual: fund.roaAdm,
      isin: fund.isin,
      liquidez: fund.liquidezMax,
      qtdCotistas: fund.qtdCotistas,
      ...(fund.vencimento ? { vencimento: fund.vencimento } : {}),
    };

    const calc = calculateOperation(opInput, effectiveRules);
    items.push({ fund, calc });
    operationsToImport.push(opInput);

    totals.count += 1;
    totals.valor += calc.valor;
    totals.receitaBruta += calc.receitaBruta;
    totals.impostosBtg += calc.impostosBtg;
    totals.receitaAposBtg += calc.receitaAposBtg;
    totals.repassePaceBruto += calc.repassePaceBruto;
    totals.retencaoBtg += calc.retencaoBtg;
    totals.impostosPace += calc.impostosPace;
    totals.liquido += calc.liquido;
    totals.assessor += calc.assessor;
    totals.margemPace += calc.margemPace;
  }

  return {
    items,
    operationsToImport,
    skippedNoRoaFunds: parsedCsv.skippedNoRoaFunds,
    stats: { ...parsedCsv.stats },
    totals,
    appliedRule: { ...effectiveRules.fundos },
  };
}

/**
 * Atalho completo: faz parsing seguro do CSV do Power BI e gera a pré-visualização mensalizada.
 */
export function importFundsFromCsvText(csvText, options = {}) {
  const parsed = parsePowerBiFundsCsv(csvText, options);
  return buildFundsImportPreview(parsed, options);
}

/**
 * Atalho completo: faz parsing seguro de planilha Excel (.xlsx) do Power BI e gera a pré-visualização mensalizada.
 */
export async function importFundsFromXlsxBuffer(buffer, options = {}) {
  const parsed = await parsePowerBiFundsXlsx(buffer, options);
  return buildFundsImportPreview(parsed, options);
}
