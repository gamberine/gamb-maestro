# Skill Selector — REV.09.2

## Decisão

O seletor deixa de ter três categorias. O modelo oficial possui:

- `requires`: obrigatório e automático;
- `contextual`: unificação de recomendados e sugeridos.

## UX

`requires` não entra na lista de escolhas. A interface mostra somente uma seção informativa "Ativas obrigatoriamente". Cada item possui tooltip com "Obrigatório" e o motivo específico.

A lista marcável contém somente skills `contextual`.

Ações:
- Confirmar;
- Sem mais skills de contexto;
- Personalizar.

## Contrato

Exemplo:

```json
{
  "requires": [
    {
      "skill": "gamb-workspace-guard",
      "reason": "Protege arquivos antes de qualquer reescrita."
    }
  ],
  "contextual": [
    {
      "skill": "gamb-reuse",
      "reason": "Procura padrões existentes antes de criar novos.",
      "selected": true
    },
    {
      "skill": "gamb-css-to-framework",
      "reason": "Útil quando houver oportunidade de migrar para o framework existente.",
      "selected": false,
      "when": "framework-opportunity"
    }
  ]
}
```

## Invariante

**REQUIRED IS AUTOMATIC; CONTEXTUAL IS USER-CONTROLLABLE.**
