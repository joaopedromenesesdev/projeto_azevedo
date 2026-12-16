<!-- onp-spec:documentation-contract=v1 -->

# Pesquisa de produto: Importação Automática de Fundos (Power BI BTG)

> feature: importacao-fundos
> status: revisado

[PRD](prd.md) · [ADR](adr.md) · [TDD](design.md) · [Spec](spec.md) · [Tarefas](tasks.md)

## Pergunta e hipótese

- **Pedido investigado:** Permitir subir o CSV exportado do Power BI do BTG (`Base de Fundos Assessor`) para lançar automaticamente os fundos com receita mensalizada (`ROA ADM / 12`), descartando totais/filtros e não atribuindo resultado a fundos sem ROA.
- **Hipótese falsificável:** Um parser RFC 4180 puro em JavaScript consegue ingerir o arquivo CSV real exportado do Power BI BTG (com BOM UTF-8, linha de total, linha vazia e rodapé multilinhas entre aspas) com 100% de precisão numérica frente aos valores auditados manualmente na planilha-base (`Bruto ≈ R$ 940,7696`, `Líquido ≈ R$ 702,5668`), sem nenhuma dependência externa e em `< 50 ms`.
- **Decisão informada pela pesquisa:** Definir o contrato exato de colunas, as regras de descarte de linhas sintéticas do Power BI, a opção de parsing zero-dependência vs biblioteca externa e a UX de prevenção contra duplicação ao reimportar o arquivo mensal.

## Concorrentes e alternativas

| Produto / alternativa | Comportamento observado | Fonte primária | Data da consulta | Limitações |
|---|---|---|---|---|
| **Fluxo manual atual (Excel + Power BI BTG)** | Assessor exporta `Base de Fundos Assessor (admin)` do Power BI, filtra manualmente os fundos sem ROA, divide `ROA ADM / 12`, aplica `6,65%` BTG e `20%` Pace linha a linha | Inspeção direta de `Base de Fundos Assessor (admin).xlsx` e `Tributação por Produto.pdf` no workspace | 2026-12-16 | Lento, propenso a erro humano e risco crítico de somar a linha de TOTAL (`R$ 11.071.516,78`) duplicando o volume |
| **Parser RFC 4180 puro em `src/core/` (proposta)** | Máquina de estados determinística em ES Modules, suportando BOM UTF-8, aspas multilinhas, descarte de linha sem `Fundo` e bloco `"Filtros aplicados:..."`, sem dependências externas | Especificação IETF RFC 4180 + inspeção real do arquivo do cliente | 2026-12-16 | Focado em CSV exportado pelo Power BI (não lê `.xlsx` binário diretamente) |
| **PapaParse via CDN** | Biblioteca JS madura de parsing CSV com suporte a RFC 4180 | Documentação pública PapaParse (conhecimento técnico; sem dependência npm no projeto) | 2026-12-16 | Exige rede/CDN, contraria arquitetura offline-first de `src/core/` (`ADR-001`) e dificulta testes Node sem `node_modules` |
| **Fazer nada (manter apenas 5 categorias)** | Fundos continuam fora do sistema web | [prd.md](../acompanhamento-producao/prd.md) (`Q-002`) | 2026-12-16 | Deixa receita recorrente mensal de fundos fora do consolidado e do relatório executivo |

## Evidências e dados

- **Fonte primária auditada:** `Base de Fundos Assessor (admin).xlsx` (fornecido pelo cliente no repositório) e `Tributação por Produto.pdf` (tabela oficial BTG).
- **Amostra real observada (1 carteira completa de assessor, 2026-12-16):**
  - Total de linhas no arquivo: `38` linhas (1 cabeçalho + `34` fundos + `1` linha de TOTAL + `1` linha em branco + `1` bloco multilinhas `"Filtros aplicados:..."`).
  - Colunas exatas: `ROA ADM`, `ROA PERF`, `Fundo`, `Valor Alocado`, `Qtd Cotistas`, `Categoria`, `Liquidez Max`, `ISIN`.
  - **21 fundos com `ROA ADM > 0`** → soma do `Valor Alocado` dos elegíveis = `R$ 7.737.136,80`; soma de `Receita Bruta mensal (Valor × ROA ADM / 12)` = `R$ 940,7696296667`; `Impostos BTG (6,65%)` = `R$ 62,5611803728`; `Repasse Pace (100%)` = `R$ 878,2084492938`; `Impostos Pace (20%)` = `R$ 175,6416898588`; `Líquido Pace` = `R$ 702,5667594351`.
  - **13 fundos com `ROA ADM` vazio** (FIIs, FIPs, Fiagro, Fundos sem rebate) → soma do `Valor Alocado` = `R$ 3.334.379,98`, que somados aos `R$ 7.737.136,80` fecham exatamente os `R$ 11.071.516,78` da linha de TOTAL do Power BI!
  - **Caso unitário de prova:** Linha 2 (`ABS HIDRA FIC FM PCO`): `Valor Alocado = 43202.1`, `ROA ADM = 0.0018`, `ROA/12 = 0.00015`, `Receita Bruta = 6.480315`, `Impostos BTG (6,65%) = 0.4309409475`, `Repasse Pace (100%) = 6.0493740525`, `Impostos Pace (20%) = 1.2098748105`, `Líquido = 4.839499242`, `Assessor (50%) = 2.419749621`.
  - **Alíquota BTG confirmada no PDF:** `Banco BTG Pactual S.A. · Fundos · Taxa Adm Fundos (RJ)` e `Rebate de Fundos (RJ)` = `PIS 0,65% + COFINS 4,00% + ISS 2,00% = 6,65%`.
- **Dados ausentes / lacunas:** Não há amostra de múltiplos assessores ou histórico de quantas vezes por mês o CSV é reimportado; o impacto em tempo economizado por mês é estimado (a medir após uso real).

## Viabilidade matemática e estatística

- **Verificação algébrica (sem amostra estatística inferencial — cálculo determinístico contábil):**
  - Para cada fundo elegível $i$ com $\text{ROA}_i > 0$ e $\text{Valor}_i \ge 0$:
    - $B_i = \text{Valor}_i \cdot \frac{\text{ROA}_i}{12}$
    - $T_{\text{BTG},i} = B_i \cdot 0{,}0665$
    - $R_i = (B_i - T_{\text{BTG},i}) \cdot 1{,}00$
    - $T_{\text{Pace},i} = R_i \cdot 0{,}20$
    - $L_i = R_i - T_{\text{Pace},i} = B_i \cdot (1 - 0{,}0665) \cdot 0{,}80 = B_i \cdot 0{,}7468$
    - $A_i = L_i \cdot s$, onde $s \in [0, 1]$ é o `% do Assessor` informado pelo usuário.
  - Verificação de fechamento na amostra real: $940{,}7696296667 \times 0{,}7468 = 702{,}5667594351$ (erro $< 10^{-12}$).
- **Custo/benefício:**
  - Custo de implementação: único (módulo puro + UI + testes), custo operacional recorrente = `R$ 0,00` (100% client-side, zero infraestrutura/API).
  - Benefício líquido: elimina 100% do lançamento manual de 21+ linhas mensais e previne erro grave de inclusão da linha de TOTAL (`R$ 11,07 mi`).

## Proposta e alternativas ao pedido

- **Recomendação adotada:** Implementar `src/core/funds-csv-importer.js` com parser RFC 4180 próprio + inclusão da 6ª categoria `Fundos` integrada ao consolidado, gráficos e relatório, adicionando também uma área secundária de "Colar CSV" além do upload `.csv` e opção explícita de **Substituir lançamentos anteriores de Fundos** (padrão) vs **Acrescentar**, prevenindo duplicações acidentais.
- **Alinhamento com regras anteriores:** A inclusão da 6ª categoria substitui a restrição `Q-002` de `acompanhamento-producao`, já expressamente autorizada pelo cliente em 2026-12-16.

## Decisão e experimento

- **Resposta literal do cliente (2026-12-16, chat do projeto):** Autorizou expressamente a inclusão da 6ª categoria `Fundos` em `categories.js`, no `Resultado Consolidado`, nos gráficos e no `Relatório Final`, preservando as 5 categorias originais, e definiu todas as fórmulas e filtros obrigatórios.
- **Experimento de validação:** Importar o CSV real gerado a partir de `Base de Fundos Assessor (admin).xlsx` tanto na suíte automatizada (`npm test` + `onp-spec verify importacao-fundos`) quanto visualmente no navegador, conferindo `21` fundos importados, `13` ignorados sem ROA, `1` linha de total descartada, `Receita Bruta ≈ R$ 940,77`, `Líquido ≈ R$ 702,57` e renderização limpa no Dashboard, Gráficos e Relatório Final A4.
