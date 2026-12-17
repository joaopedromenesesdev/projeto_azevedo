/**
 * Módulo analítico puro para preparação das séries de dados dos gráficos SVG (AC-015).
 * Garante fechamento exato da decomposição da Receita Bruta e tratamento seguro de estado vazio.
 */

import { CATEGORY_IDS, DEFAULT_CATEGORY_RULES } from './categories.js';

const MONTHS_META = Object.freeze([
  { key: '01', short: 'Jan', name: 'Janeiro' },
  { key: '02', short: 'Fev', name: 'Fevereiro' },
  { key: '03', short: 'Mar', name: 'Março' },
  { key: '04', short: 'Abr', name: 'Abril' },
  { key: '05', short: 'Mai', name: 'Maio' },
  { key: '06', short: 'Jun', name: 'Junho' },
  { key: '07', short: 'Jul', name: 'Julho' },
  { key: '08', short: 'Ago', name: 'Agosto' },
  { key: '09', short: 'Set', name: 'Setembro' },
  { key: '10', short: 'Out', name: 'Outubro' },
  { key: '11', short: 'Nov', name: 'Novembro' },
  { key: '12', short: 'Dez', name: 'Dezembro' },
]);

const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function safeRatio(part, total) {
  if (!Number.isFinite(part) || !Number.isFinite(total) || total <= 0) return 0;
  return part / total;
}

/**
 * Resolve os fundos recorrentes ativos para uma competência (AAAA-MM) a partir
 * dos snapshots versionados, selecionando o snapshot mais recente <= yearMonth
 * e filtrando fundos cujo vencimento ainda não tenha passado (ou vazio = indeterminado).
 */
export function resolveRecurringFundsForMonth(fundsSnapshots = {}, yearMonth = '') {
  if (!YEAR_MONTH_RE.test(String(yearMonth)) || !fundsSnapshots || typeof fundsSnapshots !== 'object') {
    return {
      sourceYearMonth: null,
      items: [],
      count: 0,
      valor: 0,
      receitaBruta: 0,
      assessor: 0,
    };
  }

  const candidateKeys = Object.keys(fundsSnapshots)
    .filter(
      (k) =>
        YEAR_MONTH_RE.test(k) &&
        k <= yearMonth &&
        fundsSnapshots[k] &&
        Array.isArray(fundsSnapshots[k].items),
    )
    .sort();

  if (candidateKeys.length === 0) {
    return {
      sourceYearMonth: null,
      items: [],
      count: 0,
      valor: 0,
      receitaBruta: 0,
      assessor: 0,
    };
  }

  const sourceYearMonth = candidateKeys[candidateKeys.length - 1];
  const snapshot = fundsSnapshots[sourceYearMonth];
  const activeItems = [];
  let valor = 0;
  let receitaBruta = 0;
  let assessor = 0;

  for (const item of snapshot.items) {
    if (!item || typeof item !== 'object') continue;
    const venc = typeof item.vencimento === 'string' ? item.vencimento.trim() : '';
    if (venc && (!YEAR_MONTH_RE.test(venc) || venc < yearMonth)) {
      continue;
    }
    const itemValor = Number.isFinite(item.valor) && item.valor >= 0 ? item.valor : 0;
    const itemRecBruta =
      Number.isFinite(item.receitaBruta) && item.receitaBruta >= 0 ? item.receitaBruta : 0;
    const itemAssessor =
      Number.isFinite(item.assessor) && item.assessor >= 0 ? item.assessor : 0;

    activeItems.push({ ...item });
    valor += itemValor;
    receitaBruta += itemRecBruta;
    assessor += itemAssessor;
  }

  return {
    sourceYearMonth,
    items: activeItems,
    count: activeItems.length,
    valor,
    receitaBruta,
    assessor,
  };
}

/**
 * Distribuição de produção e comissão do assessor pelas 5 categorias oficiais.
 */
export function buildCategoryDistribution(consolidated) {
  const totalAssessor = consolidated?.totals?.assessor ?? 0;
  const totalReceita = consolidated?.totals?.receitaBruta ?? 0;
  const totalValor = consolidated?.totals?.valor ?? 0;

  return CATEGORY_IDS.map((categoryId) => {
    const summary = consolidated?.byCategory?.[categoryId];
    const meta = DEFAULT_CATEGORY_RULES[categoryId];
    const totals = summary?.totals ?? {
      count: 0,
      valor: 0,
      receitaBruta: 0,
      impostosBtg: 0,
      impostosPace: 0,
      liquido: 0,
      assessor: 0,
    };

    return {
      categoryId,
      name: meta.name,
      shortName: meta.shortName,
      color: meta.color,
      count: totals.count,
      valor: totals.valor,
      receitaBruta: totals.receitaBruta,
      impostosBtg: totals.impostosBtg,
      repassePaceBruto: totals.repassePaceBruto ?? 0,
      impostosPace: totals.impostosPace,
      liquido: totals.liquido,
      assessor: totals.assessor,
      shareAssessor: safeRatio(totals.assessor, totalAssessor),
      shareReceitaBruta: safeRatio(totals.receitaBruta, totalReceita),
      shareValor: safeRatio(totals.valor, totalValor),
    };
  });
}

/**
 * Decomposição completa (cascata) da Receita Bruta Total em 5 fatias mutuamente exclusivas:
 * Impostos BTG + Retenção BTG + Impostos Pace + Margem Pace + Comissão Assessor === Receita Bruta.
 */
export function buildRevenueWaterfall(consolidated) {
  const t = consolidated?.totals ?? {
    receitaBruta: 0,
    impostosBtg: 0,
    retencaoBtg: 0,
    impostosPace: 0,
    margemPace: 0,
    assessor: 0,
  };
  const gross = t.receitaBruta;

  const slices = [
    {
      key: 'impostosBtg',
      label: 'Impostos BTG',
      value: t.impostosBtg,
      shareOfGross: safeRatio(t.impostosBtg, gross),
      color: '#EF4444',
    },
    {
      key: 'retencaoBtg',
      label: 'Retenção BTG',
      value: t.retencaoBtg,
      shareOfGross: safeRatio(t.retencaoBtg, gross),
      color: '#64748b',
    },
    {
      key: 'impostosPace',
      label: 'Impostos Pace (aprox.)',
      value: t.impostosPace,
      shareOfGross: safeRatio(t.impostosPace, gross),
      color: '#F59E0B',
    },
    {
      key: 'margemPace',
      label: 'Margem Líquida Pace',
      value: t.margemPace,
      shareOfGross: safeRatio(t.margemPace, gross),
      color: '#2563EB',
    },
    {
      key: 'assessor',
      label: 'Comissão Assessor',
      value: t.assessor,
      shareOfGross: safeRatio(t.assessor, gross),
      color: '#10B981',
    },
  ];

  const sumValues = slices.reduce((acc, s) => acc + s.value, 0);

  return {
    receitaBruta: gross,
    sumValues,
    slices,
  };
}

/**
 * Ranking dos principais clientes e produtos por comissão de Assessor.
 */
export function buildTopRankings(consolidated, limit = 8) {
  const ops = consolidated?.operations ?? [];
  const totalAssessor = consolidated?.totals?.assessor ?? 0;

  const clientMap = new Map();
  const productMap = new Map();

  for (const op of ops) {
    const clientName = op.cliente?.trim() || 'Não informado';
    const prodName = op.produto?.trim() || DEFAULT_CATEGORY_RULES[op.categoryId]?.shortName || 'Não informado';

    const c = clientMap.get(clientName) ?? { label: clientName, valor: 0, receitaBruta: 0, assessor: 0, count: 0 };
    c.valor += op.valor;
    c.receitaBruta += op.receitaBruta;
    c.assessor += op.assessor;
    c.count += 1;
    clientMap.set(clientName, c);

    const p = productMap.get(prodName) ?? { label: prodName, valor: 0, receitaBruta: 0, assessor: 0, count: 0 };
    p.valor += op.valor;
    p.receitaBruta += op.receitaBruta;
    p.assessor += op.assessor;
    p.count += 1;
    productMap.set(prodName, p);
  }

  const sortAndFormat = (map) =>
    [...map.values()]
      .sort((a, b) => b.assessor - a.assessor)
      .slice(0, limit)
      .map((item) => ({
        ...item,
        shareAssessor: safeRatio(item.assessor, totalAssessor),
      }));

  return {
    byClient: sortAndFormat(clientMap),
    byProduct: sortAndFormat(productMap),
  };
}

/**
 * Série anual mês a mês (Jan–Dez) combinando meses confirmados em monthlyHistory
 * com a projeção recorrente automática dos Fundos ativos em cada competência (AC-018).
 */
export function buildAnnualMonthlySeries(monthlyHistory = {}, year = '2026', options = {}) {
  const targetYear = String(year || '2026').slice(0, 4);
  const fundsSnapshots = options?.fundsSnapshots ?? {};
  const months = MONTHS_META.map((m, idx) => ({
    monthIndex: idx + 1,
    monthKey: m.key,
    label: m.short,
    fullName: m.name,
    yearMonth: `${targetYear}-${m.key}`,
    registered: false,
    projected: false,
    sourceYearMonth: null,
    count: 0,
    valor: 0,
    receitaBruta: 0,
    assessor: 0,
    recurringFundsAssessor: 0,
  }));

  const yearsSet = new Set();
  const entries = monthlyHistory && typeof monthlyHistory === 'object' ? Object.entries(monthlyHistory) : [];

  for (const [ym, rec] of entries) {
    const match = String(ym).match(/^(\d{4})-(0[1-9]|1[0-2])$/);
    if (!match || !rec || typeof rec !== 'object') continue;
    yearsSet.add(match[1]);
    if (match[1] !== targetYear) continue;

    const monthIdx = Number(match[2]) - 1;
    const bucket = months[monthIdx];
    bucket.registered = true;
    bucket.projected = false;
    bucket.count = Number.isFinite(rec.count) ? rec.count : 0;
    bucket.valor = Number.isFinite(rec.valor) ? rec.valor : 0;
    bucket.receitaBruta = Number.isFinite(rec.receitaBruta) ? rec.receitaBruta : 0;
    bucket.assessor = Number.isFinite(rec.assessor) ? rec.assessor : 0;
    bucket.recurringFundsAssessor = Number.isFinite(rec.recurringFundsAssessor)
      ? rec.recurringFundsAssessor
      : 0;
  }

  const snapshotEntries =
    fundsSnapshots && typeof fundsSnapshots === 'object' ? Object.entries(fundsSnapshots) : [];
  const fundSnapshotMonths = [];

  for (const [ym, snap] of snapshotEntries) {
    const match = String(ym).match(/^(\d{4})-(0[1-9]|1[0-2])$/);
    if (!match || !snap || !Array.isArray(snap.items)) continue;
    yearsSet.add(match[1]);
    if (match[1] !== targetYear || snap.items.length === 0) continue;

    const monthIdx = Number(match[2]) - 1;
    const meta = MONTHS_META[monthIdx];
    const snapAssessor = snap.items.reduce(
      (sum, it) => sum + (Number.isFinite(it?.assessor) && it.assessor >= 0 ? it.assessor : 0),
      0,
    );
    fundSnapshotMonths.push({
      yearMonth: ym,
      monthKey: meta.key,
      label: meta.short,
      fullName: meta.name,
      count: snap.items.length,
      assessor: snapAssessor,
    });
  }
  fundSnapshotMonths.sort((a, b) => a.yearMonth.localeCompare(b.yearMonth));

  for (const bucket of months) {
    if (bucket.registered) continue;
    const recurring = resolveRecurringFundsForMonth(fundsSnapshots, bucket.yearMonth);
    if (recurring.count > 0 && recurring.assessor > 0) {
      bucket.projected = true;
      bucket.sourceYearMonth = recurring.sourceYearMonth;
      bucket.count = recurring.count;
      bucket.valor = recurring.valor;
      bucket.receitaBruta = recurring.receitaBruta;
      bucket.assessor = recurring.assessor;
      bucket.recurringFundsAssessor = recurring.assessor;
    }
  }

  const totalAssessor = months.reduce((acc, m) => acc + m.assessor, 0);
  const registeredMonths = months.filter((m) => m.registered);
  const projectedMonths = months.filter((m) => m.projected);
  const realizedTotalAssessor = registeredMonths.reduce((acc, m) => acc + m.assessor, 0);
  const projectedTotalAssessor = projectedMonths.reduce((acc, m) => acc + m.assessor, 0);
  const activeMonths = months.filter((m) => m.assessor > 0);
  const activeMonthsCount = activeMonths.length;
  const averageActiveMonth = activeMonthsCount > 0 ? totalAssessor / activeMonthsCount : 0;

  let bestMonth = null;
  for (const m of months) {
    if (m.assessor > 0 && (!bestMonth || m.assessor > bestMonth.assessor)) {
      bestMonth = m;
    }
  }

  return {
    year: targetYear,
    months,
    registeredMonths,
    projectedMonths,
    projectedMonthsCount: projectedMonths.length,
    fundSnapshotMonths,
    realizedTotalAssessor,
    projectedTotalAssessor,
    totalAssessor,
    activeMonthsCount,
    averageActiveMonth,
    bestMonth,
    availableYears: [...yearsSet].sort(),
    hasData: totalAssessor > 0,
  };
}

/**
 * Consolida todas as séries analíticas para os gráficos do dashboard e do relatório.
 */
export function buildAnalyticsData(consolidated, options = {}) {
  const categories = buildCategoryDistribution(consolidated);
  const waterfall = buildRevenueWaterfall(consolidated);
  const rankings = buildTopRankings(consolidated);
  const year = options.year ?? '2026';
  const monthlyHistory = options.monthlyHistory ?? {};
  const fundsSnapshots = options.fundsSnapshots ?? {};
  const annualSeries = buildAnnualMonthlySeries(monthlyHistory, year, { fundsSnapshots });
  const hasData = (consolidated?.totals?.count ?? 0) > 0 && (consolidated?.totals?.receitaBruta ?? 0) > 0;

  return {
    hasData,
    categories,
    waterfall,
    rankings,
    annualSeries,
  };
}
