---
name: gamb-continuity-guard
description: Preserva tarefa, contexto e quota. Cria checkpoints e roteia trabalho antes do esgotamento do provider.
---
# Gamb Continuity Guard

Nunca pare a missão por simples consumo; preserve a execução via checkpoint e routing.

- >5%: continue.
- <=5% e >2%: crie Continuity Report e Remaining Work Plan; decida CONTINUE ou ROUTE.
- <=2%: pare trabalho substantivo; reserve apenas checkpoint, relatório, handoff e routing.

Use a menor quota confiável entre janelas aplicáveis. Contexto de sessão é eixo separado. Se a quota não for verificável, marque `unknown` e não invente percentuais.

O relatório deve registrar objetivo, estado, concluído, em andamento, pendente, arquivos, diffs, locks, validações, decisões, provider, fonte da medição, próxima ação e prompt de continuidade.

Use o [contrato operacional compartilhado](../gamb-maestro/references/operational-contract.md) para hierarquia e checkpoint, sem duplicar o planejamento.
