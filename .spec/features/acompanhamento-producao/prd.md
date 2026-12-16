<!-- onp-spec:documentation-contract=v1 -->

# PRD: Acompanhamento de Produção e Tributação

> feature: acompanhamento-producao
> status: revisado

[ADR](adr.md) · [TDD](design.md) · [Spec](spec.md) · [Tarefas](tasks.md) · [Pesquisa](research.md)

## Pedido original do cliente

> Pegar toda a base de cálculos da planilha de Excel e tributação por produto e aplicar em um sistema web em HTML, CSS e JS com inputs, outputs e relatório final com dados e gráficos.

- **Origem:** Solicitação direta do cliente no chat do projeto (`projeto_azevedo` / Pace Capital).
- **Data do pedido:** 2026-12-16.
- **Arquivos-fonte fornecidos (somente leitura):**
  1. `Acompanhamento de Produção -  João.xlsx` (6 abas: `Renda Fixa Terceiros`, `Renda Fixa BTG`, `Renda Variável`, `Op. Estruturadas`, `COE` e `Resultado`).
  2. `Tributação por Produto.pdf` (tabela oficial de alíquotas BTG: PIS, COFINS, ISS e Total para 17 linhas de produtos em 4 entidades BTG + 2 notas de rodapé).

## Problema, público e contexto

### Separação entre palavras do cliente e interpretação técnica

- **O que o cliente pediu (literal):** Transformar toda a lógica de cálculo da planilha de acompanhamento de produção e da tabela de tributação por produto em uma aplicação web em HTML, CSS e JavaScript puro, com entradas (inputs), saídas em tempo real (outputs) e relatório final com dados e gráficos (exportável/imprimível).
- **Interpretação da equipe:** Assessores de investimentos e gestores da Pace Capital hoje registram operações em uma planilha Excel manual com 5 abas de lançamento (limitadas a 96 linhas fixas por aba, linhas 5 a 100) e 1 aba consolidada (`Resultado`), enquanto consultam separadamente um PDF estático para verificar alíquotas de PIS/COFINS/ISS por entidade e filial (RJ/SP). Esse processo manual favorece erros ao copiar fórmulas, impede visão analítica consolidada (KPIs de volume, receita bruta, carga tributária BTG vs Pace, margem líquida do escritório e participação por cliente/produto), dificulta simulações de impacto tributário (ex.: variação de ISS RJ 2% vs SP 5% na corretagem) e não gera um relatório executivo limpo pronto para impressão/PDF.

### Público-alvo

1. **Assessor de investimentos (usuário primário):** Lança operações do mês, acompanha sua comissão acumulada em tempo real por categoria e gera fechamento mensal.
2. **Gestor / sócio Pace Capital (usuário secundário):** Analisa produção total, receita bruta, carga tributária estimada (BTG e Pace), resultado líquido do escritório e distribuição por produto/cliente via gráficos e relatório final.

## Resultados desejados e métricas

| Resultado para o cliente | Linha de base observada | Meta | Período / método de medição | Fonte |
|---|---|---|---|---|
| Fidelidade matemática 100% às fórmulas da planilha Excel | Planilha Excel `Acompanhamento de Produção -  João.xlsx` (ex.: RF Terceiros = R$ 4.576,80; RV = R$ 104,552; Total = R$ 4.681,352) | Divergência `= 0,00` (tolerância IEEE-754 `< 1e-9`) em 100% dos casos de prova | A cada execução de `node --test` e `onp-spec verify` | Planilha-base inspecionada em 2026-12-16 |
| Cobertura integral do catálogo tributário BTG | PDF estático com 17 produtos em 4 entidades e 2 notas de rodapé | 100% (17/17) produtos e 2/2 notas pesquisáveis e auditados por teste | Validação automatizada em `tests/tax-catalog.test.js` | `Tributação por Produto.pdf` inspecionado em 2026-12-16 |
| Agilidade de lançamento e visão gerencial | Planilha sem gráficos e com preenchimento manual em 6 abas | Atualização de outputs e gráficos em `< 50 ms` após qualquer edição; geração de relatório imprimível em 1 clique | Medição em navegador desktop moderno com até 500 operações | Lacuna de telemetria real de uso (a validar com o assessor após v1) |
| Portabilidade sem custo de infraestrutura | Arquivo `.xlsx` + `.pdf` locais | 100% funcional localmente no navegador (HTML/CSS/JS ES Modules puro), com backup JSON e exportação CSV | Teste manual + testes automatizados de serialização | Restrição arquitetural do cliente |

> **Lacuna registrada:** Não há métricas históricas de tempo médio gasto pelo assessor preenchendo o Excel atual nem volume mensal típico de operações por assessor. O experimento de validação pós-v1 consiste em rodar um fechamento mensal real comparando o total gerado pela aplicação contra a planilha do mês.

## Requisitos e prioridades

| Requisito | Palavras do cliente / origem | Prioridade | Critérios na spec |
|---|---|---|---|
| Motor de cálculo fiel às 5 categorias da planilha (RF Terceiros, RF BTG, RV, Op. Estruturadas, COE) | "toda a base de cálculos da planilha de Excel" | P0 (Obrigatório) | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006 |
| Consolidação de resultados por categoria e total geral | "outputs em tempo real" + aba `Resultado` | P0 (Obrigatório) | AC-007 |
| Catálogo tributário completo do PDF BTG (4 entidades, 17 produtos, RJ/SP, PIS/COFINS/ISS/Total, notas) | "tributação por produto" (`Tributação por Produto.pdf`) | P0 (Obrigatório) | AC-008, AC-009 |
| Gestão de operações (inputs, CRUD, filtros, busca, cenário de exemplo da planilha e parâmetros configuráveis) | "com inputs, outputs" + decisão Q-003/Q-005 | P0 (Obrigatório) | AC-010, AC-011, AC-012, AC-017 |
| Persistência local (`localStorage`) + exportar/importar JSON e exportar CSV | Requisitos de robustez operacional no navegador | P1 (Alta) | AC-013, AC-014 |
| Gráficos interativos de produção, composição de receita e tributos | "com dados e gráficos" | P0 (Obrigatório) | AC-015 |
| Relatório final executivo exportável e imprimível (`@media print` / PDF) | "relatório final exportável/imprimível" | P0 (Obrigatório) | AC-016 |

## Escopo e exclusões

### No escopo (v1)

- Aplicação web estática em **HTML5, CSS3 e JavaScript puro (ES Modules)**, sem framework e sem etapa de build obrigatória.
- Motor de cálculo puro desacoplado do DOM, importável tanto pelo navegador quanto pelo `node --test`.
- Lançamento e cálculo em tempo real nas 5 categorias oficiais da planilha (sem limite artificial de 96 linhas por categoria).
- Painel consolidado (KPIs de Volume, Receita Bruta, Impostos BTG, Base Repasse Pace, Impostos Pace aprox., Líquido Pace e Comissão Assessor).
- Catálogo tributário completo e pesquisável baseado em `Tributação por Produto.pdf`, com detalhamento PIS / COFINS / ISS / Total, filial (RJ/SP), entidade BTG e notas oficiais.
- Persistência local automática (`localStorage`), importação/exportação de JSON e exportação CSV.
- Gráficos interativos da distribuição de receita/comissão por categoria e da cascata (waterfall/composição) de impostos e repasses.
- Relatório final executivo com layout otimizado para impressão/exportação em PDF via navegador (`@media print`).

### Fora de escopo (v1)

- Backend, banco de dados remoto, autenticação de usuários ou multi-tenancy na nuvem.
- Integração direta via API com sistemas do BTG Pactual ou leitura automática de arquivos `.xlsx`/`.pdf` em tempo de execução no navegador.
- Emissão de nota fiscal, apuração contábil oficial ou substituição de parecer fiscal (mantém-se o aviso oficial `* Projeção aproximada de impostos`).
- Edição dos arquivos-fonte locais (`Acompanhamento de Produção -  João.xlsx` e `Tributação por Produto.pdf`).

## Regras de produto e domínios

- **Domínio único inicial:** `acompanhamento-producao` (não há PRDs ou ADRs anteriores neste repositório).
- **Invariantes matemáticos (extraídos da planilha-base):**
  1. `Receita Bruta = Valor × Taxa` (onde `Taxa` é `Fee` em RF Terceiros, RF BTG, Op. Estruturadas e COE, e `Corretagem` em Renda Variável).
  2. `Impostos BTG = Receita Bruta × Alíquota BTG` (`4,65%` em RF Terceiros, RF BTG e COE; `6,65%` em Renda Variável; `9,65%` em Op. Estruturadas).
  3. `Base Repasse Pace = (Receita Bruta - Impostos BTG) × Percentual de Repasse` (`50%` em RF Terceiros, Op. Estruturadas e COE; `100%` em RF BTG; `70%` em Renda Variável).
  4. `Impostos Pace (aprox.) = Base Repasse Pace × 20%`.
  5. `Líquido = Base Repasse Pace - Impostos Pace (aprox.)`.
  6. `Assessor = Líquido × Percentual Assessor` (`60%` em RF Terceiros, RF BTG e COE; `40%` em Renda Variável e Op. Estruturadas).
  7. `Resultado Consolidado = Σ Assessor(categoria)` somado com precisão de ponto flutuante completa, sem arredondamento intermediário por linha.
- **Invariantes constitucionais:** [P-001](../../constituicao.md) (todo requisito tem prova executável via `onp-spec verify` e `audit --ci`) e [P-002](../../constituicao.md) (nenhum segredo em código).

## Dependências, riscos e suposições

- **Dependências:** Navegador moderno com suporte a ES Modules (Chrome/Edge/Firefox/Safari atuais) e Node.js ≥ 18 apenas para testes automatizados (`node --test`) e motor `onp-spec`.
- **Riscos principais:**
  1. Divergência tributária entre a alíquota fixa da planilha e casos específicos do PDF (ex.: `Colocação/Distribuição de Título - Renda Fixa` em SP tem 9,65% vs 4,65% padrão da aba RF; ISS de corretagem pode subir de 2% para 5% em SP). Ver `Q-001` na [spec](spec.md).
  2. Expectativa sobre produtos presentes no PDF mas ausentes na planilha (`Fundos`, `Câmbio`, `Previdência`, `Seguro de Vida`), para os quais não há repasse/split documentado. Ver `Q-002` na [spec](spec.md).
  3. Uso offline vs dependência de CDN para gráficos. Ver `Q-004` na [spec](spec.md) e análise em [research.md](research.md).
- **Suposições vinculadas:** `ASM-001` a `ASM-005` registradas em [spec.md](spec.md).

## Validação com o cliente

Todas as perguntas (`Q-001` a `Q-006`) foram respondidas e todas as suposições (`ASM-001` a `ASM-005`) foram confirmadas explicitamente pelo cliente via ferramenta nativa de perguntas em **2026-12-16**.

| Pergunta / Suposição | Opções principais | Resposta literal | Origem | Data |
|---|---|---|---|---|
| Q-001 (Alíquota por produto do PDF vs fixa da aba) | (A) Padrão da aba + seleção opcional de produto do PDF / toggle ISS RJ↔SP · (B) Alíquota fixa da aba apenas | `Padrão da aba + seleção opcional de produto do PDF (aplica alíquota do produto e permite toggle de ISS RJ 2% vs SP 5% na corretagem)` | Ferramenta nativa `ask_question` (A1) | 2026-12-16 |
| Q-002 (Produtos extras do PDF: Fundos, Câmbio, Previdência, Seguro) | (A) Apenas 5 categorias da planilha + catálogo completo de consulta · (B) Incluir novas categorias | `Manter apenas as 5 categorias oficiais da planilha no acompanhamento de produção e exibir todos os 17 produtos do PDF na aba de Tributação por Produto` | Ferramenta nativa `ask_question` (A2) | 2026-12-16 |
| Q-003 (Edição de repasses e splits) | (A) Editáveis em painel de parâmetros com restaurar padrão · (B) Fixos conforme planilha | `Permitir editar Repasse BTG, Imposto Pace (20%) e Split do Assessor (60%/40%) em um painel de parâmetros, com botão "Restaurar padrão da planilha"` | Ferramenta nativa `ask_question` (A3) | 2026-12-16 |
| Q-004 (Gráficos) | (A) SVG/Canvas puro 100% offline · (B) Chart.js via CDN | `Gráficos 100% nativos em SVG puro (zero dependências externas, funciona offline e imprime em PDF com nitidez vetorial)` | Ferramenta nativa `ask_question` (A4) | 2026-12-16 |
| Q-005 (Metadados de data/assessor/período) | (A) Incluir campos opcionais · (B) Manter estritamente colunas da planilha | `Incluir campos opcionais de Data da operação, Nome do Assessor e Mês/Período de referência para o cabeçalho do relatório e filtros` | Ferramenta nativa `ask_question` (A5) | 2026-12-16 |
| Q-006 (Identidade visual) | Tema executivo claro Pace Capital / Ritmo | `Tema claro executivo (padrão Pace Capital/Ritmo): fundo #f1f5f9, cards #ffffff com borda #e2e8f0, navbar/botões/login em gradiente azul-marinho (#071226 -> #0a1b37 -> #16386b), texto #0a1b37/#64748b, acento #1d4ed8, detalhes sutis dourado #9a7b2c/#c9a84c, status verde #059669 e vermelho #dc2626, fontes Outfit (títulos) + Inter (UI/números), e PDF sempre fundo branco.` | Ferramenta nativa `ask_question` (A6) | 2026-12-16 |
| ASM-001 a ASM-005 | Confirmação das 5 suposições da spec | `Confirmo todas as 5 suposições (ASM-001 a ASM-005) conforme documentado na spec` | Ferramenta nativa `ask_question` (A7) | 2026-12-16 |
