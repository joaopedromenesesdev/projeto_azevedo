/**
 * Componentes de gráficos vetoriais 100% nativos em SVG puro (Q-004).
 * Zero dependências externas, funcionamento 100% offline e nitidez vetorial na impressão PDF.
 */

import { escapeHtml, formatCurrency, formatCurrencyCompact, formatPercent } from './formatters.js';

/**
 * Paleta oficial de gráficos Pace Capital (Ritmo Wealth Pro).
 */
export const PACE_CHART_PALETTE = Object.freeze([
  '#2563EB',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#F97316',
  '#6366F1',
]);

/**
 * Gráfico de barras horizontais: Comissão do Assessor por categoria.
 * Margem esquerda ampliada (134px) para evitar qualquer corte em "Op. Estruturadas".
 */
export function renderCategoryBarChart(categories = []) {
  const maxVal = Math.max(...categories.map((c) => c.assessor), 0);
  if (maxVal <= 0) {
    return `
      <div class="empty-state">
        <strong>Sem produção registrada ainda</strong>
        <span>Lance operações na aba Lançamentos para visualizar os gráficos.</span>
      </div>
    `;
  }

  const rowHeight = 36;
  const topPad = 6;
  const leftLabelW = 144;
  const barAreaW = 272;
  const rightValueW = 128;
  const width = leftLabelW + barAreaW + rightValueW + 12; // 556
  const height = topPad + categories.length * rowHeight + 4; // 190

  const rowsSvg = categories
    .map((cat, idx) => {
      const y = topPad + idx * rowHeight;
      const barW = maxVal > 0 ? Math.max((cat.assessor / maxVal) * barAreaW, cat.assessor > 0 ? 4 : 0) : 0;
      const pctLabel = formatPercent(cat.shareAssessor, 1);
      const barColor = cat.color || PACE_CHART_PALETTE[idx % PACE_CHART_PALETTE.length];
      return `
        <g class="chart-row" transform="translate(0, ${y})">
          <title>${escapeHtml(cat.name)}: ${escapeHtml(formatCurrency(cat.assessor))} (${escapeHtml(pctLabel)})</title>
          <text x="${leftLabelW - 14}" y="16" text-anchor="end" font-family="Inter, sans-serif" font-size="12.5" font-weight="600" fill="#0a1b37">
            ${escapeHtml(cat.shortName)}
          </text>
          <rect x="${leftLabelW}" y="5" width="${barAreaW}" height="14" rx="7" fill="#f1f5f9" />
          <rect class="chart-bar" x="${leftLabelW}" y="5" width="${barW.toFixed(2)}" height="14" rx="7" fill="${barColor}" />
          <text x="${leftLabelW + barAreaW + 10}" y="15" text-anchor="start" font-family="Inter, sans-serif" font-size="12.5" font-weight="700" fill="#0a1b37">
            ${escapeHtml(formatCurrency(cat.assessor))}
          </text>
          <text x="${leftLabelW + barAreaW + 10}" y="29" text-anchor="start" font-family="Inter, sans-serif" font-size="10.5" fill="#64748b">
            ${escapeHtml(pctLabel)} · ${cat.count} op.
          </text>
        </g>
      `;
    })
    .join('');

  return `
    <div class="chart-box">
      <svg class="chart-svg chart-svg-bars" viewBox="0 0 ${width} ${height}" role="img" aria-label="Comissão do Assessor por categoria">
        ${rowsSvg}
      </svg>
    </div>
  `;
}

/**
 * Gráfico Donut SVG: Participação percentual da Comissão do Assessor por categoria.
 */
export function renderCategoryDonutChart(categories = []) {
  const active = categories.filter((c) => c.assessor > 0);
  const total = active.reduce((acc, c) => acc + c.assessor, 0);

  if (total <= 0) {
    return `
      <div class="empty-state">
        <strong>Aguardando lançamentos</strong>
        <span>A distribuição percentual aparecerá automaticamente ao adicionar operações.</span>
      </div>
    `;
  }

  const cx = 100;
  const cy = 100;
  const radius = 68;
  const strokeWidth = 30;
  const circumference = 2 * Math.PI * radius;
  const sliceGap = active.length > 1 ? 2.5 : 0;

  let offset = 0;
  const segments = active
    .map((cat, idx) => {
      const ratio = cat.assessor / total;
      const rawDash = ratio * circumference;
      const visibleDash = Math.max(rawDash - sliceGap, 1);
      const segColor = cat.color || PACE_CHART_PALETTE[idx % PACE_CHART_PALETTE.length];
      const seg = `
        <circle
          cx="${cx}" cy="${cy}" r="${radius}"
          fill="none"
          stroke="${segColor}"
          stroke-width="${strokeWidth}"
          stroke-dasharray="${visibleDash.toFixed(2)} ${(circumference - visibleDash).toFixed(2)}"
          stroke-dashoffset="${(-offset).toFixed(2)}"
          transform="rotate(-90 ${cx} ${cy})"
        >
          <title>${escapeHtml(cat.name)}: ${escapeHtml(formatCurrency(cat.assessor))} (${escapeHtml(formatPercent(ratio, 1))})</title>
        </circle>
      `;
      offset += rawDash;
      return seg;
    })
    .join('');

  const legend = active
    .map((cat, idx) => {
      const segColor = cat.color || PACE_CHART_PALETTE[idx % PACE_CHART_PALETTE.length];
      return `
      <div class="ritmo-legend-row">
        <span class="ritmo-legend-bar" style="background:${segColor}"></span>
        <div class="ritmo-legend-info">
          <span class="ritmo-legend-name">${escapeHtml(cat.name)}</span>
          <span class="ritmo-legend-meta">
            <strong class="number-font">${escapeHtml(formatCurrency(cat.assessor))}</strong>
            <span>${escapeHtml(formatPercent(cat.shareAssessor, 1))}</span>
          </span>
        </div>
      </div>
    `;
    })
    .join('');

  return `
    <div class="chart-box">
      <div class="donut-layout">
        <svg class="donut-svg" width="184" height="184" viewBox="0 0 200 200" role="img" aria-label="Participação percentual por categoria">
          <circle cx="${cx}" cy="${cy}" r="${radius}" fill="none" stroke="#ffffff" stroke-width="${strokeWidth + 2}" />
          ${segments}
          <text x="${cx}" y="${cy - 6}" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.8" fill="#64748b">TOTAL ASSESSOR</text>
          <text x="${cx}" y="${cy + 14}" text-anchor="middle" font-family="Outfit, Inter, sans-serif" font-size="14.5" font-weight="800" fill="#0a1b37">${escapeHtml(formatCurrencyCompact(total))}</text>
        </svg>
        <div class="ritmo-legend-list">
          ${legend}
        </div>
      </div>
    </div>
  `;
}

/**
 * Gráfico de composição/cascata da Receita Bruta (Impostos BTG + Retenção BTG + Impostos Pace + Margem Pace + Assessor).
 */
export function renderRevenueWaterfallChart(waterfall) {
  if (!waterfall || waterfall.receitaBruta <= 0) {
    return `
      <div class="empty-state">
        <strong>Sem receita bruta para decompor</strong>
        <span>Os tributos e repasses serão exibidos em tempo real assim que houver produção.</span>
      </div>
    `;
  }

  const barWidth = 600;
  const barHeight = 20;
  let currentX = 0;

  const rects = waterfall.slices
    .filter((s) => s.value > 0)
    .map((slice) => {
      const w = Math.max(slice.shareOfGross * barWidth, 2);
      const rect = `
        <rect x="${currentX.toFixed(2)}" y="2" width="${w.toFixed(2)}" height="${barHeight}" fill="${slice.color}">
          <title>${escapeHtml(slice.label)}: ${escapeHtml(formatCurrency(slice.value))} (${escapeHtml(formatPercent(slice.shareOfGross, 2))} da Receita Bruta)</title>
        </rect>
      `;
      currentX += w;
      return rect;
    })
    .join('');

  const breakdownRows = waterfall.slices
    .map(
      (slice) => `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid #f1f5f9;">
        <span class="legend-item">
          <span class="legend-swatch" style="background:${slice.color}"></span>
          <strong style="color:#0a1b37;font-size:12.5px;">${escapeHtml(slice.label)}</strong>
        </span>
        <span class="num" style="font-size:12.5px;">
          <strong>${escapeHtml(formatCurrency(slice.value))}</strong>
          <span style="color:#64748b;margin-left:6px;">(${escapeHtml(formatPercent(slice.shareOfGross, 2))})</span>
        </span>
      </div>
    `,
    )
    .join('');

  return `
    <div class="chart-box">
      <div style="display:flex;justify-content:space-between;align-items:baseline;font-size:12.5px;color:#64748b;">
        <span>Receita Bruta Total (100%)</span>
        <strong style="font-size:14.5px;color:#0a1b37;" class="num">${escapeHtml(formatCurrency(waterfall.receitaBruta))}</strong>
      </div>
      <svg class="chart-svg chart-svg-waterfall" viewBox="0 0 ${barWidth} 24" preserveAspectRatio="none" role="img" aria-label="Decomposição da Receita Bruta">
        <defs>
          <clipPath id="waterfall-clip">
            <rect x="0" y="2" width="${barWidth}" height="${barHeight}" rx="8" />
          </clipPath>
        </defs>
        <g clip-path="url(#waterfall-clip)">
          <rect x="0" y="2" width="${barWidth}" height="${barHeight}" fill="#e2e8f0" />
          ${rects}
        </g>
      </svg>
      <div>${breakdownRows}</div>
    </div>
  `;
}

/**
 * Gráfico de barras simples para Ranking de Clientes ou Produtos.
 */
export function renderRankingChart(items = [], emptyTitle = 'Sem itens no ranking') {
  if (!items || items.length === 0) {
    return `
      <div class="empty-state">
        <strong>${escapeHtml(emptyTitle)}</strong>
        <span>Os maiores geradores de comissão aparecerão aqui automaticamente.</span>
      </div>
    `;
  }

  const maxVal = Math.max(...items.map((i) => i.assessor), 0);
  const rows = items
    .map((item) => {
      const pct = maxVal > 0 ? (item.assessor / maxVal) * 100 : 0;
      return `
        <div style="margin-bottom:10px;">
          <div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;margin-bottom:3px;">
            <strong style="color:#0a1b37;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(item.label)}</strong>
            <span class="num" style="color:#059669;font-weight:700;">${escapeHtml(formatCurrency(item.assessor))} <span style="color:#64748b;font-weight:500;">(${escapeHtml(formatPercent(item.shareAssessor, 1))})</span></span>
          </div>
          <div style="height:8px;background:#f1f5f9;border-radius:999px;overflow:hidden;">
            <div style="height:100%;width:${pct.toFixed(1)}%;background:linear-gradient(90deg,#0a1b37,#2563EB);border-radius:999px;"></div>
          </div>
        </div>
      `;
    })
    .join('');

  return `<div class="chart-box">${rows}</div>`;
}

/**
 * Gráfico em linha anual (Jan–Dez): Evolução mensal dos ganhos do assessor (Design System Pace Capital).
 */
export function renderAnnualLineChart(annualSeries) {
  if (!annualSeries) return '';
  const months = annualSeries.months ?? [];
  const maxVal = Math.max(...months.map((m) => m.assessor), 0);

  const summaryHtml = `
    <div class="annual-summary-strip">
      <div class="annual-stat">
        <span>Total em ${escapeHtml(annualSeries.year)}</span>
        <strong class="number-font">${escapeHtml(formatCurrency(annualSeries.totalAssessor))}</strong>
      </div>
      <div class="annual-stat">
        <span>Média Mensal (${annualSeries.activeMonthsCount} ${annualSeries.activeMonthsCount === 1 ? 'mês ativo' : 'meses ativos'})</span>
        <strong class="number-font">${escapeHtml(formatCurrency(annualSeries.averageActiveMonth))}</strong>
      </div>
      <div class="annual-stat">
        <span>Melhor Mês</span>
        <strong class="number-font" style="color:var(--status-success);">
          ${
            annualSeries.bestMonth
              ? `${escapeHtml(annualSeries.bestMonth.fullName)} (${escapeHtml(formatCurrency(annualSeries.bestMonth.assessor))})`
              : '—'
          }
        </strong>
      </div>
    </div>
  `;

  if (maxVal <= 0) {
    const otherYears = (annualSeries.availableYears ?? []).filter((y) => y !== annualSeries.year);
    const switchButtons = otherYears.length > 0
      ? `<div style="margin-top:10px;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;">
          ${otherYears.map((y) => `<button type="button" class="btn btn-outline btn-sm" data-switch-year="${escapeHtml(y)}">Ver meses registrados em ${escapeHtml(y)}</button>`).join('')}
        </div>`
      : '';
    return `
      <div class="chart-box">
        ${summaryHtml}
        <div class="empty-state" style="padding:24px 16px;">
          <strong>Nenhum mês registrado em ${escapeHtml(annualSeries.year)} ainda</strong>
          <span>Selecione o mês desejado em <strong>Período</strong> e clique em <strong>Registrar Mês</strong> para gravar o resultado no gráfico anual.</span>
          ${switchButtons}
        </div>
      </div>
    `;
  }

  const width = 1360;
  const height = 230;
  const padLeft = 74;
  const padRight = 44;
  const padTop = 30;
  const padBottom = 34;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;
  const yCeiling = maxVal * 1.18;

  const coords = months.map((m, idx) => {
    const x = padLeft + (idx / Math.max(months.length - 1, 1)) * plotW;
    const y = padTop + plotH - (m.assessor / yCeiling) * plotH;
    return { ...m, x, y };
  });

  // Curva suave (Catmull-Rom para Bezier cúbico — equivalente a tension: 0.4)
  let linePath = `M ${coords[0].x.toFixed(2)} ${coords[0].y.toFixed(2)}`;
  for (let i = 0; i < coords.length - 1; i += 1) {
    const p0 = coords[Math.max(0, i - 1)];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[Math.min(coords.length - 1, i + 2)];
    const tension = 0.22;
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = Math.min(padTop + plotH, Math.max(padTop, p1.y + (p2.y - p0.y) * tension));
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = Math.min(padTop + plotH, Math.max(padTop, p2.y - (p3.y - p1.y) * tension));
    linePath += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }

  const baseLineY = (padTop + plotH).toFixed(2);
  const areaPath = `${linePath} L ${coords[coords.length - 1].x.toFixed(2)} ${baseLineY} L ${coords[0].x.toFixed(2)} ${baseLineY} Z`;

  const gridLevels = [0, 0.25, 0.5, 0.75, 1];
  const gridSvg = gridLevels
    .map((ratio) => {
      const y = padTop + plotH - ratio * plotH;
      const val = yCeiling * ratio;
      return `
        <line x1="${padLeft}" y1="${y.toFixed(2)}" x2="${width - padRight}" y2="${y.toFixed(2)}" stroke="#e2e8f0" stroke-dasharray="${ratio === 0 ? 'none' : '4 4'}" />
        <text x="${padLeft - 10}" y="${(y + 4).toFixed(2)}" text-anchor="end" font-family="Inter, sans-serif" font-size="12" font-weight="600" fill="#64748b">
          ${escapeHtml(formatCurrencyCompact(val))}
        </text>
      `;
    })
    .join('');

  const pointsSvg = coords
    .map((pt) => {
      const isBest =
        annualSeries.bestMonth &&
        !pt.projected &&
        pt.monthKey === annualSeries.bestMonth.monthKey;
      const hasVal = pt.assessor > 0;
      const isProjected = Boolean(pt.projected && hasVal);
      const pointFill = isProjected ? '#ecfeff' : isBest ? '#10B981' : '#ffffff';
      const pointStroke = isProjected ? '#06B6D4' : isBest ? '#047857' : '#0a1b37';
      const strokeDash = isProjected ? ' stroke-dasharray="2.5 2"' : '';
      const labelColor = isProjected ? '#0e7490' : hasVal ? '#0a1b37' : '#64748b';
      const titleSuffix = isProjected
        ? `Projeção recorrente de Fundos — base ${pt.sourceYearMonth ?? ''}`
        : pt.registered && pt.recurringFundsAssessor > 0
          ? `${pt.count} ${pt.count === 1 ? 'operação' : 'operações'} · inclui ${formatCurrency(pt.recurringFundsAssessor)} de Fundos recorrentes`
          : `${pt.count} ${pt.count === 1 ? 'operação' : 'operações'}`;
      return `
        <g class="chart-row">
          <title>${escapeHtml(pt.fullName)}/${escapeHtml(annualSeries.year)}: ${escapeHtml(formatCurrency(pt.assessor))} (${escapeHtml(titleSuffix)})</title>
          <text x="${pt.x.toFixed(2)}" y="${(height - 10).toFixed(2)}" text-anchor="middle" font-family="Inter, sans-serif" font-size="12.5" font-weight="${hasVal ? '700' : '500'}" fill="${hasVal ? '#0a1b37' : '#64748b'}">
            ${escapeHtml(pt.label)}
          </text>
          ${
            hasVal
              ? `<text x="${pt.x.toFixed(2)}" y="${Math.max(15, pt.y - 13).toFixed(2)}" text-anchor="middle" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="${labelColor}" paint-order="stroke" stroke="#ffffff" stroke-width="4" stroke-linejoin="round">${escapeHtml(formatCurrencyCompact(pt.assessor))}</text>`
              : ''
          }
          <circle cx="${pt.x.toFixed(2)}" cy="${pt.y.toFixed(2)}" r="${hasVal ? 5.5 : 4}" fill="${pointFill}" stroke="${pointStroke}" stroke-width="${hasVal ? 2.8 : 1.8}"${strokeDash} />
        </g>
      `;
    })
    .join('');

  const legendHtml =
    (annualSeries.projectedMonthsCount ?? 0) > 0
      ? `
      <div class="annual-legend-bar">
        <span class="annual-legend-item"><span class="annual-dot realized"></span> Realizado (registrado)</span>
        <span class="annual-legend-item"><span class="annual-dot projected"></span> Projeção recorrente (Fundos ativos)</span>
      </div>
    `
      : '';

  const registeredChipsHtml =
    (annualSeries.registeredMonths ?? []).length > 0
      ? `
      <div class="registered-months-bar">
        <span style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--text-muted);">Meses registrados:</span>
        ${annualSeries.registeredMonths
          .map(
            (m) => `
          <span class="month-chip">
            <span>${escapeHtml(m.label)}/${escapeHtml(annualSeries.year)} · ${escapeHtml(formatCurrency(m.assessor))}</span>
            <button type="button" class="month-chip-remove no-print" data-remove-month="${escapeHtml(m.yearMonth)}" title="Remover ${escapeHtml(m.fullName)}/${escapeHtml(annualSeries.year)} do gráfico">×</button>
          </span>
        `,
          )
          .join('')}
      </div>
    `
      : '';

  const fundSnapshotChipsHtml =
    (annualSeries.fundSnapshotMonths ?? []).length > 0
      ? `
      <div class="registered-months-bar">
        <span style="font-size:11.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;color:var(--text-muted);">Base recorrente de Fundos:</span>
        ${annualSeries.fundSnapshotMonths
          .map(
            (m) => `
          <span class="month-chip month-chip-cyan">
            <span>${escapeHtml(m.label)}/${escapeHtml(annualSeries.year)} (${m.count} fundo${m.count === 1 ? '' : 's'} · ${escapeHtml(formatCurrency(m.assessor))})</span>
            <button type="button" class="month-chip-remove no-print" data-remove-funds-snapshot="${escapeHtml(m.yearMonth)}" title="Remover base recorrente de Fundos de ${escapeHtml(m.fullName)}/${escapeHtml(annualSeries.year)}">×</button>
          </span>
        `,
          )
          .join('')}
      </div>
    `
      : '';

  return `
    <div class="chart-box">
      ${summaryHtml}
      <svg class="chart-svg chart-svg-line" viewBox="0 0 ${width} ${height}" role="img" aria-label="Evolução mensal anual dos ganhos do assessor em ${escapeHtml(annualSeries.year)}">
        <defs>
          <linearGradient id="pace-line-grad-${escapeHtml(annualSeries.year)}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#0a1b37" stop-opacity="0.18" />
            <stop offset="100%" stop-color="#0a1b37" stop-opacity="0.01" />
          </linearGradient>
        </defs>
        ${gridSvg}
        <path d="${areaPath}" fill="url(#pace-line-grad-${escapeHtml(annualSeries.year)})" />
        <path d="${linePath}" fill="none" stroke="#0a1b37" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
        ${pointsSvg}
      </svg>
      ${legendHtml}
      ${registeredChipsHtml}
      ${fundSnapshotChipsHtml}
    </div>
  `;
}

const pdfChartRegistry = new WeakMap();

/**
 * Destrói instâncias Chart.js associadas a todos os <canvas> dentro de um escopo DOM.
 */
export function destroyPdfCharts(scope) {
  if (!scope || typeof scope.querySelectorAll !== 'function') return;
  const canvases = scope.querySelectorAll('canvas[data-chart]');
  canvases.forEach((canvas) => {
    const tracked = pdfChartRegistry.get(canvas);
    if (tracked && typeof tracked.destroy === 'function') {
      tracked.destroy();
      pdfChartRegistry.delete(canvas);
    }
    const globalChart = typeof globalThis !== 'undefined' ? globalThis.Chart : null;
    if (globalChart && typeof globalChart.getChart === 'function') {
      const existing = globalChart.getChart(canvas);
      if (existing) existing.destroy();
    }
  });
}

function registerChart(canvas, instance) {
  pdfChartRegistry.set(canvas, instance);
  return instance;
}

/**
 * Gera a legenda HTML customizada ao lado do Donut no PDF (.pdf-chart-legend-col),
 * omitindo categorias com valor 0 e mantendo a identidade Pace Capital.
 */
export function renderPdfDonutLegendHtml(categories = []) {
  const active = categories.filter((c) => c.assessor > 0);
  if (active.length === 0) {
    return `<div class="pdf-legend-empty">Nenhuma categoria com comissão positiva neste período.</div>`;
  }
  return active
    .map((cat, idx) => {
      const color = cat.color || PACE_CHART_PALETTE[idx % PACE_CHART_PALETTE.length];
      return `
        <div class="ritmo-legend-row pdf-legend-row">
          <span class="ritmo-legend-bar" style="background:${color}"></span>
          <div class="ritmo-legend-info">
            <span class="ritmo-legend-name">${escapeHtml(cat.name)}</span>
            <span class="ritmo-legend-meta">
              <strong class="number-font">${escapeHtml(formatCurrency(cat.assessor))}</strong>
              <span>${escapeHtml(formatPercent(cat.shareAssessor, 1))}</span>
            </span>
          </div>
        </div>
      `;
    })
    .join('');
}

function resetCanvasLogicalSize(canvas, fallbackW, fallbackH) {
  const w = Number(canvas.dataset?.width) || fallbackW;
  const h = Number(canvas.dataset?.height) || fallbackH;
  canvas.width = w;
  canvas.height = h;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  return { w, h };
}

/**
 * Re-hidrata todos os gráficos Chart.js em <canvas> dentro do scope fornecido (#area-relatorio ou #area-relatorio-clone).
 * Sempre restaura o tamanho lógico (data-width/data-height) antes de instanciar o Chart.js para evitar
 * dupla multiplicação de devicePixelRatio após cloneNode(true).
 */
export function hydratePdfCharts(scope, report) {
  if (!scope || !report) return;
  const ChartLib = typeof globalThis !== 'undefined' ? globalThis.Chart : null;
  destroyPdfCharts(scope);

  // Atualiza sempre a legenda HTML customizada do donut (mesmo se Chart.js ainda estiver carregando)
  const donutLegendEl = scope.querySelector('[data-chart-legend="category-donut"]');
  if (donutLegendEl) {
    donutLegendEl.innerHTML = renderPdfDonutLegendHtml(report.analytics?.categories ?? []);
  }

  if (!ChartLib) return;

  const baseFont = { family: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif', size: 12 };

  // Plugin para desenhar rótulos nítidos ao lado de cada barra horizontal
  function makeHorizontalValuePlugin(labelList) {
    return {
      id: 'paceHorizontalBarValues',
      afterDatasetsDraw(chart) {
        const { ctx } = chart;
        const meta = chart.getDatasetMeta(0);
        const data = chart.data.datasets[0]?.data ?? [];
        if (!meta || !meta.data) return;
        ctx.save();
        ctx.font = '700 11.5px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
        ctx.fillStyle = '#0a1b37';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        meta.data.forEach((bar, i) => {
          const val = Number(data[i] ?? 0);
          const customText = labelList?.[i];
          if (val <= 0 && !customText) return;
          const text = customText ?? formatCurrency(val);
          ctx.fillText(text, bar.x + 8, bar.y);
        });
        ctx.restore();
      },
    };
  }

  const linePointValuePlugin = {
    id: 'paceLinePointValues',
    afterDatasetsDraw(chart) {
      const { ctx } = chart;
      const meta = chart.getDatasetMeta(0);
      const data = chart.data.datasets[0]?.data ?? [];
      if (!meta || !meta.data) return;
      ctx.save();
      ctx.font = '700 12px Inter, -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillStyle = '#0a1b37';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      meta.data.forEach((pt, i) => {
        const val = Number(data[i] ?? 0);
        if (val <= 0) return;
        const label = formatCurrencyCompact(val);
        const yPos = Math.max(18, pt.y - 11);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 4;
        ctx.lineJoin = 'round';
        ctx.strokeText(label, pt.x, yPos);
        ctx.fillText(label, pt.x, yPos);
      });
      ctx.restore();
    },
  };

  // 1) Comissão do Assessor por Categoria (Largura cheia 640×195, barras espessas e rótulos legíveis)
  const barCanvas = scope.querySelector('canvas[data-chart="category-bar"]');
  if (barCanvas) {
    resetCanvasLogicalSize(barCanvas, 640, 195);
    const cats = report.analytics?.categories ?? [];
    const maxBarVal = Math.max(...cats.map((c) => c.assessor), 0);
    const hasVal = maxBarVal > 0;
    const barWrap = barCanvas.closest('.pdf-canvas-box');
    const emptyEl = barWrap?.querySelector('.pdf-chart-empty');
    if (!hasVal) {
      barCanvas.style.display = 'none';
      if (emptyEl) emptyEl.style.display = 'flex';
    } else {
      barCanvas.style.display = 'block';
      if (emptyEl) emptyEl.style.display = 'none';
      const ctx = barCanvas.getContext('2d');
      const valueLabels = cats.map((c) =>
        c.assessor > 0 ? `${formatCurrency(c.assessor)} (${formatPercent(c.shareAssessor, 1)})` : 'R$ 0,00',
      );
      registerChart(
        barCanvas,
        new ChartLib(ctx, {
          type: 'bar',
          data: {
            labels: cats.map((c) => c.shortName),
            datasets: [
              {
                label: 'Comissão Assessor (R$)',
                data: cats.map((c) => Number(c.assessor.toFixed(2))),
                backgroundColor: cats.map((c, idx) => c.color || PACE_CHART_PALETTE[idx % PACE_CHART_PALETTE.length]),
                borderRadius: 8,
                barThickness: cats.length > 5 ? 16 : 20,
              },
            ],
          },
          plugins: [makeHorizontalValuePlugin(valueLabels)],
          options: {
            indexAxis: 'y',
            responsive: false,
            maintainAspectRatio: false,
            animation: false,
            animations: false,
            devicePixelRatio: 2,
            layout: { padding: { right: 148, left: 4, top: 4, bottom: 2 } },
            plugins: {
              legend: { display: false },
              tooltip: { enabled: false },
            },
            scales: {
              x: {
                beginAtZero: true,
                suggestedMax: maxBarVal * 1.1,
                grid: { color: '#f1f5f9' },
                ticks: {
                  maxTicksLimit: 5,
                  maxRotation: 0,
                  minRotation: 0,
                  font: { ...baseFont, size: 11, weight: '500' },
                  color: '#64748b',
                  callback: (v) => formatCurrencyCompact(Number(v)),
                },
              },
              y: {
                grid: { display: false },
                ticks: {
                  font: { ...baseFont, size: 12.5, weight: '700' },
                  color: '#0a1b37',
                },
              },
            },
          },
        }),
      );
    }
  }

  // 2) Decomposição da Receita Bruta (Largura cheia 640×195)
  const wfCanvas = scope.querySelector('canvas[data-chart="waterfall-bar"]');
  if (wfCanvas) {
    resetCanvasLogicalSize(wfCanvas, 640, 195);
    const wf = report.analytics?.waterfall;
    const slices = wf?.slices ?? [];
    const maxSliceVal = Math.max(...slices.map((s) => s.value), 0);
    const hasVal = (wf?.receitaBruta ?? 0) > 0;
    const wfWrap = wfCanvas.closest('.pdf-canvas-box');
    const emptyEl = wfWrap?.querySelector('.pdf-chart-empty');
    if (!hasVal) {
      wfCanvas.style.display = 'none';
      if (emptyEl) emptyEl.style.display = 'flex';
    } else {
      wfCanvas.style.display = 'block';
      if (emptyEl) emptyEl.style.display = 'none';
      const ctx = wfCanvas.getContext('2d');
      const valueLabels = slices.map(
        (s) => `${formatCurrency(s.value)} (${formatPercent(s.shareOfGross, 1)})`,
      );
      registerChart(
        wfCanvas,
        new ChartLib(ctx, {
          type: 'bar',
          data: {
            labels: slices.map((s) => s.label),
            datasets: [
              {
                label: 'Valor (R$)',
                data: slices.map((s) => Number(s.value.toFixed(2))),
                backgroundColor: slices.map((s) => s.color),
                borderRadius: 8,
                barThickness: 18,
              },
            ],
          },
          plugins: [makeHorizontalValuePlugin(valueLabels)],
          options: {
            indexAxis: 'y',
            responsive: false,
            maintainAspectRatio: false,
            animation: false,
            animations: false,
            devicePixelRatio: 2,
            layout: { padding: { right: 148, left: 4, top: 4, bottom: 2 } },
            plugins: {
              legend: { display: false },
              tooltip: { enabled: false },
            },
            scales: {
              x: {
                beginAtZero: true,
                suggestedMax: maxSliceVal * 1.1,
                grid: { color: '#f1f5f9' },
                ticks: {
                  maxTicksLimit: 5,
                  maxRotation: 0,
                  minRotation: 0,
                  font: { ...baseFont, size: 11, weight: '500' },
                  color: '#64748b',
                  callback: (v) => formatCurrencyCompact(Number(v)),
                },
              },
              y: {
                grid: { display: false },
                ticks: {
                  font: { ...baseFont, size: 12, weight: '700' },
                  color: '#0a1b37',
                },
              },
            },
          },
        }),
      );
    }
  }

  // 3) Participação Percentual no Resultado do Assessor (Rosca 200×200 + legenda HTML customizada)
  const donutCanvas = scope.querySelector('canvas[data-chart="category-donut"]');
  if (donutCanvas) {
    resetCanvasLogicalSize(donutCanvas, 200, 200);
    const active = (report.analytics?.categories ?? []).filter((c) => c.assessor > 0);
    const donutWrap = donutCanvas.closest('.pdf-donut-canvas-wrap');
    const emptyEl = donutWrap?.querySelector('.pdf-chart-empty');
    if (active.length === 0) {
      donutCanvas.style.display = 'none';
      if (emptyEl) emptyEl.style.display = 'flex';
    } else {
      donutCanvas.style.display = 'block';
      if (emptyEl) emptyEl.style.display = 'none';
      const ctx = donutCanvas.getContext('2d');
      registerChart(
        donutCanvas,
        new ChartLib(ctx, {
          type: 'doughnut',
          data: {
            labels: active.map((c) => c.name),
            datasets: [
              {
                data: active.map((c) => Number(c.assessor.toFixed(2))),
                backgroundColor: active.map((c, idx) => c.color || PACE_CHART_PALETTE[idx % PACE_CHART_PALETTE.length]),
                borderColor: '#ffffff',
                borderWidth: 3,
              },
            ],
          },
          options: {
            responsive: false,
            maintainAspectRatio: false,
            animation: false,
            animations: false,
            devicePixelRatio: 2,
            cutout: '62%',
            plugins: {
              legend: { display: false },
              tooltip: { enabled: false },
            },
          },
        }),
      );
    }
  }

  // 4) Evolução Anual Mês a Mês — Ganhos do Assessor (Linha Suave 640×320)
  const lineCanvas = scope.querySelector('canvas[data-chart="annual-line"]');
  if (lineCanvas) {
    const { h } = resetCanvasLogicalSize(lineCanvas, 640, 320);
    const annual = report.analytics?.annualSeries;
    const months = annual?.months ?? [];
    const maxLineVal = Math.max(...months.map((m) => m.assessor), 0);
    const hasVal = maxLineVal > 0;
    const lineWrap = lineCanvas.closest('.pdf-canvas-box');
    const emptyEl = lineWrap?.querySelector('.pdf-chart-empty');
    if (!hasVal) {
      lineCanvas.style.display = 'none';
      if (emptyEl) emptyEl.style.display = 'flex';
    } else {
      lineCanvas.style.display = 'block';
      if (emptyEl) emptyEl.style.display = 'none';
      const ctx = lineCanvas.getContext('2d');
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(10, 27, 55, 0.22)');
      grad.addColorStop(1, 'rgba(10, 27, 55, 0.01)');

      const bestKey = annual?.bestMonth?.monthKey ?? null;
      registerChart(
        lineCanvas,
        new ChartLib(ctx, {
          type: 'line',
          data: {
            labels: months.map((m) => m.label),
            datasets: [
              {
                label: `Ganhos ${annual?.year ?? ''}`,
                data: months.map((m) => Number(m.assessor.toFixed(2))),
                borderColor: '#0a1b37',
                backgroundColor: grad,
                borderWidth: 3.5,
                fill: true,
                tension: 0.35,
                pointRadius: months.map((m) => (m.assessor > 0 ? 6.5 : 3.5)),
                pointBackgroundColor: months.map((m) =>
                  m.projected ? '#ecfeff' : m.monthKey === bestKey ? '#10B981' : '#ffffff',
                ),
                pointBorderColor: months.map((m) =>
                  m.projected ? '#06B6D4' : m.monthKey === bestKey ? '#047857' : '#0a1b37',
                ),
                pointBorderWidth: 2.5,
              },
            ],
          },
          plugins: [linePointValuePlugin],
          options: {
            responsive: false,
            maintainAspectRatio: false,
            animation: false,
            animations: false,
            devicePixelRatio: 2,
            layout: { padding: { top: 28, right: 26, left: 6, bottom: 4 } },
            plugins: {
              legend: { display: false },
              tooltip: { enabled: false },
            },
            scales: {
              x: {
                grid: { display: false },
                ticks: {
                  maxRotation: 0,
                  minRotation: 0,
                  font: { ...baseFont, size: 12.5, weight: '700' },
                  color: '#0a1b37',
                },
              },
              y: {
                beginAtZero: true,
                suggestedMax: maxLineVal * 1.18,
                grid: { color: '#e2e8f0' },
                ticks: {
                  maxTicksLimit: 6,
                  font: { ...baseFont, size: 11.5, weight: '600' },
                  color: '#64748b',
                  callback: (v) => formatCurrencyCompact(Number(v)),
                },
              },
            },
          },
        }),
      );
    }
  }
}
