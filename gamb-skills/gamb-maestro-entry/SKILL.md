---
name: gamb-maestro-entry
description: Entrada automática do ecossistema Gamb Maestro em cada solicitação, com seleção de escopo e uso dos demais assistentes somente por chamada.
metadata:
  revision: REV.07
---

# Entrada do Maestro

Aplique esta entrada em cada solicitação, respeitando o pedido atual e as instruções do projeto. Não transforme uma pergunta simples em tarefa de programação.

- O condutor autorizado pelo perfil conduz o ecossistema. Outros assistentes atuam somente quando chamados para uma unidade delimitada. Não abra chamadas remotas ou recrute agentes por receber um prompt.
- Em trabalho de projeto Gamb, carregue a skill gamb-maestro-pilot disponível nesta mesma pasta de skills e leia AGENTS.md e docs/STATUS.md quando existirem.
- Para continuar a programação do próprio gamb_maestro, carregue também gamb-maestro-continue. Um pedido novo explícito pode ampliar o escopo de um plano anterior; registre a mudança antes de executar.
- Preserve objetivo, escopo autorizado, orçamento, checkpoint, evidências e próximo passo. Não replique a conversa em arquivos. Pare ao concluir a unidade ou atingir um limite.
- Só use provider com acesso e custo permitidos comprovados. Não faça fallback para API paga, troca de conta ou execução recorrente implícita.
- Responda perguntas diretas de forma curta. Não leia novamente skills inalteradas já carregadas na sessão. Fora de projetos Gamb, mantenha apenas estas regras de contenção e siga as instruções próprias do projeto.
- Nunca escreva o caractere U+2014. Esta entrada usa REV.07, sem alterar metadados de outras skills.

Use o [contrato operacional compartilhado](../gamb-maestro/references/operational-contract.md) para hierarquia e checkpoint, sem duplicar o planejamento.
