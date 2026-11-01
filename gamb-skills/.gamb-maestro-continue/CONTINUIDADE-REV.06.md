> Plano histórico preservado por proveniência, fora da distribuição ativa. Não execute sua fila automaticamente. Use SKILL.md e o estado atual do projeto.

# Gamb Maestro: plano de continuidade REV.06

Preparado em 2026-09-05. Esta entrega prepara o processo; não implementa o executor nem conecta providers.

## Estado verificado no workspace

- O diretório não é repositório Git. STATUS de 2026-09-04 registra bootstrap local, sem instalação da extensão ou conta conectada.
- packages/core/src/execution/types.ts define ProviderAdapter. execution-guard.ts faz failover e grava estados; não impõe política paga nem orçamento.
- checkpoint.ts define apenas contrato com payload genérico. A implementação MemoryCheckpointStore encontrada está em teste; não há persistência de runtime comprovada.
- providers/routing-policy.ts filtra disponibilidade e consentimento, mas extension.ts apenas renderiza catálogo/painel. Não há fluxo ligado de seleção, execução e retomada.
- google-antigravity está enabled no catálogo. Isso é configuração estática, não comprovação de acesso, gratuidade ou integração. Get-Command antigravity não encontrou comando no PATH desta sessão; isso não prova ausência do aplicativo.
- O teste de integração VS Code existe, mas não foi executado nesta preparação: ele abre o aplicativo. Runtime permanece pendente.

## Destino e fronteira

Destino: Codex recebe uma unidade autorizada, executa em isolamento, verifica, revisa e registra um checkpoint recuperável. Depois de provar um worker real, o mesmo processo poderá encaminhar uma unidade a ele. A skill fornece instruções ao agente; um executor futuro fornece processos, limites, locks e persistência. Um agendador seria outra camada, fora desta entrega e da decisão V14 vigente.

A fila abaixo é planejamento. Apenas a preparação P0 foi autorizada nesta tarefa. Solicitar a execução de P1 libera esse piloto, sem liberar a fila inteira.

| ID | Unidade | Dependência | Estado | Evidência de aceite |
| --- | --- | --- | --- | --- |
| P0 | Plano, skill e fechamento local | Pedido atual | done | Skill validada e quatro checks obrigatórios aprovados |
| P1 | Prova de disponibilidade oficial Antigravity | Pedido de execução de P1 | ready, aguardando execução autorizada | Relatório de superfície oficial ou indisponibilidade fundamentada |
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

Não foram executados o piloto P1, o host de desenvolvimento VS Code, login, chamada de provider, publicação ou agendamento. O código de runtime não foi editado nesta preparação.
