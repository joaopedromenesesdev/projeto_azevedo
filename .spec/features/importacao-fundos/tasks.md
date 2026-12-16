<!-- onp-spec:documentation-contract=v1 -->

# Tasks: Importação Automática de Planilha de Fundos (Power BI BTG)

> feature: importacao-fundos

## T-010 — Categoria Fundos e vínculo com catálogo tributário BTG [concluida]

- Refs: US-008, AC-019, AC-020
- Arquivos: src/core/categories.js, src/core/tax-catalog.js
- Notas: Adicionar 6ª categoria `fundos` (`Impostos BTG = 6,65%`, `Repasse BTG = 100%`, `Impostos Pace = 20%`, `Split Assessor = 50%` configurável, cor `#06B6D4`) preservando intactas as 5 categorias originais; mapear `btg-fundos-adm` e `btg-fundos-rebate` para `'fundos'` em `tax-catalog.js`.

## T-011 — Parser RFC 4180 e motor de importação mensalizada de Fundos [concluida]

- Refs: US-008, US-009, AC-020, AC-022, AC-023, AC-024
- Arquivos: src/core/funds-csv-importer.js
- Notas: Módulo ES puro sem DOM com parser RFC 4180 (BOM UTF-8, vírgula, ponto decimal, aspas multilinhas), descarte obrigatório de linha de TOTAL (Fundo vazio), linhas vazias e bloco `"Filtros aplicados:..."`, exclusão de fundos sem ROA (`ROA <= 0` ou vazio), mensalização `ROA ADM / 12`, limites de tamanho/linhas e proteção contra prototype pollution e valores inválidos.

## T-012 — Importação em lote no store e compatibilidade de persistência/exportação [concluida]

- Refs: US-008, US-010, AC-021, AC-024, AC-025
- Arquivos: src/core/store.js, src/core/storage.js, src/core/exporter.js
- Notas: Depende de T-010 e T-011. Adicionar `importCategoryOperations(categoryId, ops, { mode })` atômico no store (substituir/acrescentar sem tocar nas outras categorias), permitir campos opcionais validados (`roaAdmAnual`, `isin`, `liquidez`, `qtdCotistas`) em `storage.js` preservando `schemaVersion: 1` e compatibilidade retroativa, e manter `neutralizeCsvFormula` no CSV exportado.

## T-013 — Card de importação de Fundos, input % do Assessor e pré-visualização na aba Lançamentos [concluida]

- Refs: US-008, US-010, AC-021, AC-024, AC-025
- Arquivos: src/ui/operations-view.js, src/app.js, styles/main.css
- Notas: Depende de T-011 e T-012. Adicionar card destacado "Importar Planilha de Fundos (Power BI)" em Design System Ritmo Wealth Pro com upload `.csv`, opção secundária de colar CSV, input numérico visível de `% do Assessor` (`0%`–`100%`) sincronizado em tempo real, resumo detalhado (fundos lidos, elegíveis com ROA, ignorados sem ROA, total descartado), modo Substituir/Acrescentar e botão "Lançar Automaticamente", com `escapeHtml` em todos os campos.

## T-014 — Integração de 6 categorias no Resultado Consolidado, Gráficos e Relatório Final A4 [concluida]

- Refs: US-010, AC-026
- Arquivos: src/ui/dashboard-view.js, src/ui/charts.js, src/ui/report-view.js, styles/print.css, index.html
- Notas: Depende de T-010 e T-012. Atualizar textos/badges de 5 para 6 categorias no Dashboard, Parâmetros e Relatório Final, garantir renderização limpa dos gráficos SVG e Chart.js PDF com 6 categorias e paginação A4 Retrato sem estouro de margens (incluindo tabela de detalhamento de Fundos).

## T-015 — Testes @spec:AC-019..AC-026, regressão e verificação ONP Spec + visual no navegador [concluida]

- Refs: US-008, US-009, US-010, AC-019, AC-020, AC-021, AC-022, AC-023, AC-024, AC-025, AC-026
- Arquivos: test/importacao-fundos.spec.test.js, tests/fixtures/base-fundos-powerbi.csv, test/acompanhamento-producao.spec.test.js, tests/calculator.test.js, tests/analytics-report.test.js
- Notas: Depende de T-010..T-014. Provar todos os critérios AC-019..AC-026 (caso unitário `ABS HIDRA FIC FM PCO`, CSV real completo de 34 fundos, segurança e integração), atualizar contagens de 5 para 6 categorias nos testes legados preservando intactas as provas das 5 categorias originais, rodar `npm test`, `onp-spec verify importacao-fundos`, `onp-spec verify acompanhamento-producao`, `onp-spec audit --ci` e validar visualmente no navegador.

## T-016 — Leitor nativo Excel (.xlsx) zero-dependência e suporte unificado .XLSX/.CSV na UI [concluida]

- Refs: US-009, AC-027
- Arquivos: src/core/xlsx-reader.js, src/core/funds-csv-importer.js, src/ui/operations-view.js, src/app.js, test/importacao-fundos.spec.test.js
- Notas: Implementa leitura nativa de `.xlsx` (OOXML/ZIP + `DecompressionStream('deflate-raw')`) com proteção anti-ZIP bomb e anti-XXE, detecção automática `.xlsx` vs `.csv` em `parsePowerBiFundsFile`, atualização do input para aceitar `.xlsx` e `.csv` e prova automatizada lendo diretamente `Base de Fundos Assessor (admin).xlsx`.

## Documentos relacionados

[PRD](prd.md) · [ADR](adr.md) · [TDD](design.md) · [Spec](spec.md) · [Pesquisa](research.md)
