/**
 * Utilitários puros de formatação pt-BR, parsing numérico e escape HTML.
 * Sem dependência de DOM — testável no node --test e usado no browser.
 */

const currencyFmt = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFmt = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatCurrency(value) {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  const clean = Math.abs(n) < 1e-12 ? 0 : n;
  return currencyFmt.format(clean);
}

export function formatCurrencyCompact(value) {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1_000_000) {
    return `${sign}R$ ${(abs / 1_000_000).toFixed(2).replace('.', ',')} mi`;
  }
  if (abs >= 1_000) {
    return `${sign}R$ ${(abs / 1_000).toFixed(1).replace('.', ',')} mil`;
  }
  return formatCurrency(n);
}

export function formatNumber(value, decimals = 2) {
  const n = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  if (decimals === 2) return numberFmt.format(Math.abs(n) < 1e-12 ? 0 : n);
  return new Intl.NumberFormat('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Math.abs(n) < 1e-12 ? 0 : n);
}

/**
 * Aplica máscara financeira pt-BR em tempo real (centavos automáticos):
 * "1" -> "0,01", "100000000" -> "1.000.000,00".
 */
export function formatCurrencyInputMask(raw) {
  const digits = String(raw ?? '').replace(/\D/g, '').slice(0, 15);
  if (!digits) return '';
  const cents = Number.parseInt(digits, 10);
  if (!Number.isFinite(cents) || cents === 0) return '';
  return formatNumber(cents / 100, 2);
}

export function formatPercent(fraction, decimals = 2) {
  const n = typeof fraction === 'number' && Number.isFinite(fraction) ? fraction * 100 : 0;
  return `${formatNumber(n, decimals)}%`;
}

export function formatDateBR(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return '—';
  const match = isoDate.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

/**
 * Converte strings numéricas pt-BR ou en-US (ex.: "1.000.000,00", "R$ 500,50", "100000.25")
 * em número JavaScript finito (ou NaN se inválido).
 */
export function parseNumberInput(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : Number.NaN;
  if (raw === null || raw === undefined) return Number.NaN;
  const cleaned = String(raw).replace(/[R$\s%]/g, '').trim();
  if (!cleaned) return Number.NaN;

  // Se houver vírgula e ponto, assume formato pt-BR (ponto = milhar, vírgula = decimal)
  if (cleaned.includes(',') && cleaned.includes('.')) {
    return Number(cleaned.replace(/\./g, '').replace(',', '.'));
  }
  if (cleaned.includes(',')) {
    return Number(cleaned.replace(',', '.'));
  }
  // Múltiplos pontos sem vírgula (ex.: "1.000.000") -> separador de milhar
  if ((cleaned.match(/\./g) || []).length > 1) {
    return Number(cleaned.replace(/\./g, ''));
  }
  return Number(cleaned);
}

/**
 * Converte entrada percentual digitada pelo usuário (ex.: "2", "2,00%", "0,5")
 * em fração decimal (0.02, 0.005).
 */
export function parsePercentInput(raw) {
  const num = parseNumberInput(raw);
  if (!Number.isFinite(num)) return Number.NaN;
  return num / 100;
}

export function normalizeText(str) {
  return String(str ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export const MONTH_OPTIONS = Object.freeze([
  Object.freeze({ key: '01', short: 'Jan', name: 'Janeiro' }),
  Object.freeze({ key: '02', short: 'Fev', name: 'Fevereiro' }),
  Object.freeze({ key: '03', short: 'Mar', name: 'Março' }),
  Object.freeze({ key: '04', short: 'Abr', name: 'Abril' }),
  Object.freeze({ key: '05', short: 'Mai', name: 'Maio' }),
  Object.freeze({ key: '06', short: 'Jun', name: 'Junho' }),
  Object.freeze({ key: '07', short: 'Jul', name: 'Julho' }),
  Object.freeze({ key: '08', short: 'Ago', name: 'Agosto' }),
  Object.freeze({ key: '09', short: 'Set', name: 'Setembro' }),
  Object.freeze({ key: '10', short: 'Out', name: 'Outubro' }),
  Object.freeze({ key: '11', short: 'Nov', name: 'Novembro' }),
  Object.freeze({ key: '12', short: 'Dez', name: 'Dezembro' }),
]);

export const YEAR_OPTIONS = Object.freeze(['2024', '2025', '2026', '2027', '2028', '2029', '2030']);

export function parsePeriodoString(periodo, fallbackYear = '2026', fallbackMonth = '12') {
  const raw = String(periodo ?? '').trim();
  const yearMatch = raw.match(/\b(20\d{2})\b/);
  const ano = yearMatch ? yearMatch[1] : fallbackYear;

  const norm = normalizeText(raw);
  if (norm.includes('anual') || norm.includes('todos')) {
    return { mes: 'ALL', ano };
  }

  for (const m of MONTH_OPTIONS) {
    if (norm.includes(normalizeText(m.name)) || new RegExp(`\\b${normalizeText(m.short)}\\b`).test(norm)) {
      return { mes: m.key, ano };
    }
  }

  const isoMatch = raw.match(/\b20\d{2}-(\d{2})\b/);
  if (isoMatch && MONTH_OPTIONS.some((m) => m.key === isoMatch[1])) {
    return { mes: isoMatch[1], ano };
  }

  return { mes: fallbackMonth, ano };
}

export function formatPeriodoString(mes, ano) {
  const safeYear = String(ano || '2026');
  if (mes === 'ALL') return `Anual / ${safeYear}`;
  const found = MONTH_OPTIONS.find((m) => m.key === mes);
  return found ? `${found.name} / ${safeYear}` : `Dezembro / ${safeYear}`;
}

export function buildDefaultDateForPeriodo(mes, ano) {
  const safeYear = String(ano || '2026');
  const today = new Date();
  const todayIso = today.toISOString().slice(0, 10);
  const safeMonth = mes === 'ALL' ? todayIso.slice(5, 7) : mes;
  if (todayIso.startsWith(`${safeYear}-${safeMonth}`)) {
    return todayIso;
  }
  return `${safeYear}-${safeMonth}-15`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
