<!-- onp-spec:documentation-contract=v1 -->

# TDD: Acompanhamento de Produção e Tributação

> feature: acompanhamento-producao
> status: revisado

[PRD](prd.md) · [ADR](adr.md) · [Spec](spec.md) · [Tarefas](tasks.md) · [Pesquisa](research.md)

## 1. Identificação e responsáveis

- **Autor:** Antigravity (fluxo `onp-spec-driven`)
- **Responsável técnico:** João Pedro (dono do produto / revisor)
- **Data:** 2026-12-16
- **Versão:** 1.0 (revisado com decisões literais do cliente)
- **Estado da revisão:** Aprovado pelo cliente em 2026-12-16 (`Q-001`–`Q-006` respondidas; `ASM-001`–`ASM-005` confirmadas).

## 2. Contexto e sistema atual

Hoje não existe código-fonte da aplicação no repositório (apenas setup Git, `package.json` com `"type": "module"` e motor `onp-spec`). O fluxo atual do usuário consiste em:
1. Lançar operações manualmente nas 5 abas de `Acompanhamento de Produção -  João.xlsx` (`Renda Fixa Terceiros`, `Renda Fixa BTG`, `Renda Variável`, `Op. Estruturadas`, `COE`), limitadas a 96 linhas (`5..100`) e consolidadas na aba `Resultado`.
2. Consultar separadamente `Tributação por Produto.pdf` (17 linhas de produtos em 4 entidades BTG, com PIS, COFINS, ISS, Total, filial RJ/SP e 2 notas de rodapé).

Não existem outros domínios ou módulos de código no projeto; os arquivos originais `.xlsx` e `.pdf` são tratados estritamente como referência somente leitura.

## 3. Problema e motivação

Conforme o [PRD](prd.md), o processo baseado em planilha estática + PDF separado gera risco de quebra de fórmulas, limita a capacidade de lançamentos, não fornece gráficos nem análise da decomposição tributária/repasses e não oferece um relatório executivo limpo para fechamento e impressão/PDF. Migrar a base de cálculos para uma aplicação web em HTML, CSS e JS puro (ES Modules) preserva simplicidade operacional (zero backend, zero build) enquanto adiciona validação, interatividade em tempo real, gráficos, persistência local e provas automatizadas de 100% das fórmulas.

## 4. Escopo e não objetivos

### Entregas (vinculadas à [spec.md](spec.md))
- **Núcleo puro (`src/core/`):** Motor de cálculo exato das 5 categorias (`AC-001`–`AC-006`), consolidação (`AC-007`), catálogo tributário completo do PDF com aplicação opcional por produto e toggle ISS RJ/SP (`AC-008`–`AC-009`), store CRUD + filtros (incluindo período) + cenário de exemplo (`AC-010`–`AC-012`), parametrização editável de repasses/imposto Pace/split com "Restaurar padrão da planilha" (`AC-017`), persistência `localStorage` + JSON/CSV (`AC-013`–`AC-014`), agregação para gráficos SVG e modelo de relatório (`AC-015`–`AC-016`).
- **Interface web (`index.html`, `styles/`, `src/ui/`, `src/app.js`):** Navegação limpa em **5 abas** (`Resultado Consolidado`, `Lançamentos`, `Tributação BTG`, `Parâmetros`, `Relatório Final`) alinhadas em **1 linha** no desktop com os botões `Limpar` e `Imprimir / PDF` à direita na navbar; seletor único `<select>` das 5 categorias dentro de `Lançamentos` (atualizando dinamicamente regras, `Fee`/`Corretagem`, produtos PDF compatíveis, toggle ISS RJ/SP e escopo da tabela); `Relatório Final` Pace Capital com sistema completo de **Preview e Download PDF folha a folha A4** (`#area-relatorio` off-screen em `top: -9999px` com páginas `.pagina` 210mm×297mm, `#modal-preview` clonando o template via `cloneNode(true)` nos modos **ON Completo** e **OFF Páginas 1–4** `[data-ocultar-modo-off="true"]`, re-hidratação de gráficos `<canvas>` em `Chart.js` sem animações + legenda HTML customizada `.pdf-chart-legend-col` omitindo valores zero, observações editáveis por página persistidas em `sessionStorage`, suporte a `?preview=true&modo=off`, auto-save antes do download, modo CSS `body.pdf-exporting` em `794px × 1123px`, substituição temporária de `<textarea>` por `<div>` e captura página por página com `html2canvas` + `jsPDF`), além do botão `Exportar Excel (CSV)`; aba `Parâmetros` limpa focada exclusivamente nas regras editáveis de repasse, impostos e split com `Restaurar padrão da planilha`; seletor em lista de `Período` (Mês + Ano) acompanhado do botão `Registrar Mês` (alimentando o histórico anual `monthlyHistory` somente mediante clique explícito), gráficos SVG nativos no dashboard (incluindo gráfico em linha anual mês a mês dos ganhos do assessor) e fallback `@media print` (`A4 portrait`).
- **Identidade visual aprovada (`Q-006` — Design System Pace Capital / Ritmo Wealth Pro):** Tema claro executivo com fundo `--bg: #f1f5f9` + `radial-gradient` fixo (`hsla(214, 55%, 97%, 1)` / `hsla(215, 45%, 92%, 1)`), `--card-bg: #ffffff` com bordas `#e2e8f0`/`#e1e8f0`, `.navbar` sticky em `--nav-gradient` (`90deg, #071226 -> #0a1b37 -> #16386b`) com 3 áreas (`1fr auto 1fr`), `.logo-brand` com hover metálico dourado (`#D4AF37`, `#c9a84c`, `#f0d78c`, `#b5945b`), links das 5 abas em formato pill (`100px`), `.container_global` (`min(1820px, 96vw)`), `.metrics-grid` + `.metric-icon` (`56×56px`, `16px` radius com ícones SVG inline estilo Lucide), `.card-premium` (`12px` radius, `--shadow-sm`/`--shadow-md`/`--shadow-lg`), semânticas `#10B981`/`#059669`, `#F59E0B`, `#EF4444`/`#dc2626`, tipografia `Outfit` (títulos `700`) + `Inter` (UI/números `700`–`800` com `tabular-nums`, fallback system-ui offline) + `Plus Jakarta Sans`, curva de movimento `cubic-bezier(0.16, 1, 0.3, 1)` com suporte a `prefers-reduced-motion`, paleta oficial de gráficos SVG (`#2563EB`, `#10B981`, `#F59E0B`, `#8B5CF6`, etc.) e impressão PDF em `A4 portrait` fundo branco (`#ffffff`).

### Não objetivos
- Backend, autenticação, banco de dados remoto ou sincronização em nuvem.
- Upload/parsing de `.xlsx` ou `.pdf` no navegador na v1.
- Apuração fiscal/contábil oficial (todos os cálculos Pace são projeções aproximadas de impostos).

## 5. Solução e arquitetura

### Visão geral em camadas

```mermaid
flowchart LR
  subgraph UI["Camada de Interface (Browser)"]
    HTML["index.html + CSS (main/print)"]
    APP["src/app.js (Orquestrador)"]
    DASH["dashboard-view.js"]
    OPS["operations-view.js"]
    TAXUI["tax-catalog-view.js"]
    CHARTS["charts.js (SVG)"]
    REPUI["report-view.js"]
  end

  subgraph CORE["Núcleo Puro ES Modules (Browser + Node --test)"]
    CAT["categories.js"]
    TAX["tax-catalog.js"]
    CALC["calculator.js"]
    STORE["store.js + sample-data.js"]
    STOR["storage.js + exporter.js"]
    ANA["analytics.js + report-model.js"]
  end

  APP --> DASH & OPS & TAXUI & CHARTS & REPUI
  APP --> STORE & STOR & ANA
  STORE --> CALC & CAT & TAX
  CALC --> CAT
  ANA --> CALC & CAT & TAX
```

### Componentes e responsabilidades

| Módulo | Responsabilidade | Acoplamento ao DOM |
|---|---|---|
| `src/core/categories.js` | Definição imutável das 5 categorias oficiais da planilha (`rf_terceiros`, `rf_btg`, `renda_variavel`, `op_estruturadas`, `coe`), rótulo da coluna de taxa (`Fee` vs `Corretagem`) e parâmetros padrão (`btgTaxRate`, `btgRepasseRate`, `paceTaxRate`, `advisorSplitRate`). | Nenhum |
| `src/core/tax-catalog.js` | Catálogo estruturado dos 17 produtos do `Tributação por Produto.pdf` (4 entidades BTG, mercado, produto, filial RJ/SP, PIS, COFINS, ISS, Total), 2 notas oficiais, busca/filtro e cálculo de cenário ISS RJ (2%) vs SP (5%) para corretagem. | Nenhum |
| `src/core/calculator.js` | Funções puras `calculateOperation(op, ruleOverride?)`, `calculateCategorySummary(ops, categoryId)` e `calculateConsolidatedResult(ops)`. Validação rigorosa de entradas numéricas. | Nenhum |
| `src/core/sample-data.js` | Cenário oficial de exemplo idêntico à planilha (`RF Terceiros: 1.000.000 × 2%` e `RV: 100.000 × 0,5%`, totalizando `R$ 4.681,352`). | Nenhum |
| `src/core/store.js` | Estado imutável/reativo das operações + metadados do relatório (assessor, período) + parâmetros opcionais: `add`, `update`, `duplicate`, `remove`, `clear`, `loadSample`, `filter`, `subscribe`. | Nenhum |
| `src/core/storage.js` | Persistência versionada (`schemaVersion: 1`) via interface `StorageAdapter` injetável (no browser usa `window.localStorage`, nos testes usa adapter em memória). | Apenas via injeção |
| `src/core/exporter.js` | Serialização/desserialização segura de backup JSON (com validação de schema) e geração de CSV (separador `;`, UTF-8 com BOM para abertura direta no Excel pt-BR). | Nenhum |
| `src/core/analytics.js` | Preparação das séries de dados para gráficos: (1) Resultado do Assessor por categoria, (2) Cascata/composição da Receita Bruta (Impostos BTG, Retenção BTG, Impostos Pace, Margem Líquida Pace, Comissão Assessor), (3) Ranking por cliente/produto. | Nenhum |
| `src/core/report-model.js` | Construtor do payload estruturado do relatório executivo (metadados, KPIs, tabela consolidada por categoria, detalhamento por categoria, resumo de alíquotas aplicadas e notas obrigatórias). | Nenhum |
| `src/ui/formatters.js` | Formatação `pt-BR` (`R$ 1.234,56`, percentuais `4,65%`, datas) e parsing seguro de inputs formatados. | Nenhum |
| `src/ui/charts.js` | Renderização de gráficos SVG responsivos (barras horizontais por categoria, donut de participação, barra empilhada/cascata da decomposição de receita) com legenda e tooltips acessíveis. | Browser DOM/SVG |
| `src/ui/dashboard-view.js`, `operations-view.js`, `tax-catalog-view.js`, `report-view.js` | Views modulares orientadas a estado; renderização segura sem `innerHTML` com dados de usuário não escapados (prevenção XSS). | Browser DOM |
| `src/app.js` | Bootstrap da aplicação, ligação entre store, `localStorage`, eventos de UI, navegação por abas e disparo de `window.print()`. | Browser DOM |

### Contratos de dados principais

#### 1. Preset de categoria (`CategoryRule`)
```js
{
  id: 'rf_terceiros' | 'rf_btg' | 'renda_variavel' | 'op_estruturadas' | 'coe',
  name: 'Renda Fixa Terceiros',
  rateLabel: 'Fee' | 'Corretagem',
  btgTaxRate: 0.0465,       // 4,65% | 6,65% | 9,65%
  btgRepasseRate: 0.50,     // 50% | 100% | 70%
  paceTaxRate: 0.20,        // 20% (aprox.)
  advisorSplitRate: 0.60    // 60% | 40%
}
```

#### 2. Operação (`OperationInput` → `OperationResult`)
```js
// Input
{
  id: string,
  categoryId: 'rf_terceiros' | 'rf_btg' | 'renda_variavel' | 'op_estruturadas' | 'coe',
  cliente: string,          // opcional, default ''
  produto: string,          // opcional, default ''
  taxCatalogId?: string,    // opcional: vínculo com item do PDF
  valor: number,            // >= 0, finito
  taxa: number,             // fração decimal (ex.: 0.02 para 2%), intervalo [0, 1]
  btgTaxRateOverride?: number, // opcional (se permitido por Q-001/Q-003)
  data?: string             // opcional ISO YYYY-MM-DD (sujeito a Q-005)
}

// Output (precisão IEEE-754 completa)
{
  receitaBruta: number,     // valor * taxa
  impostosBtg: number,      // receitaBruta * btgTaxRate
  receitaAposBtg: number,   // receitaBruta - impostosBtg
  repassePaceBruto: number, // receitaAposBtg * btgRepasseRate
  retencaoBtg: number,      // receitaAposBtg - repassePaceBruto
  impostosPace: number,     // repassePaceBruto * paceTaxRate
  liquido: number,          // repassePaceBruto - impostosPace
  assessor: number,         // liquido * advisorSplitRate
  margemPace: number,       // liquido - assessor
  appliedRates: { btgTaxRate, btgRepasseRate, paceTaxRate, advisorSplitRate }
}
```

#### 3. Item do catálogo tributário (`TaxCatalogItem`)
```js
{
  id: string,
  entidade: 'Banco BTG Pactual S.A.' | 'BTG Pactual C T V M S.A.' | 'BTGP Corretora de Seguros' | 'BTGP Vida e Prev SA',
  mercado: 'Câmbio' | 'Renda Fixa' | 'Renda Variável' | 'Fundos' | 'Seguro de Vida',
  produto: string,
  filial: 'RJ' | 'SP',
  pis: number,              // ex.: 0.0065
  cofins: number,           // ex.: 0.04 (ou 0.03 em Seguro de Vida)
  iss: number,              // ex.: 0 | 0.02 | 0.05
  total: number,            // pis + cofins + iss
  issVariavelCorretagem: boolean, // true para itens de corretagem (nota *)
  mappedCategoryId: string | null // categoria sugerida na planilha ou null
}
```

### Tratamento de falhas e bordas

- **Entradas inválidas (`valor < 0`, `taxa < 0`, `taxa > 1`, `NaN`, `Infinity`):** `calculateOperation` retorna erro estruturado / lança `ValidationError` tipado; a UI destaca o campo com mensagem clara em português e não corrompe os totais.
- **JSON corrompido ou schema incompatível (no `localStorage` ou importação):** `storage.js` e `exporter.js` capturam erro de parse, preservam os dados atuais em memória e exibem alerta claro ao usuário.
- **Estado vazio (0 operações):** Todos os KPIs retornam `0`, percentuais de participação retornam `0` (nunca `NaN`/`Infinity`) e os gráficos exibem estado vazio amigável.

## 6. Riscos e mitigação

| Risco | Evidência / hipótese | Probabilidade | Impacto | Mitigação | Responsável |
|---|---|---|---|---|---|
| Divergência de centavos por arredondamento intermediário | Na planilha `RV = 104,552` e `Total = 4681,352` (sem `ROUND` por linha) | Média | Alto | Somar em precisão completa no motor e arredondar apenas na exibição; testar os valores exatos da planilha (`AC-001`, `AC-003`, `AC-007`) | Engenharia |
| Alíquota errada para produtos especiais (ex.: ISS 5% em SP ou Colocação RF 9,65%) | Divergência observada entre Excel e PDF em [research.md](research.md) | Média | Alto | Confirmar regra em `Q-001`; exibir sempre a alíquota aplicada por linha e o aviso `* Projeção aproximada de impostos` | Dono do produto + Engenharia |
| Perda de dados ao limpar cache do navegador | `localStorage` é volátil em aba anônima ou limpeza de dados do browser | Média | Médio | Oferecer botão explícito "Exportar Backup (JSON)" e "Exportar CSV" + indicador de último salvamento | Engenharia |
| Abertura via `file://` bloqueando ES Modules por CORS | Política de segurança padrão do Chrome/Edge para `<script type="module">` | Alta | Médio | Documentar execução local em 1 comando (ex.: servidor estático local) e validar abertura limpa via HTTP local | Engenharia |
| Quebra visual na impressão do relatório PDF | Tabelas longas ou gráficos podem cortar entre páginas | Média | Médio | Folha dedicada `styles/print.css` com `@page`, `break-inside: avoid` em cards/gráficos e paleta clara de alto contraste | Engenharia |

## 7. Plano de implementação

Sequência ligada diretamente a [tasks.md](tasks.md):
- **Onda 1 (Paralela — arquivos 100% disjuntos):**
  - `T-001` Catálogo tributário BTG (`src/core/tax-catalog.js`)
  - `T-002` Motor de cálculo e categorias (`src/core/categories.js`, `src/core/calculator.js`)
  - `T-006` Formatadores `pt-BR` (`src/ui/formatters.js`)
  - `T-007` Design system CSS e `@media print` (`styles/*.css`)
- **Onda 2 (Paralela — depende dos contratos de `T-001` e `T-002`, arquivos disjuntos):**
  - `T-003` Store CRUD, filtros e cenário de exemplo (`src/core/store.js`, `src/core/sample-data.js`)
  - `T-004` Persistência `localStorage` + exportação/importação JSON/CSV (`src/core/storage.js`, `src/core/exporter.js`)
  - `T-005` Analytics para gráficos e modelo de relatório (`src/core/analytics.js`, `src/core/report-model.js`)
- **Onda 3 (Integração UI):**
  - `T-008` Componentes de gráficos, catálogo tributário e relatório (`src/ui/charts.js`, `src/ui/report-view.js`, `src/ui/tax-catalog-view.js`)
  - `T-009` Shell HTML + dashboard + tabelas de lançamento + `src/app.js` (`index.html`, `src/app.js`, `src/ui/operations-view.js`, `src/ui/dashboard-view.js`)

## 8. Segurança e privacidade

- **Autenticação e permissões:** Não aplicável na v1 (aplicação local monousuário, sem servidor nem contas).
- **Dados pessoais e financeiros:** Os nomes de clientes e valores de produção ficam exclusivamente no navegador do usuário (`localStorage`) e em arquivos exportados sob controle direto dele. Nenhum dado é enviado a servidores externos ou serviços de telemetria.
- **Prevenção de XSS:** Toda renderização de campos textuais inseridos pelo usuário (`Cliente`, `Produto`, `Assessor`, `Período`) utiliza `textContent` ou função de escape HTML explícita; nunca injetar input do usuário diretamente em `innerHTML`.
- **Segredos (`P-002`):** Nenhum segredo, chave de API ou credencial existe na aplicação.

## 9. Estratégia de testes

- **Runner:** `node --test` (configurado em `package.json` e `onpspec.config.json`).
- **Rastreabilidade obrigatória (`P-001`):** Cada critério `AC-001` a `AC-017` terá teste automatizado anotado com `@spec:AC-xxx` no título, gerado via `onp-spec scaffold acompanhamento-producao` e validado via `onp-spec verify acompanhamento-producao` e `onp-spec audit --ci`.
- **Cobertura de domínio:**
  - Casos numéricos exatos da planilha (`AC-001`, `AC-003`, `AC-007`) e sintéticos verificados algebricamente (`AC-002`, `AC-004`, `AC-005`).
  - Casos de borda e validação negativa (`AC-006`: valor negativo, taxa > 100%, NaN, zero).
  - Integridade do catálogo PDF (`AC-008`, `AC-009`: 17 itens, soma `PIS + COFINS + ISS === Total`, 4 entidades, 2 notas, simulação ISS 2% vs 5%).
  - CRUD, filtros, exemplo, persistência, JSON/CSV (`AC-010`–`AC-014`).
  - Séries de gráficos sem `NaN` e estrutura completa do relatório executivo (`AC-015`–`AC-016`).
- **Verificação visual pós-implementação:** Inspeção no navegador (desktop e mobile) e visualização da prévia de impressão PDF.

## 10. Operação e observabilidade

- **Aplicação client-side estática:** Não há servidor de produção ou monitoramento remoto.
- **Diagnóstico local:** Erros de validação ou importação exibem feedback estruturado na UI (toast/banner acessível com `role="alert"`) e registram contexto técnico sem dados sensíveis no `console.warn`/`console.error`.

## 11. Reversão e recuperação

- **Reversão de código:** Via `git revert` / checkout do commit anterior por tarefa (`T-xxx`).
- **Recuperação de dados do usuário:** O usuário pode exportar backup JSON a qualquer momento (`AC-014`). Caso uma atualização futura altere o formato do `localStorage`, o campo `schemaVersion` permite migração segura ou fallback sem destruir o payload bruto (mantendo cópia sob chave de backup antes de migrar).

## 12. Métricas de sucesso

- **Técnicas:** 100% dos critérios `AC-001`–`AC-016` em PASS no `onp-spec verify`; `onp-spec audit --ci` com exit code `0`; tempo de recálculo completo de 500 operações `< 20 ms` em Node/browser desktop.
- **Produto:** Fechamento de um mês real do assessor com divergência `R$ 0,00` face à planilha e relatório final impresso em PDF sem cortes de layout.

## 13. Glossário e domínios

- **Fee:** Percentual de remuneração incidente sobre o valor financeiro da operação (Renda Fixa, Op. Estruturadas e COE).
- **Corretagem:** Percentual de remuneração incidente sobre o volume operado na aba `Renda Variável`.
- **Receita Bruta:** `Valor × Fee` (ou `Valor × Corretagem`).
- **Impostos BTG:** Tributos retidos/incidentes na ponta BTG (PIS + COFINS + ISS conforme entidade/produto/filial).
- **Repasse BTG→Pace:** Fração da receita após impostos BTG repassada ao escritório Pace Capital (`50%`, `70%` ou `100%` conforme categoria).
- **Impostos Pace (aprox.):** Estimativa de `20%` sobre a base repassada à Pace.
- **Líquido:** Valor líquido remanescente no escritório Pace após impostos BTG, repasse e impostos Pace.
- **Assessor:** Parcela de comissão do assessor (`60%` ou `40%` sobre o `Líquido`).
- **Domínio:** `acompanhamento-producao` (único domínio do projeto).

## 14. Alternativas e decisões

Todas as decisões de produto e arquitetura foram confirmadas pelo cliente em **2026-12-16** e detalhadas em [adr.md](adr.md): `Q-001` (padrão da aba + seleção opcional de produto PDF / toggle ISS RJ↔SP), `Q-002` (5 categorias oficiais + 17 produtos na aba tributária), `Q-003` (parâmetros editáveis com restaurar padrão), `Q-004` (SVG puro offline), `Q-005` (campos opcionais de data/assessor/período) e `Q-006` (tema claro executivo Pace Capital/Ritmo). Nenhuma decisão pendente.

## 15. Dependências e compatibilidade

- **Runtime navegador:** Qualquer navegador evergreen (Chrome ≥ 100, Edge ≥ 100, Firefox ≥ 100, Safari ≥ 15.4) com ES Modules, `Intl.NumberFormat('pt-BR')`, SVG e `localStorage`.
- **Fallback quando `localStorage` estiver indisponível (ex.: restrição de privacidade):** A aplicação degrada graciosamente para memória volátil da sessão e avisa o usuário para usar Exportar JSON.
- **Ambiente de testes:** Node.js ≥ 18 (`node --test`), sem pacotes npm obrigatórios.

## 16. Performance e capacidade

- **Cenário-alvo:** Até `1.000` operações cadastradas simultaneamente em um fechamento mensal (mais de 10× a capacidade da planilha original de 96 linhas/aba), em notebook/desktop comum.
- **Orçamento:**
  - Recálculo completo do consolidado + séries de gráficos para `1.000` operações: `p95 < 15 ms` (medido em microbenchmark Node/browser; a confirmar após implementação).
  - Atualização da UI após edição de célula/formulário: `p95 < 50 ms` (debounce/renderização direcionada).
  - Tamanho total dos assets estáticos (HTML + CSS + JS): `< 150 KB` sem minificação (zero dependências externas com SVG nativo).
  - Uso de `localStorage`: ~`250 KB` para `1.000` operações JSON (muito abaixo do limite padrão de `5 MB`).

## 17. Migração e implantação

- **Migração de dados:** Não aplicável — não existe base web anterior. O usuário pode iniciar com o botão "Carregar Exemplo da Planilha" (`AC-012`) ou lançar novas operações do zero.
- **Implantação:** Arquivos estáticos na raiz do projeto (`index.html`, `styles/`, `src/`). Pode ser servido localmente via qualquer servidor HTTP estático ou publicado em Cloudflare Pages / GitHub Pages / Netlify sem etapa de build.

## 18. Perguntas e suposições

Todas as suposições (`ASM-001` a `ASM-005`) estão **confirmadas** e todas as perguntas (`Q-001` a `Q-006`) estão **respondidas** em [spec.md](spec.md). Revisão de impacto semântico registrada em `governance.json`.

## 19. Marcos e acompanhamento

| Marco | Tarefas | Critério de conclusão | Acompanhamento |
|---|---|---|---|
| M1 — Especificação aprovada | Documentos `.spec/features/acompanhamento-producao/*` | `Q-001`–`Q-006` respondidas, `ASM-001`–`ASM-005` validadas, status `pronta` | Checklist nativo + `onp-spec status` |
| M2 — Núcleo puro + provas unitárias | `T-001` a `T-006` | `onp-spec verify acompanhamento-producao` 100% PASS | `node --test` + `onp-spec verify` |
| M3 — Interface, gráficos e relatório | `T-007` a `T-009` | UI funcional em navegador + impressão PDF validada + `onp-spec audit --ci` exit 0 | Checklist nativo + verificação visual |

## 20. Revisão e rastreabilidade

- **Cadeia completa:** [PRD](prd.md) → [Pesquisa](research.md) → [ADR](adr.md) → [TDD](design.md) → [Spec (`US-001`–`US-007`, `AC-001`–`AC-017`)](spec.md) → [Tarefas (`T-001`–`T-009`)](tasks.md) → Testes `tests/*.test.js` (`@spec:AC-xxx`).
- **Revisores:** Aprovado pelo cliente em 2026-12-16; status atualizado para `revisado`, pronto para scaffold e implementação.

Estrutura baseada no [Technical Design Doc Creator, Tech Leads Club](https://github.com/tech-leads-club/agent-skills/blob/main/packages/skills-catalog/skills/%28creation%29/create-technical-design-doc/SKILL.md); texto e requisitos de rastreabilidade adaptados para este projeto.
