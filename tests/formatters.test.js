import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  buildDefaultDateForPeriodo,
  escapeHtml,
  formatCurrency,
  formatCurrencyInputMask,
  formatDateBR,
  formatPercent,
  formatPeriodoString,
  normalizeText,
  parseNumberInput,
  parsePercentInput,
  parsePeriodoString,
} from '../src/ui/formatters.js';
import { renderRankingChart } from '../src/ui/charts.js';

test('formatters: formata moeda, percentual e data em padrão pt-BR', () => {
  assert.equal(formatCurrency(4576.8), 'R$\u00a04.576,80');
  assert.equal(formatPercent(0.0465), '4,65%');
  assert.equal(formatDateBR('2026-12-16'), '16/12/2026');
});

test('formatters: converte entradas numéricas e percentuais pt-BR e escapa HTML', () => {
  assert.equal(parseNumberInput('1.000.000,00'), 1_000_000);
  assert.equal(parseNumberInput('R$ 100.000,50'), 100_000.5);
  assert.equal(parsePercentInput('0,5%'), 0.005);
  assert.equal(parsePercentInput('2'), 0.02);
  assert.equal(normalizeText('João Álvares'), 'joao alvares');
  assert.equal(escapeHtml('<script>alert("x")</script>'), '&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;');
  assert.equal(escapeHtml('<img src=x onerror=alert(1)>'), '&lt;img src=x onerror=alert(1)&gt;');

  const chartHtml = renderRankingChart([
    { label: '<img src=x onerror=alert(1)>', assessor: 100, shareAssessor: 1 },
  ]);
  assert.ok(!chartHtml.includes('<img'));
  assert.ok(chartHtml.includes('&lt;img src=x onerror=alert(1)&gt;'));
});

test('formatters: interpreta e formata período Mês/Ano e data padrão e máscara financeira', () => {
  assert.deepEqual(parsePeriodoString('Março / 2026'), { mes: '03', ano: '2026' });
  assert.equal(formatPeriodoString('03', '2026'), 'Março / 2026');
  assert.match(buildDefaultDateForPeriodo('03', '2026'), /^2026-03-/);
  assert.equal(formatCurrencyInputMask('1'), '0,01');
  assert.equal(formatCurrencyInputMask('12345'), '123,45');
  assert.equal(formatCurrencyInputMask('100000000'), '1.000.000,00');
  assert.equal(formatCurrencyInputMask('000'), '');
  assert.equal(formatCurrencyInputMask(''), '');
  assert.equal(parseNumberInput(formatCurrencyInputMask('100000000')), 1_000_000);
});
