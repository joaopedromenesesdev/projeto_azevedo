<!-- onp-spec:documentation-contract=v1 -->

# PRD: Importação Automática de Planilha de Fundos (Power BI BTG)

> feature: importacao-fundos
> status: revisado

[ADR](adr.md) · [TDD](design.md) · [Spec](spec.md) · [Tarefas](tasks.md) · [Pesquisa](research.md)

## Pedido original do cliente

> Adicionar um novo input para exportar/subir a planilha de Fundos do Power BI BTG e o sistema fazer o lançamento automático mensalizado (ROA ADM / 12), com repasse BTG 100%, imposto Pace 20%, input de % do assessor e sem atribuir resultado para fundos sem ROA.

- **Origem:** Solicitação direta do cliente no chat do projeto (`projeto_azevedo` / Pace Capital).
- **Data do pedido:** 2026-12-16.
- **Arquivos-fonte consultados (somente leitura):**
  1. `Base de Fundos Assessor (admin).xlsx` — exportação real do painel Power BI BTG (34 fundos + linha de TOTAL automático `R$ 11.071.516,78` + linha vazia + bloco multilinhas `"Filtros aplicados:..."`).
  2. `Tributação por Produto.pdf` — alíquota oficial BTG para Fundos (`Taxa Adm Fundos` / `Rebate de Fundos`, RJ): `PIS 0,65% + COFINS 4,00% + ISS 2,00% = 6,65%`.
  3. Domínio anterior consultado em modo leitura: [PRD anterior](../acompanhamento-producao/prd.md), [ADR anterior](../acompanhamento-producao/adr.md) e [Spec anterior](../acompanhamento-producao/spec.md).

## Problema, público e contexto

### Separação entre palavras do cliente e interpretação técnica

- **O que o cliente pediu (literal):** Subir a planilha CSV de Fundos exportada do Power BI do BTG em um novo input do sistema para gerar automaticamente os lançamentos mensais (`ROA ADM / 12`), com Impostos BTG `6,65%`, Repasse BTG → Pace `100%`, Impostos Pace `20%`, input numérico direto de `% do assessor`, e sem atribuir resultado para fundos sem ROA.
- **Interpretação da equipe:** Assessores da Pace Capital acompanham receitas recorrentes de taxa de administração de fundos (`ROA ADM` anual) diretamente no Power BI do BTG, que exporta um arquivo CSV contendo dezenas de fundos, uma linha de totalização geral (que duplicaria o patrimônio se lida como fundo), linhas vazias e um bloco de filtros multilinhas no rodapé. Lançar manualmente cada um dos 21+ fundos com ROA positivo, dividindo o ROA anual por 12 e ignorando os 13+ fundos sem ROA (FIIs, FIPs, Fiagros e fundos sem rebate), é repetitivo e propenso a erros de digitação ou dupla contagem.

### Público-alvo

1. **Assessor de investimentos (usuário primário):** Faz upload do CSV exportado do Power BI BTG, informa sua alíquota de `% do assessor` no input dedicado, confere a pré-visualização (fundos com ROA, fundos ignorados sem ROA, total ignorado) e aciona o lançamento automático em lote.
2. **Gestor / sócio Pace Capital (usuário secundário):** Visualiza `Fundos` integrado como 6ª categoria no `Resultado Consolidado`, nos gráficos SVG/PDF e no `Relatório Final` executivo A4 Retrato.

## Resultados desejados e métricas

| Resultado para o cliente | Linha de base observada | Meta | Período / método de medição | Fonte |
|---|---|---|---|---|
| Fidelidade matemática na mensalização de Fundos | Cálculo manual sobre `Base de Fundos Assessor (admin).xlsx` (ex.: `ABS HIDRA FIC FM PCO` → Bruto `6,480315`, Líquido `4,839499242`, Assessor 50% `2,419749621`; carteira completa 21 fundos → Bruto `≈ 940,7696`, Líquido `≈ 702,5668`) | Divergência `= 0,00` (tolerância IEEE-754 `< 1e-9`) em 100% dos casos de prova | A cada execução de `npm test` e `onp-spec verify importacao-fundos` | Planilha real inspecionada em 2026-12-16 |
| Eliminação de erros de leitura do CSV Power BI | CSV exportado contém linha de TOTAL (`11.071.516,78`), linha vazia (`,,,,,,,`), 13 fundos sem ROA e rodapé multilinhas | `0` linhas de total/filtro importadas, `0` fundos sem ROA recebendo resultado, `100%` dos fundos com `ROA > 0` lançados | Testes automatizados sobre o CSV real (`AC-022`, `AC-023`) | Inspeção direta do arquivo-base em 2026-12-16 |
| Agilidade no fechamento mensal de Fundos | Lançamento manual linha a linha (21+ fundos) | Importação completa e pré-visualização em `< 50 ms` no navegador para até 5.000 linhas | Benchmark em Node.js / navegador desktop | Lacuna de telemetria de tempo real do assessor (validar no primeiro fechamento mensal) |
| Preservação integral das 5 categorias originais | 18 critérios de aceite (`AC-001`–`AC-018`) da feature `acompanhamento-producao` | `100%` dos testes e verificações da feature anterior passando sem regressão nas regras das 5 categorias | `onp-spec verify acompanhamento-producao` e `onp-spec audit --ci` | Gate mecânico ONP Spec |

## Requisitos e prioridades

| Requisito | Palavras do cliente / origem | Prioridade | Critérios na spec |
|---|---|---|---|
| Nova 6ª categoria `Fundos` com parâmetros oficiais (BTG `6,65%`, Repasse `100%`, Pace `20%`, Split configurável) | "repasse BTG 100%, imposto Pace 20%, input de % do assessor" + `Tributação por Produto.pdf` (Fundos RJ `6,65%`) | P0 (Obrigatório) | AC-019, AC-020 |
| Input numérico direto de `% do Assessor` com recálculo instantâneo do preview e dos lançamentos de Fundos | "input de % do assessor" (além de ajustável em `Parâmetros`) | P0 (Obrigatório) | AC-021 |
| Parser RFC 4180 (`.csv`) e leitor nativo Excel (`.xlsx`) puros e seguros para Power BI | "exportar/subir a planilha de Fundos do Power BI BTG" + pedido do cliente para importar arquivos em Excel (`.xlsx`) também | P0 (Obrigatório) | AC-022, AC-024, AC-027 |
| Cálculo mensalizado (`ROA ADM / 12`) e exclusão de resultado para fundos sem ROA (`ROA` em branco ou `<= 0`) | "lançamento automático mensalizado (ROA ADM / 12)" + "sem atribuir resultado para fundos sem ROA" | P0 (Obrigatório) | AC-020, AC-023 |
| Card destacado de importação na aba `Lançamentos` com upload `.csv`, colar CSV, resumo de pré-visualização e substituição/acréscimo seguro | "novo input para exportar/subir a planilha de Fundos" + evitar duplicação acidental | P0 (Obrigatório) | AC-025 |
| Integração de `Fundos` no `Resultado Consolidado`, gráficos SVG/PDF e `Relatório Final` A4 Retrato | Autorização explícita do cliente para inclusão da 6ª categoria no consolidado, gráficos e relatório | P0 (Obrigatório) | AC-026 |

## Escopo e exclusões

### No escopo

- Inclusão da 6ª categoria **`Fundos`** (`id: 'fundos'`) em `src/core/categories.js` com defaults: `Impostos BTG = 6,65%`, `Repasse BTG = 100%`, `Impostos Pace = 20%`, `Split Assessor = 50%` (ajustável diretamente via input numérico na importação e na aba `Parâmetros`).
- Novo módulo puro `src/core/funds-csv-importer.js` (RFC 4180) + `src/core/xlsx-reader.js` (leitor OOXML `.xlsx` nativo via `DecompressionStream('deflate-raw')`, zero dependências externas, testável em Node e navegador) com filtros estruturais, validações de segurança (anti-ZIP bomb e anti-XXE) e gerador de lançamentos mensalizados.
- Card dedicado **"Importar Planilha de Fundos (Power BI)"** na aba `Lançamentos` com upload `.xlsx` (Excel) e `.csv`, opção secundária de colar texto CSV, input numérico direto de `% do Assessor` (`0%` a `100%`), resumo detalhado de pré-visualização e ação **Lançar Automaticamente** com escolha explícita entre **Substituir lançamentos anteriores de Fundos** (padrão seguro anti-duplicação) e **Acrescentar aos existentes**.
- Atualização do `Resultado Consolidado`, gráficos SVG/Chart.js e `Relatório Final` (HTML + PDF A4 Retrato) para exibir perfeitamente as 6 categorias.

### Fora de escopo

- Leitura de binários legados `.xls` (BIFF8) ou integração via API/OAuth com o Power BI Service do BTG.
- Cálculo de taxa de performance (`ROA PERF`) sobre fundos — esta entrega mensaliza exclusivamente o `ROA ADM / 12` conforme especificado pelo cliente.
- Alteração das alíquotas, repasses ou splits padrão das 5 categorias originais da planilha (`Renda Fixa Terceiros`, `Renda Fixa BTG`, `Renda Variável`, `Operações Estruturadas` e `COE`).
- Edição dos documentos originais de `.spec/features/acompanhamento-producao/`.

## Regras de produto e domínios

- **Domínio anterior impactado:** `acompanhamento-producao` (anteriormente limitado a 5 categorias pela decisão `Q-002` em [prd.md](../acompanhamento-producao/prd.md) e [adr.md](../acompanhamento-producao/adr.md)).
- **Autorização explícita do cliente (2026-12-16):** O cliente autorizou formalmente a inclusão da 6ª categoria `Fundos` em `categories.js`, no `Resultado Consolidado`, nos gráficos e no `Relatório Final`, preservando intactas todas as regras das 5 categorias originais. Impacto e decisão registrados via `onp-spec impacto importacao-fundos`.
- **Invariantes matemáticos de `Fundos`:**
  1. `Fee mensal efetivo = ROA ADM / 12`
  2. `Receita Bruta = Valor Alocado × (ROA ADM / 12)`
  3. `Impostos BTG = Receita Bruta × 6,65%` (PIS `0,65%` + COFINS `4,00%` + ISS `2,00%`, conforme `Tributação por Produto.pdf`)
  4. `Repasse Pace = (Receita Bruta − Impostos BTG) × 100%`
  5. `Impostos Pace = Repasse Pace × 20%`
  6. `Líquido Pace = Repasse Pace − Impostos Pace`
  7. `Assessor = Líquido Pace × (% do Assessor digitada pelo usuário)`
  8. Fundos com `ROA ADM` vazio, `"-"` ou `<= 0` não geram lançamento de resultado.
- **Invariantes constitucionais:** [P-001](../../constituicao.md) e [P-002](../../constituicao.md).

## Dependências, riscos e suposições

- **Dependências:** Navegador moderno com `File.prototype.text()` e ES Modules; Node.js ≥ 18 para `npm test` e `onp-spec`. Zero novas dependências npm/CDN.
- **Riscos principais:**
  1. Duplicação acidental de patrimônio caso a linha de TOTAL do Power BI (`Fundo` vazio com `Valor Alocado = 11.071.516,78`) não seja descartada — mitigado por filtro determinístico + teste automatizado (`AC-022`).
  2. Duplicação acidental de lançamentos ao reimportar o CSV no mesmo mês — mitigado pelo modo padrão **"Substituir lançamentos anteriores de Fundos"** (`AC-025`).
  3. Injeção HTML/XSS ou CSV Formula Injection vinda de nomes de fundos/subcategorias/ISINs maliciosos — mitigado por `escapeHtml`, `neutralizeCsvFormula` e limites defensivos (`AC-024`).
- **Suposições vinculadas:** `ASM-006` a `ASM-008` registradas e confirmadas em [spec.md](spec.md).

## Validação com o cliente

Todas as regras de negócio, a fórmula mensalizada e a autorização para impacto no domínio `acompanhamento-producao` foram fornecidas explicitamente pelo cliente na solicitação de **2026-12-16**.

| Item | Regra / Decisão | Resposta literal do cliente | Origem | Data |
|---|---|---|---|---|
| Q-007 (Impacto em `acompanhamento-producao` — Q-002 anterior) | Incluir 6ª categoria `Fundos` em `categories.js`, Consolidado, Gráficos e Relatório Final preservando as 5 categorias originais | `Autorização explícita já dada por mim para impacto em domínio anterior: autorizo incluir a 6ª categoria Fundos em categories.js, no Resultado Consolidado, nos gráficos e no Relatório Final, preservando intactas as regras das 5 categorias originais.` | Solicitação direta do cliente no chat | 2026-12-16 |
| Suporte a arquivos Excel (`.xlsx`) além de `.csv` | Permitir upload direto da planilha `.xlsx` exportada do Power BI BTG no mesmo input | `tem como mudarmos o formato de arquivo importado pelo assessor para deixar que ele importe arquivos em EXCEL também` | Solicitação direta do cliente no chat | 2026-12-16 |
