---
name: gamb-skill-selector
description: Resolve skills obrigatórias e contextuais para uma tarefa. Itens required são ativados automaticamente e não entram como opções marcáveis; itens contextuais são unificados, explicáveis e podem ser marcados/desmarcados.
---

# Gamb Skill Selector

## Regra de seleção

Existem somente dois grupos operacionais:

1. `requires`: obrigatório.
2. `contextual`: opcional/contextual.

Não usar `recommends` nem `suggests`.

## Required

Uma skill em `requires`:

- é ativada automaticamente;
- não aparece na lista principal de seleção;
- não pode ser desmarcada enquanto a condição que a torna obrigatória estiver válida;
- aparece somente em uma área informativa "Ativas obrigatoriamente";
- deve ter tooltip/hover com:
  - rótulo "Obrigatório";
  - motivo específico;
  - regra/condição que provocou a inclusão.

O required participa da execução, mas não ocupa a decisão do usuário.

## Contextual

Todas as antigas recomendações/sugestões tornam-se `contextual`.

Cada item contextual pode declarar:
- `reason`;
- `selected: true|false`;
- `when` opcional;
- score/confidence futuro.

Itens `selected:true` chegam pré-marcados pelo contexto, mas o usuário pode desmarcar.
Itens `selected:false` ficam disponíveis para inclusão manual.

## UX manual

Ao chamar `$gamb-maestro` ou uma sub-skill manualmente:

- mostrar o objetivo/contexto detectado;
- mostrar "Ativas obrigatoriamente" em modo somente leitura;
- mostrar "Skills de contexto" com checkboxes;
- oferecer somente:
  - **Confirmar**;
  - **Sem mais skills de contexto**;
  - **Personalizar**.

Se o usuário chamar diretamente uma sub-skill, o Master continua governando a execução e resolve required/contextual antes de iniciar.

## Explicabilidade

Toda inclusão automática precisa ser explicável pelo registry. Não hardcode relações no Master.

Prefixo de saída: `[GAMB-SKILL-SELECTOR]`.
