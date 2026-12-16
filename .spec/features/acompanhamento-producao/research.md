<!-- onp-spec:documentation-contract=v1 -->

# Pesquisa de produto: Acompanhamento de Produção e Tributação

> feature: acompanhamento-producao
> status: revisado

[PRD](prd.md) · [ADR](adr.md) · [TDD](design.md) · [Spec](spec.md) · [Tarefas](tasks.md)

## Pergunta e hipótese

- **Pedido investigado:** Transformar a planilha `Acompanhamento de Produção -  João.xlsx` e o documento `Tributação por Produto.pdf` em uma aplicação web em HTML, CSS e JS puro com inputs, outputs em tempo real, gráficos e relatório final exportável/imprimível.
- **Decisões que esta pesquisa informa:**
  1. Como conciliar o modelo simplificado das 5 abas da planilha com os 17 produtos e 4 entidades do PDF tributário sem perder fidelidade matemática.
  2. Qual abordagem técnica adotar para gráficos interativos e relatório PDF mantendo simplicidade (HTML/CSS/JS puro, sem build) e compatibilidade com uso offline/local.
  3. Como estruturar a arquitetura para que 100% das fórmulas sejam provadas automaticamente por `node --test`.
- **Hipótese falsificável:** Uma aplicação estática em HTML/CSS/JS puro (ES Modules) com motor de cálculo desacoplado, catálogo tributário estruturado em JS e gráficos nativos em SVG/Canvas entrega fidelidade matemática 100% idêntica à planilha, funciona sem servidor/internet (quando servida localmente ou via hospedagem estática) e elimina erros de fórmula manual sem introduzir custo recorrente de infraestrutura ou manutenção de build.

## Concorrentes e alternativas

| Produto / alternativa | Comportamento observado | Fonte primária | Data da consulta | Limitações |
|---|---|---|---|---|
| **Planilha Excel atual** (`Acompanhamento de Produção -  João.xlsx`) + PDF estático (`Tributação por Produto.pdf`) | 5 abas de lançamento (linhas 5–100 fixas) + 1 aba `Resultado`; 2 operações de exemplo pré-preenchidas (RF Terceiros = R$ 4.576,80; RV = R$ 104,552; Total = R$ 4.681,352); sem gráficos, sem validação de entrada, sem consulta integrada de tributos | Inspeção direta dos arquivos locais fornecidos pelo cliente | 2026-12-16 | Fórmulas vulneráveis a sobrescrita acidental; limite de 96 linhas; consulta manual ao PDF; relatório visual inexistente |
| **Aplicação web estática HTML/CSS/JS puro (ES Modules) com gráficos SVG nativos** | Zero dependências externas em runtime; funciona offline; motor JS puro testável direto no `node --test`; relatório imprimível via CSS `@media print` | Especificação HTML5/ES2022 + Node.js Test Runner (`node --test`) | 2026-12-16 | Gráficos avançados (zoom complexo, animações pesadas) exigem código próprio, embora barras horizontais, rosca/donut e cascata (waterfall) em SVG sejam simples e nítidos na impressão |
| **Aplicação web estática HTML/CSS/JS puro + biblioteca de gráficos via CDN (ex.: Chart.js)** | Gráficos interativos prontos via `<canvas>` e CDN externa; exige internet (ou arquivo vendorizado localmente) | Documentação padrão de integração CDN em páginas estáticas | 2026-12-16 | Dependência externa sujeita a bloqueio corporativo/offline; `<canvas>` pode perder nitidez na impressão PDF comparado a SVG vetorial |
| **SPA com framework e build (React/Vite/Next.js) + backend** | Ecosistema rico para apps multiusuário | Padrão de mercado | 2026-12-16 | Contraria explicitamente a restrição do cliente ("HTML, CSS e JS puro", sem framework nem build obrigatório) e eleva custo de manutenção |

## Evidências e dados

### 1. Inventário completo extraído de `Acompanhamento de Produção -  João.xlsx`

- **População / fonte:** 100% das 6 abas e todas as fórmulas extraídas diretamente do XML interno (`xl/worksheets/sheet1.xml` a `sheet6.xml`) em 2026-12-16 (leitura integral, sem amostragem).
- **Aviso comum (`B1` nas abas 1 a 5):** `* Projeção aproximada de impostos`.
- **Estrutura de colunas (`B4:J4`):** `Cliente`, `Produto`, `Valor`, `Fee` (ou `Corretagem` na aba `Renda Variável`), `Receita Bruta`, `Impostos BTG`, `Impostos Pace (aprox.)`, `Líquido`, `Assessor`.
- **Capacidade atual:** Linhas `5` a `100` (96 operações/aba) com total em `J101 = SUM(J5:J100)`.

| Aba | Nome exibido (`B3`) | Col. E | Alíquota BTG (`G`) | Repasse BTG→Pace (`H`/`I`) | Imposto Pace (`H`) | Split Assessor (`J`) | Valor exemplo na planilha |
|---|---|---|---|---|---|---|---|
| `Renda Fixa Terceiros` | Renda Fixa Terceiros | Fee | `4,65%` (`=F*4.65%`) | `50%` (`/2`) | `20%` (`=((F-G)/2)*20%`) | `60%` (`=I*60%`) | `Valor=1.000.000`, `Fee=2%` → `F=20.000`, `G=930`, `H=1.907`, `I=7.628`, `J=4.576,80` |
| `Renda Fixa BTG` | Renda Fixa BTG | Fee | `4,65%` (`=F*4.65%`) | `100%` (`F-G`) | `20%` (`=(F-G)*20%`) | `60%` (`=I*60%`) | `0` |
| `Renda Variável` | Renda Variável | Corretagem | `6,65%` (`=F*6.65%`) | `70%` (`*70%`) | `20%` (`=((F-G)*70%)*20%`) | `40%` (`=I*40%`) | `Valor=100.000`, `Corretagem=0,5%` → `F=500`, `G=33,25`, `H=65,345`, `I=261,38`, `J=104,552` |
| `Op. Estruturadas` | Operações Estruturadas | Fee | `9,65%` (`=F*9.65%`) | `50%` (`/2`) | `20%` (`=((F-G)/2)*20%`) | `40%` (`=I*40%`) | `0` |
| `COE` | COE | Fee | `4,65%` (`=F*4.65%`) | `50%` (`/2`) | `20%` (`=((F-G)/2)*20%`) | `60%` (`=I*60%`) | `0` |
| `Resultado` | Resultado Acumulado | — | — | — | — | Soma `C3:C7` | `4.576,80 + 0 + 104,552 + 0 + 0 = 4.681,352` |

### 2. Inventário completo extraído de `Tributação por Produto.pdf`

- **População / fonte:** 100% da página 1 do PDF fornecido pelo cliente, verificado visualmente e via OCR em 2026-12-16 (17 linhas de produto, 4 entidades BTG, 2 notas de rodapé).

| # | Entidade BTG | Mercado | Produto | Filial | PIS | COFINS | ISS | Total |
|---|---|---|---|---|---|---|---|---|
| 1 | Banco BTG Pactual S.A. | Câmbio | Operações de Câmbio | SP | 0,65% | 4,00% | 0% | **4,65%** |
| 2 | Banco BTG Pactual S.A. | Renda Fixa | CDB / CRI / CRA / LCI /LCA | RJ | 0,65% | 4,00% | 0% | **4,65%** |
| 3 | Banco BTG Pactual S.A. | Renda Fixa | COE | RJ | 0,65% | 4,00% | 0% | **4,65%** |
| 4 | Banco BTG Pactual S.A. | Renda Fixa | Debênture | RJ | 0,65% | 4,00% | 0% | **4,65%** |
| 5 | Banco BTG Pactual S.A. | Renda Fixa | Títulos Públicos (NTN, LTN, LTF, etc) | RJ | 0,65% | 4,00% | 0% | **4,65%** |
| 6 | Banco BTG Pactual S.A. | Renda Fixa | Colocação/Distribuição de Título - Renda Fixa | SP | 0,65% | 4,00% | 5% | **9,65%** |
| 7 | Banco BTG Pactual S.A. | Renda Variável | Corretagem BM&F | RJ | 0,65% | 4,00% | 2% | **6,65%** |
| 8 | Banco BTG Pactual S.A. | Renda Variável | Corretagem Bolsa | RJ | 0,65% | 4,00% | 2% | **6,65%** |
| 9 | Banco BTG Pactual S.A. | Renda Variável | Fee de opção estruturada | SP | 0,65% | 4,00% | 5% | **9,65%** |
| 10 | Banco BTG Pactual S.A. | Renda Variável | Fee de Oferta Pública Ações | SP | 0,65% | 4,00% | 5% | **9,65%** |
| 11 | Banco BTG Pactual S.A. | Fundos | Taxa Adm Fundos | RJ | 0,65% | 4,00% | 2% | **6,65%** |
| 12 | Banco BTG Pactual S.A. | Fundos | Rebate de Fundos | RJ | 0,65% | 4,00% | 2% | **6,65%** |
| 13 | BTG Pactual C T V M S.A. | Renda Variável | Corretagem Bolsa | RJ | 0,65% | 4,00% | 2% | **6,65%** |
| 14 | BTG Pactual C T V M S.A. | Renda Variável | Corretagem BM&F | RJ | 0,65% | 4,00% | 2% | **6,65%** |
| 15 | BTG Pactual C T V M S.A. | Renda Variável | Aluguel de Ações (BTC) | SP | 0,65% | 4,00% | 5% | **9,65%** |
| 16 | BTGP Corretora de Seguros | Seguro de Vida | Seguro de Vida | SP | 0,65% | 3,00% | 2% | **5,65%** |
| 17 | BTGP Vida e Prev SA | Fundos | Taxa Adm Previdência | SP | 0,65% | 4,00% | 2% | **6,65%** |

- **Notas de rodapé oficiais:**
  - `* ISS sobre corretagem pode variar de 2% a 5%, conforme município de reconhecimento da receita (RJ ou SP) e nossos melhores esforços serão para tributar a 2%.`
  - `** Mudanças nas regras tributárias podem ocorrer e serão comunicadas.`

### 3. Lacunas e divergências identificadas entre Planilha e PDF

1. **Renda Fixa em SP (Colocação/Distribuição = 9,65%):** O PDF prevê 9,65% (ISS 5%), mas as abas de Renda Fixa do Excel fixam 4,65%.
2. **Corretagem RJ (2% ISS → 6,65%) vs SP (5% ISS → 9,65%):** A nota `*` do PDF alerta para variação de +3 pontos percentuais no ISS; a planilha usa fixo 6,65%.
3. **Aluguel de Ações (BTC) e Oferta Pública de Ações (9,65%):** Estão sob o mercado `Renda Variável` no PDF, mas têm alíquota 9,65% (diferente dos 6,65% da aba `Renda Variável`).
4. **Mercados do PDF ausentes na planilha:** `Câmbio` (4,65%), `Fundos` (6,65%), `Previdência` (6,65%) e `Seguro de Vida` (5,65%) não possuem abas na planilha nem regras documentadas de repasse BTG→Pace ou split do assessor.
5. **Dados ausentes sobre uso real:** Não há telemetria histórica de quantidade de operações/mês nem tempo gasto no Excel — declarado **inconclusivo** até validação em uso real.

## Viabilidade matemática e estatística

- **Unidade de análise:** Valor monetário em reais (BRL, `R$`) e taxas percentuais em fração decimal (`0,02` = `2%`).
- **Verificação algébrica da fórmula unificada:**
  Para qualquer operação com valor $V \ge 0$, taxa $t \in [0, 1]$, alíquota BTG $\tau_{\text{BTG}} \in [0, 1]$, percentual de repasse $r \in [0, 1]$, alíquota Pace $\tau_{\text{Pace}} \in [0, 1]$ e split do assessor $s \in [0, 1]$:
  $$R_{\text{bruta}} = V \cdot t$$
  $$I_{\text{BTG}} = R_{\text{bruta}} \cdot \tau_{\text{BTG}}$$
  $$B_{\text{Pace}} = (R_{\text{bruta}} - I_{\text{BTG}}) \cdot r$$
  $$I_{\text{Pace}} = B_{\text{Pace}} \cdot \tau_{\text{Pace}}$$
  $$L = B_{\text{Pace}} - I_{\text{Pace}}$$
  $$A = L \cdot s$$
  - **Taxa efetiva sobre Receita Bruta (fator multiplicador líquido para o assessor):**
    - RF Terceiros: $(1 - 0{,}0465) \times 0{,}50 \times (1 - 0{,}20) \times 0{,}60 = 0{,}22884$ (`22,884%` da Receita Bruta) → em `R$ 20.000`: `R$ 4.576,80` (exato).
    - RF BTG: $(1 - 0{,}0465) \times 1{,}00 \times 0{,}80 \times 0{,}60 = 0{,}45768$ (`45,768%` da Receita Bruta).
    - Renda Variável (ISS 2%, total 6,65%): $(1 - 0{,}0665) \times 0{,}70 \times 0{,}80 \times 0{,}40 = 0{,}209104$ (`20,9104%` da Receita Bruta) → em `R$ 500`: `R$ 104,552` (exato).
    - Renda Variável (se ISS SP 5%, total 9,65% — sensibilidade da nota `*`): $(1 - 0{,}0965) \times 0{,}70 \times 0{,}80 \times 0{,}40 = 0{,}202384$ (`20,2384%`, queda relativa de `-3,21%` na comissão do assessor).
    - Op. Estruturadas: $(1 - 0{,}0965) \times 0{,}50 \times 0{,}80 \times 0{,}40 = 0{,}14456$ (`14,456%` da Receita Bruta).
    - COE: $(1 - 0{,}0465) \times 0{,}50 \times 0{,}80 \times 0{,}60 = 0{,}22884$ (`22,884%` da Receita Bruta).
- **Custo/benefício de infraestrutura (horizonte 12 meses):**
  - **Custo de hospedagem/runtime (HTML/CSS/JS puro estático):** R$ 0,00 (execução local ou Pages estático gratuito).
  - **Benefício esperado:** Eliminação de erros de fórmula e geração imediata de relatório executivo; ganho quantitativo em horas/mês depende do volume de operações do escritório (não estimado sem coleta real).

## Proposta e alternativas ao pedido

1. **Recomendação principal (compatível com 100% do pedido):**
   - Motor de cálculo unificado com os defaults exatos das 5 categorias da planilha + catálogo completo dos 17 produtos do PDF pesquisável e vinculável opcionalmente ao lançamento (permitindo aplicar a alíquota do produto escolhido ou alternar ISS RJ 2% ↔ SP 5% na corretagem).
   - Gráficos 100% em **SVG puro** (sem CDN externa): zero falhas offline, renderização vetorial nítida na tela e no PDF impresso (`@media print`).
   - Parâmetros de repasse/split/imposto Pace com valores padrão da planilha e modo configurável opcional (com botão "Restaurar padrão").
2. **Alternativas a confirmar com o cliente antes da implementação:**
   - Manter alíquotas estritamente fixas por aba vs permitir override via catálogo do PDF (`Q-001`).
   - Manter apenas as 5 categorias da planilha vs incluir Fundos/Câmbio/Previdência/Seguro como abas adicionais (`Q-002`).
   - Usar Chart.js via CDN vs gráficos SVG puros offline (`Q-004`).

## Decisão e experimento

- **Status:** Decisões confirmadas pelo cliente em **2026-12-16** via ferramenta nativa `ask_question` (`A1`–`A7`):
  - **Alternativa escolhida:** Motor unificado com os 5 presets oficiais da planilha (`Q-002`) + seleção opcional de produto do PDF e toggle ISS RJ 2% ↔ SP 5% (`Q-001`) + painel de parâmetros editáveis com "Restaurar padrão da planilha" (`Q-003`) + gráficos 100% nativos em SVG puro offline (`Q-004`) + campos opcionais de Data, Assessor e Período (`Q-005`) + tema claro executivo Pace Capital/Ritmo (`Q-006`) + confirmação integral de `ASM-001`–`ASM-005`.
- **Experimento de validação pós-implementação:** Carregar os dados de exemplo da planilha (`R$ 4.681,352`) e um mês real de produção do assessor, verificando `R$ 0,00` de diferença no total consolidado e validando a legibilidade do PDF impresso em Chrome/Edge.
