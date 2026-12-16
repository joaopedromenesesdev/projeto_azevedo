<!-- onp-spec:documentation-contract=v1 -->

# Tasks: Acompanhamento de Produção e Tributação

> feature: acompanhamento-producao

## T-001 — Catálogo tributário oficial BTG [concluida]

- Refs: US-003, AC-008, AC-009
- Arquivos: src/core/tax-catalog.js, tests/tax-catalog.test.js
- Notas: Estruturar as 4 entidades BTG, os 17 produtos exatos do `Tributação por Produto.pdf` (Mercado, Produto, Filial RJ/SP, PIS, COFINS, ISS, Total), as 2 notas de rodapé oficiais, funções de busca/filtro e helper de simulação de ISS RJ (2%) vs SP (5%) para corretagem. Módulo puro sem DOM; executável em paralelo na Onda 1.

## T-002 — Motor de cálculo puro das 5 categorias e consolidação [concluida]

- Refs: US-001, US-002, AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007
- Arquivos: src/core/categories.js, src/core/calculator.js, tests/calculator.test.js
- Notas: Definir os presets exatos das 5 categorias (`Renda Fixa Terceiros`, `Renda Fixa BTG`, `Renda Variável`, `Op. Estruturadas`, `COE`), validação de entradas, `calculateOperation`, `calculateCategorySummary` e `calculateConsolidatedResult` provando os casos exatos da planilha (`4576,80`, `104,552`, `4681,352`). Módulo puro sem DOM; executável em paralelo na Onda 1.

## T-003 — Gerenciador de estado, CRUD, filtros, parâmetros editáveis e dados de exemplo [concluida]

- Refs: US-004, AC-010, AC-011, AC-012, AC-017
- Arquivos: src/core/store.js, src/core/sample-data.js, tests/store.test.js
- Notas: Depende de T-002. Implementar store reativo em memória (sem DOM) com `add`, `update`, `duplicate`, `remove`, `clear`, `loadSample` (cenário oficial da planilha), filtros combinados por categoria, período e busca sem acento/case-insensitive por cliente e produto, edição de parâmetros de repasse/imposto Pace/split com `resetRules()`, metadados opcionais (`assessor`, `periodo`, `data`) e suporte a >100 linhas por categoria.

## T-004 — Persistência local versionada e exportação/importação JSON e CSV [concluida]

- Refs: US-005, AC-013, AC-014
- Arquivos: src/core/storage.js, src/core/exporter.js, tests/storage-exporter.test.js
- Notas: Depende de T-002 e T-003. Implementar persistência com `StorageAdapter` injetável (`localStorage` no browser, memória nos testes), versionamento de schema (`schemaVersion: 1`), recuperação segura de dados corrompidos, exportação/importação JSON validada e exportação CSV pt-BR (`;` + UTF-8 BOM).

## T-005 — Agregação analítica para gráficos e modelo do relatório executivo [concluida]

- Refs: US-006, US-007, AC-015, AC-016, AC-018
- Arquivos: src/core/analytics.js, src/core/report-model.js, tests/analytics-report.test.js
- Notas: Depende de T-001 e T-002. Gerar séries estruturadas para gráficos (participação por categoria, decomposição/cascata da Receita Bruta até Assessor e ranking por cliente/produto) sem divisão por zero, além do modelo completo do relatório executivo incluindo notas obrigatórias da planilha e do PDF.

## T-006 — Formatadores pt-BR e parsing seguro de valores [concluida]

- Refs: US-001, US-002, AC-001, AC-007
- Arquivos: src/ui/formatters.js, tests/formatters.test.js
- Notas: Utilitários puros (sem DOM) para formatação monetária `BRL`, percentuais (`4,65%`), datas e parsing de inputs numéricos digitados em padrão brasileiro (`1.000.000,00`, `0,5%`). Executável em paralelo na Onda 1.

## T-007 — Design system CSS Pace Capital/Ritmo e folha de impressão [concluida]

- Refs: US-002, US-007, AC-016
- Arquivos: styles/tokens.css, styles/main.css, styles/print.css
- Notas: Implementar tema claro executivo Pace Capital/Ritmo aprovado em Q-006 (`#f1f5f9`, cards `#ffffff` com borda `#e2e8f0`, navbar/botões gradiente `#071226 -> #0a1b37 -> #16386b`, texto `#0a1b37`/`#64748b`, acento `#1d4ed8`, detalhes dourado `#9a7b2c`/`#c9a84c`, status `#059669`/`#dc2626`, fontes `Outfit` + `Inter` com fallback offline) e folha dedicada `@media print` com fundo branco otimizada para PDF sem cortes. Executável em paralelo na Onda 1.

## T-008 — Componentes visuais de gráficos SVG nativos, catálogo tributário e relatório [concluida]

- Refs: US-003, US-006, US-007, AC-008, AC-009, AC-015, AC-016, AC-018
- Arquivos: src/ui/charts.js, src/ui/tax-catalog-view.js, src/ui/report-view.js
- Notas: Depende de T-001, T-005, T-006 e T-007. Renderizar gráficos 100% nativos em SVG puro (Q-004: barras horizontais, donut e decomposição/cascata da receita), tabela pesquisável dos 17 produtos BTG com simulador RJ/SP e visão completa do relatório final pronta para `window.print()`.

## T-009 — Shell da aplicação web, formulários de lançamento, parâmetros e integração final [concluida]

- Refs: US-001, US-002, US-004, US-005, AC-001, AC-007, AC-010, AC-011, AC-012, AC-013, AC-014, AC-017, AC-018
- Arquivos: index.html, src/app.js, src/ui/dashboard-view.js, src/ui/operations-view.js
- Notas: Depende de T-003, T-004, T-006, T-007 e T-008. Integrar navegação limpa em 5 abas (`Resultado Consolidado`, `Lançamentos` com seletor único das 5 categorias da planilha + produto PDF + toggle ISS RJ/SP + filtro de categoria única/todas, `Tributação BTG`, `Parâmetros` editáveis com "Restaurar padrão da planilha", `Relatório Final`), campos opcionais de Data/Assessor/Período, tabelas compactas sem corte horizontal, inputs em tempo real, validação acessível, `localStorage`, JSON/CSV, carregar exemplo da planilha e impressão do relatório em `A4 portrait`.

## Documentos relacionados

[PRD](prd.md) · [ADR](adr.md) · [TDD](design.md) · [Spec](spec.md) · [Pesquisa](research.md)
