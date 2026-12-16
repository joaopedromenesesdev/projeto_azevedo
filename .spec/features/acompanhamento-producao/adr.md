<!-- onp-spec:documentation-contract=v1 -->

# ADR: Arquitetura Web Estática e Motor de Cálculo Puro

> feature: acompanhamento-producao
> status: revisado

[PRD](prd.md) · [TDD](design.md) · [Spec](spec.md) · [Tarefas](tasks.md) · [Pesquisa](research.md)

## Identificação e contexto

- **Decisão:** ADR-001 — Adotar arquitetura 100% front-end em HTML, CSS e JavaScript puro (ES Modules), com separação estrita entre núcleo de domínio puro (`src/core/`) e interface (`src/ui/`), gráficos vetoriais nativos em SVG (proposta sujeita à confirmação de `Q-004`) e relatório via HTML semântico + `@media print`.
- **Responsável técnico:** Equipe de engenharia (Antigravity / ONP Spec).
- **Data:** 2026-12-16.
- **Domínio:** `acompanhamento-producao`.
- **Requisitos atendidos:** Pedido literal do cliente em [prd.md](prd.md), critérios `AC-001` a `AC-016` em [spec.md](spec.md) e princípio [P-001](../../constituicao.md) (prova executável via `node --test`).

## Restrições e regras anteriores

- **Constituição vigente:** [constituicao.md](../../constituicao.md) — `P-001 [DEVE]` (todo critério de aceite exige teste automatizado executável com `@spec:AC-xxx`) e `P-002 [RECOMENDADO]` (nenhum segredo em código). Ambas continuam 100% válidas.
- **Restrição explícita do cliente:** Front-end 100% HTML, CSS e JS puro (ES Modules), usando Node.js exclusivamente para `node --test` e para o motor `onp-spec`. Sem frameworks (React/Vue/Angular) e sem bundler obrigatório.
- **ADRs anteriores:** Nenhum (primeira feature do repositório).

## Alternativas consideradas

| Alternativa | Benefícios | Custos / complexidade | Evidência | Reversibilidade | Limitações |
|---|---|---|---|---|---|
| **A1 (Proposta): ES Modules puro (`src/core/` desacoplado de `src/ui/`) + SVG nativo + `@media print`** | Zero build; zero dependências de runtime; 100% testável no `node --test` sem JSDOM; gráficos vetoriais nítidos na impressão PDF; funciona offline | Exige implementar manualmente 2–3 componentes de gráfico SVG (barras, donut/rosca, composição/cascata) | Verificado em [research.md](research.md): escopo gráfico é bem delimitado | Alta — `src/ui/charts.js` pode ser trocado isoladamente por biblioteca depois | Não oferece recursos avançados de BI (zoom/pan complexo) sem código extra |
| **A2: ES Modules puro + Chart.js via CDN** | Menos código de renderização de gráficos; tooltips e animações prontos | Dependência externa de rede/CDN; `<canvas>` pode sair borrado em impressão PDF; risco de indisponibilidade em redes corporativas | Observação técnica padrão de web apps corporativos | Alta — encapsulado em `src/ui/charts.js` | Quebra totalmente sem acesso à CDN (a menos que vendorizado) |
| **A3: Framework SPA (Vite + React) + jsPDF** | Componentização declarativa e geração programática de PDF | Viola restrição explícita do cliente; exige `npm install` e build para rodar | Restrição do cliente no prompt inicial | Baixa após adoção | Descartada por contrariar o pedido |
| **A4: Manter Excel + PDF atuais** | Custo zero de desenvolvimento | Mantém erros manuais de fórmula, limite de 96 linhas, ausência de gráficos e de relatório executivo | Inspeção direta dos arquivos em [research.md](research.md) | Trivial | Não resolve o problema solicitado |

## Decisão e justificativa

**Decisão aceita pelo cliente em 2026-12-16 (`Q-001` a `Q-006` e `ASM-001` a `ASM-005`):**

1. **Separação rígida `src/core/` vs `src/ui/`:** Todo cálculo financeiro, catálogo tributário BTG, gerenciamento de estado/filtros, serialização JSON/CSV e preparação de séries para gráficos e relatório vive em módulos ES puros sob `src/core/` sem nenhuma referência a `window`, `document` ou `localStorage` acoplada (persistência recebe adapter injetável). Isso garante que `node --test` execute 100% dos testes dos critérios `AC-001` a `AC-017` de forma determinística e instantânea, sem navegador headless nem dependências npm.
2. **Fórmula paramétrica unificada com presets oficiais da planilha e overrides controlados (`Q-001`, `Q-002`, `Q-003`):** O motor usa `calculateOperation(input, categoryRule)` com os 5 presets oficiais da planilha como padrão imutável, permitindo: (a) selecionar opcionalmente um produto do catálogo PDF (aplicando sua alíquota e toggle de ISS RJ 2% ↔ SP 5% na corretagem) e (b) customizar Repasse BTG, Imposto Pace e Split do Assessor em painel de parâmetros com botão "Restaurar padrão da planilha". Os 17 produtos do PDF ficam integralmente consultáveis na aba `Tributação por Produto`, mantendo o acompanhamento de produção nas 5 categorias da planilha.
3. **Precisão numérica interna sem arredondamento intermediário (`ASM-001` confirmada):** O motor preserva a precisão completa IEEE-754 nos somatórios (exatamente como o Excel calcula `4576.8 + 104.552 = 4681.352`), deixando o arredondamento/formatação `R$ #,##0.00` exclusivamente para `src/ui/formatters.js`.
4. **Gráficos SVG nativos + Tema Claro Executivo Pace Capital/Ritmo + Relatório `@media print` (`Q-004`, `Q-006`):** Gráficos 100% vetoriais em SVG puro (offline, zero CDN, alta nitidez em PDF), identidade visual clara Pace Capital/Ritmo (`#f1f5f9`, `#ffffff`, `#e2e8f0`, gradiente azul-marinho `#071226 -> #0a1b37 -> #16386b`, acento `#1d4ed8`, dourado `#9a7b2c`/`#c9a84c`, status `#059669`/`#dc2626`, fontes `Outfit` + `Inter` com fallback do sistema offline) e impressão PDF sempre em fundo branco.

## Consequências e riscos

- **Ganhos:** Zero dependências de produção, manutenção simples, testes rápidos (`< 500 ms`), impressão vetorial de alta nitidez e portabilidade total (basta servir a pasta com qualquer servidor estático).
- **Perdas / trade-offs:** Abrir `index.html` diretamente via `file://` pode sofrer restrição CORS para ES Modules em alguns navegadores; requer abrir via servidor local simples (ex.: `npx serve` / `python -m http.server` / Live Server), o que será documentado no guia de uso.
- **Riscos e mitigação:** Detalhados na Seção 6 do [TDD (design.md)](design.md).

## Validade, revisão e substituição

Esta decisão deve ser revisada caso:
- O produto evolua para multiusuário com persistência centralizada/nuvem ou autenticação (exigirá backend e novo ADR).
- O cliente opte por Chart.js via CDN (`Q-004`) ou adicione geração de `.xlsx`/`.pdf` binário por biblioteca externa.
- Ocorram alterações nas regras tributárias do BTG (conforme nota `**` do PDF) que mudem a estrutura de incidência além de simples atualização de alíquotas no catálogo.

## Respostas e aprovação

Decisões registradas e aprovadas pelo dono do produto em **2026-12-16** via ferramenta nativa `ask_question`:

| Pergunta | Resposta literal | Autor / origem | Data | Documentos afetados |
|---|---|---|---|---|
| Q-001 | Padrão da aba + seleção opcional de produto do PDF (aplica alíquota do produto e permite toggle de ISS RJ 2% vs SP 5% na corretagem) | Cliente (`ask_question` A1) | 2026-12-16 | `prd.md`, `adr.md`, `design.md`, `spec.md`, `tasks.md` |
| Q-002 | Manter apenas as 5 categorias oficiais da planilha no acompanhamento de produção e exibir todos os 17 produtos do PDF na aba de Tributação por Produto | Cliente (`ask_question` A2) | 2026-12-16 | `prd.md`, `adr.md`, `design.md`, `spec.md`, `tasks.md` |
| Q-003 | Permitir editar Repasse BTG, Imposto Pace (20%) e Split do Assessor (60%/40%) em um painel de parâmetros, com botão "Restaurar padrão da planilha" | Cliente (`ask_question` A3) | 2026-12-16 | `prd.md`, `adr.md`, `design.md`, `spec.md`, `tasks.md` |
| Q-004 | Gráficos 100% nativos em SVG puro (zero dependências externas, funciona offline e imprime em PDF com nitidez vetorial) | Cliente (`ask_question` A4) | 2026-12-16 | `prd.md`, `adr.md`, `design.md`, `spec.md`, `tasks.md` |
| Q-005 | Incluir campos opcionais de Data da operação, Nome do Assessor e Mês/Período de referência para o cabeçalho do relatório e filtros | Cliente (`ask_question` A5) | 2026-12-16 | `prd.md`, `adr.md`, `design.md`, `spec.md`, `tasks.md` |
| Q-006 | Tema claro executivo (padrão Pace Capital/Ritmo): fundo `#f1f5f9`, cards `#ffffff` com borda `#e2e8f0`, navbar/botões em gradiente azul-marinho (`#071226 -> #0a1b37 -> #16386b`), texto `#0a1b37`/`#64748b`, acento `#1d4ed8`, detalhes sutis dourado `#9a7b2c`/`#c9a84c`, status verde `#059669` e vermelho `#dc2626`, fontes `Outfit` + `Inter`, e PDF sempre fundo branco. | Cliente (`ask_question` A6) | 2026-12-16 | `prd.md`, `adr.md`, `design.md`, `spec.md`, `tasks.md` |
| ASM-001–ASM-005 | Confirmo todas as 5 suposições (ASM-001 a ASM-005) conforme documentado na spec | Cliente (`ask_question` A7) | 2026-12-16 | `prd.md`, `adr.md`, `design.md`, `spec.md` |
| Revisão PDF (Adendo) | Clonar arquitetura oficial de Preview Modal (`#modal-preview` + `#area-relatorio` off-screen em `top: -9999px`) e Download PDF folha a folha A4 com `html2canvas` + `jsPDF` + `Chart.js` (`<canvas>`, `animation: false`), modos ON/OFF, notas editáveis por página e `?preview=true`, mantendo SVG nativo no Dashboard. | Cliente (chat) | 2026-12-16 | `adr.md`, `design.md` |
