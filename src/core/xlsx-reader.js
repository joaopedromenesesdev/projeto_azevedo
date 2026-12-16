/**
 * Leitor puro de arquivos Excel (.xlsx / OOXML) em JavaScript ES Modules — zero dependências externas.
 * Funciona 100% offline tanto no navegador quanto no Node.js >= 18 via DecompressionStream('deflate-raw').
 *
 * Proteções cibernéticas integradas:
 * - Limite rígido de tamanho do arquivo compactado (5 MB padrão)
 * - Validação da assinatura PKZip e limite máximo de entradas no arquivo (200)
 * - Proteção contra ZIP Bomb (verifica tamanho declarado e tamanho real durante a descompressão, máx. 20 MB/XML)
 * - Proteção anti-XXE (rejeita XML contendo <!DOCTYPE ou <!ENTITY e usa parser textual sem entidades externas)
 * - Limite máximo de linhas por planilha (10.000 padrão).
 */

import { ValidationError } from './calculator.js';

export const MAX_XLSX_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_XLSX_ENTRIES = 200;
export const MAX_XML_UNCOMPRESSED_BYTES = 20 * 1024 * 1024; // 20 MB
export const MAX_XLSX_ROWS = 10_000;

const EOCD_SIG = 0x06054b50;
const CD_SIG = 0x02014b50;
const LFH_SIG = 0x04034b50;

function toUint8Array(input) {
  if (input instanceof Uint8Array) return input;
  if (input instanceof ArrayBuffer) return new Uint8Array(input);
  if (ArrayBuffer.isView(input)) {
    return new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  }
  throw new ValidationError('Arquivo Excel inválido: buffer binário esperado.', 'xlsx', 'INVALID_XLSX_BUFFER');
}

/**
 * Detecta rapidamente se o buffer inicia com assinatura PKZip (PK\x03\x04).
 */
export function isZipBuffer(input) {
  try {
    const bytes = toUint8Array(input);
    return (
      bytes.length >= 4 &&
      bytes[0] === 0x50 &&
      bytes[1] === 0x4b &&
      bytes[2] === 0x03 &&
      bytes[3] === 0x04
    );
  } catch {
    return false;
  }
}

async function inflateRawWithLimit(compressedBytes, maxBytes) {
  if (typeof DecompressionStream !== 'function') {
    throw new ValidationError(
      'Este ambiente não suporta DecompressionStream para leitura nativa de .xlsx. Exporte como .csv.',
      'xlsx',
      'DECOMPRESSION_UNAVAILABLE',
    );
  }

  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const reader = ds.readable.getReader();

  const writePromise = writer
    .write(compressedBytes)
    .then(() => writer.close())
    .catch((err) => {
      throw new ValidationError(
        `Falha ao descomprimir planilha Excel (.xlsx): ${err instanceof Error ? err.message : String(err)}`,
        'xlsx',
        'XLSX_CORRUPT_DEFLATE',
      );
    });

  const chunks = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => {});
          throw new ValidationError(
            'Arquivo Excel (.xlsx) excede o limite seguro de conteúdo descomprimido (proteção anti-ZIP bomb).',
            'xlsx',
            'XLSX_ZIP_BOMB',
          );
        }
        chunks.push(value);
      }
    }
    await writePromise;
  } catch (err) {
    if (err instanceof ValidationError) throw err;
    throw new ValidationError(
      `Arquivo Excel (.xlsx) corrompido ou ilegível: ${err instanceof Error ? err.message : String(err)}`,
      'xlsx',
      'XLSX_CORRUPT_DEFLATE',
    );
  }

  const out = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/**
 * Lê o Central Directory de um arquivo ZIP (.xlsx) com proteção contra corrupção e ZIP bomb.
 */
function readZipDirectory(bytes, { maxEntries = MAX_XLSX_ENTRIES, maxXmlBytes = MAX_XML_UNCOMPRESSED_BYTES } = {}) {
  if (!isZipBuffer(bytes)) {
    throw new ValidationError(
      'Arquivo Excel inválido: esperado formato .xlsx (Office Open XML). Caso seja um arquivo legado .xls, salve como .xlsx ou .csv.',
      'xlsx',
      'INVALID_XLSX_SIGNATURE',
    );
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // Localiza End of Central Directory (EOCD) nos últimos 65.557 bytes
  const minPos = Math.max(0, bytes.length - 65_557);
  let eocdOffset = -1;
  for (let pos = bytes.length - 22; pos >= minPos; pos -= 1) {
    if (view.getUint32(pos, true) === EOCD_SIG) {
      eocdOffset = pos;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new ValidationError('Arquivo Excel (.xlsx) corrompido: diretório ZIP ausente.', 'xlsx', 'XLSX_CORRUPT_ZIP');
  }

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdSize = view.getUint32(eocdOffset + 12, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);

  if (totalEntries > maxEntries) {
    throw new ValidationError(
      `Arquivo Excel (.xlsx) excede o limite de ${maxEntries} entradas internas.`,
      'xlsx',
      'XLSX_TOO_MANY_ENTRIES',
    );
  }
  if (cdOffset + cdSize > bytes.length) {
    throw new ValidationError('Arquivo Excel (.xlsx) corrompido: diretório fora dos limites.', 'xlsx', 'XLSX_CORRUPT_ZIP');
  }

  const decoder = new TextDecoder('utf-8');
  const entries = new Map();
  let ptr = cdOffset;

  for (let i = 0; i < totalEntries; i += 1) {
    if (ptr + 46 > bytes.length || view.getUint32(ptr, true) !== CD_SIG) {
      throw new ValidationError('Arquivo Excel (.xlsx) corrompido: entrada ZIP inválida.', 'xlsx', 'XLSX_CORRUPT_ZIP');
    }

    const compressionMethod = view.getUint16(ptr + 10, true);
    const compressedSize = view.getUint32(ptr + 20, true);
    const uncompressedSize = view.getUint32(ptr + 24, true);
    const nameLen = view.getUint16(ptr + 28, true);
    const extraLen = view.getUint16(ptr + 30, true);
    const commentLen = view.getUint16(ptr + 32, true);
    const localHeaderOffset = view.getUint32(ptr + 42, true);

    const nameBytes = bytes.subarray(ptr + 46, ptr + 46 + nameLen);
    const rawName = decoder.decode(nameBytes).replace(/\\/g, '/').replace(/^\/+/, '');
    ptr += 46 + nameLen + extraLen + commentLen;

    if (rawName.includes('..')) {
      throw new ValidationError('Entrada ZIP insegura detectada no arquivo .xlsx.', 'xlsx', 'XLSX_UNSAFE_PATH');
    }
    if (uncompressedSize > maxXmlBytes) {
      throw new ValidationError(
        'Arquivo Excel (.xlsx) excede o limite seguro de tamanho descomprimido.',
        'xlsx',
        'XLSX_ZIP_BOMB',
      );
    }

    entries.set(rawName, {
      name: rawName,
      compressionMethod,
      compressedSize,
      uncompressedSize,
      localHeaderOffset,
    });
  }

  return entries;
}

async function readZipEntryText(bytes, entry, maxXmlBytes = MAX_XML_UNCOMPRESSED_BYTES) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const offset = entry.localHeaderOffset;

  if (offset + 30 > bytes.length || view.getUint32(offset, true) !== LFH_SIG) {
    throw new ValidationError('Arquivo Excel (.xlsx) corrompido: cabeçalho local inválido.', 'xlsx', 'XLSX_CORRUPT_ZIP');
  }

  const nameLen = view.getUint16(offset + 26, true);
  const extraLen = view.getUint16(offset + 28, true);
  const dataStart = offset + 30 + nameLen + extraLen;
  const dataEnd = dataStart + entry.compressedSize;

  if (dataEnd > bytes.length) {
    throw new ValidationError('Arquivo Excel (.xlsx) truncado ou corrompido.', 'xlsx', 'XLSX_CORRUPT_ZIP');
  }

  const rawSlice = bytes.subarray(dataStart, dataEnd);
  let plainBytes;
  if (entry.compressionMethod === 0) {
    if (rawSlice.byteLength > maxXmlBytes) {
      throw new ValidationError('Conteúdo interno do .xlsx excede o limite seguro.', 'xlsx', 'XLSX_ZIP_BOMB');
    }
    plainBytes = rawSlice;
  } else if (entry.compressionMethod === 8) {
    plainBytes = await inflateRawWithLimit(rawSlice, maxXmlBytes);
  } else {
    throw new ValidationError(
      `Método de compressão ZIP não suportado (${entry.compressionMethod}) no arquivo .xlsx.`,
      'xlsx',
      'XLSX_UNSUPPORTED_COMPRESSION',
    );
  }

  const text = new TextDecoder('utf-8').decode(plainBytes);
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(text)) {
    throw new ValidationError(
      'Arquivo Excel (.xlsx) bloqueado por segurança: declaração XML DOCTYPE/ENTITY não permitida.',
      'xlsx',
      'XLSX_UNSAFE_XML',
    );
  }
  return text;
}

function decodeXmlEntities(text) {
  return String(text ?? '')
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : '';
    })
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&gt;/g, '>')
    .replace(/&lt;/g, '<')
    .replace(/&amp;/g, '&');
}

function getXmlAttr(attrsStr, attrName) {
  const re = new RegExp(`(?:^|\\s)${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i');
  const m = attrsStr.match(re);
  if (!m) return '';
  return decodeXmlEntities(m[1] ?? m[2] ?? '');
}

function columnLettersToIndex(colLetters) {
  let idx = 0;
  const upper = colLetters.toUpperCase();
  for (let i = 0; i < upper.length; i += 1) {
    idx = idx * 26 + (upper.charCodeAt(i) - 64);
  }
  return idx - 1;
}

function parseSharedStringsXml(xmlText) {
  const strings = [];
  const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/gi;
  let siMatch;
  while ((siMatch = siRe.exec(xmlText)) !== null) {
    const inner = siMatch[1];
    const parts = [];
    const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
    let tMatch;
    while ((tMatch = tRe.exec(inner)) !== null) {
      parts.push(decodeXmlEntities(tMatch[1]));
    }
    strings.push(parts.join(''));
  }
  return strings;
}

function resolveFirstWorksheetPath(entries, workbookXml, relsXml) {
  if (workbookXml && relsXml) {
    const sheetMatch = workbookXml.match(/<sheet\b([^>]*)\/?>/i);
    if (sheetMatch) {
      const rId =
        getXmlAttr(sheetMatch[1], 'r:id') ||
        getXmlAttr(sheetMatch[1], 'id');
      if (rId) {
        const relRe = /<Relationship\b([^>]*)\/?>/gi;
        let relMatch;
        while ((relMatch = relRe.exec(relsXml)) !== null) {
          if (getXmlAttr(relMatch[1], 'Id') === rId) {
            const target = getXmlAttr(relMatch[1], 'Target').replace(/\\/g, '/').replace(/^\/+/, '');
            const normalized = target.startsWith('xl/') ? target : `xl/${target}`;
            if (entries.has(normalized)) return normalized;
          }
        }
      }
    }
  }

  if (entries.has('xl/worksheets/sheet1.xml')) return 'xl/worksheets/sheet1.xml';

  for (const name of entries.keys()) {
    if (/^xl\/worksheets\/sheet\d+\.xml$/i.test(name)) {
      return name;
    }
  }
  return null;
}

function parseWorksheetXmlToRows(sheetXml, sharedStrings, maxRows = MAX_XLSX_ROWS) {
  const rows = [];
  const rowRe = /<row\b([^>]*)>([\s\S]*?)<\/row>/gi;
  let rowMatch;

  while ((rowMatch = rowRe.exec(sheetXml)) !== null) {
    if (rows.length >= maxRows) {
      throw new ValidationError(
        `Planilha Excel excede o limite máximo de ${maxRows} linhas.`,
        'xlsx',
        'XLSX_TOO_MANY_ROWS',
      );
    }

    const rowInner = rowMatch[2];
    const cells = [];
    let nextAutoCol = 0;

    const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/gi;
    let cellMatch;
    while ((cellMatch = cellRe.exec(rowInner)) !== null) {
      const attrs = cellMatch[1] || '';
      const body = cellMatch[2] || '';
      const cellRef = getXmlAttr(attrs, 'r');
      const colMatch = cellRef.match(/^([A-Z]+)\d+$/i);
      const colIdx = colMatch ? columnLettersToIndex(colMatch[1]) : nextAutoCol;
      nextAutoCol = colIdx + 1;

      if (colIdx < 0 || colIdx > 512) continue;

      const cellType = getXmlAttr(attrs, 't');
      let cellValue = '';

      if (cellType === 'inlineStr') {
        const parts = [];
        const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/gi;
        let tm;
        while ((tm = tRe.exec(body)) !== null) {
          parts.push(decodeXmlEntities(tm[1]));
        }
        cellValue = parts.join('');
      } else {
        const vMatch = body.match(/<v\b[^>]*>([\s\S]*?)<\/v>/i);
        if (vMatch) {
          const rawV = decodeXmlEntities(vMatch[1]);
          if (cellType === 's') {
            const idx = Number.parseInt(rawV, 10);
            cellValue = Number.isInteger(idx) && idx >= 0 && idx < sharedStrings.length
              ? sharedStrings[idx]
              : '';
          } else if (cellType === 'b') {
            cellValue = rawV === '1' ? 'TRUE' : 'FALSE';
          } else {
            cellValue = rawV;
          }
        }
      }

      while (cells.length <= colIdx) {
        cells.push('');
      }
      cells[colIdx] = cellValue;
    }

    rows.push(cells);
  }

  return rows;
}

/**
 * Extrai todas as linhas da primeira aba de um arquivo Excel (.xlsx) como matriz de strings `string[][]`.
 */
export async function parseXlsxFirstSheetRows(buffer, options = {}) {
  const maxBytes = options.maxBytes ?? MAX_XLSX_BYTES;
  const maxEntries = options.maxEntries ?? MAX_XLSX_ENTRIES;
  const maxXmlBytes = options.maxXmlBytes ?? MAX_XML_UNCOMPRESSED_BYTES;
  const maxRows = options.maxRows ?? MAX_XLSX_ROWS;

  const bytes = toUint8Array(buffer);
  if (bytes.byteLength === 0) {
    throw new ValidationError('Arquivo Excel (.xlsx) vazio.', 'xlsx', 'EMPTY_XLSX');
  }
  if (bytes.byteLength > maxBytes) {
    throw new ValidationError(
      `Arquivo Excel (.xlsx) excede o limite máximo permitido (${Math.round(maxBytes / (1024 * 1024))} MB).`,
      'xlsx',
      'XLSX_TOO_LARGE',
    );
  }

  const entries = readZipDirectory(bytes, { maxEntries, maxXmlBytes });

  const workbookEntry = entries.get('xl/workbook.xml');
  const relsEntry = entries.get('xl/_rels/workbook.xml.rels');
  const workbookXml = workbookEntry ? await readZipEntryText(bytes, workbookEntry, maxXmlBytes) : '';
  const relsXml = relsEntry ? await readZipEntryText(bytes, relsEntry, maxXmlBytes) : '';

  const sheetPath = resolveFirstWorksheetPath(entries, workbookXml, relsXml);
  if (!sheetPath || !entries.has(sheetPath)) {
    throw new ValidationError(
      'Arquivo Excel (.xlsx) não contém nenhuma planilha válida.',
      'xlsx',
      'XLSX_NO_SHEET',
    );
  }

  const sharedStringsEntry = entries.get('xl/sharedStrings.xml');
  const sharedStrings = sharedStringsEntry
    ? parseSharedStringsXml(await readZipEntryText(bytes, sharedStringsEntry, maxXmlBytes))
    : [];

  const sheetXml = await readZipEntryText(bytes, entries.get(sheetPath), maxXmlBytes);
  const rows = parseWorksheetXmlToRows(sheetXml, sharedStrings, maxRows);

  if (rows.length === 0) {
    throw new ValidationError('A planilha Excel (.xlsx) está vazia.', 'xlsx', 'EMPTY_XLSX');
  }

  return rows;
}
