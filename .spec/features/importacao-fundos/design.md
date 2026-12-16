<!-- onp-spec:documentation-contract=v1 -->

# TDD: Importação Automática de Planilha de Fundos (Power BI BTG)

> feature: importacao-fundos
> status: revisado

[PRD](prd.md) · [ADR](adr.md) · [Spec](spec.md) · [Tarefas](tasks.md) · [Pesquisa](research.md)

## 1. Identificação e responsáveis

- **Autor / Responsável técnico:** Equipe de Engenharia (Antigravity / ONP Spec).
- **Dono do produto / Aprovador:** Cliente (Pace Capital).
- **Data:** 2026-12-16.
- **Versão:** 1.0.0.
- **Estado da revisão:** Revisado e autorizado pelo cliente (incluindo autorização formal de impacto em `acompanhamento-producao`).

## 2. Contexto e sistema atual

A aplicação atual (`projeto_azevedo`) é um sistema web estático em HTML5, CSS3 e JavaScript puro (ES Modules), composto por:
- **Núcleo puro (`src/core/`):** `categories.js` (5 categorias da planilha Excel), `calculator.js` (motor financeiro IEEE-754), `tax-catalog.js` (17 produtos do `Tributação por Produto.pdf`), `store.js` (estado reativo + histórico mensal), `storage.js` (`localStorage` versionado `schemaVersion: 1` com proteção contra prototype pollution), `exporter.js` (JSON e CSV pt-BR com `neutralizeCsvFormula`), `analytics.js` e `report-model.js`.
- **Interface (`src/ui/` + `src/app.js`):** 5 abas (`Resultado Consolidado`, `Lançamentos`, `Tributação BTG`, `Parâmetros`, `Relatório Final`), Design System Ritmo Wealth Pro / Pace Capital, gráficos SVG nativos no Dashboard e Preview Modal + PDF folha a folha A4 com `Chart.js` + `html2canvas` + `jsPDF`.
- **Domínio anterior de referência (somente leitura):** [acompanhamento-producao/prd.md](../acompanhamento-producao/prd.md), [adr.md](../acompanhamento-producao/adr.md), [design.md](../acompanhamento-producao/design.md) e [spec.md](../acompanhamento-producao/spec.md).

## 3. Problema e motivação

A base de Fundos do assessor é extraída mensalmente do Power BI do BTG em formato CSV contendo `ROA ADM` anual, `Valor Alocado`, `Qtd Cotistas`, `Categoria`, `Liquidez Max` e `ISIN`, além de ruídos estruturais do Power BI (linha de TOTAL com `Fundo` vazio somando `R$ 11,07 mi`, linha vazia `,,,,,,,`, 13+ fundos sem ROA e rodapé multilinhas `"Filtros aplicados:\n..."`). Sem importação automatizada e sem a 6ª categoria `Fundos`, o assessor precisa calcular manualmente dezenas de fundos fora do sistema ou corre risco de duplicar o patrimônio ao copiar a linha de total.

## 4. Escopo e não objetivos

- **Entregas no escopo:**
  1. 6ª categoria `fundos` em `src/core/categories.js` e mapeamento no catálogo BTG `src/core/tax-catalog.js` (`AC-019`).
  2. Fórmula mensalizada (`ROA ADM / 12`) integrada ao motor `calculateOperation` e cálculo exato validado (`AC-020`).
  3. Input numérico direto de `% do Assessor` sincronizado com `store.updateCategoryRule('fundos', { advisorSplitRate })` (`AC-021`).
  4. Módulo puro `src/core/funds-csv-importer.js` + `src/core/xlsx-reader.js` com parser RFC 4180 (`.csv`), leitor nativo OOXML (`.xlsx` via `DecompressionStream`), filtros estruturais Power BI, exclusão de fundos sem ROA e defesas cibernéticas (`AC-022`, `AC-023`, `AC-024`, `AC-027`).
  5. Operação em lote no store (`replaceCategoryOperations` / `addOperationsBatch`) e card destacado na aba `Lançamentos` com upload `.csv`, colar CSV, preview detalhado e escolha Substituir/Acrescentar (`AC-025`).
  6. Integração visual completa no `Resultado Consolidado`, gráficos SVG/PDF, `Parâmetros` e `Relatório Final` A4 Retrato com 6 categorias sem estouro de margens (`AC-026`).
- **Não objetivos:** Parsing de arquivos legados `.xls` (BIFF8), cálculo de taxa de performance (`ROA PERF`), conexão online com API Power BI ou alteração das regras das 5 categorias originais.

## 5. Solução e arquitetura

```mermaid
flowchart LR
  CSV["Arquivo .csv / Texto Power BI"] --> Parser["parseRfc4180Csv (src/core/funds-csv-importer.js)"]
  Parser --> Filter["Filtros Power BI: descarta TOTAL, vazias, Filtros aplicados e ROA <= 0"]
  Filter --> Preview["buildFundsImportPreview (usa calculateOperation + % Assessor)"]
  Preview --> UI["Card Importar Planilha de Fundos (operations-view.js)"]
  UI -->|"Substituir ou Acrescentar"| Store["store.js (categoryId: 'fundos')"]
  Store --> Core["calculator.js / analytics.js / report-model.js"]
  Core --> Views["Dashboard · Gráficos SVG/PDF · Relatório Final A4"]
```

### Contratos de módulos

1. **`src/core/categories.js`**
   - Adiciona `'fundos'` ao final de `CATEGORY_IDS` (total: 6 categorias).
   - `DEFAULT_CATEGORY_RULES.fundos`:
     - `id: 'fundos'`, `name: 'Fundos'`, `shortName: 'Fundos'`, `rateLabel: 'ROA Mensal (ROA/12)'`
     - `btgTaxRate: 0.0665`, `btgRepasseRate: 1.0`, `paceTaxRate: 0.2`, `advisorSplitRate: 0.5`
     - `defaultTaxCatalogId: 'btg-fundos-adm'`, `color: '#06B6D4'`

2. **`src/core/funds-csv-importer.js`** (módulo ES puro, zero dependências externas)
   - Constantes de segurança: `MAX_FUNDS_CSV_BYTES = 5 * 1024 * 1024` (5 MB), `MAX_FUNDS_CSV_ROWS = 10_000`.
   - `parseRfc4180Csv(csvText, options)`:
     - Valida tipo `string`, tamanho em bytes (`TextEncoder` / `Buffer.byteLength` fallback), strip de BOM UTF-8 (`\uFEFF`), máquina de estados RFC 4180 para `,`, `"..."`, `""`, `\r\n` e `\n` dentro de campos entre aspas.
     - Rejeita aspas desbalanceadas e excesso de linhas (`> MAX_FUNDS_CSV_ROWS`) lançando `ValidationError`.
   - `parsePowerBiFundsCsv(csvText, options)`:
     - Identifica o cabeçalho esperado (`ROA ADM`, `ROA PERF`, `Fundo`, `Valor Alocado`, `Qtd Cotistas`, `Categoria`, `Liquidez Max`, `ISIN`) usando mapa sem protótipo (`Object.create(null)`). Exige obrigatoriamente `ROA ADM`, `Fundo` e `Valor Alocado`.
     - Percorre as linhas após o cabeçalho:
       - Descarta linhas totalmente vazias (`,,,,,,,`) → incrementa `stats.emptyRowsIgnored`.
       - Detecta e descarta bloco de rodapé `"Filtros aplicados:..."` (e linhas subsequentes de filtro) → incrementa `stats.filterRowsIgnored`.
       - Detecta e descarta linha de TOTAL automático do Power BI (`Fundo` vazio com `Valor Alocado` ou `ROA ADM` preenchido) → incrementa `stats.totalRowsIgnored` e registra `totalRowValor` para auditoria no preview.
       - Normaliza campos opcionais (`-` ou vazio → `''` em `ISIN`, `Categoria`, `Liquidez Max`; `0` ou `null` em `ROA PERF` e `Qtd Cotistas`).
       - Valida `Valor Alocado` (rejeita `NaN`, `Infinity`, `< 0`) e `ROA ADM` quando informado (rejeita `NaN`, `Infinity`, `< 0` ou `> 1`, suportando notação científica `1.8E-3` e decimal `0.0018`).
       - Classifica cada fundo válido em:
         - `eligibleFunds`: `roaAdm > 0` → `taxaMensal = roaAdm / 12`.
         - `skippedNoRoaFunds`: `roaAdm` vazio/`-` ou `<= 0` → **sem geração de lançamento de resultado**.
     - Retorna `{ eligibleFunds, skippedNoRoaFunds, stats: { totalDataRows, totalFundsRead, eligibleCount, skippedNoRoaCount, totalRowsIgnored, emptyRowsIgnored, filterRowsIgnored, totalRowValor, eligibleValorAlocado, skippedValorAlocado } }`.
   - `buildFundsImportPreview(parsedCsv, { customRules, advisorSplitRate, data })`:
     - Calcula cada fundo elegível via `calculateOperation` aplicando `taxa = fund.roaAdm / 12` e o `advisorSplitRate` efetivo, devolvendo `items`, `operationsToImport`, `skippedNoRoaFunds`, `totals` (Volume, Receita Bruta, Impostos BTG, Repasse Pace, Impostos Pace, Líquido Pace, Assessor, Margem Pace) e `stats`.

3. **`src/core/store.js` & `src/core/storage.js`**
   - Adiciona campos opcionais validados em `ALLOWED_OP_KEYS`: `roaAdmAnual`, `isin`, `liquidez`, `qtdCotistas`.
   - Adiciona método `importCategoryOperations(categoryId, ops, { mode = 'replace' })` no store: valida atomicamente **todas** as operações antes de mutar o estado (evita estado parcialmente importado), substitui apenas as operações de `categoryId` quando `mode === 'replace'` (preservando intactas todas as outras 5 categorias) ou acrescenta quando `mode === 'append'`, e dispara uma única notificação reativa (`notify()`).

4. **`src/ui/operations-view.js`, `src/ui/dashboard-view.js`, `src/ui/report-view.js`, `src/ui/charts.js`, `src/app.js`**
   - Na aba `Lançamentos`, exibe o card destacado **"Importar Planilha de Fundos (Power BI)"** (em destaque ao selecionar `Fundos`, com atalho rápido visível também quando em outra categoria para alternar/importar em 1 clique).
   - Inclui: input de upload `.csv`, toggle opcional "Colar CSV", input numérico direto **`% do Assessor (Fundos)`** (`0` a `100`), resumo de pré-visualização com badges (Fundos lidos, Com ROA / Geram resultado, Sem ROA ignorados, Linha de Total descartada), KPIs da pré-visualização em tempo real, tabela prévia compacta, seletor `Substituir lançamentos anteriores de Fundos` vs `Acrescentar` e botão **Lançar Automaticamente**.
   - Todos os nomes de fundos, categorias e ISINs passam obrigatoriamente por `escapeHtml` no DOM e `neutralizeCsvFormula` na exportação CSV.
   - `charts.js` ajusta dinamicamente a altura do SVG de barras horizontais (`topPad + categories.length * rowHeight + 4`) e `barThickness` no Chart.js PDF para acomodar 6 categorias com folga dentro da folha A4 Retrato; no detalhamento operacional do PDF, tabelas longas (ex.: 21 fundos) quebram limpo sem estourar margens.

## 6. Riscos e mitigação

| Risco | Evidência / hipótese | Probabilidade | Impacto | Mitigação | Responsável |
|---|---|---|---|---|---|
| Duplicação de R$ 11 milhões pela linha de TOTAL do Power BI | Observado na linha 36 de `Base de Fundos Assessor (admin).xlsx` (`Fundo` vazio, `Valor Alocado = 11071516.78`) | Alta se não filtrado | Crítico | Descarte obrigatório de toda linha com `Fundo` vazio + contador visível no resumo + teste automatizado `AC-022` | Engenharia |
| Duplicação de lançamentos ao reimportar o CSV no mês | Assessor pode reexportar a base atualizada no meio/fim do mês | Média | Alto | Modo padrão `Substituir lançamentos anteriores de Fundos` com contador de registros existentes + opção explícita `Acrescentar` (`AC-025`) | Engenharia |
| XSS / CSV Formula Injection via nomes de fundos ou ISINs | Arquivos externos podem conter `<script>` ou fórmulas `=CMD` | Baixa | Alto | `escapeHtml` em 100% da renderização, `neutralizeCsvFormula` no exportador, limites de tamanho/linhas e `Object.create(null)` (`AC-024`) | Engenharia |
| Estouro de altura na página 2/3/5 do PDF A4 com 6 categorias e 21 fundos | 6 linhas na tabela consolidada + 21 linhas no detalhamento de Fundos | Média | Médio | Ajustar padding/espessura de barras para 6 categorias e permitir paginação limpa do detalhamento no PDF sem overflow horizontal (`AC-026`) | Engenharia |
| Quebra de regressão nas 5 categorias originais | Alteração de `CATEGORY_IDS` afeta consolidação e relatórios | Média | Alto | Preservar 100% imutáveis os 5 objetos originais em `DEFAULT_CATEGORY_RULES` e rodar `onp-spec verify acompanhamento-producao` | Engenharia |

## 7. Plano de implementação

Sequência vinculada a [tasks.md](tasks.md):
- **Onda 1 (paralelizável):** `T-010` (categoria `Fundos` + catálogo BTG) e `T-011` (parser RFC 4180 + importador puro `src/core/funds-csv-importer.js`).
- **Onda 2 (depende de T-010 e T-011):** `T-012` (batch import no `store.js`, schema compatível em `storage.js`, preservação em `exporter.js`).
- **Onda 3 (depende de T-010..T-012):** `T-013` (card de importação de Fundos, input `% do Assessor`, preview e ações em `operations-view.js`, `app.js`, `styles/main.css`) e `T-014` (adequação para 6 categorias em `dashboard-view.js`, `charts.js`, `report-view.js`, `styles/print.css`).
- **Onda 4 (validação integral):** `T-015` (testes `@spec:AC-019`..`@spec:AC-026`, regressão de `acompanhamento-producao`, `onp-spec verify`, `audit --ci` e teste visual no navegador com o CSV real).

## 8. Segurança e privacidade

- **Modelo de confiança:** O CSV enviado pelo usuário é tratado como **entrada não confiável**. Todo processamento ocorre 100% localmente no navegador (nenhum dado patrimonial ou de clientes sai da máquina do assessor).
- **Prevenção de abuso (DoS client-side):** Rejeição imediata de arquivos `> 5 MB` ou com mais de `10.000` linhas.
- **Integridade de objetos:** Uso de `Object.create(null)` no mapeamento de cabeçalhos CSV e reaproveitamento de `assertNoPrototypePollution` + allowlist de chaves em `storage.js`.
- **XSS e Formula Injection:** Sanitização obrigatória com `escapeHtml` em todos os campos oriundos do CSV (`Fundo`, `Categoria`, `ISIN`, `Liquidez Max`) e neutralização com `neutralizeCsvFormula` ao reexportar CSV.
- **Autenticação/Pagamentos:** Não aplicável — aplicação local estática sem backend nem transações financeiras.

## 9. Estratégia de testes

- **`test/importacao-fundos.spec.test.js`:** Provas executáveis com `@spec:AC-019` até `@spec:AC-026`, incluindo:
  - Caso unitário exato `ABS HIDRA FIC FM PCO` (`Bruto = 6.480315`, `BTG = 0.4309409475`, `Repasse = 6.0493740525`, `Pace = 1.2098748105`, `Líquido = 4.839499242`, `Assessor 50% = 2.419749621`).
  - Caso completo com o CSV real do Power BI (34 fundos + linha de total `11071516.78` + linha vazia + rodapé `"Filtros aplicados:..."`), comprovando 21 elegíveis (`Bruto ≈ 940.7696`, `Líquido ≈ 702.5668`), 13 ignorados sem ROA e 1 total ignorado.
  - Testes de segurança: arquivo acima do limite, excesso de linhas, `NaN`/`Infinity`/negativos, payload XSS `<img src=x onerror=alert(1)>`, fórmula `=CMD|...`, tentativa de `__proto__`.
- **Regressão:** Execução integral de `test/acompanhamento-producao.spec.test.js` e `tests/*.test.js` via `npm test`, seguida de `onp-spec verify importacao-fundos`, `onp-spec verify acompanhamento-producao` e `onp-spec audit --ci`.
- **Verificação visual E2E:** Subir servidor local e testar no navegador com o CSV real do Power BI (upload, ajuste de `% do Assessor`, preview, lançamento em lote, Dashboard, Gráficos e Relatório Final).

## 10. Operação e observabilidade

- Aplicação 100% client-side; observabilidade consiste em feedback visual explícito no card de importação (contadores de fundos lidos, elegíveis, sem ROA ignorados, linha de total descartada) e banners acessíveis (`role="alert"`) em caso de erro de validação ou sucesso na importação. Nenhum log contém segredos (`P-002`).

## 11. Reversão e recuperação

- **Gatilho de reversão:** Qualquer divergência matemática `> 1e-9` ou quebra nos testes de `acompanhamento-producao`.
- **Reversão:** Como `src/core/funds-csv-importer.js` é isolado e o modo de importação usa operação atômica validada antes de gravar no store, um CSV inválido nunca corrompe o estado existente; em caso de rollback de código via Git, o `storage.js` mantém `schemaVersion: 1` compatível com as 5 categorias originais.

## 12. Métricas de sucesso

- `100%` dos testes (`AC-001`..`AC-026`) em PASS com `onp-spec audit --ci` exit `0`.
- Divergência `< 1e-9` no caso unitário e na consolidação dos 21 fundos da base real.
- Latência de parsing + preview para o CSV real `< 50 ms` (medido em Node.js).

## 13. Glossário e domínios

- **ROA ADM:** *Return on Assets* anual de taxa de administração do fundo informado em fração decimal pelo Power BI (ex.: `0.0018` = `0,18% a.a.`).
- **Fee Mensal Efetivo:** `ROA ADM / 12` (ex.: `0.0018 / 12 = 0.00015` = `0,0150%` ao mês).
- **Fundo sem ROA:** Fundo cujo campo `ROA ADM` está vazio, `"-"` ou `<= 0`; não gera lançamento nem comissão.
- **Domínios vinculados:** `importacao-fundos` (este documento) e `acompanhamento-producao` (domínio base preservado em `.spec/features/acompanhamento-producao/`).

## 14. Alternativas e decisões

Resumo dos trade-offs e escolha de parser RFC 4180 puro + 6ª categoria `Fundos` documentados integralmente em [ADR-002 (adr.md)](adr.md). Nenhuma decisão pendente.

## 15. Dependências e compatibilidade

- Navegadores modernos (Chrome/Edge/Firefox/Safari) com ES Modules e `File.prototype.text()`.
- Fallback: campo secundário "Colar CSV" permite importação mesmo sem seletor de arquivo.
- Node.js ≥ 18 para execução da suíte de testes e `onp-spec`.

## 16. Performance e capacidade

- **Orçamento:** Parsing + validação + cálculo de `1.000` fundos em `< 30 ms` (p95) e limite rígido de segurança de `5 MB` / `10.000` linhas para evitar travamento da thread principal do navegador.
- **Complexidade:** Tempo $O(N)$ linear no número de caracteres do CSV e memória $O(R)$ linear no número de linhas válidas.

## 17. Migração e implantação

- **Compatibilidade retroativa:** `schemaVersion` permanece `1`. Estados já salvos no `localStorage` com apenas 5 categorias em `customRules` recebem automaticamente a regra padrão da 6ª categoria `fundos` via `getDefaultCategoryRules()` durante `loadStateFromStorage` / `sanitizeState`, sem perder nenhuma operação existente.

## 18. Perguntas e suposições

Todas as suposições (`ASM-006`–`ASM-008`) e a autorização de domínio (`Q-007`) estão registradas e fechadas em [spec.md](spec.md) e [prd.md](prd.md). Revisão e decisão de impacto registradas via `onp-spec impacto importacao-fundos`.

## 19. Marcos e acompanhamento

- **Marco 1:** Governança e revisão de impacto aprovadas (`prd.md`, `adr.md`, `design.md`, `research.md`, `spec.md`, `tasks.md`, `impacto`).
- **Marco 2:** Núcleo puro (`categories.js`, `tax-catalog.js`, `funds-csv-importer.js`, `store.js`, `storage.js`) implementado e testado.
- **Marco 3:** Interface Ritmo Wealth Pro, gráficos, relatório A4 e verificação visual no navegador concluídos com `onp-spec audit --ci` exit `0`.

## 20. Revisão e rastreabilidade

- **Rastreabilidade completa:** [PRD](prd.md) → [ADR](adr.md) → [Pesquisa](research.md) → [TDD](design.md) → [Spec (`US-008`–`US-010`, `AC-019`–`AC-026`)](spec.md) → [Tarefas (`T-010`–`T-015`)](tasks.md) → `test/importacao-fundos.spec.test.js`.

Estrutura baseada no [Technical Design Doc Creator, Tech Leads Club](https://github.com/tech-leads-club/agent-skills/blob/main/packages/skills-catalog/skills/%28creation%29/create-technical-design-doc/SKILL.md); texto e requisitos de rastreabilidade adaptados para este projeto.
