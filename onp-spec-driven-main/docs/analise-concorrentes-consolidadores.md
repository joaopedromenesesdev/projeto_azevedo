# Análise Competitiva Profunda: Consolidadores de Carteiras de Investimentos no Brasil (B2C e B2B)

**Autor:** Product Strategy & UX Research (WealthTech Brasil)  
**Data de Referência:** Dezembro de 2026  
**Objetivo:** Mapear o estado da arte, as falhas estruturais, os modelos de monetização e as oportunidades de diferenciação dos 13 principais consolidadores de investimentos do mercado brasileiro (9 B2C e 4 B2B), servindo como especificação estratégica fundacional para a construção de um consolidador superior.

> **Nota Metodológica:** Preços, planos, integrações e indicadores de reputação foram validados via pesquisa pública (sites oficiais, lojas de aplicativos, Reclame Aqui e comunidades como `r/investimentos`). Onde um preço B2B ou funcionalidade específica não possui divulgação pública verificável, o item encontra-se explicitamente marcado como `[Não confirmado publicamente]`.

---

## Sumário Executivo do Mercado

O mercado brasileiro de consolidação de carteiras sofre de uma **bifurcação estrutural severa**:

1. **No Varejo (B2C):** Os aplicativos concentram-se em **Renda Variável da B3** (Ações, FIIs, ETFs, BDRs) e **gamificação/conteúdo** (cotações, dividendos e valuation simplificado). Quando o patrimônio do investidor amadurece para **Renda Fixa Privada**, **Fundos de Investimento**, **Previdência Privada (PGBL/VGBL)** e **Exterior (Offshore)**, os apps quebram na captura automática, aplicam cálculos opacos de preço médio/rentabilidade e forçam o retorno às planilhas de Excel/Google Sheets.
2. **No Institucional/Consultoria (B2B):** Softwares como Smartbrain, Quantum Finance e Comdinheiro resolvem a profundidade de cálculo (cotização, multimoeda, fundos fechados, previdência), mas operam com **UX de sistema legado**, curva de aprendizado íngreme, processos semimanuais de *backoffice* (boletagem, XML 4.01) e **precificação opaca ("sob consulta")** que exclui tanto consultores independentes iniciantes quanto investidores PF de alta renda (*High Net Worth*).

A lacuna aberta no mercado é um **Consolidador "Prosumer-to-Advisor"**: precisão matemática auditável de nível B2B com fluidez de produto B2C moderno e precificação transparente.

---

## Bloco A — Análise Individual dos Players de Varejo (B2C)

---

### 1. Kinvo (BTG Pactual)

#### Posicionamento e Público-Alvo
Adquirido pelo BTG Pactual e integrado ao ecossistema do banco e da Empiricus, o Kinvo posiciona-se como um consolidador visual *mobile-first* voltado ao investidor pessoa física de varejo e média-alta renda que busca acompanhar alocação, proventos e rentabilidade consolidada em múltiplas contas. Na prática, funciona hoje como **ferramenta de retenção e engajamento do ecossistema BTG/Empiricus**.

#### Modelo de Preço e Paywalls
* **Plano Free (R$ 0,00):** Permite conexões básicas (B3 e Open Finance), porém impõe um **teto rígido de até 10 ativos**. A partir do 11º ativo, o valor continua somado no patrimônio global, mas **o detalhamento individual (saldo, rentabilidade e peso na carteira) é suprimido** na interface.
* **Kinvo Premium:** **R$ 179,90/ano** à vista ou **12x de R$ 19,90** (R$ 238,80 no parcelamento). Libera ativos ilimitados, Carteira Global (Web), rentabilidade real (descontando inflação), comparador com benchmarks (CDI, IPCA, Ibovespa), Índice Sharpe, cobertura do FGC, extrato de proventos e exportação de relatórios.
* **Empacotamento e Isenção:** Frequentemente incluído como benefício em assinaturas da Empiricus+ ou concedido como **isenção de 12 meses via assessor do BTG Pactual** (mediante solicitação direta e sujeita a critério do assessor na renovação).
* **Fricções Comerciais:** Renovação automática ativada por padrão; divergência recorrente de fluxo de cancelamento dependendo do canal de compra (Site Web vs. Google Play / App Store), gerando cobranças indesejadas pós-ciclo anual.

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Sincronização automática via Área do Investidor da B3. Clientes com conta BTG vinculada recebem cotações em tempo real (*Kinvo Trade*); contas externas sofrem delay de cotações.
* **Renda Fixa Privada (CDB/LCI/LCA/Debêntures):** **Não é importada pela integração padrão da B3.** Exige conexão via Open Finance (sujeita a quebras de consentimento e lacunas de taxa contratada) ou lançamento manual.
* **Fundos e Previdência:** Suporta fundos tradicionais via cadastro/Open Finance; não possui motor especializado para múltiplos certificados de previdência PGBL/VGBL, simulação tributária progressiva/regressiva ou análise de portabilidade `[Não confirmado publicamente suporte avançado a certificados de previdência]`.
* **Exterior/Offshore:** Suporte básico na "Carteira Global", com fricção em corretoras internacionais fora do eixo BTG/principais conexões.
* **Imposto de Renda:** Não é uma calculadora fiscal de DARFs/IRPF completa nos moldes de MyProfit ou Grana Capital; foca em relatórios auxiliares de posição.
* **Benchmarks e Exportação:** Compara contra CDI, Ibovespa e IPCA no plano Premium. Exportação em PDF e Excel/planilhas restrita ao plano pago.

#### Análise de UX/UI
* **Pontos Fortes:** Hierarquia visual limpa no aplicativo móvel; boa legibilidade de gráficos de distribuição por classe de ativo e painel de cobertura FGC.
* **Pontos Fracos:** Experiência Web e Mobile apresentam assimetrias funcionais (recursos como Carteira Global e ajustes técnicos empurram o usuário para a Web); ausência de transparência de auditoria nos cálculos — quando o preço médio diverge, a UI não mostra o *log* de eventos corporativos ou notas que geraram o número.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Distorção de Preço Médio em Transferência de Custódia e Atrasos da B3:** A B3 repassa saldos com defasagem de 1 a 3 dias úteis e, em transferências de custódia entre corretoras, omite o histórico de custo original. O Kinvo exibe preços médios quebrados e delega ao usuário a correção manual via "ajustes técnicos".
2. **Instabilidade Crônica de Sincronização (B3 e Open Finance):** A autorização da B3 expira periodicamente e trava a atualização de forma silenciosa; conexões Open Finance frequentemente falham ou duplicam saldos, gerando reclamações recorrentes no Reclame Aqui (reputação média/regular, oscilando entre **6,4 e 7,0/10**) e no `r/investimentos`.
3. **Paywall Agressivo no Plano Gratuito e Atrito de Cancelamento:** O limite de 10 ativos torna o Free inutilizável para qualquer carteira minimamente diversificada, funcionando como isca forçada; somado às queixas de cobrança recorrente e lentidão no suporte técnico no Reclame Aqui.

---

### 2. Investidor10

#### Posicionamento e Público-Alvo
Líder em tráfego orgânico de análise fundamentalista simplificada no varejo. Serve o **investidor pessoa física de longo prazo (Buy & Hold)** focado em ações brasileiras, FIIs, dividendos e ativos americanos (Stocks/REITs) que valoriza facilidade visual e *screeners* de valuation acima de rigor institucional.

#### Modelo de Preço e Paywalls
* **Plano Gratuito (R$ 0,00):** Amplo acesso a indicadores fundamentalistas públicos, rankings básicos e gerenciador de carteira introdutório.
* **Investidor10 PRO:** **R$ 238,80/ano** (ou **12x de R$ 19,90** sem juros), com campanhas sazonais (Black Friday) e programa *Indique e Ganhe* (R$ 50 de crédito por indicação). Libera integração automática B3 completa, cálculo de IRPF/DARF, preços justos (Graham e Bazin), simulador "Efeito Bola de Neve", carteiras recomendadas e filtros avançados.
* **Fricções Comerciais:** Cobrança estruturada em ciclo anual (queixas em fóruns sobre falta de plano mensal flexível sem fidelidade anual e pacotes promocionais).

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Excelente cobertura de B3 (Ações, FIIs, Fiagros, BDRs, ETFs) via integração automática e atualização de proventos recebidos/provisionados.
* **Renda Fixa Privada:** Permite cadastrar CDB, LCI, LCA, CRI, CRA, Debêntures e Tesouro Direto, mas títulos privados dependem majoritariamente de **lançamento manual**.
* **Fundos e Previdência:** Suporte fraco para fundos abertos complexos e **ausência de consolidação nativa automatizada para Previdência Privada (PGBL/VGBL)** — exige cadastro manual como ativo personalizado para compor o patrimônio total.
* **Exterior/Offshore:** Suporta Stocks e REITs americanos, mas sem sincronização automática profunda com corretoras globais como Interactive Brokers (foco em lançamento manual ou BDRs).
* **Imposto de Renda:** Módulo PRO auxilia no preenchimento de fichas (Bens e Direitos, Rendimentos Isentos) e monitoramento de DARFs mensais.
* **Benchmarks e Exportação:** Compara carteira com Ibovespa e CDI. **Ponto crítico de exportação:** Não oferece nativamente um motor robusto de exportação executiva em PDF/CSV customizado para relatórios completos da carteira — usuários recorrem a `Ctrl+P` no navegador ou extensões de terceiros na Chrome Web Store (como *Investidor10 Export*).

#### Análise de UX/UI
* **Pontos Fortes:** Interface muito limpa, rápida e didática; altíssima aprovação mobile (**4,8 a 4,9 estrelas** na Google Play Store); excelente visualização de agenda de proventos e "Efeito Bola de Neve".
* **Pontos Fracos:** Concentração excessiva em métricas de *Buy & Hold* de bolsa; o painel de carteira carece de visão real de liquidez, fluxo de cupons de renda fixa e atribuição de performance auditável (TWRR/MWRR transparente).

#### Pontos Fracos Críticos (Evidências Reais)
1. **Atrasos e Falhas em Eventos Corporativos:** Relatos recorrentes no `r/investimentos` de desdobramentos, grupamentos e bonificações importados da B3 com atraso ou erro no preço médio, além de períodos pontuais com dados fundamentalistas desatualizados.
2. **Dependência Manual fora da B3 (Renda Fixa, Exterior, Cripto e Previdência):** Para investidores com patrimônio pulverizado em crédito privado bancário, fundos e previdência, o app perde automação e exige manutenção manual contínua.
3. **Ausência de Exportação Nativa Robusta:** Falta de relatórios executivos em PDF e extração estruturada em Excel/CSV nativa para auditoria própria ou envio a contadores/planejadores.

---

### 3. Status Invest

#### Posicionamento e Público-Alvo
Um dos portais mais tradicionais e densos de indicadores fundamentalistas do Brasil (ligado ao ecossistema Suno). Atende investidores pessoa física intermediários e avançados que buscam **profundidade de dados fundamentalistas** combinada a um consolidador multicarteira.

#### Modelo de Preço e Paywalls
* **Plano Gratuito:** Acesso extensivo a páginas de ativos (Ações, FIIs, BDRs, Fundos, Stocks) e consolidação manual básica.
* **Plano Bull:** **R$ 262,80/ano** à vista ou **12x de R$ 21,90** (com upsells/combos frequentes para *Forecast* e *Status Alpha*). Libera sincronização automática com a B3, múltiplas carteiras e subcarteiras (ex.: família, objetivos), metas de aportes inteligentes, rentabilidade real vs. inflação e comparadores.
* **Fricções Comerciais:** Forte presença de upsells modulares (Bull vs. Forecast vs. Alpha) e assinaturas anuais parceladas que geram dúvidas de cancelamento/reembolso.

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Sincronização automática via B3, cálculo de Dividend Yield (DY) e Yield on Cost (YOC), calendário de proventos.
* **Renda Fixa Privada:** Suporta CDB, LCI, LCA e Tesouro Direto, mas a renda fixa bancária exige cadastro manual ou importação sujeita a quebras; não possui marcação a mercado sofisticada de crédito privado.
* **Fundos e Previdência:** Base de fundos exibe CNPJ, gestor, taxa de administração e taxa de performance nas lâminas, mas na carteira consolidada não decompõe taxas ocultas nem oferece suporte automatizado a **Previdência Privada (PGBL/VGBL)** (usuário precisa lançar como "Outros Ativos").
* **Exterior/Offshore:** Cobre Stocks e REITs americanos para cotação e cadastro, porém a sincronização automática via B3 se limita a BDRs; contas no exterior (Avenue, IBKR) exigem lançamento manual ou arquivo customizado.
* **Imposto de Renda:** Possui ferramentas auxiliares e importação de notas, mas não substitui especialistas fiscais dedicados como MyProfit ou Grana Capital em derivativos/opções.
* **Benchmarks e Exportação:** Compara contra CDI e Ibovespa. A *Busca Avançada* permite exportar tabelas de *screener* de ações/FIIs para CSV/Excel, porém `[Não confirmado publicamente exportação nativa completa de relatórios executivos da carteira pessoal em PDF/Excel estruturado]`.

#### Análise de UX/UI
* **Pontos Fortes:** Densidade excepcional de informações na Web para pesquisa de ativos individuais (múltiplos históricos, DRE, proventos).
* **Pontos Fracos:** **Poluição visual e experiência Mobile sofrível.** A interface web é carregada de banners, menus e tabelas densas; o aplicativo mobile sofre de lentidão, quebras de layout e instabilidade severa — refletida diretamente na nota de apenas **~3,3 estrelas na Google Play Store**.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Aplicativo Mobile Instável e Lento (Nota ~3,3/5 na Play Store):** Contraste gritante com concorrentes como Investidor10 (~4,8) e Gorila (~4,4); usuários reportam travamentos, demora para atualizar saldos e bugs de sincronização.
2. **Quebras de Sincronização Pós-Migração de Corretoras:** Fóruns como `r/investimentos` documentam falhas graves de conciliação e duplicidade de posições após migrações de conta (como XP/Rico) e instabilidades na API da B3.
3. **Cobertura Precária de Renda Fixa Privada, Previdência e Exterior:** Embora tenha ótima base informacional de fundos e ações, como *consolidador patrimonial completo* falha ao exigir trabalho manual fora da B3. Reputação no Reclame Aqui oscila entre **7,7 e 8,3/10** (Boa/Ótima), concentrada em dúvidas de assinatura e bugs de sincronização.

---

### 4. Gorila (GorilaVIEW)

#### Posicionamento e Público-Alvo
Um dos consolidadores tecnicamente mais respeitados do país. Recentemente unificou o antigo *GorilaApp* (PF) e o *GorilaPRO* (assessores) em uma única plataforma chamada **GorilaVIEW**, além de manter o **GorilaCORE** (APIs para bancos, corretoras e fintechs). Atende desde **investidores PF sofisticados** (com carteiras complexas de Renda Fixa e Fundos) até **consultorias, assessores e Multi-Family Offices**.

#### Modelo de Preço e Paywalls
* **Plano Free (GorilaVIEW):** Gratuito para **até 3 portfólios**. Inclui integração B3, acompanhamento de rentabilidade (P&L), preço médio, DY, calendário de proventos, **relatórios em PDF** e acesso ao **Gorila AI** (assistente de IA).
* **Plano PRO / Institucional:** **Sob consulta** `[Não confirmado publicamente tabela de preços fechada]`. Destinado a assessores, consultores e MFOs; adiciona enquadramento de carteira (alocação-alvo), múltiplos usuários/clientes, relatórios *white-label* e **Excel Add-in**.
* **Fricções Comerciais:** Opacidade total de preço do plano PRO/B2B (obriga passar por funil comercial mesmo para investidores PF *heavy users* ou consultores autônomos que queiram o Excel Add-in ou mais de 3 carteiras).

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Sincronização nativa B3 bem calibrada; na comunidade `r/investimentos`, é frequentemente citado como o consolidador cuja rentabilidade calculada mais se aproxima do retorno real apurado nas corretoras.
* **Renda Fixa Privada:** **Um dos seus maiores diferenciais no B2C/Híbrido.** Trata CDBs, LCIs, LCAs e debêntures com cálculo preciso de rentabilidade líquida, taxas indexadas e carências.
* **Fundos e Previdência:** Boa cobertura de fundos abertos tradicionais; porém fundos exclusivos/fechados e **Previdência Privada** ainda exigem cadastro manual ou importação específica de extratos quando fora dos fluxos automatizados.
* **Exterior/Offshore:** Cotações diárias e consolidação multi-portfólio (ex.: carteira Brasil separada da carteira Exterior).
* **Imposto de Renda:** Foca em relatórios de P&L e suporte informativo; não substitui um motor completo de emissão automática de DARFs e arquivo importável da Receita Federal para derivativos/opções como MyProfit/Grana.
* **Benchmarks e Exportação:** Comparação contra benchmarks de mercado; **exportação nativa em PDF** para qualquer período (inclusive no Free) e **Excel Add-in** via GorilaCORE/FLOW para puxar séries históricas e métricas para planilhas.

#### Análise de UX/UI
* **Pontos Fortes:** Design moderno, limpo e consistente entre Web e Mobile (**4,4 estrelas na Google Play**); capacidade de separar carteiras (ex.: Brasil vs. Exterior) sem poluição de notícias ou banners de corretora.
* **Pontos Fracos:** Curva de aprendizado intermediária para recursos avançados (enquadramento, métricas pró e Excel Add-in); quando ocorre divergência em fundos fechados ou ativos customizados, o fluxo de correção manual exige atenção técnica.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Atrasos e Quebras em Ativos Fora da B3 e Fundos Fechados:** Fundos exclusivos, previdências específicas e ativos menos padronizados não possuem atualização automatizada fluida e exigem ajustes manuais de preço médio/aportes.
2. **Opacidade de Preço e Barreira B2B no PRO:** Investidores avançados ou planejadores pequenos que precisam de >3 portfólios ou do Excel Add-in enfrentam ausência de precificação *self-service* transparente.
3. **Falhas Pontuais de Conexão com Corretoras Estrangeiras/Alternativas:** Usuários no `r/investimentos` relatam atrito ao tentar automatizar corretoras fora do eixo principal, resultando ocasionalmente em rentabilidade zerada ou ativos faltantes.

---

### 5. MyProfit

#### Posicionamento e Público-Alvo
Consolidou-se como o principal **"Consolidador + Calculadora de Imposto de Renda"** para investidores ativos na bolsa (incluindo *traders* de opções, futuros e investidores globais). Adquirido e integrado ao ecossistema da **Avenue (Grupo Itaú)**, possui forte apelo para quem investe no Brasil, EUA e Cripto simultaneamente.

#### Modelo de Preço e Paywalls
* **Plano Básico (R$ 0,00):** Consolidação Brasil e EUA (RV, RF, Tesouro, Cripto, conta corrente), cotações online, demonstrativo de dividendos e importação manual de notas de corretagem em PDF. **Não inclui cálculo automático de IR nem integração automática com B3.**
* **Plano Premium:** **~12x de R$ 19,90 (R$ 238,80/ano)**. Libera integração automática com B3, cálculo completo de IR Brasil (Ações, FIIs, Opções, BDRs, ETFs, Futuros), emissão de DARFs (inclusive com cálculo de multa/juros em atraso), preço médio incluindo taxas, relatório anual para IRPF e suporte via WhatsApp.
* **Plano PRO:** **~12x de R$ 29,90 (R$ 358,80/ano)**. Adiciona cálculo de IR para **Exterior e Criptomoedas** (com suporte à IN 1888) e integração automática com Avenue, TastyTrade e exchanges cripto. (Clientes Avenue Advance têm descontos de até 25%).
* **Fricções Comerciais:** Cobrança anual parcelada e dependência do plano pago apenas para desbloquear a conexão automática com a B3 (que outros players entregam no Free).

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Muito forte na leitura de notas de corretagem em PDF e B3, calculando preço médio descontando/somando taxas operacionais de corretagem e emolumentos.
* **Renda Fixa Privada:** Suporta Renda Fixa e Tesouro Direto, porém com uma **armadilha clássica de UX**: o sistema exibe o rendimento **líquido** (descontando projeção de IR regressivo), o que diverge do extrato bruto das corretoras e confunde o usuário sem explicação visual clara na tela.
* **Fundos e Previdência:** Cobertura secundária de fundos; `[Não confirmado publicamente suporte nativo a múltiplos certificados, portabilidade e taxas de Previdência Privada PGBL/VGBL]`.
* **Exterior/Offshore:** Referência no varejo brasileiro graças à integração nativa com a Avenue e corretoras americanas, com apuração de ganho de capital e variação cambial.
* **Imposto de Renda:** Principal ponto forte — apuração mensal automática (respeitando isenção de R$ 20 mil em ações, compensação de prejuízos separados entre *swing* e *day trade*), emissão de DARFs e relatório estruturado para declaração anual.
* **Benchmarks e Exportação:** Relatórios detalhados fiscais e de dividendos; exportação de informes auxiliares para IRPF `[Não confirmado publicamente relatórios executivos white-label ou comparação avançada de rentabilidade TWRR multiativos contra CDI/IPCA nos moldes B2B]`.

#### Análise de UX/UI
* **Pontos Fortes:** Praticidade na importação em lote de notas de corretagem em PDF; fluxo fiscal mastigado por fichas da Receita Federal.
* **Pontos Fracos:** Interface visualmente datada e utilitária (parece um sistema contábil/ERP adaptado); fraca experiência de análise de performance de portfólio (não é o lugar ideal para avaliar alocação estratégica, risco/retorno ou comparação real com CDI/IPCA).

#### Pontos Fracos Críticos (Evidências Reais)
1. **Bugs em Operações Complexas (Opções, Fracionários e Exercícios):** Relatos recorrentes no `r/investimentos` apontam falhas ao processar opções que "viram pó", exercício de opções, direitos de subscrição e ativos entre múltiplas corretoras, exigindo intervenção manual do suporte.
2. **Desconfiança para Confiança Cega no IR:** Apesar de o IR ser seu carro-chefe, investidores experientes no Reddit afirmam não confiar cegamente nos números sem auditoria manual prévia devido a divergências pontuais em notas processadas em lote.
3. **Divergência "Caixa-Preta" em Renda Fixa:** A exibição de saldo líquido projetado sem toggle explícito Bruto vs. Líquido gera chamados constantes de usuários achando que o saldo da corretora está errado.

---

### 6. Grana Capital

#### Posicionamento e Público-Alvo
Aplicativo fintech com investimento estratégico e homologação oficial da B3, focado cirurgicamente na **automação do Imposto de Renda de Renda Variável na B3**. Não pretende ser um consolidador patrimonial 360º, mas sim o "piloto automático fiscal" do investidor pessoa física de bolsa (e contadores via *Grana Pro*).

#### Modelo de Preço e Paywalls
* **Plano Gratuito (R$ 0,00):** Controle básico de carteira de renda variável na B3, diagnóstico básico e acompanhamento de dividendos a receber. **Bloqueia 100% das ferramentas de Imposto de Renda.**
* **Plano Grana IR (Anual):** Preço de tabela **R$ 358,80/ano**, frequentemente ofertado por **R$ 239,90/ano (~R$ 19,99/mês)**. Inclui DARFs mensais, histórico retroativo (conforme disponibilidade B3) e relatório "Copia & Cola" para IRPF.
* **Planos Completos / Mais Grana / Grana IA:** Faixa de **R$ 299,00 a R$ 359,00/ano** (com cupons de parceiros caindo para ~R$ 24,92/mês). Adiciona importação automática direta no programa oficial da Receita Federal, Otimizador de IR (redução legal de imposto/compensação de prejuízos), diagnóstico completo de fatores de risco e chatbot *Grana IA*.
* **Grana Pro (Contadores/Assessores):** Preço `[Não confirmado publicamente]`.
* **Fricções Comerciais:** Renovação automática via App Store/Google Play gera atritos quando usuários tentam cancelar excluindo a conta dentro do app em vez de cancelar na loja de aplicativos.

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Cobertura excelente e nativa via API oficial da B3 (Ações, FIIs, ETFs, BDRs, Opções e Mercado Futuro), separando *swing trade* e *day trade* sem exigir notas de corretagem em PDF.
* **Renda Fixa Privada:** **Não coberto** no motor principal automatizado de consolidação/IR.
* **Fundos e Previdência:** **Não coberto** (fundos tradicionais, PGBL/VGBL ficam de fora, exigindo controle externo pelos informes de bancos/seguradoras).
* **Exterior/Offshore:** **Não coberto** para contas diretas no exterior (somente BDRs negociados na B3).
* **Imposto de Renda:** Melhor experiência de automação de IR B3 do mercado brasileiro (preenchimento automático na Receita Federal + otimizador fiscal + pagamento facilitado de DARF).
* **Benchmarks e Exportação:** Gera arquivo importável para o programa da Receita Federal; `[Não confirmado publicamente exportação de relatórios gerenciais de carteira em PDF/Excel ou comparativo avançado de rentabilidade total contra CDI/IPCA]`.

#### Análise de UX/UI
* **Pontos Fortes:** Fluxo mobile extremamente enxuto e orientado a tarefas (onboarding rápido via B3, foco em resolver o medo do Leão); excelente atendimento (**Selo RA1000 no Reclame Aqui** e alta nota nas lojas).
* **Pontos Fracos:** Experiência estritamente mobile-centric e limitada ao recorte B3 RV; não entrega uma visão consolidada de patrimônio real para quem tem reserva de emergência, CDBs, fundos e dólares.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Cobertura Patrimonial Severamente Restrita (Apenas B3 RV):** Não serve como consolidador único de carteira; ignora Renda Fixa, Fundos, Previdência e Offshore direto.
2. **Dependência Absoluta da Disponibilidade e Histórico da B3:** Se a base retroativa da B3 estiver incompleta (ex.: operações antigas pré-API ou transferências sem custo), o cálculo retroativo exige ajustes ou traz limitações.
3. **Atrito de Cancelamento em Assinaturas Mobile:** Reclamações recorrentes sobre renovação automática e confusão entre "excluir conta no app" vs. "cancelar assinatura na Apple/Google".

---

### 7. TradeMap (Valemobi)

#### Posicionamento e Público-Alvo
Já foi o aplicativo de bolsa mais popular do Brasil. Desenvolvido pela Valemobi, hoje tenta se posicionar como um **"Super App" financeiro completo**, unindo consolidação de investimentos, home broker/roteamento de ordens, terminal de cotações, rede de notícias, educação (EducaMap) e controle de gastos pessoais (PFM, herdado do *Minhas Economias*).

#### Modelo de Preço e Paywalls
* **Plano Essential:** **R$ 24,90/mês** ou **R$ 249,90/ano** (equiv. R$ 20,83/mês). Focado apenas em planejamento financeiro pessoal (PFM/Open Finance bancário). **Não consolida investimentos da B3.**
* **Plano Plus:** **R$ 49,90/mês** ou **R$ 499,90/ano** (equiv. R$ 41,66/mês). É o nível mínimo para desbloquear **carteira consolidada da B3**, proventos, conexão com corretoras, envio de ordens, análise fundamentalista/técnica e consenso de mercado.
* **Plano Premium:** **R$ 129,90/mês** ou **R$ 1.299,90/ano** (equiv. R$ 108,33/mês). Adiciona Fronteira Eficiente (Markowitz), Preço Justo no Raio-X, Número Mágico de FIIs, Módulo de Opções e IA.
* **Fricções Comerciais:** **Altíssima fricção e rejeição comunitária.** O TradeMap migrou recursos antes gratuitos para paywalls caros (R$ 49,90 a R$ 129,90/mês — mais que o dobro de Investidor10/Status Invest/Kinvo) e acumula queixas frequentes de dificuldade de cancelamento e renovação automática.

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Sincronização com B3 e corretoras, cotações em tempo real, roteamento de ordens; diferencia *Preço Médio Ponderado* de *Preço Médio Ajustado* (descontando proventos) e oferece tela de "Conciliação de Custódia" para edição manual.
* **Renda Fixa Privada:** Suporta títulos de renda fixa e integração via Open Finance.
* **Fundos e Previdência:** Suporta fundos tradicionais; `[Não confirmado publicamente tratamento especializado para portabilidade, múltiplos certificados e tabelas de Previdência Privada]`.
* **Exterior/Offshore:** Suporta carteiras internacionais e cripto, porém frequentemente falha em puxar data de compra e custo de origem automaticamente, obrigando edição manual na Conciliação de Custódia.
* **Imposto de Renda:** Não tem a mesma profundidade/confiabilidade fiscal dedicada de MyProfit ou Grana Capital `[Não confirmado publicamente geração direta de arquivo importável na Receita Federal]`.
* **Benchmarks e Exportação:** Comparadores avançados (Markowitz no Premium) e **exportação de dados/extratos da carteira para Excel** via portal web.

#### Análise de UX/UI
* **Pontos Fortes:** Riqueza de ferramentas quantitativas no plano Premium e funcionalidade útil de "Conciliação de Custódia" (edição granular por lançamento) e exportação para Excel.
* **Pontos Fracos:** **Exemplo máximo de "Feature Bloat" e poluição informacional.** Tentar fundir PFM (gastos de cartão), feed de notícias, campeonato de trades, home broker e consolidador criou um aplicativo pesado, confuso e com curva de aprendizado ruim para quem quer apenas clareza patrimonial.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Bloating e Lentidão em Horários de Pico:** Usuários no `r/investimentos` relatam que o app ficou excessivamente pesado, lento em momentos de alta volatilidade na bolsa e poluído por notícias e notificações de trade.
2. **Paywall Desproporcional (Fator de Churn Histórico):** Cobrar ~R$ 50/mês apenas para consolidar a B3 (o que concorrentes entregam por R$ 0 a R$ 20/mês) fez o TradeMap perder protagonismo massivo entre investidores PF.
3. **Divergência de Preço Médio na Importação e Fricções de Cancelamento:** Custo de origem zerado/divergente ao conectar contas externas ou pós-transferência de custódia; além de queixas no Reclame Aqui (onde mantém nota média ~**8,2/10** pelo atendimento ativo) sobre cobranças pós-teste/renovação automática e instabilidades de Open Finance.

---

### 8. Mais Retorno (Retorno Prime)

#### Posicionamento e Público-Alvo
Braço B2C da plataforma de inteligência de fundos **Mais Retorno**. Posiciona-se para o **investidor pessoa física analítico ("faça você mesmo" avançado)** que já investe em fundos multimercado/ações, renda fixa e B3 e se preocupa com comparações estatísticas rigorosas (janelas móveis, *come-cotas*, *gross-up*) — algo que os apps populares de dividendos ignoram.

#### Modelo de Preço e Paywalls
* **Versão Gratuita:** O portal oferece comparadores de fundos/ativos abertos gratuitamente, mas `[Não confirmado publicamente plano gratuito com consolidador automático integrado à B3]`.
* **Retorno Prime:** **R$ 29,90/mês no plano anual (R$ 358,80/ano)** com garantia de reembolso em 7 dias.
* **Limitações do Paywall:** Restringe o usuário a **1 única carteira consolidada** (com B3) e limite de até 50 simulações salvas; múltiplas carteiras exigem upgrade para o plano B2B *Retorno Pro* (R$ 199,90–250,00/mês).

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Sincronização automática via B3 e comparador de ativos ilimitado com janelas móveis.
* **Renda Fixa Privada:** **Diferencial relevante no B2C** ao aplicar cálculo de ***gross-up*** tributário para comparar ativos isentos (LCI/LCA/CRI/CRA) com tributados (CDB/CDI). Contudo, falha na marcação a mercado em tempo real de títulos privados secundários menos líquidos e carece de modelagem preditiva de fluxo de caixa/cupons semestrais.
* **Fundos e Previdência:** Muito forte em fundos abertos (base CVM completa, cálculo considerando **come-cotas** e rastreador de fundos similares). Em **Previdência Privada (PGBL/VGBL)**, sofre com atraso de cotização (D+N) nas APIs e **não simula perfeitamente a tributação regressiva/progressiva no resgate nem a otimização de portabilidade/benefício fiscal de 12% no PGBL**.
* **Exterior/Offshore:** Foco primário no ecossistema regulado brasileiro; contas diretas em corretoras estrangeiras (Avenue, IBKR) exigem lançamento manual ou customização, com atrito cambial.
* **Imposto de Renda:** Não é uma ferramenta de apuração mensal de DARFs/declaração anual de IRPF `[Não confirmado publicamente módulo gerador de DARF/IRPF]`.
* **Benchmarks e Exportação:** Benchmark personalizado e comparação real descontando come-cotas/gross-up; oferece **exportação de relatórios em PDF**.

#### Análise de UX/UI
* **Pontos Fortes:** Rigor técnico nos gráficos comparativos (janelas móveis, consistência, correlação) muito superior à média B2C.
* **Pontos Fracos:** Foco predominantemente Web; curva de aprendizado mais técnica e menor apelo de uso rápido diário no celular em comparação a Kinvo ou Investidor10.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Limite de 1 Carteira no Prime:** Investidores que gerenciam patrimônio familiar (cônjuge, filhos, PJ vs. PF) ficam travados em 1 carteira ou são empurrados para um salto de preço de R$ 29,90 para R$ 199,90+/mês (*Retorno Pro*).
2. **Lacunas em Offshore, Fluxo de Renda Fixa e Previdência Real:** Contas globais manuais, projeção limitada de cupons de renda fixa e incapacidade de modelar o ganho tributário real (regressivo/progressivo) de planos PGBL/VGBL.
3. **Lentidão em Simulações Pesadas e Inconsistências de Base Pública:** Relatos pontuais de lentidão ao carregar gráficos comparativos multiativos pesados e divergências esporádicas oriundas de dados públicos da CVM.

---

### 9. Hub3 (Nelogica + B3)

#### Posicionamento e Público-Alvo
Desenvolvido em parceria estratégica entre a **B3** e a **Nelogica** (criadora do *Profit* e controladora da *Comdinheiro*), o Hub3 se posiciona como um **ecossistema gratuito de entrada** para o investidor pessoa física brasileiro, unindo consolidação de contas, cotações em tempo real da B3, simulador com dinheiro fictício, trilhas educacionais e rede social.

#### Modelo de Preço e Paywalls
* **100% Gratuito (R$ 0,00):** Não possui assinaturas pagas ou paywalls internos para o investidor PF. Modelo sustentado estrategicamente como funil institucional da B3 e porta de entrada para o ecossistema Nelogica (Profit, Comdinheiro, parceiros como Akeloo).

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Sincronização nativa com a Área do Investidor da B3 e vinculação de corretoras, com cotações em tempo real direto da B3.
* **Renda Fixa Privada:** Exibe panorama de Tesouro Direto, CDB, LCI, LCA e ativos atrelados ao CDI, além de debêntures integradas à B3, porém com foco de acompanhamento visual básico de saldo (sem cálculos profundos de *gross-up*, marcação a mercado ou fluxo de cupons).
* **Fundos e Previdência:** Exibe fundos de ações/investimento de corretoras vinculadas de forma básica; `[Não confirmado publicamente suporte avançado a fundos fechados, come-cotas, taxas de administração ou consolidação de Previdência Privada PGBL/VGBL]`.
* **Exterior/Offshore:** Foco no mercado doméstico B3/corretoras locais `[Não confirmado publicamente suporte nativo a contas offshore/EUA]`.
* **Imposto de Renda:** **Não possui módulo nativo de IR** (a Nelogica direciona esse público para soluções parceiras como a Akeloo).
* **Benchmarks e Exportação:** Acompanhamento básico de carteira; `[Não confirmado publicamente exportação de relatórios gerenciais em PDF ou Excel]`.

#### Análise de UX/UI
* **Pontos Fortes:** Interface moderna com visual fluido e cotações em tempo real gratuitas (muito superior à interface burocrática da "Área do Investidor" original da B3); simulador integrado intuitivo para iniciantes.
* **Pontos Fracos:** **Foco predominantemente mobile** (Android/iOS, com menção a app desktop/Microsoft Store, sem ser uma plataforma analítica web robusta `[Não confirmado publicamente portal web analítico equivalente aos concorrentes]`); excesso de ruído de rede social, gamificação e trilhas educativas que diluem a utilidade para investidores patrimoniais sérios.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Bug Crônico de "Erro ao Vincular B3":** Documentado na própria central de ajuda da Nelogica/Hub3: usuários que já tiveram vínculo anterior com a B3 ou uma sessão travada da Nelogica recebem erro bloqueante ao tentar conectar a carteira, sendo obrigados a entrar manualmente no Portal do Investidor da B3 (*Gerenciar meus acessos > Segurança > Aplicativos e Sites*) para revogar acessos antigos antes de conseguir sincronizar.
2. **Profundidade Analítica Rasa para Patrimônio Complexo:** Sem apuração de IR, sem exportação estruturada PDF/Excel, sem cálculo auditável de TWRR descontando *come-cotas*/taxas e sem cobertura offshore/previdência.
3. **Latência na Atualização de Posições e Dividendos:** Relatos recorrentes de atrasos na atualização de ativos recém-negociados e proventos entre os custodiantes e o painel do app.

---

## Bloco B — Análise Individual dos Players Profissionais / B2B

---

### 10. Smartbrain

#### Posicionamento e Público-Alvo
Um dos players mais tradicionais e consolidados do B2B brasileiro (WealthTech pura). Serve **consultores de investimentos CVM, planejadores financeiros, assessores independentes, gestoras de patrimônio e Multi-Family Offices**, além de fornecer infraestrutura via API para bancos e corretoras.

#### Modelo de Preço e Paywalls
* **Estrutura de Planos:** *Advisor PRO* (consultores/planejadores enxutos), *Advisor Enterprise* (gestoras e MFOs), módulos adicionais como *AppConnect* (app white-label para o cliente final), *Prospect Smartbrain* (diagnóstico comercial), *Comparador/Simulador White-Label* e projetos de API/Open Finance.
* **Preço:** **Sob consulta** `[Não confirmado publicamente tabela aberta de valores]`. Modelo SaaS mensal/anual precificado por **AUM (patrimônio sob gestão)**, **número de carteiras/clientes**, tier escolhido e *add-ons*.
* **Fricções Comerciais:** Ausência de *self-service* ou preço transparente de entrada; exige processo comercial (*Request a Demo*), criando barreira de custo significativa para consultores autônomos em início de operação.

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** **Integração direta com a infraestrutura central da B3**, capturando dados estruturados de renda variável, opções e futuros com alta confiabilidade e redução de boletamento manual.
* **Renda Fixa Privada:** Captura CDBs, CRIs, CRAs e debêntures via B3 e importações padronizadas, com precificação automática e controle de vencimentos/cupons.
* **Fundos e Previdência:** Consolida fundos tradicionais/exclusivos e **planos de Previdência Privada (PGBL/VGBL)** junto às demais classes, apurando *come-cotas*, taxas de administração e taxas de performance (inclusive para o backoffice do assessor), servindo de apoio para análises de portabilidade.
* **Exterior/Offshore:** Cobertura robusta multimoeda (códigos ISIN/CUSIP) no *Advisor Enterprise*, consolidando estruturas societárias complexas (*offshore* + *onshore*).
* **Imposto de Renda:** Foco gerencial/patrimonial e cálculo de *come-cotas* / performance líquida para reportes de gestão (não é um gerador B2C de DARF/IRPF para a Receita).
* **Benchmarks e Exportação:** Comparação multi-janela contra benchmarks, métricas de risco/retorno, mapas de calor (*heat maps*) e geração de **relatórios executivos em PDF *white-label*** personalizáveis com a marca do escritório.

#### Análise de UX/UI
* **Pontos Fortes:** O app *AppConnect* (visão do cliente final) entrega uma experiência limpa, visual e muito superior aos extratos bancários tradicionais.
* **Pontos Fracos:** O painel operacional do consultor (*backoffice*) tem cara e densidade de sistema corporativo legado, exigindo parametrização manual complexa e **curva de aprendizado elevada** para equipes operacionais.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Complexidade Operacional e Boletagem de Ativos Ilíquidos:** Embora a integração B3 automatize grande parte da custódia, ativos menos líquidos (debêntures específicas, FIDCs, estruturas customizadas e previdências não padronizadas) ainda geram gargalos de boletagem manual, atrasos de cota e divergências de precificação que exigem conferência de backoffice.
2. **Barreira de Preço e Opacidade Comercial:** O custo fixo + variável por volume/carteiras pesa no orçamento de pequenos planejadores e consultores independentes iniciantes; impossibilidade de testar e contratar de forma autônoma e transparente.
3. **Curva de Aprendizado e Velocidade de Suporte em Picos:** Fóruns do setor e avaliações B2B apontam que dominar relatórios customizados e controle de rebates exige treinamento contínuo, e a resolução de divergências de preços de ativos ilíquidos no suporte por tickets pode ser lenta em momentos de pico.

---

### 11. Quantum Finance (Quantum Axis / Portfolio / Prev / Invest)

#### Posicionamento e Público-Alvo
O padrão-ouro institucional em **inteligência de dados financeiros e consolidação analítica profunda** no Brasil. Serve **gestoras de recursos, bancos, fundações/regimes próprios (RPPS), Multi-Family Offices, consultorias CVM estruturadas e grandes escritórios de assessoria**.

#### Modelo de Preço e Paywalls
* **Estrutura de Produtos:** Ecossistema modular composto por *Quantum Axis* (plataforma de pesquisa e análise de ativos), *Quantum Portfólio* (consolidação avançada), *Quantum Prev* (inteligência de previdência), *Quantum Invest* e *Web App White-Label* para o cliente final.
* **Preço:** **Sob consulta / Enterprise** `[Não confirmado publicamente valores de licença]`. Precificado por número de licenças na mesa, clientes/AUM consolidado e módulos contratados.
* **Fricções Comerciais:** Contrato estritamente corporativo sob cotação, inacessível ao varejo e oneroso para consultores solo de pequeno porte.

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Base histórica completa, derivativos, métricas quantitativas avançadas e atribuição de performance por estratégia/ativo.
* **Renda Fixa Privada:** Cobre títulos públicos, privados e estruturados (**FIDCs, CRIs, CRAs, debêntures**), permitindo inclusive que o escritório escolha a **fonte de precificação** (marcação própria, curva oficial Quantum ou terceiros).
* **Fundos e Previdência:** **Referência absoluta do mercado brasileiro.** Via *Quantum Prev*, mapeia dezenas de milhares de planos PGBL e VGBL, regras de carência de portabilidade/resgate, percentual máximo de FIE (renda variável), relacionamento exato **Planos × Fundos Espelho (FIEs)**, além de comparação detalhada de taxas de administração e carregamento. Suporta importação de extratos PDF, Excel e **XML 4.01 (Anbima)**.
* **Exterior/Offshore e Não-Financeiros:** Módulo multimoeda global e capacidade de registrar **ativos não financeiros** (imóveis, participações) na visão patrimonial global.
* **Imposto de Renda:** Foco em performance gerencial, saldos/cotas para carteiras administradas e compliance (limites de enquadramento), não em DARF PF de varejo.
* **Benchmarks e Exportação:** Métricas proprietárias como **ISG (Índice de Sucesso de Gestão)**, atribuição de performance, lâminas gerenciais de fundos/previdência e relatórios customizados/white-label (PDF/Excel) e APIs.

#### Análise de UX/UI
* **Pontos Fortes:** Arquitetura web com tecnologia *AES (Atom Expert System)* para cruzamento inteligente de bases massivas; precisão matemática inquestionável.
* **Pontos Fracos:** **Interface de terminal analítico institucional pesado.** A densidade de parâmetros, abas e filtros torna o produto intimidador e burocrático para tarefas rápidas do dia a dia, exigindo familiaridade financeira avançada.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Curva de Aprendizado Íngreme e UX Densa:** Pensado para analistas de mesa e backoffice institucional; o excesso de configurações (fontes de preço, parâmetros de XML, enquadramentos) cria atrito severo para consultores comerciais e planejadores que precisam de agilidade na frente do cliente.
2. **Custo Proibitivo e Modelo Comercial Fechado:** Sem plano transparente de entrada ou self-service; pequenos escritórios e investidores de alta renda ficam alijados do produto.
3. **Dependência de Integrações Manuais/Arquivos para Custódia Fragmentada:** Apesar da inteligência de dados, alimentar carteiras pulverizadas de clientes PF ainda exige fluxo disciplinado de XML 4.01, extratos PDF/Excel e conciliação operacional.

---

### 12. Comdinheiro (Grupo Nelogica)

#### Posicionamento e Público-Alvo
Adquirida pelo Grupo Nelogica, a Comdinheiro é um verdadeiro **"canivete suíço" quantitativo e de consolidação**. Atende **consultores financeiros, Family Offices, gestoras, analistas fundamentalistas, áreas de RI e bancos**. Diferencia-se pela capacidade de modelagem matemática, séries temporais e análises atuariais/quantitativas profundas.

#### Modelo de Preço e Paywalls
* **Estrutura de Planos:** Segmentada entre *Consultorias / Profissionais Autônomos* e *Consolidação em Larga Escala (Empresarial/MFOs/Corretoras)*, além do aplicativo dedicado *Comdinheiro Carteiras* (com opção *White-Label*).
* **Preço:** **Sob consulta** `[Não confirmado publicamente tabela de preços atual]`. Varia por volume de clientes/CPFs na base, perfil de uso (autônomo vs. corporativo) e nível de *white-label*.
* **Fricções Comerciais:** Precificação não transparente publicamente e modelo de contratação consultivo.

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Integração com custodiantes e B3, histórico longo de cotações, proventos, indicadores fundamentalistas e ferramentas de otimização/backtesting.
* **Renda Fixa Privada:** Consolidação completa multiclasse com cálculos precisos de taxas, vencimentos e fluxo.
* **Fundos e Previdência:** **Excelente cobertura.** Mapeia certificados de previdência, fundos espelho/feeder, custos (taxa de administração e carregamento), além de oferecer ferramentas dedicadas para **analisar portabilidade de previdência** e projeções de planejamento financeiro.
* **Exterior/Offshore:** Consolidação nativa *Onshore* + *Offshore* multimoeda em uma única visualização cotizada.
* **Imposto de Renda:** Foco em apuração de rentabilidade cotizada e relatórios gerenciais/planejamento (não focado em emissão B2C de DARFs).
* **Benchmarks e Exportação:** Métricas institucionais completas (**Sharpe, Sortino, Alfa de Jensen, volatilidade, drawdown**), relatórios dinâmicos em PDF *white-label*, aplicativo próprio para o cliente e forte vocação de exportação para Excel e APIs.

#### Análise de UX/UI
* **Pontos Fortes:** Flexibilidade matemática quase infinita; capacidade de reproduzir qualquer cálculo financeiro sob medida.
* **Pontos Fracos:** **Pior UX visual entre os grandes players para o usuário moderno.** Interface clássica de "terminal/planilha web dos anos 2000", extremamente carregada de campos, siglas técnicas, menus extensos e baixa hierarquia visual.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Interface Engessada e Curva de Aprendizado Extensiva:** A plataforma exige literalmente cursos e treinamentos formais para ser dominada; novos analistas ou consultores levam semanas para extrair relatórios sem assistência.
2. **Fricção para Apresentação Executiva Direta:** Embora gere PDFs e tenha o app *Comdinheiro Carteiras*, a experiência nativa do sistema é hostil para navegação em reunião ao vivo com o cliente final (muito técnica e visualmente árida).
3. **Complexidade Operacional na Parametrização de Previdência e Ativos Manuais:** Mapeamento de regras de seguradoras, certificados e tabelas de IR exige precisão técnica do operador na entrada de dados para evitar distorções de cota.

---

### 13. Retorno Pro (Mais Retorno)

#### Posicionamento e Público-Alvo
O challenger ágil do mercado B2B. Desenvolvido pela *Mais Retorno*, mira o **consultor financeiro independente (CVM), planejador CFP, assessor em transição e pequenos/médios Family Offices** que querem fugir do preço opaco e da UX jurássica de Comdinheiro/Quantum/Smartbrain.

#### Modelo de Preço e Paywalls
* **Retorno Pro (Padrão):** **R$ 199,90/mês no plano anual (R$ 2.398,80/ano por usuário)** — **um dos raros B2Bs com preço público transparente.**
* **Retorno Pro + Integrações:** **R$ 250,00/mês** (plano mensal por usuário). Inclui integrações com **B3, XP Wealth e BTG MFO Solutions** (carteiras adicionais ou integrações extras podem incorrer em taxas adicionais conforme demanda do escritório).
* **Planos Empresariais:** Sob cotação para equipes maiores. Garantia de 7 dias.

#### Recursos e Cobertura de Ativos
* **Ações/FIIs (B3):** Consolidação automática multi-cliente via integração B3 e corretoras (XP Wealth / BTG MFO).
* **Renda Fixa Privada:** Calcula *gross-up* e agrupa títulos bancários e públicos; porém **títulos privados ilíquidos (CRIs, CRAs, debêntures, LCIs/LCAs menores)** ainda sofrem com defasagem de marcação a mercado ou exigem tratamento manual.
* **Fundos e Previdência:** Forte base de dados CVM de fundos abertos (com *come-cotas* e análise de fundos similares). Em **Previdência Privada**, sofre das mesmas limitações do Retorno Prime: atraso de cotização D+N nas APIs e ausência de modelagem profunda de portabilidade/tributação progressiva vs. regressiva em nível de certificado (como faz o Quantum Prev).
* **Exterior/Offshore:** **Ponto fraco estrutural:** contas offshore e corretoras internacionais ainda dependem fortemente de cadastros manuais ou planilhas, sem automação nativa robusta de múltiplos custodiantes globais.
* **Imposto de Renda:** Foco em performance bruta/líquida (come-cotas/gross-up) para gestão patrimonial, não em emissão de DARF/IRPF.
* **Benchmarks e Exportação:** Comparação avançada multiativos, janelas móveis, **relatórios em PDF *white-label*** com marca/logo do escritório e recursos recentes de **IA e integração via protocolo MCP**.

#### Análise de UX/UI
* **Pontos Fortes:** Interface Web muito mais moderna, limpa e amigável que Smartbrain, Quantum e Comdinheiro; curva de aprendizado reduzida e relatório PDF *white-label* pronto para reunião de revisão.
* **Pontos Fracos:** Depende de estabilidade de APIs de terceiros (XP/BTG/Open Finance); não executa ordens; exige conferência operacional antes de enviar relatórios para clientes em carteiras com crédito privado ilíquido ou offshore.

#### Pontos Fracos Críticos (Evidências Reais)
1. **Fragilidade em Offshore e Crédito Privado Ilíquido:** Consultores que atendem clientes *Wealth* com patrimônio em dólar fora do Brasil ou carteira pesada de CRIs/CRAs/debêntures encontram lacunas que os obrigam a recorrer a ajustes manuais ou planilhas paralelas.
2. **Instabilidade de Conexões Open Finance / XP / BTG:** Mudanças de APIs ou expiração de consentimentos no Open Finance exigem reautenticações frequentes do cliente final, gerando atrito operacional no atendimento.
3. **Limitação em Previdência Avançada (Certificados e Regimes Fiscais):** Fica atrás de Quantum Finance e Comdinheiro na granularidade atuarial de certificados de previdência, carências de portabilidade e simulação tributária de longo prazo.

---

## Síntese Estratégica — Base para a "Ferramenta Perfeita"

### 1. Matriz Comparativa Geral (13 Players)

| Ferramenta | Segmento | Preço Atual | Cobertura Fundos / Previdência | Renda Fixa Privada | Qualidade UX/UI | Relatório Executivo (PDF) | Principal Ponto Fraco |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Kinvo** | B2C | Free (10 ativos) / R$ 179,90/ano (12x R$ 19,90) ou isenção BTG | Média (fundos básicos; previdência limitada/manual) | Média (não vem pela B3; depende de Open Finance/manual) | Boa (Mobile forte; Web assimétrica) | Sim (apenas no Premium) | Quebras de sync (B3/Open Finance), preço médio quebrado em custódia e limite de 10 ativos no Free |
| **Investidor10** | B2C | Free / R$ 238,80/ano (12x R$ 19,90) | Fraca (foco em FIIs/Ações; previdência manual) | Básica (lançamento manual para CDB/LCI/LCA/CRI/CRA) | Excelente (Mobile 4,8–4,9★; Web limpa) | Limitado (depende de Print/extensões Chrome) | Dependência manual fora da B3, atrasos em eventos corporativos e sem exportação nativa robusta |
| **Status Invest** | B2C | Free / Bull R$ 262,80/ano (12x R$ 21,90) | Média (dados de fundos bons; previdência não nativa) | Básica (manual ou sujeita a falhas de importação) | Mista (Web densa/poluída; Mobile 3,3★) | `[Não confirmado publicamente]` | App mobile instável/lento, poluição visual e falhas pós-migração de corretoras |
| **GorilaVIEW** | B2C / B2B | Free (até 3 portfólios) / PRO sob consulta | Boa (fundos abertos bem tratados; previdência manual) | Excelente (trata taxas, líquido e carências com precisão) | Muito Boa (4,4★; limpa e sem ruído) | Sim (PDF nativo no Free; White-label no PRO) | Opacidade de preço no PRO e atrito manual em fundos fechados/ativos ilíquidos |
| **MyProfit** | B2C | Free / R$ 238,80/ano (BR) / R$ 358,80/ano (PRO Global) | Fraca (foco em bolsa/EUA/cripto; previdência `[NC]`) | Confusa (exibe líquido descontando IR, divergindo da corretora) | Mediana (utilitária/contábil; fraca em análise de portfólio) | Foco fiscal (IRPF/DARF); executivo `[NC]` | Bugs em opções/exercícios complexos e "caixa-preta" líquida na Renda Fixa |
| **Grana Capital** | B2C | Free (sem IR) / R$ 239,90 a R$ 359,00/ano | Nenhuma (não consolida fundos ou previdência) | Nenhuma (foco exclusivo em RV na B3) | Muito Boa (onboarding rápido; RA1000) | Foco IR (importa direto no IRPF Receita) | Só serve para Renda Variável na B3; inútil como consolidador patrimonial completo |
| **TradeMap** | B2C | Plus R$ 49,90/mês (R$ 499,90/ano) / Premium R$ 129,90/mês | Média (fundos básicos; previdência `[NC]`) | Média (suporta RF + Open Finance) | Poluída (super-app pesado e inchado) | Exporta Excel nativo no portal web | Paywall caro demais para B3, lentidão em picos de mercado e feature bloat |
| **Mais Retorno Prime** | B2C | R$ 29,90/mês no anual (R$ 358,80/ano) | Boa em Fundos (come-cotas); Previdência limitada | Boa (aplica *gross-up*, mas sem fluxo de cupons/MtM ágil) | Boa (analítica na Web; pouco mobile-first) | Sim (PDF nativo) | Travado a 1 única carteira no plano e fraco em contas Offshore diretas |
| **Hub3** | B2C | 100% Gratuito | Básica (fundos simples; previdência `[NC]`) | Básica (visualização de saldo CDB/LCI/LCA/Tesouro) | Boa (moderno, mas focado em mobile/social) | `[Não confirmado publicamente]` | Bug recorrente de "Erro ao vincular B3", sem IR e profundidade analítica rasa |
| **Smartbrain** | B2B | Sob consulta `[NC]` (AUM / carteiras / módulos) | Excelente (fundos exclusivos, taxas e PGBL/VGBL) | Muito Boa (captura B3 + boletagem/precificação) | Mista (App cliente ótimo; Backoffice legado) | Sim (PDF White-Label personalizável) | Curva de aprendizado alta no backoffice, boletagem ilíquida manual e preço opaco |
| **Quantum Finance** | B2B | Sob consulta `[NC]` (Enterprise / licenças / AUM) | Referência (Quantum Prev: planos×FIEs, portabilidade, XML 4.01) | Excelente (FIDCs, CRIs/CRAs, múltiplas fontes de preço) | Pesada (terminal institucional denso) | Sim (PDF White-Label, lâminas e Excel) | Complexidade extrema para uso ágil e custo inacessível fora de grandes casas |
| **Comdinheiro** | B2B | Sob consulta `[NC]` (clientes/CPFs e white-label) | Excelente (certificados previdência, portabilidade e fundos) | Excelente (cálculos atuariais e fluxo completos) | Ruim (visual arcaico de planilha/terminal) | Sim (PDF White-Label, App e Excel) | Curva de aprendizado íngreme (exige treinamento) e UI hostil ao cliente |
| **Retorno Pro** | B2B | R$ 199,90/mês (anual) ou R$ 250/mês (Integrações) | Boa em Fundos; Média/Limitada em Previdência | Média (bom em *gross-up*; fraco em CRIs/CRAs ilíquidos) | Muito Boa (moderna e ágil frente aos B2Bs legados) | Sim (PDF White-Label) | Fraco em Offshore direto, instabilidade XP/BTG/Open Finance e previdência rasa |

*(Legenda: `[NC]` = `[Não confirmado publicamente]`)*

---

### 2. Mapa das Maiores Dores Não Resolvidas (As 5 Falhas Estruturais do Mercado)

1. **O "Buraco Negro" da Renda Fixa Privada, Fundos e Previdência no Varejo:**
   A API da B3 resolve Ações, FIIs, ETFs, BDRs e Tesouro Direto, mas **não resolve CDBs bancários de balcão, fundos abertos/exclusivos nem Previdência Privada (PGBL/VGBL)**. O Open Finance brasileiro ainda falha na entrega padronizada de taxa contratada, indexador exato, carência e certificado de previdência. Resultado: 90% dos apps B2C exibem apenas um "retrato parcial" do patrimônio ou forçam manutenção manual humilhante.
2. **Preço Médio e Rentabilidade "Caixa-Preta" (Zero Auditabilidade):**
   Quando o usuário vê uma rentabilidade de `14,2%` ou um preço médio de `R$ 28,45`, **nenhum app B2C explica a conta**. Transferências de custódia chegam sem custo de origem, bonificações chegam com valor zero, proventos às vezes são somados no cálculo e às vezes não (Ponderado vs. Ajustado), e Renda Fixa mistura saldo Bruto com Líquido (caso MyProfit). Sem uma trilha de auditoria visível ("como chegamos neste número"), o investidor perde a confiança e volta para a planilha própria.
3. **Comparativo Ilusório com Benchmarks (CDI / IPCA / Ibovespa):**
   A maioria dos consolidadores B2C compara a variação percentual simples de preço ou soma aportes ao retorno sem usar **cotização real (TWRR — Time-Weighted Return)** ou **TIR (MWRR — Money-Weighted Return)** corretamente parametrizada para fluxos de caixa. Pior: ignoram *come-cotas*, IR regressivo latente e *gross-up* (fazendo um CDB de 100% do CDI parecer igual a uma LCI de 95% do CDI antes do imposto).
4. **O Abismo de UX & Preço entre B2C ("Superficial") e B2B ("Jurássico e Opaco"):**
   Não existe um meio-termo digno para o **investidor patrimonial exigente (R$ 300k–5M+)** nem para o **consultor CVM independente iniciante**. Ou você usa um app B2C colorido cheio de notícias, rede social e paywall de R$ 20/mês que quebra fora da B3, ou paga milhares de reais "sob consulta" por um software B2B com interface de terminal de 2005 e treinamento obrigatório.
5. **Silenciamento e Fragilidade das Integrações (Sincronização Quebrada sem Diagnóstico):**
   Quando o token da B3 expira, quando a XP/BTG muda um endpoint de Open Finance ou quando falta uma nota de corretagem após transferência de custódia, o consolidador simplesmente **para de atualizar em silêncio** ou exibe um erro genérico (*"Erro ao vincular B3"*). O usuário descobre dias depois que seu patrimônio está congelado ou duplicado.

---

### 3. Blueprint da "Ferramenta Perfeita"

#### A. Diferenciais Obrigatórios (*Must-Have*) para Bater o Mercado

1. **Motor de Cálculo Auditável ("Glass-Box Math"):**
   * Cada número crítico (Preço Médio, Rentabilidade TWRR, TIR/MWRR e Lucro Líquido) deve ser **clicável para abrir um "Raio-X da Fórmula"**: lista cronológica de compras, vendas, taxas, proventos, desdobramentos e transferências de custódia que geraram aquele resultado.
   * **Toggle Global Bruto vs. Líquido (Pós-IR e Pós-Come-Cotas):** Permite alternar com um clique entre valor bruto na corretora (para bater centavo por centavo com o extrato do banco) e valor líquido real de resgate (já descontando IR regressivo de RF/Previdência e IOF).
   * **Pendência Guiada de Custo de Origem:** Ao detectar transferência de custódia da B3 sem preço de compra, em vez de calcular preço médio zero ou errado em silêncio, destacar o ativo em uma **Caixa de Pendências de Conciliação** com 1 clique para preencher o custo ou importar o PDF da nota antiga.
2. **Cotização Real & Comparativo Honesto contra CDI / IPCA+ / Ibovespa:**
   * Cálculo nativo por **Sistema de Cotas (TWRR)** para medir a habilidade de alocação sem distorção de aportes/resgates, lado a lado com a **TIR (MWRR)** para medir o ganho efetivo sobre o capital do investidor.
   * ***Gross-Up* Automático em Renda Fixa:** Conversão automática de LCI/LCA/CRI/CRA/Debêntures Incentivadas para `% equivalente do CDI` tributado, considerando o prazo real até o vencimento.
3. **Motor Especializado de Fundos & Previdência (O Golpe de Mestre contra o Varejo):**
   * Cadastro inteligente por **CNPJ do Fundo / SUSEP do Plano**: o sistema puxa automaticamente lâmina CVM, taxa de administração, taxa de performance, prazo de cotização (D+N) e histórico de cotas.
   * Para **Previdência (PGBL/VGBL)**: suporte a **múltiplos certificados**, seleção de regime tributário (**Regressivo vs. Progressivo**) com cálculo da alíquota atual por faixa etária do aporte, e **Simulador de Portabilidade** (mostrando quanto o investidor economiza em taxa de administração ao migrar de um fundo bancário caro para um plano moderno sem perder o histórico de tempo do certificado).
4. **Ingestão Híbrida Resiliente + Saúde das Conexões (Connection Health Center):**
   * Combinar **API Oficial B3 + Open Finance + Parser Universal de Extratos (PDF/Excel/XML 4.01/Notas SINACOR)** com IA estruturada e validação determinística.
   * **Status explícito de cada fonte:** Badge visível (`B3: Sincronizado há 2h`, `BTG Open Finance: Consentimento vence em 5 dias — Renovar em 1 clique`), eliminando falhas silenciosas.
5. **Relatório Executivo Institucional em 1 Clique (PDF + Excel Limpo):**
   * Geração instantânea de um **PDF Executivo de 4 a 6 páginas** com design editorial impecável (estilo carta de Family Office), contendo: Resumo Patrimonial, Evolução vs. CDI/IPCA, Atribuição de Performance por Classe, Mapa de Liquidez/Vencimentos de Renda Fixa e Diagnóstico de Riscos/Taxas — **sem precisar ser cliente Enterprise**.

---

#### B. Diretrizes de UX/UI

**O que copiar de bom do mercado:**
* **Investidor10 / Gorila:** Clareza visual imediata do dashboard principal, agenda de proventos limpa e foco no longo prazo (sem poluição de *home broker*).
* **TradeMap (apenas a mecânica de conciliação):** A ideia da tela de "Conciliação de Custódia" editável linha a linha (separando Preço Médio Ponderado vs. Ajustado).
* **Retorno Pro / Gorila:** Relatório PDF limpo que substitui apresentações manuais e *gross-up* nativo na tela de renda fixa.
* **Grana Capital:** Fluxo guiado de onboarding B3 e entrega fiscal direta (objetivo claro, zero jargão desnecessário).

**Antipadrões visuais e de fluxo a evitar a todo custo:**
* **Antipadrão "Super-App Poluído" (TradeMap / Hub3):** Nunca misturar consolidador patrimonial com feed de rede social, notícias clickbait, campeonato de day trade e controle de gastos de cartão de crédito na navegação primária.
* **Antipadrão "Terminal Anos 2000" (Comdinheiro / Quantum):** Proibido telas com 40 filtros simultâneos, tabelas sem respiro tipográfico e nomenclatura criptografada sem tooltip explicativo.
* **Antipadrão "Assimetria Mobile vs. Web" (Status Invest / Kinvo):** Não criar um app mobile que trava ou esconde funções críticas de edição que só existem na Web. Use uma arquitetura responsiva e unificada onde o Mobile é excelente para consulta/alertas e a Web é um workspace ágil para conciliação e relatórios.
* **Antipadrão "Dark Patterns de Assinatura":** Proibido esconder botão de cancelamento, prometer "Grátis" travando tudo no 11º ativo sem aviso claro no onboarding, ou empurrar plano B2B "sob consulta" para quem só quer gerenciar a carteira da própria família.

---

#### C. Arquitetura de Valor e Precificação (Ponte B2C Exigente ↔ B2B Independente)

A estratégia vencedora é uma **escada de valor transparente e modular (*Product-Led Growth*)**, eliminando o "muro do Sob Consulta" até o nível médio-alto:

1. **Tier Free — "Radar B3" (R$ 0/mês):**
   * Conexão B3 automática (sem limite artificial de 10 ativos — para vencer Kinvo e atrair base), 1 carteira consolidada, proventos e saldo patrimonial básico.
   * *Objetivo:* Aquisição massiva e prova de velocidade/UI sem fricção.
2. **Tier Investor Pro — "Patrimônio 360º" (R$ 29,90/mês no anual ou R$ 39,90/mês mensal — transparente e sem fidelidade forçada):**
   * Até **5 carteiras/subcarteiras** (PF, Cônjuge, Filhos, PJ, Exterior), Open Finance ilimitado + Parser IA de extratos/PDF/CSV de Renda Fixa Privada, Fundos (CVM) e Previdência (múltiplos certificados + simulador de portabilidade), Exterior multimoeda, Glass-Box Audit Trail, Toggle Bruto/Líquido e **PDF Executivo**.
   * *Objetivo:* Capturar o público órfão do Investidor10/Kinvo/TradeMap que tem patrimônio diversificado e hoje volta para o Excel.
3. **Tier Fiscal Add-on ou Bundle — "IR Automático" (+ R$ 14,90/mês ou R$ 149/ano):**
   * Módulo opcional de apuração mensal de DARFs, controle de prejuízos acumulados (BR + Exterior/Cripto) e exportação pronta para Receita Federal. Evita encarecer o plano de quem já tem contador ou só faz *Buy & Hold* isento.
4. **Tier Advisor / Consultor Independente — "Advisor Self-Service" (R$ 149/mês base + R$ 15 por CPF ativo acima de 10 clientes):**
   * **Preço 100% público no site e contratação em 5 minutos.** Inclui painel multi-clientes, marca *White-Label* no PDF Executivo e no Portal Web/App do cliente, importação em lote (XML 4.01 / extratos XP e BTG), alertas de vencimento/desenquadramento e diagnóstico de prospecção (para bater Retorno Pro e Smartbrain na entrada).
5. **Tier Wealth / Enterprise (Sob Consulta — apenas acima de 100 clientes ou API/App Dedicado):**
   * SLA dedicado, APIs de backoffice, múltiplos analistas e app publicado nas lojas com a marca do MFO.

---

#### D. Roadmap Sugerido de MVP (Impacto vs. Complexidade Técnica)

| Fase | Horizonte Sugerido | Escopo Priorizado | Impacto no Usuário | Complexidade Técnica |
| :--- | :--- | :--- | :--- | :--- |
| **Fase 1: Core Auditável & B3+RF** | Meses 1–3 | • Integração B3 resiliente com *Connection Health Center* (zero erro silencioso)<br>• Motor de cálculo **Glass-Box** (TWRR, MWRR, Preço Médio auditável com fila de pendências de custódia)<br>• Cadastro inteligente + **Gross-Up** de Renda Fixa Privada e Tesouro<br>• Parser IA de Notas de Corretagem (PDF) e Extratos CSV/Excel<br>• Exportação de **PDF Executivo limpo** | **Altíssimo:** Resolve imediatamente a dor de confiança nos cálculos, a opacidade do preço médio e a perda de tempo pós-transferência de custódia. | **Média:** API B3 + motor de cotização determinístico bem testado + gerador de PDF. |
| **Fase 2: Fundos, Previdência, Open Finance & Exterior** | Meses 4–6 | • Base CVM automatizada de Fundos (lâmina, taxas, D+N, *come-cotas*)<br>• **Módulo Previdência Pro:** múltiplos certificados PGBL/VGBL, tabela regressiva/progressiva, análise de taxas e **Simulador de Portabilidade**<br>• Integração **Open Finance** multi-bancos/corretoras<br>• Consolidação **Offshore/Exterior** multimoeda (USD/EUR → BRL) com retorno em moeda original vs. convertida | **Transformador:** Fecha o gap histórico contra os apps B2C e cria fosso competitivo imediato frente a Kinvo, Investidor10 e Status Invest. | **Alta:** Normalização de dados CVM/SUSEP, conciliação Open Finance e motor multimoeda/tributário. |
| **Fase 3: Escala B2B Self-Service & Módulo Fiscal** | Meses 7–10 | • Workspace **Advisor Self-Service**: gestão multi-CPF, Portal do Cliente e PDF *White-Label*<br>• Importação institucional (**XML 4.01**, extratos padronizados XP/BTG)<br>• Módulo Add-on de **IR Automático** (DARFs BR + ganho de capital Exterior + arquivo IRPF)<br>• Alertas inteligentes proativos (vencimento de CDB/FGC, janelas de portabilidade de previdência, desenquadramento de metas) | **Expansão de Receita (ARPU/LTV):** Captura consultores CVM/MFOs insatisfeitos com Comdinheiro/Smartbrain e monetiza o fluxo fiscal B2C. | **Alta:** Multi-tenancy B2B, parser XML 4.01 e engine fiscal completo da Receita Federal. |
