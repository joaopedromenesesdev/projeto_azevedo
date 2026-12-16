<!-- onp-spec:documentation-contract=v1 -->

# Spec: Importação Automática de Planilha de Fundos (Power BI BTG)

> feature: importacao-fundos
> status: implementada

## Contexto

Permitir que assessores da Pace Capital importem automaticamente a planilha CSV de Fundos exportada do Power BI do BTG, mensalizando o `ROA ADM` (`ROA ADM / 12`), descartando linhas de total/filtros e fundos sem ROA, configurando o `% do Assessor` em tempo real e consolidando `Fundos` como 6ª categoria no Dashboard, nos gráficos e no Relatório Final A4.

## Histórias

### US-008 — Categoria Fundos e cálculo mensalizado (ROA ADM / 12)

Como assessor de investimentos da Pace Capital, quero contar com a 6ª categoria `Fundos` configurada com as regras tributárias oficiais do BTG (`6,65%`), repasse `100%`, imposto Pace `20%` e um input direto para digitar minha porcentagem de comissão, para calcular com exatidão o ganho mensal recorrente da carteira de fundos sem alterar nenhuma das 5 categorias originais.

#### AC-019 — Nova categoria Fundos com parâmetros padrão oficiais e preservação das 5 categorias originais

- **Dado** o conjunto oficial de categorias do sistema carregado com as regras padrão
- **Quando** o usuário consulta as categorias disponíveis e seus parâmetros iniciais (inclusive no catálogo tributário BTG)
- **Então** existem `6` categorias oficiais sendo a 6ª `Fundos` (`id: 'fundos'`) com `Impostos BTG = 6,65%`, `Repasse BTG = 100%`, `Impostos Pace = 20%` e `Split Assessor` configurável (padrão `50%`), vinculada aos itens de Fundos do catálogo BTG
- **E** todas as `5` categorias originais (`Renda Fixa Terceiros`, `Renda Fixa BTG`, `Renda Variável`, `Operações Estruturadas` e `COE`) permanecem com seus percentuais originais rigorosamente intactos

#### AC-020 — Cálculo mensalizado exato de fundo importado (caso unitário ABS HIDRA FIC FM PCO)

- **Dado** a categoria `Fundos` com parâmetros padrão (`Impostos BTG = 6,65%`, `Repasse BTG = 100%`, `Impostos Pace = 20%`) e Split do Assessor definido em `50%`
- **Quando** o sistema calcula o lançamento mensalizado do fundo `ABS HIDRA FIC FM PCO` com `Valor Alocado = 43.202,10` e `ROA ADM = 0,0018` (`Fee mensal efetivo = 0,0018 / 12`)
- **Então** o sistema retorna exatamente `Receita Bruta = 6,480315`, `Impostos BTG = 0,4309409475`, `Repasse Pace = 6,0493740525`, `Impostos Pace = 1,2098748105`, `Líquido = 4,839499242` e `Assessor = 2,419749621` (tolerância `< 1e-9`)

#### AC-021 — Input numérico direto de % do Assessor recalculando preview e lançamentos de Fundos em tempo real

- **Dado** fundos importados ou pré-visualizados na categoria `Fundos` com Split inicial de `50%`
- **Quando** o usuário altera o percentual no input numérico direto de `% do Assessor` (por exemplo, para `60%` ou `40%`, ou `0%` / `100%`)
- **Então** o preview da importação, os lançamentos existentes de `Fundos`, o subtotal da categoria e o parâmetro `Fundos` na aba `Parâmetros` refletem imediatamente o novo percentual sem afetar o split das demais categorias
- **E** percentuais fora do intervalo `0%` a `100%` ou não numéricos são rejeitados sem corromper o cálculo

---

### US-009 — Parser RFC 4180 seguro para CSV exportado do Power BI BTG

Como assessor, quero subir o arquivo CSV exatamente como exportado do Power BI do BTG sem precisar editar ou limpar linhas manualmente no Excel, garantindo que totais automáticos, filtros do rodapé e fundos sem ROA nunca distorçam meus resultados.

#### AC-022 — Parsing RFC 4180 do CSV real do Power BI com descarte de linha de TOTAL, linhas vazias e rodapé de filtros

- **Dado** o arquivo CSV real exportado do Power BI BTG contendo BOM UTF-8, colunas `ROA ADM,ROA PERF,Fundo,Valor Alocado,Qtd Cotistas,Categoria,Liquidez Max,ISIN`, `34` fundos, linha de TOTAL automático (`Fundo` vazio com `Valor Alocado = 11071516.78`), linha vazia (`,,,,,,,`) e campo entre aspas com múltiplas linhas internas (`"Filtros aplicados:\nin_fundo_175 é S..."`)
- **Quando** o parser processa esse CSV
- **Então** são lidos exatamente `34` fundos sem duplicar os `R$ 11.071.516,78`, descartando `1` linha de TOTAL, linhas vazias e o bloco `"Filtros aplicados:..."`
- **E** campos com `"-"` ou vazios em `ISIN`, `Categoria`, `ROA PERF` e `Qtd Cotistas` são normalizados com segurança sem falhar o carregamento

#### AC-023 — Exclusão de atribuição de resultado para fundos sem ROA e consolidação exata da base real

- **Dado** os `34` fundos lidos do CSV real do Power BI (`21` com `ROA ADM > 0` e `13` com `ROA ADM` em branco ou `<= 0`)
- **Quando** o sistema gera a pré-visualização e os lançamentos mensalizados da importação
- **Então** nenhum dos `13` fundos sem ROA recebe atribuição de resultado ou gera lançamento financeiro, sendo contabilizados explicitamente no resumo como `13` fundos sem ROA ignorados
- **E** apenas os `21` fundos com `ROA ADM > 0` geram lançamentos consolidando exatamente `Receita Bruta ≈ 940,7696` (`940,7696296667`) e `Líquido Pace ≈ 702,5668` (`702,5667594351`)

#### AC-024 — Proteção cibernética, validação defensiva e neutralização contra XSS e CSV Injection

- **Dado** arquivos CSV malformados, excessivos ou contendo tentativas de ataque (acima do limite de tamanho ou linhas, valores `NaN`/`Infinity`/negativos, cabeçalhos faltantes, nomes com tags `<script>` ou fórmulas `=CMD|...`, ou cabeçalho `__proto__`)
- **Quando** o importador processa a entrada, renderiza a pré-visualização ou reexporta operações para CSV
- **Então** arquivos acima do limite ou com números inválidos/negativos ou colunas obrigatórias ausentes são rejeitados com `ValidationError` clara sem alterar o estado atual
- **E** não ocorre prototype pollution, todo texto exibido passa por `escapeHtml` (sem injeção HTML/XSS) e toda reexportação CSV neutraliza fórmulas perigosas com `neutralizeCsvFormula`

---

### US-010 — Fluxo de importação em lote e integração no Consolidado, Gráficos e Relatório Final

Como assessor ou gestor da Pace Capital, quero revisar o resumo da importação, lançar os fundos automaticamente (substituindo importação anterior ou acrescentando sem duplicação acidental) e visualizar a 6ª categoria `Fundos` integrada em todo o sistema e no Relatório Final A4.

#### AC-025 — Lançamento automático em lote com substituição segura ou acréscimo e persistência

- **Dado** lançamentos já existentes em outras categorias (ex.: `Renda Fixa Terceiros`) e uma importação prévia de `Fundos` no store
- **Quando** o usuário aciona "Lançar Automaticamente" em modo **Substituir lançamentos anteriores de Fundos** (ou escolhe **Acrescentar**)
- **Então** no modo substituir apenas os lançamentos anteriores de `Fundos` são substituídos pelos novos `21` fundos sem duplicação e sem tocar nas demais categorias, enquanto no modo acrescentar os novos fundos são somados aos existentes
- **E** o estado importado persiste integralmente no ciclo de `localStorage` e backup/restauração JSON (mantendo compatibilidade retroativa com `schemaVersion: 1`) e exporta corretamente para CSV pt-BR

#### AC-026 — Integração completa de Fundos no Resultado Consolidado, Gráficos e Relatório Final A4

- **Dado** um estado contendo lançamentos em categorias originais e os `21` fundos importados do Power BI
- **Quando** o sistema renderiza o `Resultado Consolidado`, os gráficos SVG/PDF e o `Relatório Final` executivo
- **Então** a tabela consolidada e a tabela de referência tributária exibem todas as `6` categorias (incluindo `Fundos`), a decomposição da Receita Bruta fecha em `100%` com erro `< 1e-9` e a soma das participações percentuais das categorias fecha em `100%`
- **E** o card de importação na aba `Lançamentos`, os gráficos SVG e o `Relatório Final` A4 Retrato renderizam todas as informações de `Fundos` de forma limpa e legível sem estourar margens

#### AC-027 — Importação nativa de planilhas Excel (.xlsx) do Power BI com paridade exata e segurança

- **Dado** o arquivo Excel real `Base de Fundos Assessor (admin).xlsx` exportado do Power BI BTG (contendo `34` fundos, células vazias omitidas no XML, linha de TOTAL `11.071.516,78` e rodapé multilinhas `"Filtros aplicados:..."`)
- **Quando** o usuário seleciona esse arquivo `.xlsx` no input de importação (ou o motor processa o buffer via `parsePowerBiFundsFile` / `importFundsFromXlsxBuffer`)
- **Então** o sistema lê a primeira planilha nativamente sem dependências externas e produz exatamente os mesmos resultados do CSV (`34` fundos lidos, `21` fundos com ROA consolidando `Receita Bruta ≈ 940,7696` e `Líquido ≈ 702,5668`, `13` sem ROA ignorados e `1` linha de total descartada)
- **E** arquivos `.xls` legados, `.xlsx` corrompidos, acima do limite de tamanho ou com `<!DOCTYPE`/`<!ENTITY` são rejeitados com `ValidationError` clara sem alterar o estado atual

## Fora de escopo

- Leitura de binários legados `.xls` (BIFF8) ou integração remota via API com o Power BI do BTG.
- Cálculo de taxa de performance (`ROA PERF`) dos fundos.
- Alteração das regras padrão ou dos documentos históricos de `.spec/features/acompanhamento-producao/`.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-006 | O valor padrão inicial do input `% do Assessor` na categoria `Fundos` é `50%` (`0,5`), alinhado ao caso unitário de prova fornecido pelo cliente (`Assessor 50% = 2.419749621`), podendo ser digitado livremente entre `0%` e `100%` no card de importação e em `Parâmetros`. | confirmada | Confirmada pelo caso de prova explícito na solicitação do cliente em 2026-12-16. |
| ASM-007 | Cada fundo elegível importado preenche `Produto` com o nome do `Fundo` e `Cliente` com a subcategoria do fundo (`Categoria` do Power BI, ou `"Fundos BTG"` quando ausente/`"-"`), preservando `roaAdmAnual`, `isin`, `liquidez` e `qtdCotistas` como metadados opcionais validados. | confirmada | Derivada diretamente das colunas reais do CSV do Power BI e do contrato de exibição de operações em `operations-view.js`. |
| ASM-008 | O modo padrão do botão "Lançar Automaticamente" quando já existem lançamentos em `Fundos` é **Substituir lançamentos anteriores de Fundos**, com opção explícita para **Acrescentar**, evitando duplicação acidental ao reimportar o CSV mensal. | confirmada | Alinhada à solicitação expressa do cliente em 2026-12-16 ("oferecendo substituir lançamentos anteriores de Fundos ou acrescentar, evitando duplicação acidental"). |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-007 | **Impacto em domínio anterior (`acompanhamento-producao` / `Q-002`):** A feature anterior fixou o acompanhamento de produção nas 5 categorias da planilha Excel. Podemos expandir `categories.js`, o `Resultado Consolidado`, os gráficos e o `Relatório Final` para incluir a 6ª categoria `Fundos` preservando intactas as regras das 5 categorias originais? | respondida | Autorização explícita já dada pelo cliente em 2026-12-16: "autorizo incluir a 6ª categoria Fundos em categories.js, no Resultado Consolidado, nos gráficos e no Relatório Final, preservando intactas as regras das 5 categorias originais." |

## Documentos relacionados

[PRD](prd.md) · [ADR](adr.md) · [TDD](design.md) · [Tarefas](tasks.md) · [Pesquisa](research.md)
