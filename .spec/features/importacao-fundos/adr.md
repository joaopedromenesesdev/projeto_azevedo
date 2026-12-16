<!-- onp-spec:documentation-contract=v1 -->

# ADR: Parser RFC 4180 Puro e Expansão para 6ª Categoria (Fundos)

> feature: importacao-fundos
> status: revisado

[PRD](prd.md) · [TDD](design.md) · [Spec](spec.md) · [Tarefas](tasks.md) · [Pesquisa](research.md)

## Identificação e contexto

- **Decisão:** ADR-002 — Expandir `src/core/categories.js` de 5 para 6 categorias oficiais adicionando `fundos` (`BTG 6,65%`, `Repasse 100%`, `Pace 20%`, `Split Assessor` configurável com padrão `50%`), criar o módulo ES puro `src/core/funds-csv-importer.js` (RFC 4180) + `src/core/xlsx-reader.js` (leitor `.xlsx` OOXML nativo via `DecompressionStream('deflate-raw')`, zero dependências externas) e armazenar o fee mensalizado (`taxa = ROA ADM / 12`) diretamente no motor `calculateOperation` existente, preservando metadados opcionais validados (`roaAdmAnual`, `isin`, `liquidez`, `qtdCotistas`).
- **Responsável técnico:** Equipe de engenharia (Antigravity / ONP Spec).
- **Data:** 2026-12-16.
- **Domínio:** `importacao-fundos` (com impacto autorizado no domínio `acompanhamento-producao`).
- **Requisitos atendidos:** [prd.md](prd.md), critérios `AC-019` a `AC-026` em [spec.md](spec.md) e constituição [P-001 / P-002](../../constituicao.md).

## Restrições e regras anteriores

- **Constituição vigente:** [P-001](../../constituicao.md) (prova executável via `@spec:AC-xxx` e `onp-spec audit --ci`) e [P-002](../../constituicao.md) (nenhum segredo em código) continuam **100% válidos**.
- **ADR anterior ([ADR-001](../acompanhamento-producao/adr.md)):**
  - Separação estrita `src/core/` (módulos ES puros sem DOM) vs `src/ui/` continua **100% válida**.
  - Precisão numérica interna IEEE-754 sem arredondamento intermediário (`ASM-001`) continua **100% válida**.
  - Design System claro executivo Ritmo Wealth Pro / Pace Capital e arquitetura de Relatório + Preview Modal PDF A4 continuam **100% válidos**.
  - **Regra substituída (com autorização explícita do cliente em 2026-12-16):** Decisão `Q-002` de [acompanhamento-producao/prd.md](../acompanhamento-producao/prd.md) e [acompanhamento-producao/adr.md](../acompanhamento-producao/adr.md), que restringia o acompanhamento de produção a 5 categorias. A partir desta ADR, o sistema passa a suportar **6 categorias** (as 5 originais intactas + `Fundos`). Os documentos originais de `acompanhamento-producao` permanecem preservados sem edição.

## Alternativas consideradas

| Alternativa | Benefícios | Custos / complexidade | Evidência | Reversibilidade | Limitações |
|---|---|---|---|---|---|
| **A1 (Escolhida): 6ª categoria `fundos` + parser RFC 4180 puro em `src/core/funds-csv-importer.js` + `taxa = ROA ADM / 12` no motor existente** | Zero dependências externas; 100% offline; reusa toda a cadeia matemática (`calculateOperation`, `store`, `analytics`, `report-model`, `storage`, `exporter`); garante compatibilidade retroativa com backups JSON `schemaVersion: 1` | Exige implementar máquina de estados RFC 4180 (≈120 linhas) e atualizar asserts de contagem de categorias de `5` para `6` nos testes de relatório/consolidação | Inspeção do CSV Power BI real e do motor `calculator.js` em [research.md](research.md) | Alta — módulo isolado em `src/core/funds-csv-importer.js` e entrada desacoplada em `categories.js` | Aceita apenas CSV (não lê `.xlsx` binário diretamente, fora de escopo) |
| **A2: Usar biblioteca PapaParse via CDN no navegador** | Parser pronto de mercado | Viola restrição de zero dependências de runtime em `src/core/`; quebra offline e exige mock/instalação npm para `node --test`; amplia superfície de risco de CSP/supply-chain | `index.html` usa CSP estrita e `package.json` tem zero `dependencies` | Média | Quebra execução determinística offline e fere `ADR-001` |
| **A3: Criar aba separada isolada para Fundos sem incluir no Consolidado/Relatório** | Não toca em `categories.js` nem no consolidado | Contraria o pedido explícito do cliente de incluir `Fundos` como 6ª categoria no `Resultado Consolidado`, gráficos e `Relatório Final` | Autorização explícita do cliente no prompt | Baixa (exigiria retrabalho total) | Rejeitada por não atender o objetivo de produto |
| **A4: Manter lançamento manual na planilha atual (não agir)** | Zero esforço de código | Mantém risco de erro manual em 21+ fundos mensais, divisão manual por 12 e inclusão acidental de fundos sem ROA | Análise da planilha `Base de Fundos Assessor (admin).xlsx` em [research.md](research.md) | Trivial | Não resolve a dor do cliente |

## Decisão e justificativa

1. **Nova categoria `fundos` em `src/core/categories.js`:**
   - `id: 'fundos'`, `name: 'Fundos'`, `shortName: 'Fundos'`, `rateLabel: 'ROA Mensal (ROA/12)'`, `btgTaxRate: 0.0665`, `btgRepasseRate: 1.0`, `paceTaxRate: 0.2`, `advisorSplitRate: 0.5`, `defaultTaxCatalogId: 'btg-fundos-adm'`, `color: '#06B6D4'` (ciano da `PACE_CHART_PALETTE`, alto contraste com azul, marinho, verde, âmbar e roxo das 5 categorias anteriores).
   - Em `src/core/tax-catalog.js`, os itens `btg-fundos-adm` e `btg-fundos-rebate` passam a referenciar `mappedCategoryId: 'fundos'` e `getTaxItemsForCategory('fundos')` retorna os itens do mercado `Fundos` (mantendo intactos os 17 produtos, 4 entidades e alíquotas do PDF).
2. **Mensalização no momento da importação (`taxa = roaAdm / 12`):**
   - Ao representar cada fundo importado como uma operação padrão com `valor = Valor Alocado` e `taxa = ROA ADM / 12`, toda a cascata existente de `calculateOperation` (`Bruto → BTG 6,65% → Repasse 100% → Pace 20% → Líquido → Assessor %`) executa exatamente a fórmula solicitada sem bifurcar a matemática do núcleo.
   - Campos opcionais estritamente validados (`roaAdmAnual`, `isin`, `liquidez`, `qtdCotistas`) são permitidos em `storage.js` (`ALLOWED_OP_KEYS`) e preservados em `store.js`, mantendo 100% de compatibilidade retroativa com estados/backups `schemaVersion: 1`.
3. **Parser RFC 4180 puro e seguro em `src/core/funds-csv-importer.js`:**
   - Remove BOM UTF-8 (`\uFEFF`), implementa máquina de estados para campos entre aspas com vírgulas, aspas escapadas (`""`) e quebras de linha internas (`\r\n`/`\n`), permitindo descartar com segurança o rodapé multilinhas `"Filtros aplicados:\nin_fundo_175 é S..."`.
   - Limites defensivos configuráveis (padrão: `MAX_CSV_BYTES = 5 * 1024 * 1024`, `MAX_CSV_ROWS = 10_000`) e construção de objetos seguros sem risco de prototype pollution (`Object.create(null)` para mapas internos de cabeçalho).
   - Descarte obrigatório da linha de TOTAL automático do Power BI (qualquer linha com `Fundo` vazio, mesmo com `Valor Alocado` preenchido), linhas vazias e bloco `"Filtros aplicados:..."`.
   - Rejeição explícita (`ValidationError`) para arquivo vazio, cabeçalho ausente/incompleto, valores negativos, `NaN`, `Infinity` ou ROA acima de 100%.
4. **Sincronização do input `% do Assessor` com `store.updateCategoryRule('fundos', { advisorSplitRate })`:**
   - O input numérico visível no card de importação de Fundos lê e atualiza diretamente a regra `advisorSplitRate` da categoria `fundos` no `store`, mantendo 100% de sincronia bidirecional entre o preview da importação, os lançamentos já gravados em `Fundos`, o `Resultado Consolidado`, os gráficos, o `Relatório Final` e a aba `Parâmetros`.

## Consequências e riscos

- **Ganhos:** Reuso completo da engine financeira e de relatórios, zero dependências novas, testes determinísticos em `< 100 ms`, proteção contra XSS/Formula Injection/DoS de CSV e eliminação de duplicação de patrimônio/lançamentos.
- **Perdas / trade-offs:** Testes da feature anterior que validavam exatamente `5` categorias (`report.consolidatedRows.length === 5`) precisam ser atualizados para refletir a 6ª categoria autorizada (`6`), mantendo intactas todas as verificações das 5 categorias originais.
- **Riscos e mitigação:** Detalhados na Seção 6 do [TDD (design.md)](design.md).

## Validade, revisão e substituição

Esta decisão substitui parcialmente a restrição de 5 categorias (`Q-002`) de [acompanhamento-producao/adr.md](../acompanhamento-producao/adr.md) mediante autorização expressa do cliente em 2026-12-16. Deve ser revisada caso:
- O Power BI do BTG altere o contrato de colunas ou o formato de exportação (ex.: mudança de separador `;` com decimal `,`, para o qual o parser já pode evoluir sem quebrar o contrato);
- O cliente solicite incluir cálculo de `ROA PERF` (taxa de performance) ou leitura direta de `.xlsx` binário no navegador.

## Respostas e aprovação

| Item | Resposta literal | Autor / origem | Data | Documentos afetados |
|---|---|---|---|---|
| Q-007 (Autorização de impacto em `acompanhamento-producao`) | `Autorização explícita já dada por mim para impacto em domínio anterior: autorizo incluir a 6ª categoria Fundos em categories.js, no Resultado Consolidado, nos gráficos e no Relatório Final, preservando intactas as regras das 5 categorias originais.` | Cliente (solicitação no chat) | 2026-12-16 | `prd.md`, `adr.md`, `design.md`, `spec.md`, `tasks.md`, `governance.json` |
| Extensão Excel (`.xlsx`) | `tem como mudarmos o formato de arquivo importado pelo assessor para deixar que ele importe arquivos em EXCEL também` | Cliente (solicitação no chat) | 2026-12-16 | `prd.md`, `adr.md`, `design.md`, `spec.md`, `tasks.md` |
