# Plano de execução: acompanhamento-producao

Harness: **antigravity** · modo: **paralelo** · execução: projeto_azevedo-acompanhamento-producao-mxq5gghb-5e37e836

Use o plano/tarefas, perguntas, agentes, timers e notificações NATIVOS disponíveis nesta sessão.
Confirme a seleção de tarefas e o custo quando ainda não autorizados. Modelos são resolvidos no catálogo atual do harness; nenhum nome é presumido.

| faixa | tarefa | modelo solicitado | esforço | arquivos |
|---|---|---|---|---|
| faixa-1 | T-001 — Catálogo tributário oficial BTG | padrão disponível do harness | medium | src/core/tax-catalog.js, tests/tax-catalog.test.js |
| faixa-2 | T-002 — Motor de cálculo puro das 5 categorias e consolidação | padrão disponível do harness | medium | src/core/categories.js, src/core/calculator.js, tests/calculator.test.js |
| faixa-3 | T-003 — Gerenciador de estado, CRUD, filtros, parâmetros editáveis e dados de exemplo | padrão disponível do harness | medium | src/core/store.js, src/core/sample-data.js, tests/store.test.js |
| faixa-4 | T-004 — Persistência local versionada e exportação/importação JSON e CSV | padrão disponível do harness | medium | src/core/storage.js, src/core/exporter.js, tests/storage-exporter.test.js |
| faixa-5 | T-005 — Agregação analítica para gráficos e modelo do relatório executivo | padrão disponível do harness | medium | src/core/analytics.js, src/core/report-model.js, tests/analytics-report.test.js |
| faixa-6 | T-006 — Formatadores pt-BR e parsing seguro de valores | padrão disponível do harness | medium | src/ui/formatters.js, tests/formatters.test.js |
| faixa-7 | T-007 — Design system CSS Pace Capital/Ritmo e folha de impressão | padrão disponível do harness | medium | styles/tokens.css, styles/main.css, styles/print.css |
| faixa-8 | T-008 — Componentes visuais de gráficos SVG nativos, catálogo tributário e relatório | padrão disponível do harness | medium | src/ui/charts.js, src/ui/tax-catalog-view.js, src/ui/report-view.js |
| faixa-9 | T-009 — Shell da aplicação web, formulários de lançamento, parâmetros e integração final | padrão disponível do harness | medium | index.html, src/app.js, src/ui/dashboard-view.js, src/ui/operations-view.js |

## Execução

`node .spec/features/acompanhamento-producao/executar-tarefas.mjs`

Opções: --listar, --faixa <id>, --seq <T-xxx>, --gate. Retomadas preservam commits, alterações parciais e sessões registradas.
Cada faixa usa worktree e branch próprios; merge é serial e preserva conflitos para revisão. Tarefas só concluem com commit, árvore limpa e gate verificável.
Antes de implementar, revise o impacto em PRDs, ADRs e domínios anteriores. Conflitos pendentes bloqueiam a execução até resposta explícita do cliente.
A 5% ou menos restantes, o executor aguarda o reset e consulta a cota novamente. Sem telemetria inicial, exige uma ponte nativa antes de iniciar; após bloqueio, preserva a espera até leitura fresca. Nunca inventa um saldo.
Progresso sai como eventos no terminal/ledger para o harness nativo. Notificações dependem da preferência do usuário e da capacidade disponível.

## Encerramento

Rode `onp-spec verify acompanhamento-producao` e `onp-spec audit --ci`.
Pergunte com a ferramenta nativa se o usuário quer limpar os worktrees usados. Liste com `onp-spec worktrees acompanhamento-producao`; remova somente após resposta afirmativa, com `--limpar --confirmar`.
Worktrees sujos, ativos ou não integrados são preservados. Não apague branches automaticamente.
