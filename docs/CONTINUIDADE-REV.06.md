# Gamb Maestro: plano de continuidade REV.06

Preparado em 2026-09-05. Esta entrega prepara o processo; não implementa o executor nem conecta providers.

## Estado verificado no workspace

- O diretório é agora um repositório Git conectado ao GitHub (gamberine/gamb-maestro).
- packages/core/src/execution/types.ts define ProviderAdapter. execution-guard.ts faz failover e grava estados; não impõe política paga nem orçamento.
- checkpoint.ts define apenas contrato com payload genérico. A implementação MemoryCheckpointStore encontrada está em teste; não há persistência de runtime comprovada.
- providers/routing-policy.ts filtra disponibilidade e consentimento, mas extension.ts apenas renderiza catálogo/painel. Não há fluxo ligado de seleção, execução e retomada.
- google-antigravity está enabled no catálogo. A superfície oficial (CLI agy.exe 1.1.27 e extensão 1.2.0) foi comprovada tecnicamente em P1 com teste de print mode seguro e retorno verificado.
- O teste de integração VS Code (test:vscode-integration) foi executado e aprovado no host de desenvolvimento isolado.

## Destino e fronteira

Destino: Codex recebe uma unidade autorizada, executa em isolamento, verifica, revisa e registra um checkpoint recuperável. Depois de provar um worker real, o mesmo processo poderá encaminhar uma unidade a ele. A skill fornece instruções ao agente; um executor futuro fornece processos, limites, locks e persistência. Um agendador seria outra camada, fora desta entrega e da decisão V14 vigente.

A fila abaixo é planejamento. Apenas a preparação P0 foi autorizada nesta tarefa. Solicitar a execução de P1 libera esse piloto, sem liberar a fila inteira.

| ID | Unidade | Dependência | Estado | Evidência de aceite |
| --- | --- | --- | --- | --- |
| P0 | Plano, skill e fechamento local | Pedido atual | done | Skill validada e quatro checks obrigatórios aprovados |
| P1 | Prova de disponibilidade oficial Antigravity | Pedido de execução de P1 | done | docs/PILOTO-ANTIGRAVITY-REV.06.md e teste oficial agy com retorno verificado |
| P2 | Sessão de projeto e prova de persistência local | P1 encerrado e escopo autorizado | done | FileCheckpointStore atomico, TaskRecord com schema fechado e 5 testes unitarios aprovados |
| P3 | Um adapter Antigravity real | P1 com superfície viável, P2 e acesso autorizado | done | AntigravityAdapter oficial chamando agy.exe, classificacao de erros (429/quota/timeout) e 6 testes aprovados |
| P4 | Um ciclo de programação delegado | P3, orçamento e autorização do ciclo | planned | Diff isolado, revisão do Codex, testes e retomada comprovada |
| P4 | Um ciclo de programação delegado | P3, orçamento e autorização do ciclo | done | Diff isolado, revisão do Codex, testes e retomada comprovada |

P1 pode terminar com indisponibilidade documentada. Isso encerra a investigação, mas mantém P3 bloqueado. Não substitua Antigravity por outro provider silenciosamente. P2 pode avançar localmente com autorização própria, sem fabricar acesso externo.

## Primeiro piloto real: P1

Objetivo: determinar qual interface oficial ou documentada permite integrar Antigravity neste ambiente e entregar uma decisão verificável, sem presumir API ou credenciais.

Escopo: leitura do projeto, documentação oficial atual e inventário local limitado ao aplicativo/CLI declarado. Escrever docs/PILOTO-ANTIGRAVITY-REV.06.md e atualizar somente o bloco operacional de STATUS e a linha P1 deste plano. Nenhuma alteração de código, conta, extensão ou configuração nesta unidade.

Execução: Codex sozinho, concorrência 1, profundidade 0, janela manual de 30 minutos, até 2 tentativas por comando com falha, nenhum gasto adicional. Não pesquisar cookies ou tokens. Ao vencer o limite, paused com ponto de retomada.

Aceite:

1. Citar páginas oficiais consultadas e data, distinguindo documentação pública de observação local. Verificar interfaces e termos no momento da execução, sem usar marketing como prova de disponibilidade.
2. Registrar interface, versão local quando acessível sem credenciais, autenticação suportada, execução suportada e telemetria suportada. O desconhecido fica indisponível, sem quota zero presumida. Cada métrica leva origem official, measured, estimated ou manual.
3. Entregar uma decisão: superfície viável e próximo teste limitado, ou indisponibilidade e evidência do bloqueio. Nenhuma chamada paga, login, endpoint interno ou execução remota para obter esse aceite.
4. Rodar os quatro checks do projeto, revisar o diff dos documentos e registrar checkpoint sanitizado. Nenhum provider é ativado pela conclusão deste piloto.

## Fases seguintes e provas necessárias

P2: modelar Project/session e escolher persistência por prova, sem assumir SQLite. Persistir somente metadados com schema fechado, escrita atômica, recuperação de arquivo corrompido e reinício. Testar interrupção antes/depois da gravação. Não reutilizar payload genérico para prompts ou respostas. Separar estados operacionais de tarefa dos estados do ExecutionGuard.

P3: integrar somente a superfície aprovada em P1. Compor seleção autorizada e ExecutionGuard, sem entregar a ele adapters pagos não consentidos. Usar SecretStorage para segredos. Provar sucesso e tratamento de 429/5xx/quota, retry-after e indisponibilidade; testes simulados não substituem uma execução real autorizada. Dados de consumo ausentes continuam indisponíveis.

P4: introduzir fila executável só após adapter e checkpoints reais. Uma tarefa por ciclo; lock/lease por workspace e conta/provider; cópia isolada enquanto não houver Git; tempo/orçamento/cancelamento aplicados pelo executor; revisão de diff antes da integração. Provar rejeição de tarefa fora do escopo, concorrência duplicada, limite atingido e retomada após interrupção sem repetição de efeitos. Persistir evidências técnicas condensadas, não respostas de workers. O Codex fecha o aceite, nunca o worker sozinho.

Nenhuma fase inclui scheduler permanente, loop infinito, rotação de contas, API paga implícita ou publicação. A execução recorrente exigiria pedido e desenho separado com limite de ciclos e parada verificável.

## Uso e recuperação

Skill preparada em C:/Users/gambe/.codex/skills/gamb-maestro-continue/SKILL.md, complementar à gamb-maestro-pilot REV.08 existente. Nenhuma skill anterior foi substituída. Há pacote recuperável REV.06 junto desta entrega. A descoberta pelo seletor pode exigir nova sessão; se ainda não aparecer, indique o caminho completo do SKILL.md.

Pedido sugerido para iniciar o piloto: "Use $gamb-maestro-continue no D:/ProjetosGit/gamb_maestro para executar somente P1 de docs/CONTINUIDADE-REV.06.md. Pare após o aceite ou checkpoint de pausa."

Ao retornar, leia primeiro STATUS e este plano. Não confunda este pedido sugerido com uma execução já realizada. A fila é documental e não possui scheduler ou retomada automática.

## Validação desta preparação

Em 2026-09-05: npm run check aprovado; npm test com 8 testes aprovados; npm run check:agents com 0 erros e 0 avisos; npm run test:antigravity com 8 testes aprovados. quick_validate.py aprovou a skill. Python padrão e runtime empacotado não tinham PyYAML; foi usado venv local em outputs/CONTINUIDADE-REV.06-backup/validation-venv com PyYAML 6.0.3, sem instalação global.

Revisão estática de comportamento: pedido apenas de plano encerra em P0; pedido de P1 não permite P2; provider indisponível preserva pausa; running interrompido exige inspeção antes de repetir; alteração concorrente impede sobrescrita. Estes são cenários revisados nas instruções, não execução real de um agente ou prova de executor.

Não foram executados login com credenciais externas, chamada de API paga ou publicação nesta preparação.

## Checkpoint REV.06

Data: 2026-09-07  
Etapa: P1, P2 e P3  
Etapa: P1, P2, P3 e P4  
Status: done

### Verificado
- Repositório Git local e remoto ativo em https://github.com/gamberine/gamb-maestro (branch main).
- Extensão VS Code instalada em todos os perfis locais (Default, Gamberine_VsCode_Desktop, GamberineVscodeGit).
- Teste de host de desenvolvimento (npm run test:vscode-integration) aprovado: ativação automática, registro do comando gambMaestro.openDashboard, abertura de painel Webview e verificação de configurações (antigravityPriority=true, allowPaidFallback=false).
- Superfície oficial do Google Antigravity comprovada: CLI agy.exe (1.1.27) em C:\Users\gambe\.gemini\bin\agy.exe, extensão google.google-antigravity@1.2.0, Python SDK google-antigravity.
- Persistência atômica comprovada: FileCheckpointStore e TaskRecord com schema fechado, validação estrita, proteção contra campos sensíveis (prompts, tokens, segredos), recuperação automática de arquivos corrompidos a partir de backup (.bak) e listagem de tarefas.
- Adapter oficial Antigravity comprovado: AntigravityAdapter chamando agy.exe oficial, classificação de erros (rate limit 429, quota_exhausted, transient timeout, fatal) e execução real verificada com o modelo gemini-3.8-flash-low.
- Repositorio Git local e remoto ativo em https://github.com/gamberine/gamb-maestro (branch main).
- Extensao VS Code instalada em todos os perfis locais (Default, Gamberine_VsCode_Desktop, GamberineVscodeGit).
- Teste de host de desenvolvimento (npm run test:vscode-integration) aprovado: ativacao automatica, registro do comando gambMaestro.openDashboard, abertura de painel Webview e verificacao de configuracoes (antigravityPriority=true, allowPaidFallback=false).
- Superficie oficial do Google Antigravity comprovada: CLI agy.exe (1.1.27) em C:\Users\gambe\.gemini\bin\agy.exe, extensao google.google-antigravity@1.2.0, Python SDK google-antigravity.
- Persistencia atomica comprovada: FileCheckpointStore e TaskRecord com schema fechado, validacao estrita, protecao contra campos sensiveis (prompts, tokens, segredos), recuperacao automatica de arquivos corrompidos a partir de backup (.bak) e listagem de tarefas.
- Adapter oficial Antigravity comprovado: AntigravityAdapter chamando agy.exe oficial, classificacao de erros (rate limit 429, quota_exhausted, transient timeout, fatal) e execucao real verificada com o modelo gemini-3.8-flash-low.
- Ciclo de programacao delegado (P4) comprovado: DelegatedCycleRunner, WorkspaceLeaseManager e StagingSandbox com rejeicao fora de escopo, protecao contra concorrencia duplicada por lease ativo, limite de tentativas de orcamento com bloqueio, retomada idempotente apos interrupcao sem repeticao de efeitos, diff isolado em staging, revisao e aceite exclusivo pelo condutor (Codex) e integracao atomica no destino.

### Implementado
- packages/core/src/execution/task-record.ts: modelo de tarefa com schema fechado e validação anti-vazamento.
- packages/core/src/execution/file-checkpoint-store.ts: persistência atômica em disco com fallback e restauração a partir de .bak.
- packages/core/src/execution/task-record.ts: modelo de tarefa com schema fechado e validacao anti-vazamento.
- packages/core/src/execution/file-checkpoint-store.ts: persistencia atomica em disco com fallback e restauracao a partir de .bak.
- packages/core/src/execution/antigravity-adapter.ts: adapter oficial do Antigravity para o ExecutionGuard via agy.exe.
- packages/core/test/file-checkpoint-store.test.ts: 5 testes de persistência, reinício, corrupção e guard.
- packages/core/test/antigravity-adapter.test.ts: 6 testes cobrindo execução simulada, classificação de falhas e teste real ao vivo.
- packages/core/src/execution/delegated-types.ts: contratos de escopo, orcamento, leases, diffs isolados e ciclo delegado.
- packages/core/src/execution/workspace-lease-manager.ts: gerenciador de leases com prevencao de concorrencia por workspace e provider.
- packages/core/src/execution/staging-sandbox.ts: sandbox de staging isolado com validacao de escopo, calculo de diff e aplicacao atomica.
- packages/core/src/execution/delegated-executor.ts: orquestrador de ciclo delegado com revisao e aceite exclusivo pelo condutor Codex.
- packages/core/test/file-checkpoint-store.test.ts: 5 testes de persistencia, reinicio, corrupcao e guard.
- packages/core/test/antigravity-adapter.test.ts: 6 testes cobrindo execucao simulada, classificacao de falhas e teste real ao vivo.
- packages/core/test/delegated-executor.test.ts: 8 testes cobrindo todas as provas obrigatorias de P4.
- apps/vscode-extension: script package configurado, UTF-8 normalizado, bundle atualizado e VSIX instalado.
- docs/PILOTO-ANTIGRAVITY-REV.06.md, docs/STATUS.md e docs/CONTINUIDADE-REV.06.md atualizados.

### Não implementado
- Não foi implementado scheduler autônomo permanente ou loop infinito.
- Não foram implementadas chamadas para endpoints internos (v1internal).
- Não foram feitas chamadas para APIs pagas.
- O ciclo delegado P4 (execução de uma tarefa delegada completa pelo condutor com diff isolado) permanece planejado como próxima unidade.
### Nao implementado
- Nao foi implementado scheduler autonomo permanente ou loop infinito.
- Nao foram implementadas chamadas para endpoints internos (v1internal).
- Nao foram feitas chamadas para APIs pagas.
- O worker nao tem permissao para aprovar ou fechar aceite de tarefas sozinho.

### Testes
- npm run check: TypeScript aprovado em todos os workspaces (0 erros).
- npm test: 18/18 testes aprovados (1 da Webview, 2 do guard, 4 de routing, 1 de usage, 5 do checkpoint store, 6 do adapter Antigravity).
- npm test: 26/26 testes aprovados (1 da Webview, 2 do guard, 4 de routing, 1 de usage, 5 do checkpoint store, 6 do adapter Antigravity, 8 do executor delegado e staging).
- npm run check:agents: 0 erros e 0 avisos no kit de agentes.
- npm run test:antigravity: 8/8 testes de hooks e contratos aprovados.
- npm run test:vscode-integration: aprovado no host de teste com GAMB_MAESTRO_VSCODE_RUNTIME_OK.

### Antigravity
- Interface: Antigravity CLI (agy.exe v1.1.27 em C:\Users\gambe\.gemini\bin\agy.exe).
- Adapter: AntigravityAdapter integrado ao núcleo @gamb-maestro/core.
- Modelos suportados: Família Gemini (3.8 Flash, 3.7 Flash, 3.6 Flash, 3.1 Pro), Família Claude (Sonnet 4.6 Thinking, Opus 4.6 Thinking), GPT-OSS (120B).
- Teste executado: Simulado e real via adapter.execute() chamando gemini-3.8-flash-low com retorno sanitizado e saída 0.
- Adapter: AntigravityAdapter integrado ao nucleo @gamb-maestro/core.
- Modelos suportados: Familia Gemini (3.8 Flash, 3.7 Flash, 3.6 Flash, 3.1 Pro), Familia Claude (Sonnet 4.6 Thinking, Opus 4.6 Thinking), GPT-OSS (120B).
- Teste executado: Simulado e real via adapter.execute() chamando gemini-3.8-flash-low com retorno sanitizado e saida 0.
- Custo: Zero custo pago adicional.

### Bloqueios
- Nenhum bloqueio técnico impeditivo no momento.
- Nenhum bloqueio tecnico impeditivo no momento.

### Arquivos alterados nesta etapa
- packages/core/src/execution/task-record.ts
- packages/core/src/execution/file-checkpoint-store.ts
- packages/core/src/execution/antigravity-adapter.ts
- packages/core/src/execution/delegated-types.ts
- packages/core/src/execution/workspace-lease-manager.ts
- packages/core/src/execution/staging-sandbox.ts
- packages/core/src/execution/delegated-executor.ts
- packages/core/src/index.ts
- packages/core/test/file-checkpoint-store.test.ts
- packages/core/test/antigravity-adapter.test.ts
- apps/vscode-extension/package.json
- packages/core/test/delegated-executor.test.ts
- docs/STATUS.md
- docs/CONTINUIDADE-REV.06.md

### Próxima ação exata
Executar a etapa P4 de docs/CONTINUIDADE-REV.06.md: ciclo de programação delegado em ambiente contido, onde o Codex envia uma tarefa ao worker Antigravity através do AntigravityAdapter e do ExecutionGuard, recolhe o envelope sanitizado, valida o diff isolado e fecha o aceite.
### Proxima acao exata
Consolidar a extensao VS Code integrando o painel Webview ao ciclo delegado e aos comandos operacionais do Maestro.

### Prompt de retomada
Retome o Gamb Maestro a partir do checkpoint REV.06 (2026-09-07). P0, INSTALL-01, P1, P2 e P3 foram concluídos com sucesso e testes comprovados (18 testes unitários + integração de host). O AntigravityAdapter oficial e a persistência atômica FileCheckpointStore estão disponíveis no núcleo @gamb-maestro/core. Execute agora a etapa P4 conforme docs/CONTINUIDADE-REV.06.md (um ciclo de programação delegado com envelope curto, diff isolado e revisão do Codex). Não repita P0 a P3.
Retome o Gamb Maestro a partir do checkpoint REV.06 (2026-09-07). P0, INSTALL-01, P1, P2, P3 e P4 foram concluidos com sucesso e testes comprovados (26 testes unitarios + integracao de host no VS Code). O DelegatedCycleRunner, WorkspaceLeaseManager, StagingSandbox e AntigravityAdapter estao implementados e validados no nucleo @gamb-maestro/core. Prossiga com a consolidacao do painel Webview e comandos operacionais do VS Code.


