---
name: gamb-maestro-continue
description: Conduz um ciclo delimitado de programação ou retomada do Gamb Maestro a partir do estado e da fila autorizada, com checkpoint, revisão e evidências. Use para continuar o desenvolvimento do próprio Maestro.
metadata:
  revision: REV.06
---

# Continuidade do Gamb Maestro

Esta skill orienta o Codex em uma sessão ativa. Não executa código sozinha, não agenda sessões e não concede autorização para implementar itens apenas planejados.

## Entrada e seleção

1. Confirme o workspace Gamb Maestro. Leia AGENTS.md, docs/STATUS.md e docs/CONTINUIDADE-REV.06.md. Use gamb-maestro-pilot quando disponível, em modo DEV para programação ou AUTOMATION para infraestrutura. As regras abaixo bastam para conduzir o ciclo se a skill piloto não estiver acessível.
2. Compare o checkpoint com os arquivos reais e o pedido atual. Não trate catálogo habilitado como prova de provider acessível. Não copie prompts, respostas, cookies ou credenciais para o registro.
3. Selecione apenas uma unidade autorizada e com dependências satisfeitas. Planejamento não autoriza execução futura. Um pedido para executar P1 autoriza somente o escopo de P1. Não avance automaticamente a P2.
4. Antes de editar, registre no bloco operacional de docs/STATUS.md: id, objetivo, estado, escopo permitido, exclusões, aceite, condutor, workers permitidos, política paga, orçamento, checkpoint, evidências e próximo passo. Mantenha a fila existente no plano, sem criar outro tracker.

## Execução contida

- Codex conduz e revisa. Padrão do primeiro ciclo: nenhum worker externo, uma unidade, concorrência 1, profundidade 0, até 30 minutos, até 2 tentativas por comando com falha e nenhum gasto adicional autorizado. São limites operacionais manuais, não garantias implementadas pelo núcleo. Se o pedido definir limites menores, respeite-os.
- Antes de editar, preserve cópia recuperável dos arquivos existentes que serão alterados e inventário dos novos. Como o workspace pode não ter Git, não dependa de worktree disponível: use cópia isolada para código e integre somente o diff aprovado pelo Codex, verificando que os originais não mudaram desde a cópia. Nunca sobrescreva mudanças concorrentes. Não copie segredos, caches de autenticação ou node_modules para arquivos de entrega.
- Só use workers após prova atual de transporte documentado, acesso e custo permitido. Limite explícito por provider/conta e retorno condensado são pré-requisitos; não recrute subworkers. Sem provider elegível, salve paused. Não troque para API paga ou transporte experimental.
- ExecutionGuard recebe adapters previamente autorizados: ele sozinho não aplica consentimento pago, orçamento, isolamento nem lease. Não o apresente como executor completo.
- Salve checkpoint antes de pausa, troca de provider ou encerramento: identificador, estado, arquivos e hashes relevantes, resultados sanitizados dos checks, pendências e próxima ação. Guarde apenas metadados e referências, nunca conteúdo bruto de conversas ou payload arbitrário.
- Ao retomar running sem executor vivo comprovado, trate como interrupção: inspecione diff e evidências antes de repetir. Não repita ação externa sem verificar se já ocorreu. Retry-after indica quando reavaliar, não permissão para iniciar um loop.

## Verificação e fechamento

Execute npm run check, npm test, npm run check:agents e npm run test:antigravity. Para mudança de bundle, execute também npm run build; runtime VS Code só está comprovado com evidência do host de desenvolvimento. Revise escopo, diff, preservação de arquivos e aceite funcional. Testes existentes verdes não provam nova integração externa.

Atualize o bloco de STATUS e a linha da unidade na fila. Use ready, running, verification, done, paused ou blocked; done requer aceite completo. Checkpoint completed do núcleo significa execução do adapter concluída, não aprovação da tarefa. Ao atingir limite, preserve paused e condição de retomada; com falta de decisão indispensável, registre blocked e a entrada faltante.

Encerre após uma unidade. Informe resultado, arquivos, validações, limitações e um próximo passo. Não faça push, publicação, instalação de extensão, configuração global ou recorrência sem pedido explícito. Artefatos finais usam REV.06; não altere a revisão interna de outras skills. Nunca escreva o caractere U+2014.
