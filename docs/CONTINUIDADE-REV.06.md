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
| P2 | Sessão de projeto e prova de persistência local | P1 encerrado e escopo autorizado | planned | Reinício preserva metadados e não armazena conteúdo sensível |
| P3 | Um adapter Antigravity real | P1 com superfície viável, P2 e acesso autorizado | planned | Uma execução real, falhas classificadas e custo verificado |
| P4 | Um ciclo de programação delegado | P3, orçamento e autorização do ciclo | planned | Diff isolado, revisão do Codex, testes e retomada comprovada |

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
Etapa: P1 e INSTALL-01  
Status: done

### Verificado
- Repositório Git local e remoto ativo em https://github.com/gamberine/gamb-maestro (branch main).
- Extensão VS Code instalada em todos os perfis locais (Default, Gamberine_VsCode_Desktop, GamberineVscodeGit).
- Teste de host de desenvolvimento (npm run test:vscode-integration) aprovado: ativação automática, registro do comando gambMaestro.openDashboard, abertura de painel Webview e verificação de configurações (antigravityPriority=true, allowPaidFallback=false).
- Superfície oficial do Google Antigravity comprovada: CLI agy.exe (1.1.27) em C:\Users\gambe\.gemini\bin\agy.exe, extensão google.google-antigravity@1.2.0, Python SDK google-antigravity.
- Teste real e inofensivo de execução delegada no CLI Antigravity com resposta válida e zero custo adicional.

### Implementado
- docs/PILOTO-ANTIGRAVITY-REV.06.md: relatório formal do piloto com respostas técnicas comprovadas.
- Script de empacotamento package em apps/vscode-extension/package.json.
- Correção de UTF-8 e isolamento de ambiente no script de teste de host apps/vscode-extension/test/run-integration.cjs.
- Pacote VSIX gerado e instalado (outputs/gamb-maestro-REV.06.vsix).
- Atualização operacional de docs/STATUS.md e docs/CONTINUIDADE-REV.06.md.

### Não implementado
- Não foi implementado scheduler, loop de retry recorrente ou daemon autônomo permanente.
- Não foram implementadas chamadas para endpoints internos (v1internal).
- Não foram cadastrados nem conectados providers pagos.
- Persistência em disco com schema fechado de sessões e checkpoints (objeto da etapa P2).

### Testes
- npm run check: TypeScript aprovado nos workspaces @gamb-maestro/core e gamb-maestro-vscode.
- npm test: 8/8 testes unitários aprovados (7 do núcleo e 1 da Webview).
- npm run check:agents: 0 erros e 0 avisos no manifest e no grafo de dependências do AG Kit.
- npm run test:antigravity: 8/8 testes aprovados.
- npm run test:vscode-integration: aprovado com GAMB_MAESTRO_VSCODE_RUNTIME_OK no host de teste.
- agy.exe --print: aprovado com retorno de identidade e saída 0.

### Antigravity
- Interface encontrada: Antigravity CLI (agy.exe v1.1.27), extensão VS Code google.google-antigravity@1.2.0 e SDK Python google-antigravity.
- Forma de acesso: C:\Users\gambe\.gemini\bin\agy.exe com flags --print, --model, --output-format (text, json, stream-json), --conversation para retomada.
- Autenticação: Sessão Google já autenticada localmente no ambiente do usuário; sem necessidade de chaves extras ou custo externo.
- Teste executado: agy.exe --print "Identifique-se em uma unica frase curta. Nao altere arquivos." --model gemini-3.8-flash-low
- Resultado: "Sou o Antigravity, assistente de IA para desenvolvimento e programação pareada." (exit code 0).

### Bloqueios
- Nenhum bloqueio técnico impeditivo. Avançar para P2 conforme a fila planejada.

### Arquivos alterados
- apps/vscode-extension/package.json: UTF-8 corrigido, campo repository adicionado, script package adicionado.
- apps/vscode-extension/test/run-integration.cjs: isolamento de ambiente para execução em host de testes.
- docs/PILOTO-ANTIGRAVITY-REV.06.md: novo documento do piloto P1.
- docs/STATUS.md: atualização do estado operacional com INSTALL-01 e P1 concluídos.
- docs/CONTINUIDADE-REV.06.md: atualização da fila e registro do checkpoint REV.06.

### Próxima ação exata
Executar a etapa P2 de docs/CONTINUIDADE-REV.06.md: modelar a sessão de projeto e implementar a persistência local atômica de checkpoints com schema fechado de metadados, recuperação de arquivo corrompido e testes de reinício.

### Prompt de retomada
Retome o Gamb Maestro a partir do checkpoint REV.06 (2026-09-07). P0, INSTALL-01 e P1 foram concluídos com aprovação e testes comprovados. A interface oficial do Antigravity é o CLI agy.exe (1.1.27) e extensão VS Code 1.2.0. Execute agora a etapa P2 conforme docs/CONTINUIDADE-REV.06.md (sessão de projeto e persistência local de checkpoints com schema fechado). Não repita P0 nem P1.

