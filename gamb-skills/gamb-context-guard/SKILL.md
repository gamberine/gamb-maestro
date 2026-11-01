---
name: gamb-context-guard
description: Reduz contexto e releituras sem perder decisões, segurança ou continuidade. Use em tarefas longas, retomadas, trocas de provedor, pressão de janela ou repetição de erros.
---
# Gamb Proteção de Contexto

Use uma Cápsula de Contexto e referências por hash. Não releia o histórico completo quando objetivo, restrições, decisões, próximo passo e evidências já estiverem preservados.

Antes de cada unidade:

1. Valide a cápsula, o Git HEAD e os hashes ativos.
2. Monte o menor envelope que preserva objetivo, critérios, restrições, próximo passo e estratégias proibidas.
3. Releia o arquivo-alvo imediatamente antes de editar.
4. Reserve contexto para saída, validação, ponto de continuidade e transferência.
5. Sem medição, informe indisponibilidade, reduza a unidade e salve checkpoint; não invente quota ou garantia. Bloqueie quando orçamento obrigatório de custo não puder ser comprovado ou a reserva conhecida não couber.

Após cada marco, registre somente o delta. Em erro, descarte a unidade isolada, comprove a limpeza, registre o aprendizado sanitizado e exija estratégia materialmente diferente.

- Para o contrato da cápsula, leia [references/context-capsule.md](references/context-capsule.md).
- Para orçamento e limites, leia [references/budget-policy.md](references/budget-policy.md).
- Para falhas e nova estratégia, leia [references/error-strategy.md](references/error-strategy.md).

Use o [contrato operacional compartilhado](../gamb-maestro/references/operational-contract.md) para hierarquia e checkpoint, sem duplicar o planejamento.
