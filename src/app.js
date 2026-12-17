/**
 * Orquestrador principal da aplicação web — Acompanhamento de Produção Pace Capital.
 * Navegação simplificada em 5 abas (Resultado Consolidado, Lançamentos, Tributação BTG,
 * Parâmetros e Relatório Final) com seletor único de categorias em Lançamentos.
 */

import { CATEGORY_IDS, DEFAULT_CATEGORY_RULES, SPREADSHEET_TAX_NOTICE } from './core/categories.js';
import { createProductionStore } from './core/store.js';
import {
  createMemoryStorage,
  loadStateFromStorage,
  saveStateToStorage,
} from './core/storage.js';
import {
  exportOperationsToCsv,
  importStateFromJson,
} from './core/exporter.js';
import {
  MAX_FUNDS_CSV_BYTES,
  buildFundsImportPreview,
  parsePowerBiFundsCsv,
  parsePowerBiFundsFile,
} from './core/funds-csv-importer.js';
import { getTaxItemById } from './core/tax-catalog.js';
import { resolveRecurringFundsForMonth } from './core/analytics.js';
import { buildExecutiveReport } from './core/report-model.js';
import { destroyPdfCharts, hydratePdfCharts } from './ui/charts.js';
import { renderDashboardView } from './ui/dashboard-view.js';
import {
  computeLivePreview,
  renderCategoryOperationsView,
} from './ui/operations-view.js';
import { renderTaxCatalogView } from './ui/tax-catalog-view.js';
import {
  hydratePdfScopeMetadata,
  renderPageNotesHtml,
  renderPdfReportPages,
  renderReportView,
} from './ui/report-view.js';
import {
  buildDefaultDateForPeriodo,
  escapeHtml,
  formatCurrency,
  formatCurrencyInputMask,
  formatNumber,
  formatPercent,
  formatPeriodoString,
  parseNumberInput,
  parsePercentInput,
  parsePeriodoString,
} from './ui/formatters.js';

function getBrowserStorageAdapter() {
  try {
    const testKey = '__pace_storage_probe__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return { adapter: window.localStorage, persistent: true };
  } catch {
    return { adapter: createMemoryStorage(), persistent: false };
  }
}

function downloadTextFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function createEmptyFormState(categoryId, defaultDate = new Date().toISOString().slice(0, 10)) {
  return {
    editingId: null,
    cliente: '',
    produto: '',
    taxCatalogId: '',
    issMunicipio: categoryId === 'renda_variavel' ? 'RJ' : '',
    data: defaultDate,
    vencimento: '',
    valorRaw: '',
    taxaRaw: '',
  };
}

function initApp() {
  const { adapter, persistent } = getBrowserStorageAdapter();
  const loaded = loadStateFromStorage(adapter);
  const store = createProductionStore(loaded.state);

  let activeTab = 'dashboard';
  let selectedCategoryId = 'rf_terceiros';
  let listScope = 'selected'; // 'selected' | 'all'
  let includeReportCover = true;
  let _modoRelatorioAtual = 'on';
  let alertState = null;

  const NOTES_SESSION_KEY = 'pace_producao_pdf_notas_v1';
  const SNAPSHOT_HISTORY_KEY = 'pace_producao_pdf_snapshots_v1';
  const PREVIEW_SESSION_SNAPSHOT_KEY = 'pace_producao_preview_snapshot_v1';
  const urlParams = new URLSearchParams(typeof window !== 'undefined' ? window.location.search : '');
  const isAuditReadOnlyMode = urlParams.get('auditoria') === 'true';

  function loadSessionNotes() {
    try {
      const raw = window.sessionStorage.getItem(NOTES_SESSION_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((n) => n && typeof n === 'object' && Number.isInteger(Number(n.pagina)))
        .map((n) => ({
          id: String(n.id ?? `nota-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
          pagina: Number(n.pagina),
          conteudo: String(n.conteudo ?? ''),
        }));
    } catch {
      return [];
    }
  }

  let pdfNotes = loadSessionNotes();
  const boundNoteElements = new WeakSet();

  function persistSessionNotes() {
    try {
      window.sessionStorage.setItem(NOTES_SESSION_KEY, JSON.stringify(pdfNotes));
    } catch {
      // sessionStorage indisponível — mantém em memória da sessão
    }
  }

  function autoResizeTextarea(ta) {
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = `${Math.max(ta.scrollHeight, 44)}px`;
  }

  function syncNotesToScope(scope, preserveFocusNoteId = null) {
    if (!scope) return;
    scope.querySelectorAll('.container-notas-pagina[data-pagina]').forEach((container) => {
      const pageNum = Number(container.dataset.pagina);
      if (preserveFocusNoteId && container.querySelector(`textarea[data-nota-id="${preserveFocusNoteId}"]`)) {
        return;
      }
      container.innerHTML = renderPageNotesHtml(pdfNotes, pageNum);
      container.querySelectorAll('textarea.nota-pagina-textarea').forEach(autoResizeTextarea);
    });
    bindNotesListenersInScope(scope);
  }

  function syncNotesAcrossBothScopes(preserveFocusNoteId = null) {
    const sourceArea = document.getElementById('area-relatorio');
    const cloneArea = document.getElementById('area-relatorio-clone');
    syncNotesToScope(sourceArea, preserveFocusNoteId);
    if (cloneArea) {
      syncNotesToScope(cloneArea, preserveFocusNoteId);
    }
  }

  function bindNotesListenersInScope(scope) {
    if (!scope) return;

    scope.querySelectorAll('.btn-add-nota-pagina').forEach((btn) => {
      if (boundNoteElements.has(btn)) return;
      boundNoteElements.add(btn);
      btn.addEventListener('click', () => {
        const pagina = Number(btn.dataset.pagina);
        if (!Number.isInteger(pagina)) return;
        const newNote = {
          id: `nota-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          pagina,
          conteudo: '',
        };
        pdfNotes = [...pdfNotes, newNote];
        persistSessionNotes();
        syncNotesAcrossBothScopes();
        const clone = document.getElementById('area-relatorio-clone');
        const createdTextarea = clone?.querySelector(`textarea[data-nota-id="${newNote.id}"]`);
        if (createdTextarea) {
          autoResizeTextarea(createdTextarea);
          createdTextarea.focus();
        }
      });
    });

    scope.querySelectorAll('textarea.nota-pagina-textarea').forEach((ta) => {
      autoResizeTextarea(ta);
      if (boundNoteElements.has(ta)) return;
      boundNoteElements.add(ta);
      ta.addEventListener('input', () => {
        const noteId = ta.dataset.notaId;
        autoResizeTextarea(ta);
        pdfNotes = pdfNotes.map((n) => (n.id === noteId ? { ...n, conteudo: ta.value } : n));
        persistSessionNotes();

        // Sincroniza valor em #area-relatorio sem recriar o textarea em foco no clone
        const sourceTa = document.querySelector(`#area-relatorio textarea[data-nota-id="${noteId}"]`);
        if (sourceTa && sourceTa !== ta) {
          sourceTa.value = ta.value;
          autoResizeTextarea(sourceTa);
        }
        const cloneTa = document.querySelector(`#area-relatorio-clone textarea[data-nota-id="${noteId}"]`);
        if (cloneTa && cloneTa !== ta) {
          cloneTa.value = ta.value;
          autoResizeTextarea(cloneTa);
        }
      });
    });

    scope.querySelectorAll('.btn-delete-nota').forEach((btn) => {
      if (boundNoteElements.has(btn)) return;
      boundNoteElements.add(btn);
      btn.addEventListener('click', () => {
        const noteId = btn.dataset.deleteNotaId;
        pdfNotes = pdfNotes.filter((n) => n.id !== noteId);
        persistSessionNotes();
        syncNotesAcrossBothScopes();
      });
    });
  }

  function buildCurrentExecutiveReport(state = store.getState()) {
    return buildExecutiveReport({
      operations: state.operations,
      customRules: state.customRules,
      metadata: state.metadata,
      monthlyHistory: state.monthlyHistory ?? {},
    });
  }

  function syncHiddenReportArea(state = store.getState()) {
    const reportArea = document.getElementById('area-relatorio');
    if (!reportArea) return;
    reportArea.innerHTML = renderPdfReportPages(state, pdfNotes, { includeCover: includeReportCover });
    const report = buildCurrentExecutiveReport(state);
    hydratePdfScopeMetadata(reportArea, report);
    hydratePdfCharts(reportArea, report);
    bindNotesListenersInScope(reportArea);
  }

  function abrirPreview(modo = 'on') {
    const modoNormalizado = String(modo).toLowerCase() === 'off' ? 'off' : 'on';
    _modoRelatorioAtual = modoNormalizado;

    const modal = document.getElementById('modal-preview');
    const modalBody = document.getElementById('modal-body-pdf');
    const modalTitle = document.getElementById('modal-preview-titulo');
    const reportArea = document.getElementById('area-relatorio');

    if (!modal || !modalBody || !reportArea) {
      showAlert('error', 'Estrutura do preview de relatório não encontrada no DOM.');
      return;
    }

    // 2. Garante que #modal-preview esteja anexado diretamente em document.body (evita z-index preso)
    if (modal.parentElement !== document.body) {
      document.body.appendChild(modal);
    }

    // 3. Limpa #modal-body-pdf e sincroniza blocos dinâmicos pré-clone no #area-relatorio
    destroyPdfCharts(modalBody);
    modalBody.innerHTML = '';
    const state = store.getState();
    const report = buildCurrentExecutiveReport(state);
    syncHiddenReportArea(state);

    // 4. Clona #area-relatorio sem alterar o nó fonte
    const clone = reportArea.cloneNode(true);
    clone.id = 'area-relatorio-clone';
    clone.removeAttribute('aria-hidden');
    clone.dataset.modoRelatorio = modoNormalizado;

    // 5. No modo OFF, remove do clone todas as páginas marcadas com data-ocultar-modo-off="true"
    if (modoNormalizado === 'off') {
      clone.querySelectorAll('[data-ocultar-modo-off="true"]').forEach((node) => node.remove());
    }

    // 6. Remove style inline (tirando top: -9999px) e aplica layout visível no modal
    clone.removeAttribute('style');
    clone.style.display = 'block';
    clone.style.position = 'relative';
    clone.style.width = '100%';
    clone.style.margin = '0 auto';
    clone.style.background = '#ffffff';
    clone.style.boxShadow = 'none';

    // 7. Anexa clone, atualiza título, abre modal e trava scroll de fundo
    modalBody.appendChild(clone);
    if (modalTitle) {
      modalTitle.textContent =
        modoNormalizado === 'off'
          ? 'Preview do Relatório OFF (Páginas 1 a 4)'
          : 'Preview do Relatório ON (Completo)';
    }
    const statusEl = document.getElementById('modal-preview-status');
    if (statusEl) {
      statusEl.textContent = 'Adicione observações por página antes de baixar — captura folha a folha A4';
      statusEl.style.color = '#cbd5e1';
    }
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    modalBody.scrollTop = 0;

    // 8. Re-hidratação obrigatória do clone (Canvas Chart.js sem animações + legenda customizada + notas + metadados)
    hydratePdfScopeMetadata(clone, report);
    hydratePdfCharts(clone, report);
    syncNotesToScope(clone);
  }

  function fecharPreview() {
    const modal = document.getElementById('modal-preview');
    const modalBody = document.getElementById('modal-body-pdf');
    const reportArea = document.getElementById('area-relatorio');
    if (modalBody) {
      destroyPdfCharts(modalBody);
    }
    if (modal) {
      modal.style.display = 'none';
    }
    reportArea?.classList.remove('modo-off');
    document.body.style.overflow = 'auto';
  }

  async function salvarRelatorio() {
    if (isAuditReadOnlyMode) return { skipped: true };
    const state = store.getState();
    saveStateToStorage(adapter, state);
    persistSessionNotes();

    try {
      const existingRaw = adapter.getItem(SNAPSHOT_HISTORY_KEY);
      const history = existingRaw ? JSON.parse(existingRaw) : [];
      const list = Array.isArray(history) ? history : [];
      const snapshot = {
        id: `snap-${Date.now()}`,
        savedAt: new Date().toISOString(),
        modo: _modoRelatorioAtual,
        periodo: state.metadata.periodo,
        assessor: state.metadata.assessor,
        totalAssessor: store.getConsolidated().totals.assessor,
        operationsCount: state.operations.length,
        notesCount: pdfNotes.length,
      };
      adapter.setItem(SNAPSHOT_HISTORY_KEY, JSON.stringify([snapshot, ...list].slice(0, 25)));
    } catch {
      // Falha silenciosa no log auxiliar sem interromper geração do PDF
    }
    return { saved: true };
  }

  function nextPaintFrame() {
    return new Promise((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(resolve));
    });
  }

  async function gerarPDF() {
    const clone = document.getElementById('area-relatorio-clone');
    const downloadBtn = document.getElementById('btn_download_pdf_final');
    const statusEl = document.getElementById('modal-preview-status');
    const setModalStatus = (text, isError = false) => {
      if (!statusEl) return;
      statusEl.textContent = text;
      statusEl.style.color = isError ? '#fecaca' : '#cbd5e1';
    };

    if (!clone) {
      showAlert('error', 'Abra o preview do relatório antes de iniciar o download do PDF.');
      return;
    }

    if (typeof window.html2canvas !== 'function' || !window.jspdf?.jsPDF) {
      const msg = 'Bibliotecas de geração PDF (html2canvas / jsPDF) não carregaram. Verifique sua conexão e recarregue a página.';
      setModalStatus(msg, true);
      showAlert('error', msg);
      return;
    }

    const originalBtnText = downloadBtn?.textContent || 'Download PDF';
    if (downloadBtn) {
      downloadBtn.textContent = 'Processando...';
      downloadBtn.disabled = true;
    }
    setModalStatus('Capturando páginas A4 em alta resolução...');

    const textareaBackups = [];
    const restoreTextareas = () => {
      while (textareaBackups.length > 0) {
        const { placeholder, textarea } = textareaBackups.pop();
        if (placeholder.parentNode) {
          placeholder.parentNode.replaceChild(textarea, placeholder);
          autoResizeTextarea(textarea);
        }
      }
    };

    try {
      // 2. Auto-Save obrigatório antes do download
      await salvarRelatorio();

      // 3. Ativa modo CSS de exportação A4 exato (794px × 1123px)
      document.body.classList.add('pdf-exporting');

      // 4. Conversão temporária de <textarea> para <div data-pdf-placeholder="true">
      const textareas = Array.from(clone.querySelectorAll('textarea'));
      for (const ta of textareas) {
        const computed = window.getComputedStyle(ta);
        const div = document.createElement('div');
        div.setAttribute('data-pdf-placeholder', 'true');
        div.style.fontFamily = computed.fontFamily;
        div.style.fontSize = computed.fontSize;
        div.style.fontWeight = computed.fontWeight;
        div.style.lineHeight = computed.lineHeight;
        div.style.color = computed.color;
        div.style.letterSpacing = computed.letterSpacing;
        div.style.padding = computed.padding;
        div.style.width = '100%';
        div.style.boxSizing = 'border-box';
        div.style.whiteSpace = 'pre-wrap';
        div.style.wordWrap = 'break-word';
        div.style.overflow = 'visible';
        div.style.height = 'auto';
        div.style.border = 'none';
        div.style.background = 'transparent';
        div.textContent = ta.value;

        ta.parentNode?.replaceChild(div, ta);
        textareaBackups.push({ placeholder: div, textarea: ta });
      }

      await nextPaintFrame();

      // 5. Captura folha a folha com html2canvas + jsPDF (A4 portrait em mm)
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = 210;
      const pdfHeight = 297;

      const paginas = Array.from(clone.querySelectorAll('.pagina'));
      let addedPages = 0;

      for (const pag of paginas) {
        if (
          pag.offsetWidth === 0 ||
          pag.offsetHeight === 0 ||
          window.getComputedStyle(pag).display === 'none'
        ) {
          continue;
        }

        const canvas = await window.html2canvas(pag, {
          scale: 2,
          useCORS: true,
          logging: false,
          backgroundColor: '#ffffff',
          windowWidth: 794,
          ignoreElements: (el) =>
            el.classList?.contains('no-print') ||
            el.classList?.contains('btn-add-nota-pagina') ||
            el.classList?.contains('btn-delete-nota') ||
            el.classList?.contains('add-note-toolbar'),
        });

        const imgData = canvas.toDataURL('image/png');
        if (addedPages > 0) {
          pdf.addPage();
        }
        pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
        addedPages += 1;
      }

      if (addedPages === 0) {
        throw new Error('Nenhuma página visível disponível para exportar.');
      }

      // 6. Restauração imediata dos <textarea>
      restoreTextareas();

      // 7. Disparo do download via Blob
      const blob = pdf.output('blob');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      const safePeriodo = store
        .getMetadata()
        .periodo.normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-zA-Z0-9]+/g, '_')
        .replace(/^_|_$/g, '');
      a.download = `Relatorio_Producao_Pace_Capital_${safePeriodo || 'Periodo'}_${_modoRelatorioAtual}.pdf`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        a.remove();
        URL.revokeObjectURL(url);
      }, 100);

      const okMsg = `PDF (${_modoRelatorioAtual.toUpperCase()}) gerado e baixado com sucesso (${addedPages} páginas).`;
      setModalStatus(okMsg, false);
      showAlert('success', okMsg);
    } catch (err) {
      console.error('[gerarPDF] Erro ao gerar PDF:', err);
      const errMsg = err instanceof Error ? err.message : 'Falha ao gerar o arquivo PDF.';
      setModalStatus(`Erro ao gerar PDF: ${errMsg}`, true);
      showAlert('error', errMsg);
    } finally {
      // 8. Cleanup garantido
      restoreTextareas();
      document.body.classList.remove('pdf-exporting');
      if (downloadBtn) {
        downloadBtn.textContent = originalBtnText;
        downloadBtn.disabled = false;
      }
    }
  }

  if (!persistent) {
    alertState = {
      type: 'info',
      message: 'Armazenamento local indisponível neste navegador; use "Backup JSON" para salvar seus dados.',
    };
  } else if (loaded.recovered) {
    alertState = {
      type: 'error',
      message: 'Os dados salvos anteriormente estavam corrompidos e foram reiniciados com segurança.',
    };
  }

  const initialPeriod = parsePeriodoString(store.getMetadata().periodo);
  let formState = createEmptyFormState(
    selectedCategoryId,
    buildDefaultDateForPeriodo(initialPeriod.mes, initialPeriod.ano),
  );
  const opsFilters = { search: '', dateFrom: '', dateTo: '' };

  const fundsImportState = {
    fileName: '',
    parsedCsv: null,
    preview: null,
    mode: 'replace',
    showPasteArea: false,
    pasteText: '',
    advisorSplitRaw: String(Number((store.getRules().fundos.advisorSplitRate * 100).toFixed(2))),
    error: '',
    lastLaunchSummary: null,
  };

  function recomputeFundsPreview() {
    if (!fundsImportState.parsedCsv) {
      fundsImportState.preview = null;
      return;
    }
    const p = parsePeriodoString(store.getMetadata().periodo);
    fundsImportState.preview = buildFundsImportPreview(fundsImportState.parsedCsv, {
      customRules: store.getRules(),
      data: buildDefaultDateForPeriodo(p.mes, p.ano),
    });
  }

  function applyParsedFundsResult(parsed, sourceName) {
    fundsImportState.fileName = sourceName;
    fundsImportState.parsedCsv = parsed;
    fundsImportState.error = '';
    recomputeFundsPreview();
    selectedCategoryId = 'fundos';
    render();
    const s = parsed.stats;
    showAlert(
      'info',
      `Prévia pronta (${s.totalFundsRead} fundos lidos): ${s.eligibleCount} com ROA geram resultado, ${s.skippedNoRoaCount} sem ROA ignorados e ${s.totalRowsIgnored} linha(s) de total descartada(s).`,
    );
  }

  function handleFundsImportError(err, fallbackMsg = 'Falha ao processar a planilha de Fundos.') {
    const msg = err instanceof Error ? err.message : fallbackMsg;
    fundsImportState.parsedCsv = null;
    fundsImportState.preview = null;
    fundsImportState.error = msg;
    render();
    showAlert('error', msg);
  }

  function handleFundsCsvText(csvText, sourceName) {
    clearAlert();
    try {
      const parsed = parsePowerBiFundsCsv(csvText);
      applyParsedFundsResult(parsed, sourceName);
    } catch (err) {
      handleFundsImportError(err, 'Falha ao processar o CSV de Fundos.');
    }
  }

  async function handleFundsUploadedFile(file) {
    clearAlert();
    if (file.size > MAX_FUNDS_CSV_BYTES) {
      handleFundsImportError(
        new Error(
          `Arquivo excede o limite máximo permitido (${Math.round(MAX_FUNDS_CSV_BYTES / (1024 * 1024))} MB).`,
        ),
      );
      return;
    }
    try {
      const parsed = await parsePowerBiFundsFile(file, { fileName: file.name });
      applyParsedFundsResult(parsed, file.name);
    } catch (err) {
      handleFundsImportError(err, 'Não foi possível ler a planilha de Fundos (.xlsx ou .csv).');
    }
  }

  const taxFilters = { entidade: '', mercado: '', filial: '', search: '' };
  const taxSimState = {
    taxCatalogId: 'btg-rv-bolsa',
    categoryId: 'renda_variavel',
    issMunicipio: 'SP',
    valorRaw: '100.000,00',
    taxaRaw: '0,5',
    valor: 100000,
    taxa: 0.005,
  };

  store.subscribe((nextState) => {
    saveStateToStorage(adapter, nextState);
    if (fundsImportState.parsedCsv) {
      recomputeFundsPreview();
    }
    const splitEl = typeof document !== 'undefined' ? document.getElementById('funds-advisor-split') : null;
    if (!splitEl || document.activeElement !== splitEl) {
      fundsImportState.advisorSplitRaw = String(
        Number((nextState.customRules.fundos.advisorSplitRate * 100).toFixed(2)),
      );
    }
    render();
  });

  const ALLOWED_ALERT_TYPES = new Set(['error', 'success', 'info']);

  function showAlert(type, message) {
    alertState = {
      type: ALLOWED_ALERT_TYPES.has(type) ? type : 'info',
      message: String(message ?? ''),
    };
    renderAlert();
  }

  function clearAlert() {
    alertState = null;
    renderAlert();
  }

  function renderAlert() {
    const root = document.getElementById('alert-root');
    if (!root) return;
    if (!alertState) {
      root.innerHTML = '';
      return;
    }
    root.innerHTML = `
      <div class="alert-banner ${escapeHtml(alertState.type)}" role="alert">
        <span>${escapeHtml(alertState.message)}</span>
        <button type="button" class="btn btn-sm btn-outline" id="btn-dismiss-alert">Fechar</button>
      </div>
    `;
    document.getElementById('btn-dismiss-alert')?.addEventListener('click', clearAlert);
  }

  function renderParamsPanel(rules) {
    const cards = CATEGORY_IDS.map((cid) => {
      const r = rules[cid];
      const def = DEFAULT_CATEGORY_RULES[cid];
      const modified =
        Math.abs(r.btgTaxRate - def.btgTaxRate) > 1e-9 ||
        Math.abs(r.btgRepasseRate - def.btgRepasseRate) > 1e-9 ||
        Math.abs(r.paceTaxRate - def.paceTaxRate) > 1e-9 ||
        Math.abs(r.advisorSplitRate - def.advisorSplitRate) > 1e-9;

      return `
        <div class="param-card">
          <h4>
            <span>${escapeHtml(r.name)}</span>
            ${modified ? '<span class="badge badge-gold">Customizado</span>' : '<span class="badge badge-green">Padrão Planilha</span>'}
          </h4>
          <div class="param-fields">
            <div class="field">
              <label for="param-btg-${cid}">Alíquota BTG (%)</label>
              <input id="param-btg-${cid}" data-param-cat="${cid}" data-param-field="btgTaxRate" type="text" value="${(r.btgTaxRate * 100).toFixed(2).replace('.', ',')}" />
            </div>
            <div class="field">
              <label for="param-repasse-${cid}">Repasse BTG (%)</label>
              <input id="param-repasse-${cid}" data-param-cat="${cid}" data-param-field="btgRepasseRate" type="text" value="${(r.btgRepasseRate * 100).toFixed(2).replace('.', ',')}" />
            </div>
            <div class="field">
              <label for="param-pace-${cid}">Impostos Pace (%)</label>
              <input id="param-pace-${cid}" data-param-cat="${cid}" data-param-field="paceTaxRate" type="text" value="${(r.paceTaxRate * 100).toFixed(2).replace('.', ',')}" />
            </div>
            <div class="field">
              <label for="param-assessor-${cid}">Split Assessor (%)</label>
              <input id="param-assessor-${cid}" data-param-cat="${cid}" data-param-field="advisorSplitRate" type="text" value="${(r.advisorSplitRate * 100).toFixed(2).replace('.', ',')}" />
            </div>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="panel card-premium">
        <div class="panel-header">
          <div>
            <h2 class="panel-title">Parâmetros de Cálculo (Repasses, Impostos e Split)</h2>
            <p class="panel-subtitle">Os valores padrão replicam exatamente a planilha Excel. Edite qualquer campo para simular ou ajustar splits de assessores.</p>
          </div>
          <button type="button" id="btn-reset-params" class="btn btn-gold">Restaurar padrão da planilha</button>
        </div>
        <div class="params-grid">${cards}</div>
      </div>
    `;
  }

  function updateTabsBadges(consolidated) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const isCurrent = btn.dataset.tab === activeTab;
      btn.classList.toggle('active', isCurrent);
      btn.setAttribute('aria-selected', isCurrent ? 'true' : 'false');
    });
    const badgeLanc = document.getElementById('badge-lancamentos');
    if (badgeLanc) {
      badgeLanc.textContent = String(consolidated.totals.count);
    }
  }

  function openLancamentosForCategory(categoryId) {
    if (CATEGORY_IDS.includes(categoryId)) {
      selectedCategoryId = categoryId;
      const p = parsePeriodoString(store.getMetadata().periodo);
      formState = createEmptyFormState(
        selectedCategoryId,
        buildDefaultDateForPeriodo(p.mes, p.ano),
      );
      listScope = 'selected';
    }
    activeTab = 'lancamentos';
    render();
  }

  function bindDashboardEvents() {
    document.querySelectorAll('[data-goto-category]').forEach((btn) => {
      btn.addEventListener('click', () => {
        openLancamentosForCategory(btn.dataset.gotoCategory);
      });
    });
    document.getElementById('dash-btn-lancamentos')?.addEventListener('click', () => {
      activeTab = 'lancamentos';
      render();
    });
    document.getElementById('dash-btn-report')?.addEventListener('click', () => {
      activeTab = 'report';
      render();
    });
    document.getElementById('dash-btn-register-month')?.addEventListener('click', handleRegisterSelectedMonth);
    document.querySelectorAll('[data-switch-year]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetYear = btn.dataset.switchYear;
        if (!targetYear) return;
        const p = parsePeriodoString(store.getMetadata().periodo);
        if (!formState.editingId) {
          formState.data = buildDefaultDateForPeriodo(p.mes, targetYear);
        }
        store.setMetadata({ periodo: formatPeriodoString(p.mes, targetYear) });
      });
    });
    document.querySelectorAll('[data-remove-month]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ym = btn.dataset.removeMonth;
        if (!ym) return;
        store.removeRegisteredMonth(ym);
        showAlert('info', `Registro de ${ym} removido do gráfico anual.`);
      });
    });
    document.querySelectorAll('[data-remove-funds-snapshot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const ym = btn.dataset.removeFundsSnapshot;
        if (!ym) return;
        store.removeFundsSnapshot(ym);
        showAlert('info', `Base recorrente de Fundos de ${ym} removida da projeção anual.`);
      });
    });
  }

  function refreshLivePreviewOnly() {
    const strip = document.getElementById('live-preview-strip');
    if (!strip) return;
    const preview = computeLivePreview(selectedCategoryId, formState, store.getRules());
    if (!preview) {
      strip.innerHTML = `
        <div class="live-preview-item">
          <span>Pré-visualização em tempo real</span>
          <strong style="color:#64748b;font-weight:500;">Informe Valor e Taxa válidos (0% a 100%) para calcular instantaneamente.</strong>
        </div>
      `;
      return;
    }
    strip.innerHTML = `
      <div class="live-preview-item">
        <span>Receita Bruta</span>
        <strong>${escapeHtml(formatCurrency(preview.receitaBruta))}</strong>
      </div>
      <div class="live-preview-item">
        <span>Impostos BTG (${escapeHtml(formatPercent(preview.appliedRates.btgTaxRate))})</span>
        <strong class="cell-tax">${escapeHtml(formatCurrency(preview.impostosBtg))}</strong>
      </div>
      <div class="live-preview-item">
        <span>Repasse Pace (${escapeHtml(formatPercent(preview.appliedRates.btgRepasseRate, 0))})</span>
        <strong>${escapeHtml(formatCurrency(preview.repassePaceBruto))}</strong>
      </div>
      <div class="live-preview-item">
        <span>Impostos Pace (${escapeHtml(formatPercent(preview.appliedRates.paceTaxRate, 0))})</span>
        <strong class="cell-tax">${escapeHtml(formatCurrency(preview.impostosPace))}</strong>
      </div>
      <div class="live-preview-item">
        <span>Líquido Pace</span>
        <strong>${escapeHtml(formatCurrency(preview.liquido))}</strong>
      </div>
      <div class="live-preview-item em">
        <span>Assessor (${escapeHtml(formatPercent(preview.appliedRates.advisorSplitRate, 0))})</span>
        <strong>${escapeHtml(formatCurrency(preview.assessor))}</strong>
      </div>
    `;
  }

  function bindLancamentosEvents() {
    const formEl = document.getElementById('op-form');

    document.getElementById('lancamento-category')?.addEventListener('change', (e) => {
      const nextCat = e.target.value;
      if (!CATEGORY_IDS.includes(nextCat)) return;
      selectedCategoryId = nextCat;
      formState = {
        ...formState,
        editingId: null,
        taxCatalogId: '',
        issMunicipio: nextCat === 'renda_variavel' ? 'RJ' : '',
      };
      render();
    });

    document.getElementById('op-cliente')?.addEventListener('input', (e) => {
      formState.cliente = e.target.value;
    });
    document.getElementById('op-produto')?.addEventListener('input', (e) => {
      formState.produto = e.target.value;
    });
    document.getElementById('op-data')?.addEventListener('change', (e) => {
      formState.data = e.target.value;
    });
    document.getElementById('op-vencimento')?.addEventListener('change', (e) => {
      formState.vencimento = e.target.value;
    });
    document.getElementById('op-tax-catalog')?.addEventListener('change', (e) => {
      formState.taxCatalogId = e.target.value;
      const item = getTaxItemById(formState.taxCatalogId);
      if (item && !formState.produto) {
        formState.produto = item.produto;
      }
      render();
    });
    document.getElementById('op-iss-municipio')?.addEventListener('change', (e) => {
      formState.issMunicipio = e.target.value;
      refreshLivePreviewOnly();
    });
    document.getElementById('op-valor')?.addEventListener('input', (e) => {
      const masked = formatCurrencyInputMask(e.target.value);
      e.target.value = masked;
      formState.valorRaw = masked;
      refreshLivePreviewOnly();
    });
    document.getElementById('op-taxa')?.addEventListener('input', (e) => {
      formState.taxaRaw = e.target.value;
      refreshLivePreviewOnly();
    });

    document.getElementById('btn-cancel-edit')?.addEventListener('click', () => {
      const p = parsePeriodoString(store.getMetadata().periodo);
      formState = createEmptyFormState(selectedCategoryId, buildDefaultDateForPeriodo(p.mes, p.ano));
      render();
    });

    formEl?.addEventListener('submit', (e) => {
      e.preventDefault();
      clearAlert();
      const valor = parseNumberInput(formState.valorRaw);
      const taxa = parsePercentInput(formState.taxaRaw);
      try {
        const payload = {
          categoryId: selectedCategoryId,
          cliente: formState.cliente,
          produto: formState.produto,
          taxCatalogId: formState.taxCatalogId || null,
          issMunicipio: formState.issMunicipio || null,
          data: formState.data,
          ...(selectedCategoryId === 'fundos' ? { vencimento: formState.vencimento || '' } : {}),
          valor,
          taxa,
        };
        if (formState.editingId) {
          store.updateOperation(formState.editingId, payload);
          if (selectedCategoryId === 'fundos') {
            store.saveFundsSnapshot(getCurrentYearMonth());
          }
          showAlert('success', 'Operação atualizada com sucesso.');
        } else {
          store.addOperation(payload);
          if (selectedCategoryId === 'fundos') {
            store.saveFundsSnapshot(getCurrentYearMonth());
          }
          showAlert('success', 'Operação adicionada e consolidada em tempo real.');
        }
        const p = parsePeriodoString(store.getMetadata().periodo);
        formState = createEmptyFormState(selectedCategoryId, buildDefaultDateForPeriodo(p.mes, p.ano));
        render();
      } catch (err) {
        showAlert('error', err instanceof Error ? err.message : 'Dados inválidos para a operação.');
      }
    });

    // Atalho e controles do importador de Planilha de Fundos (Power BI BTG)
    document.getElementById('btn-open-funds-import')?.addEventListener('click', () => {
      selectedCategoryId = 'fundos';
      listScope = 'selected';
      render();
    });

    document.getElementById('funds-advisor-split')?.addEventListener('input', (e) => {
      const rawVal = e.target.value;
      fundsImportState.advisorSplitRaw = rawVal;
      const rate = parsePercentInput(rawVal);
      if (Number.isFinite(rate) && rate >= 0 && rate <= 1) {
        const selStart = e.target.selectionStart;
        store.updateCategoryRule('fundos', { advisorSplitRate: rate });
        if (store.getOperations().some((op) => op.categoryId === 'fundos')) {
          store.saveFundsSnapshot(getCurrentYearMonth());
        }
        const freshEl = document.getElementById('funds-advisor-split');
        if (freshEl) {
          freshEl.focus();
          if (typeof selStart === 'number' && typeof freshEl.setSelectionRange === 'function') {
            try {
              freshEl.setSelectionRange(selStart, selStart);
            } catch {
              // inputs type="number" não suportam setSelectionRange em todos os browsers
            }
          }
        }
      }
    });

    document.getElementById('funds-advisor-split')?.addEventListener('change', (e) => {
      const rate = parsePercentInput(e.target.value);
      if (!Number.isFinite(rate) || rate < 0 || rate > 1) {
        fundsImportState.advisorSplitRaw = String(
          Number((store.getRules().fundos.advisorSplitRate * 100).toFixed(2)),
        );
        showAlert('error', 'Informe uma porcentagem válida para o assessor entre 0% e 100%.');
        render();
      }
    });

    document.getElementById('funds-csv-file')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      await handleFundsUploadedFile(file);
    });

    document.getElementById('btn-toggle-paste-csv')?.addEventListener('click', () => {
      fundsImportState.showPasteArea = !fundsImportState.showPasteArea;
      render();
    });

    document.getElementById('funds-csv-paste')?.addEventListener('input', (e) => {
      fundsImportState.pasteText = e.target.value;
    });

    document.getElementById('btn-parse-pasted-csv')?.addEventListener('click', () => {
      handleFundsCsvText(fundsImportState.pasteText, 'CSV colado manualmente');
    });

    document.querySelectorAll('input[name="funds-import-mode"]').forEach((radio) => {
      radio.addEventListener('change', (e) => {
        fundsImportState.mode = e.target.value === 'append' ? 'append' : 'replace';
        render();
      });
    });

    document.getElementById('btn-clear-funds-preview')?.addEventListener('click', () => {
      fundsImportState.fileName = '';
      fundsImportState.parsedCsv = null;
      fundsImportState.preview = null;
      fundsImportState.error = '';
      render();
    });

    document.getElementById('btn-launch-funds')?.addEventListener('click', () => {
      if (!fundsImportState.preview || fundsImportState.preview.operationsToImport.length === 0) {
        showAlert('error', 'Não há fundos com ROA positivo prontos para lançamento.');
        return;
      }
      try {
        const prev = fundsImportState.preview;
        const result = store.importCategoryOperations('fundos', prev.operationsToImport, {
          mode: fundsImportState.mode,
        });
        const activeYm = getCurrentYearMonth();
        store.saveFundsSnapshot(activeYm);
        fundsImportState.lastLaunchSummary = {
          fileName: fundsImportState.fileName,
          importedCount: result.importedCount,
          replacedCount: result.replacedCount,
          skippedNoRoaCount: prev.stats.skippedNoRoaCount,
          totalRowsIgnored: prev.stats.totalRowsIgnored,
          receitaBruta: prev.totals.receitaBruta,
          liquido: prev.totals.liquido,
        };
        fundsImportState.parsedCsv = null;
        fundsImportState.preview = null;
        fundsImportState.error = '';
        render();
        const modeText =
          result.mode === 'replace' && result.replacedCount > 0
            ? ` (substituindo ${result.replacedCount} anterior${result.replacedCount === 1 ? '' : 'es'})`
            : '';
        showAlert(
          'success',
          `${result.importedCount} fundos lançados automaticamente em Fundos${modeText}. ${prev.stats.skippedNoRoaCount} fundos sem ROA foram ignorados sem atribuição de resultado.`,
        );
      } catch (err) {
        showAlert('error', err instanceof Error ? err.message : 'Erro ao lançar fundos automaticamente.');
      }
    });

    // Escopo da tabela (somente categoria selecionada vs todas) e filtros
    document.getElementById('cat-list-scope')?.addEventListener('change', (e) => {
      listScope = e.target.value === 'all' ? 'all' : 'selected';
      render();
    });
    document.getElementById('cat-search')?.addEventListener('input', (e) => {
      opsFilters.search = e.target.value;
      render();
      const el = document.getElementById('cat-search');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
    document.getElementById('cat-date-from')?.addEventListener('change', (e) => {
      opsFilters.dateFrom = e.target.value;
      render();
    });
    document.getElementById('cat-date-to')?.addEventListener('change', (e) => {
      opsFilters.dateTo = e.target.value;
      render();
    });
    document.getElementById('btn-clear-cat-filters')?.addEventListener('click', () => {
      opsFilters.search = '';
      opsFilters.dateFrom = '';
      opsFilters.dateTo = '';
      render();
    });

    // Ações por linha
    document.querySelectorAll('[data-action="edit"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const op = store.getOperations().find((o) => o.id === btn.dataset.id);
        if (!op) return;
        selectedCategoryId = op.categoryId;
        formState = {
          editingId: op.id,
          cliente: op.cliente,
          produto: op.produto,
          taxCatalogId: op.taxCatalogId || '',
          issMunicipio: op.issMunicipio || (op.categoryId === 'renda_variavel' ? 'RJ' : ''),
          data: op.data || '',
          vencimento: op.vencimento || '',
          valorRaw: op.valor > 0 ? formatNumber(op.valor, 2) : '',
          taxaRaw: String(Number((op.taxa * 100).toFixed(6))).replace('.', ','),
        };
        render();
      });
    });

    document.querySelectorAll('[data-action="duplicate"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const copied = store.duplicateOperation(btn.dataset.id);
        if (copied?.categoryId === 'fundos') {
          store.saveFundsSnapshot(getCurrentYearMonth());
        }
        showAlert('info', 'Operação duplicada.');
      });
    });

    document.querySelectorAll('[data-action="delete"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const targetOp = store.getOperations().find((o) => o.id === btn.dataset.id);
        store.removeOperation(btn.dataset.id);
        if (targetOp?.categoryId === 'fundos') {
          store.saveFundsSnapshot(getCurrentYearMonth());
        }
        showAlert('info', 'Operação removida.');
      });
    });
  }

  function bindTaxCatalogEvents() {
    document.getElementById('tax-search')?.addEventListener('input', (e) => {
      taxFilters.search = e.target.value;
      render();
      const el = document.getElementById('tax-search');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
    document.getElementById('tax-filter-entity')?.addEventListener('change', (e) => {
      taxFilters.entidade = e.target.value;
      render();
    });
    document.getElementById('tax-filter-market')?.addEventListener('change', (e) => {
      taxFilters.mercado = e.target.value;
      render();
    });
    document.getElementById('tax-filter-branch')?.addEventListener('change', (e) => {
      taxFilters.filial = e.target.value;
      render();
    });

    document.getElementById('sim-product')?.addEventListener('change', (e) => {
      taxSimState.taxCatalogId = e.target.value;
      const item = getTaxItemById(taxSimState.taxCatalogId);
      if (item?.mappedCategoryId) {
        taxSimState.categoryId = item.mappedCategoryId;
      }
      render();
    });
    document.getElementById('sim-category')?.addEventListener('change', (e) => {
      taxSimState.categoryId = e.target.value;
      render();
    });
    document.getElementById('sim-municipio')?.addEventListener('change', (e) => {
      taxSimState.issMunicipio = e.target.value;
      render();
    });
    document.getElementById('sim-valor')?.addEventListener('input', (e) => {
      const masked = formatCurrencyInputMask(e.target.value);
      e.target.value = masked;
      taxSimState.valorRaw = masked;
      taxSimState.valor = parseNumberInput(masked);
    });
    document.getElementById('sim-valor')?.addEventListener('change', (e) => {
      const masked = formatCurrencyInputMask(e.target.value);
      taxSimState.valorRaw = masked;
      taxSimState.valor = parseNumberInput(masked);
      render();
    });
    document.getElementById('sim-taxa')?.addEventListener('change', (e) => {
      taxSimState.taxaRaw = e.target.value;
      taxSimState.taxa = parsePercentInput(e.target.value);
      render();
    });
  }

  function bindParamsEvents() {
    document.querySelectorAll('[data-param-cat]').forEach((input) => {
      input.addEventListener('change', (e) => {
        const cid = e.target.dataset.paramCat;
        const field = e.target.dataset.paramField;
        const rate = parsePercentInput(e.target.value);
        try {
          store.updateCategoryRule(cid, { [field]: rate });
          showAlert('success', 'Parâmetro atualizado. Todos os cálculos foram recalculados.');
        } catch (err) {
          showAlert('error', err instanceof Error ? err.message : 'Parâmetro inválido.');
          render();
        }
      });
    });

    document.getElementById('btn-reset-params')?.addEventListener('click', () => {
      store.resetRules();
      showAlert('success', 'Parâmetros restaurados para o padrão oficial da planilha.');
    });
  }

  function bindReportEvents() {
    document.getElementById('toggle-report-cover')?.addEventListener('change', (e) => {
      includeReportCover = Boolean(e.target.checked);
      render();
    });
    document.getElementById('btn_visualizar_relatorio_on')?.addEventListener('click', () => {
      abrirPreview('on');
    });
    document.getElementById('btn_visualizar_relatorio_off')?.addEventListener('click', () => {
      abrirPreview('off');
    });
    document.getElementById('btn-report-csv')?.addEventListener('click', () => {
      const csv = exportOperationsToCsv(store.getConsolidated());
      downloadTextFile('acompanhamento-producao.csv', csv, 'text/csv;charset=utf-8;');
    });
  }

  function render() {
    const state = store.getState();
    const consolidated = store.getConsolidated();
    const parsedPeriod = parsePeriodoString(state.metadata.periodo);
    const safeMes = parsedPeriod.mes === 'ALL' ? '12' : parsedPeriod.mes;
    const periodoLabel = formatPeriodoString(safeMes, parsedPeriod.ano);

    updateTabsBadges(consolidated);
    renderAlert();

    const assessorInput = document.getElementById('meta-assessor');
    const mesSelect = document.getElementById('meta-periodo-mes');
    const anoSelect = document.getElementById('meta-periodo-ano');

    if (assessorInput && document.activeElement !== assessorInput) {
      assessorInput.value = state.metadata.assessor;
    }
    if (mesSelect && document.activeElement !== mesSelect) {
      mesSelect.value = safeMes;
    }
    if (anoSelect && document.activeElement !== anoSelect) {
      if (![...anoSelect.options].some((o) => o.value === parsedPeriod.ano)) {
        const opt = document.createElement('option');
        opt.value = parsedPeriod.ano;
        opt.textContent = parsedPeriod.ano;
        anoSelect.appendChild(opt);
      }
      anoSelect.value = parsedPeriod.ano;
    }

    const viewDash = document.getElementById('view-dashboard');
    const viewLanc = document.getElementById('view-lancamentos');
    const viewTax = document.getElementById('view-tax-catalog');
    const viewParams = document.getElementById('view-params');
    const viewReport = document.getElementById('view-report');

    viewDash.classList.toggle('hidden', activeTab !== 'dashboard');
    viewLanc.classList.toggle('hidden', activeTab !== 'lancamentos');
    viewTax.classList.toggle('hidden', activeTab !== 'tax-catalog');
    viewParams.classList.toggle('hidden', activeTab !== 'params');
    viewReport.classList.toggle('hidden', activeTab !== 'report');

    // Atualiza o relatório na tela e o template oculto #area-relatorio (top: -9999px)
    viewReport.innerHTML = renderReportView(state, { includeCover: includeReportCover });
    bindReportEvents();
    syncHiddenReportArea(state);

    if (activeTab === 'dashboard') {
      viewDash.innerHTML = renderDashboardView(consolidated, {
        year: parsedPeriod.ano,
        periodoLabel,
        monthlyHistory: state.monthlyHistory,
        fundsSnapshots: state.fundsSnapshots,
      });
      bindDashboardEvents();
    } else if (activeTab === 'lancamentos') {
      const countsByCategory = Object.fromEntries(
        CATEGORY_IDS.map((cid) => [cid, consolidated.byCategory[cid].totals.count]),
      );
      const filteredResult = store.getFilteredOperations({
        categoryId: listScope === 'selected' ? selectedCategoryId : '',
        ...opsFilters,
      });
      viewLanc.innerHTML = renderCategoryOperationsView({
        categoryId: selectedCategoryId,
        customRules: state.customRules,
        filteredResult,
        formState,
        filters: opsFilters,
        listScope,
        countsByCategory,
        fundsImportState,
      });
      bindLancamentosEvents();
    } else if (activeTab === 'tax-catalog') {
      viewTax.innerHTML = renderTaxCatalogView({
        filters: taxFilters,
        simState: taxSimState,
        customRules: state.customRules,
      });
      bindTaxCatalogEvents();
    } else if (activeTab === 'params') {
      viewParams.innerHTML = renderParamsPanel(state.customRules);
      bindParamsEvents();
    }
  }

  // Navegação das 5 abas principais
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTab = btn.dataset.tab;
      render();
    });
  });

  // Metadados (Assessor e Seletor de Período Mês/Ano)
  document.getElementById('meta-assessor')?.addEventListener('input', (e) => {
    store.setMetadata({ assessor: e.target.value });
  });

  function getCurrentYearMonth() {
    const p = parsePeriodoString(store.getMetadata().periodo);
    const safeMes = p.mes === 'ALL' ? '12' : p.mes;
    return `${p.ano}-${safeMes}`;
  }

  function handlePeriodChange() {
    const mes = document.getElementById('meta-periodo-mes')?.value || '12';
    const ano = document.getElementById('meta-periodo-ano')?.value || '2026';
    if (!formState.editingId) {
      formState.data = buildDefaultDateForPeriodo(mes, ano);
    }
    store.setMetadata({ periodo: formatPeriodoString(mes, ano) });
  }

  function handleRegisterSelectedMonth() {
    const mes = document.getElementById('meta-periodo-mes')?.value || '12';
    const ano = document.getElementById('meta-periodo-ano')?.value || '2026';
    const label = formatPeriodoString(mes, ano);
    const ops = store.getOperations();
    const yearMonth = `${ano}-${mes}`;
    const recurring = resolveRecurringFundsForMonth(store.getFundsSnapshots(), yearMonth);
    if (ops.length === 0 && recurring.count === 0) {
      showAlert('error', `Adicione ao menos um lançamento antes de registrar ${label}.`);
      return;
    }
    const alreadyExists = Boolean(store.getMonthlyHistory()[yearMonth]);
    const rec = store.registerMonth(yearMonth);
    const recurringNote =
      ops.every((o) => o.categoryId !== 'fundos') && recurring.assessor > 0
        ? ` (inclui ${formatCurrency(recurring.assessor)} de Fundos recorrentes)`
        : '';
    showAlert(
      'success',
      alreadyExists
        ? `Mês ${label} atualizado no gráfico anual (Assessor: ${formatCurrency(rec.assessor)})${recurringNote}.`
        : `Mês ${label} registrado no gráfico anual (Assessor: ${formatCurrency(rec.assessor)})${recurringNote}.`,
    );
  }

  document.getElementById('meta-periodo-mes')?.addEventListener('change', handlePeriodChange);
  document.getElementById('meta-periodo-ano')?.addEventListener('change', handlePeriodChange);
  document.getElementById('btn-register-month')?.addEventListener('click', handleRegisterSelectedMonth);

  // Modal reutilizável de confirmação antes de limpar ou sobrescrever dados
  const confirmModal = document.getElementById('confirm-modal');
  const modalTitleEl = document.getElementById('confirm-modal-title');
  const modalMessageEl = document.getElementById('confirm-modal-message');
  const modalConfirmBtn = document.getElementById('btn-modal-confirm');
  const fileInput = document.getElementById('input-import-json');
  let pendingConfirmAction = null;

  function closeConfirmModal() {
    confirmModal?.classList.add('hidden');
    pendingConfirmAction = null;
  }

  function openConfirmModal({
    title,
    message,
    confirmLabel = 'Confirmar',
    confirmVariant = 'btn-danger',
    onConfirm,
  }) {
    if (!confirmModal || !modalTitleEl || !modalMessageEl || !modalConfirmBtn) {
      if (window.confirm(`${title}\n\n${message}`)) onConfirm();
      return;
    }
    modalTitleEl.textContent = title;
    modalMessageEl.textContent = message;
    modalConfirmBtn.textContent = confirmLabel;
    modalConfirmBtn.className = `btn ${confirmVariant}`;
    pendingConfirmAction = onConfirm;
    confirmModal.classList.remove('hidden');
  }

  function requestLoadSample() {
    const execLoad = () => {
      store.loadSampleData({ resetRules: true });
      showAlert('success', 'Dados de exemplo da planilha carregados (Total Assessor: R$ 4.681,35).');
    };
    if (store.getOperations().length > 0) {
      openConfirmModal({
        title: 'Substituir operações atuais?',
        message: `Você possui ${store.getOperations().length} lançamento(s) ativo(s). Carregar os dados de exemplo substituirá os lançamentos e restaurará os parâmetros padrão da planilha.`,
        confirmLabel: 'Substituir pelo Exemplo',
        confirmVariant: 'btn-primary',
        onConfirm: execLoad,
      });
    } else {
      execLoad();
    }
  }

  document.getElementById('btn-modal-cancel')?.addEventListener('click', closeConfirmModal);
  modalConfirmBtn?.addEventListener('click', () => {
    const fn = pendingConfirmAction;
    closeConfirmModal();
    if (typeof fn === 'function') fn();
  });
  confirmModal?.addEventListener('click', (e) => {
    if (e.target === confirmModal) closeConfirmModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const previewModal = document.getElementById('modal-preview');
      if (previewModal && previewModal.style.display === 'flex') {
        fecharPreview();
        return;
      }
      if (confirmModal && !confirmModal.classList.contains('hidden')) {
        closeConfirmModal();
      }
    }
  });

  fileInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const imported = importStateFromJson(text);
      const applyImport = () => {
        store.replaceState(imported);
        showAlert('success', `Backup restaurado com sucesso (${imported.operations.length} operações).`);
      };
      if (store.getOperations().length > 0) {
        openConfirmModal({
          title: 'Restaurar backup e substituir dados atuais?',
          message: `O backup contém ${imported.operations.length} operação(ões). Deseja substituir os ${store.getOperations().length} lançamento(s) atuais?`,
          confirmLabel: 'Restaurar Backup',
          confirmVariant: 'btn-primary',
          onConfirm: applyImport,
        });
      } else {
        applyImport();
      }
    } catch (err) {
      showAlert('error', err instanceof Error ? err.message : 'Falha ao importar JSON.');
    }
  });

  function requestClearAll() {
    if (store.getOperations().length === 0) {
      showAlert('info', 'Não há operações lançadas para limpar.');
      return;
    }
    openConfirmModal({
      title: 'Limpar todos os lançamentos?',
      message: 'Esta ação remove todas as operações registradas atualmente e zera os totais consolidados.',
      confirmLabel: 'Limpar Todos os Lançamentos',
      confirmVariant: 'btn-danger',
      onConfirm: () => {
        store.clearOperations();
        showAlert('info', 'Todas as operações foram removidas.');
      },
    });
  }

  document.getElementById('btn-clear-all')?.addEventListener('click', requestClearAll);

  document.getElementById('btn-print-report')?.addEventListener('click', () => {
    abrirPreview('on');
  });

  document.getElementById('btn_fechar_preview_pdf')?.addEventListener('click', fecharPreview);
  document.getElementById('btn_download_pdf_final')?.addEventListener('click', gerarPDF);
  document.getElementById('modal-preview')?.addEventListener('click', (e) => {
    if (e.target === e.currentTarget) fecharPreview();
  });

  // Expõe controladores para depuração ou integração direta
  if (typeof window !== 'undefined') {
    window.abrirPreview = abrirPreview;
    window.fecharPreview = fecharPreview;
    window.gerarPDF = gerarPDF;
  }

  const noticeEl = document.getElementById('spreadsheet-notice');
  if (noticeEl) {
    noticeEl.textContent = SPREADSHEET_TAX_NOTICE;
  }

  // Restauração opcional de snapshot via sessionStorage quando aberto com ?preview=true
  if (urlParams.get('preview') === 'true') {
    try {
      const snapRaw = window.sessionStorage.getItem(PREVIEW_SESSION_SNAPSHOT_KEY);
      if (snapRaw) {
        const imported = importStateFromJson(snapRaw);
        store.replaceState(imported);
      }
    } catch {
      // Mantém estado atual caso não haja snapshot válido
    }
  }

  render();

  // Abertura automática do preview via URL (?preview=true e opcional &modo=off) após 600ms
  if (urlParams.get('preview') === 'true') {
    const modoUrl = urlParams.get('modo') === 'off' ? 'off' : 'on';
    setTimeout(() => {
      abrirPreview(modoUrl);
    }, 600);
  }
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
}
