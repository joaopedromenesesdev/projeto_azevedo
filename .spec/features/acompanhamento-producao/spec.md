<!-- onp-spec:documentation-contract=v1 -->

# Spec: Acompanhamento de Produção e Tributação

> feature: acompanhamento-producao
> status: implementada

## Contexto

Substituir o fluxo manual da planilha `Acompanhamento de Produção -  João.xlsx` e do PDF `Tributação por Produto.pdf` por uma aplicação web estática em HTML, CSS e JavaScript puro (ES Modules), permitindo a assessores e gestores da Pace Capital lançar operações, acompanhar cálculos e tributos em tempo real, explorar gráficos interativos e gerar um relatório final exportável e imprimível com 100% de fidelidade às fórmulas da planilha.

## Histórias

### US-001 — Lançamento e cálculo em tempo real nas 5 categorias da planilha

Como assessor de investimentos, quero informar valor e taxa (`Fee` ou `Corretagem`) em cada uma das 5 categorias de produção da planilha, para ver instantaneamente Receita Bruta, Impostos BTG, Impostos Pace (aprox.), Líquido e minha comissão de Assessor sem risco de quebrar fórmulas.

#### AC-001 — Cálculo exato de Renda Fixa Terceiros (caso de prova da planilha)

- **Dado** uma operação na categoria `Renda Fixa Terceiros` com regras padrão da planilha (Impostos BTG 4,65%, Repasse 50%, Impostos Pace aprox. 20%, Assessor 60%)
- **Quando** o usuário informa Valor de `R$ 1.000.000,00` e Fee de `2%` (`0,02`)
- **Então** o sistema calcula e exibe Receita Bruta = `R$ 20.000,00`, Impostos BTG = `R$ 930,00`, Impostos Pace (aprox.) = `R$ 1.907,00`, Líquido = `R$ 7.628,00` e Assessor = `R$ 4.576,80` (com tolerância numérica `< 1e-9`)

#### AC-002 — Cálculo exato de Renda Fixa BTG (repasse integral 100%)

- **Dado** uma operação na categoria `Renda Fixa BTG` com regras padrão da planilha (Impostos BTG 4,65%, Repasse 100%, Impostos Pace aprox. 20%, Assessor 60%)
- **Quando** o usuário informa Valor de `R$ 1.000.000,00` e Fee de `2%` (`0,02`)
- **Então** o sistema calcula e exibe Receita Bruta = `R$ 20.000,00`, Impostos BTG = `R$ 930,00`, Impostos Pace (aprox.) = `R$ 3.814,00`, Líquido = `R$ 15.256,00` e Assessor = `R$ 9.153,60`

#### AC-003 — Cálculo exato de Renda Variável com input de Corretagem (caso de prova da planilha)

- **Dado** uma operação na categoria `Renda Variável` com campo de taxa rotulado `Corretagem` e regras padrão da planilha (Impostos BTG 6,65%, Repasse 70%, Impostos Pace aprox. 20%, Assessor 40%)
- **Quando** o usuário informa Valor de `R$ 100.000,00` e Corretagem de `0,5%` (`0,005`)
- **Então** o sistema calcula Receita Bruta = `R$ 500,00`, Impostos BTG = `R$ 33,25`, Impostos Pace (aprox.) = `R$ 65,345`, Líquido = `R$ 261,38` e Assessor = `R$ 104,552` (exibido formatado como `R$ 104,55` preservando `104,552` na soma)

#### AC-004 — Cálculo exato de Operações Estruturadas

- **Dado** uma operação na categoria `Op. Estruturadas` com regras padrão da planilha (Impostos BTG 9,65%, Repasse 50%, Impostos Pace aprox. 20%, Assessor 40%)
- **Quando** o usuário informa Valor de `R$ 500.000,00` e Fee de `1,5%` (`0,015`)
- **Então** o sistema calcula Receita Bruta = `R$ 7.500,00`, Impostos BTG = `R$ 723,75`, Impostos Pace (aprox.) = `R$ 677,625`, Líquido = `R$ 2.710,50` e Assessor = `R$ 1.084,20`

#### AC-005 — Cálculo exato de COE

- **Dado** uma operação na categoria `COE` com regras padrão da planilha (Impostos BTG 4,65%, Repasse 50%, Impostos Pace aprox. 20%, Assessor 60%)
- **Quando** o usuário informa Valor de `R$ 200.000,00` e Fee de `3%` (`0,03`)
- **Então** o sistema calcula Receita Bruta = `R$ 6.000,00`, Impostos BTG = `R$ 279,00`, Impostos Pace (aprox.) = `R$ 572,10`, Líquido = `R$ 2.288,40` e Assessor = `R$ 1.373,04`

#### AC-006 — Validação de valores inválidos antes do cálculo

- **Dado** um formulário ou chamada de cálculo de operação em qualquer categoria
- **Quando** é informado Valor negativo, Valor `NaN`/não numérico, Taxa negativa ou Taxa superior a `100%` (`> 1`)
- **Então** o cálculo rejeita a entrada com mensagem clara de validação (sem produzir `NaN`, `Infinity` ou valores negativos indevidos nos totais)
- **E** para Valor igual a `0` ou Taxa igual a `0`, todos os outputs calculados retornam exatamente `0`

---

### US-002 — Consolidação de resultados por categoria e visão executiva

Como assessor ou gestor da Pace Capital, quero visualizar o resultado acumulado por categoria e o total geral em tempo real, idêntico à aba `Resultado` da planilha e enriquecido com os totais de volume, receita bruta, impostos e margem líquida.

#### AC-007 — Resultado consolidado fiel à aba Resultado da planilha

- **Dado** um conjunto contendo as duas operações de exemplo da planilha (`Renda Fixa Terceiros`: Valor `1.000.000` × Fee `2%`; `Renda Variável`: Valor `100.000` × Corretagem `0,5%`) e zero nas demais 3 categorias
- **Quando** o sistema consolida os resultados
- **Então** os subtotais de Assessor por categoria são: `Renda Fixa Terceiros = 4.576,80`, `Renda Fixa BTG = 0`, `Renda Variável = 104,552`, `Operações Estruturadas = 0`, `COE = 0`
- **E** o Total Consolidado do Assessor é exatamente `4.681,352` (além de totalizar Volume = `1.100.000,00`, Receita Bruta = `20.500,00`, Impostos BTG = `963,25`, Impostos Pace = `1.972,345` e Líquido = `7.889,38`)

---

### US-003 — Catálogo e simulação da tributação por produto BTG

Como assessor ou gestor, quero consultar rapidamente todas as alíquotas oficiais do documento `Tributação por Produto.pdf` (por entidade BTG, mercado, produto e filial RJ/SP) e entender o impacto tributário em cada produto.

#### AC-008 — Catálogo tributário integral fiel ao PDF oficial BTG

- **Dado** o catálogo tributário carregado no sistema
- **Quando** o usuário lista ou filtra os itens por entidade BTG, mercado, filial (`RJ`/`SP`) ou busca textual pelo nome do produto
- **Então** estão presentes exatamente os `17` produtos distribuídos nas `4` entidades (`Banco BTG Pactual S.A.` com 12 itens, `BTG Pactual C T V M S.A.` com 3 itens, `BTGP Corretora de Seguros` com 1 item e `BTGP Vida e Prev SA` com 1 item), todos com `PIS + COFINS + ISS = Total` exato
- **E** as duas notas de rodapé oficiais do PDF (variação do ISS sobre corretagem entre 2% e 5% conforme RJ/SP, e aviso de possíveis mudanças nas regras tributárias) são exibidas junto à tabela

#### AC-009 — Simulação de alíquota do catálogo e variação de ISS na corretagem

- **Dado** um produto selecionado no catálogo tributário (como `Corretagem Bolsa` com ISS `2%` em `RJ` totalizando `6,65%`, ou `Colocação/Distribuição de Título - Renda Fixa` em `SP` com `9,65%`)
- **Quando** o usuário simula o produto na calculadora ou alterna o município de reconhecimento de corretagem entre `RJ (ISS 2%)` e `SP (ISS 5%)`
- **Então** o sistema recalcula `Impostos BTG`, `Impostos Pace`, `Líquido` e `Assessor` usando a alíquota correspondente (`6,65%` em RJ vs `9,65%` em SP) e exibe o delta comparativo sem alterar as regras padrão das abas da planilha

---

### US-004 — Gestão completa de operações e filtros

Como assessor, quero adicionar quantas operações forem necessárias (sem o limite de 96 linhas do Excel), editá-las, duplicá-las, removê-las, filtrar por cliente/produto/categoria e carregar o exemplo oficial da planilha para testar o sistema.

#### AC-010 — CRUD de operações com recálculo instantâneo

- **Dado** o gerenciador de operações iniciado vazio
- **Quando** o usuário adiciona novas operações (inclusive mais de 100 em uma mesma categoria), edita valor/taxa de uma linha, duplica uma operação ou exclui uma operação
- **Então** a lista de operações, o subtotal da categoria afetada e o consolidado geral refletem imediatamente o estado atualizado sem deixar registros órfãos

#### AC-011 — Busca e filtragem de operações com subtotais coerentes

- **Dado** múltiplas operações cadastradas para diferentes clientes, produtos e categorias
- **Quando** o usuário filtra por categoria e/ou busca por trecho do nome do cliente ou produto (insensível a maiúsculas e acentos)
- **Então** apenas as operações correspondentes são retornadas na listagem filtrada e o subtotal filtrado reflete exatamente a soma dos itens exibidos

#### AC-012 — Cenário de exemplo da planilha e limpeza segura

- **Dado** o sistema em qualquer estado
- **Quando** o usuário aciona "Carregar Exemplo da Planilha"
- **Então** são carregadas exatamente as 2 operações-base da planilha gerando Total Consolidado do Assessor = `4.681,352`
- **E** quando aciona "Limpar Operações", todas as operações são removidas e todos os totais retornam a `0`

#### AC-017 — Parâmetros editáveis de repasse, imposto Pace e split com restauração do padrão

- **Dado** os parâmetros padrão das 5 categorias da planilha carregados no sistema
- **Quando** o usuário edita o percentual de Repasse BTG, Imposto Pace ou Split do Assessor em uma categoria (por exemplo, alterando o Split do Assessor de `60%` para `70%` em `Renda Fixa Terceiros` sobre Valor `1.000.000` e Fee `2%`)
- **Então** o cálculo da categoria e o consolidado refletem imediatamente o novo parâmetro (`Assessor = 5.339,60` em vez de `4.576,80`)
- **E** quando o usuário aciona "Restaurar padrão da planilha", todos os parâmetros retornam exatamente aos valores originais da planilha (`Assessor = 4.576,80`)

---

### US-005 — Persistência local e portabilidade de dados (JSON e CSV)

Como assessor, quero que minhas operações fiquem salvas automaticamente no navegador e possam ser exportadas ou importadas como arquivo de backup (JSON) ou planilha tabular (CSV).

#### AC-013 — Persistência automática em armazenamento local versionado

- **Dado** um conjunto de operações e metadados de relatório cadastrados pelo usuário
- **Quando** o estado é salvo no adapter de armazenamento (`localStorage`) e posteriormente restaurado em uma nova instância do store
- **Então** todas as operações, categorias, valores e metadados são recuperados integralmente com os mesmos resultados calculados
- **E** se o conteúdo armazenado estiver corrompido ou ilegível, o sistema faz recuperação segura para estado inicial sem travar

#### AC-014 — Exportação/importação de backup JSON e exportação CSV

- **Dado** operações cadastradas no sistema
- **Quando** o usuário exporta os dados em JSON e importa esse arquivo em um estado limpo
- **Então** o estado restaurado reproduz 100% das operações e do Total Consolidado original, enquanto arquivos JSON inválidos ou com schema incompatível são rejeitados com erro legível preservando o estado atual
- **E** quando exporta em CSV, o arquivo gerado contém cabeçalho completo (`Categoria;Cliente;Produto;Valor;Taxa;Receita Bruta;Impostos BTG;Impostos Pace;Líquido;Assessor`) e todas as linhas calculadas formatadas para abertura direta em Excel `pt-BR`

---

### US-006 — Visualização gráfica da produção e decomposição tributária

Como gestor ou assessor, quero enxergar visualmente de onde vem minha produção e como a Receita Bruta se divide entre Impostos BTG, Retenção BTG, Impostos Pace, Margem Pace e Comissão do Assessor.

#### AC-015 — Séries de dados consistentes para os gráficos interativos

- **Dado** um conjunto de operações calculadas (ou estado vazio com `0` operações)
- **Quando** o módulo analítico gera os dados dos gráficos (distribuição por categoria, decomposição/cascata da Receita Bruta e ranking de clientes/produtos)
- **Então** a soma das parcelas da decomposição (`Impostos BTG + Retenção BTG + Impostos Pace + Margem Pace + Assessor`) é exatamente igual à `Receita Bruta Total` (tolerância `< 1e-9`) e a soma dos percentuais por categoria com produção positiva fecha em `100%`
- **E** quando não há operações (`Receita Bruta = 0`), todos os percentuais retornam `0` sem `NaN` ou `Infinity`

#### AC-018 — Seletor de Período (Mês/Ano), registro explícito de mês e gráfico em linha anual

- **Dado** operações lançadas no painel atual e o seletor de período Mês/Ano no cabeçalho (lista de seleção sem digitação manual) acompanhado do botão `Registrar Mês`
- **Quando** o usuário seleciona o mês e ano desejados e aciona `Registrar Mês` (podendo repetir para outros meses do ano ou remover um mês registrado)
- **Então** somente os meses explicitamente registrados vão para o histórico anual (`monthlyHistory`) e para o gráfico em linha de `12` meses (`Jan` a `Dez`), exibindo total anual, média nos meses ativos e melhor mês sem misturar lançamentos não registrados
- **E** o gráfico em linha SVG renderiza a curva anual mês a mês no `Resultado Consolidado` e no `Relatório Final`, preservando os meses registrados ao limpar operações para iniciar um novo mês e no backup/restauração JSON e `localStorage`

---

### US-007 — Relatório final executivo exportável e imprimível

Como assessor ou gestor, quero abrir uma visão de relatório executivo consolidado (com cabeçalho, KPIs, gráficos, tabela por categoria, detalhamento de operações e notas tributárias) pronta para imprimir ou salvar como PDF diretamente pelo navegador.

#### AC-016 — Montagem completa do relatório final executivo

- **Dado** operações cadastradas e metadados do relatório (título, assessor, período de referência e data de emissão)
- **Quando** o relatório final é gerado
- **Então** o modelo do relatório contém: cabeçalho de identificação, KPIs consolidados, tabela resumo das 5 categorias idêntica à aba `Resultado`, listagem detalhada de operações por categoria, referência das alíquotas BTG aplicadas e obrigatoriamente o aviso `* Projeção aproximada de impostos` junto às 2 notas oficiais do PDF BTG

## Fora de escopo

- Backend, banco de dados na nuvem, login/autenticação e controle de acesso multiusuário.
- Importação direta de arquivos binários `.xlsx` ou `.pdf` via upload no navegador na v1.
- Emissão de documentos fiscais oficiais ou substituição de apuração contábil/tributária.
- Alteração dos arquivos originais `Acompanhamento de Produção -  João.xlsx` e `Tributação por Produto.pdf`.

## Suposições

| ID | Suposição | Status | Resolução |
|---|---|---|---|
| ASM-001 | A precisão numérica interna mantém ponto flutuante completo nos cálculos e somatórios (igual ao Excel, onde `4576,80 + 104,552 = 4681,352`), aplicando arredondamento para 2 casas decimais (`R$ 4.681,35`) apenas na exibição visual. | confirmada | Confirmada pelo cliente em 2026-12-16 (`ask_question` A7). |
| ASM-002 | A aplicação é 100% estática client-side (HTML/CSS/JS ES Modules puro), sem backend nem banco remoto, utilizando `localStorage` para persistência automática e arquivos JSON/CSV para backup e portabilidade. | confirmada | Confirmada pelo cliente em 2026-12-16 (`ask_question` A7). |
| ASM-003 | Os campos `Cliente` e `Produto` podem ficar em branco sem impedir o cálculo da linha (mantendo compatibilidade com as linhas de exemplo da planilha original onde apenas `Valor` e `Fee/Corretagem` estavam preenchidos). | confirmada | Confirmada pelo cliente em 2026-12-16 (`ask_question` A7). |
| ASM-004 | O aviso `* Projeção aproximada de impostos` (célula `B1` da planilha) e as duas notas de rodapé do PDF BTG (`*` ISS corretagem 2%–5% e `**` possíveis mudanças tributárias) aparecem permanentemente no sistema e no relatório final impresso. | confirmada | Confirmada pelo cliente em 2026-12-16 (`ask_question` A7). |
| ASM-005 | Na decomposição analítica/gráfica, a diferença `Líquido - Assessor` representa a margem líquida retida pelo escritório (Pace Capital) e `(Receita Bruta - Impostos BTG) - Base Repasse Pace` representa a parcela retida pelo BTG. | confirmada | Confirmada pelo cliente em 2026-12-16 (`ask_question` A7). |

## Perguntas em aberto

| ID | Pergunta | Status | Resposta |
|---|---|---|---|
| Q-001 | **Alíquota BTG por produto do PDF vs alíquota fixa da aba:** Ao lançar uma operação em uma das 5 abas, devemos manter a alíquota padrão da planilha (4,65% RF/COE, 6,65% RV, 9,65% Estruturadas) e permitir selecionar opcionalmente um produto do catálogo PDF (aplicando sua alíquota automaticamente, incluindo toggle de ISS RJ 2% ↔ SP 5% na corretagem), ou manter as alíquotas estritamente fixas por aba e deixar o PDF apenas como consulta/simulador separado? | respondida | Padrão da aba + seleção opcional de produto do PDF (aplica alíquota do produto e permite toggle de ISS RJ 2% vs SP 5% na corretagem). |
| Q-002 | **Produtos extras do PDF (`Fundos`, `Câmbio`, `Previdência`, `Seguro de Vida`):** Devemos manter apenas as 5 categorias da planilha no lançamento de produção (com todos os 17 produtos do PDF disponíveis na aba/tabela de Tributação por Produto) ou criar também abas de lançamento para Fundos, Câmbio, Previdência e Seguro de Vida (caso positivo, quais seriam os percentuais de Repasse BTG e Split do Assessor)? | respondida | Manter apenas as 5 categorias oficiais da planilha no acompanhamento de produção e exibir todos os 17 produtos do PDF na aba de Tributação por Produto. |
| Q-003 | **Edição de parâmetros (Repasse BTG, Imposto Pace 20%, Split do Assessor 60%/40%):** O usuário deve poder customizar esses percentuais em um painel de configurações (com botão "Restaurar padrão da planilha") ou eles devem ficar bloqueados como constantes exatas da planilha? | respondida | Permitir editar Repasse BTG, Imposto Pace (20%) e Split do Assessor (60%/40%) em um painel de parâmetros, com botão "Restaurar padrão da planilha". |
| Q-004 | **Tecnologia dos gráficos:** Prefere gráficos 100% nativos em SVG puro (zero dependências externas, 100% offline e vetorial nítido na impressão PDF) ou prefere usar Chart.js via CDN? | respondida | Gráficos 100% nativos em SVG puro (zero dependências externas, funciona offline e imprime em PDF com nitidez vetorial). |
| Q-005 | **Metadados extras de período e assessor:** Além das colunas originais da planilha (`Cliente`, `Produto`, `Valor`, `Fee/Corretagem`), podemos incluir campos opcionais de `Data da operação`, `Nome do Assessor` e `Mês/Período de referência` para compor o cabeçalho do relatório final e filtros por período? | respondida | Incluir campos opcionais de Data da operação, Nome do Assessor e Mês/Período de referência para o cabeçalho do relatório e filtros. |
| Q-006 | **Identidade visual e tema:** Prefere tema executivo financeiro escuro/elegante inspirado na Pace Capital (azul-marinho profundo + grafite + detalhes dourados/esmeralda na tela, convertendo automaticamente para fundo branco de alto contraste na impressão `@media print`) ou prefere interface predominantemente clara (light mode) desde a tela principal? | respondida | Tema claro executivo (padrão Pace Capital/Ritmo): fundo `#f1f5f9`, cards `#ffffff` com borda `#e2e8f0`, navbar/botões em gradiente azul-marinho (`#071226 -> #0a1b37 -> #16386b`), texto `#0a1b37`/`#64748b`, acento `#1d4ed8`, detalhes sutis dourado `#9a7b2c`/`#c9a84c`, status verde `#059669` e vermelho `#dc2626`, fontes `Outfit` (títulos) + `Inter` (UI/números), e PDF sempre fundo branco. |

## Documentos relacionados

[PRD](prd.md) · [ADR](adr.md) · [TDD](design.md) · [Tarefas](tasks.md) · [Pesquisa](research.md)
