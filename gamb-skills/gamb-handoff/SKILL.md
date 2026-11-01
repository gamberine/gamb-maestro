---
name: gamb-handoff
description: Transfere tarefa entre agentes, providers ou janelas sem duplicar contexto e sem perder estado.
---
# Gamb Handoff

Aponte para artefatos duráveis em vez de copiar specs inteiras.

Inclua: task ID, objetivo, estado, concluído, em andamento, pendente, arquivos, hashes/diffs relevantes, validações, decisões, blockers, locks, provider, próximo passo exato e skill recomendada.

Nunca inclua secrets, cookies, tokens ou respostas completas de provider.

Use o [contrato operacional compartilhado](../gamb-maestro/references/operational-contract.md) para hierarquia e checkpoint, sem duplicar o planejamento.
