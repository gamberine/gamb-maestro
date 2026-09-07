# ADR — Antigravity como primeira integração externa

**Status:** aceita  
**Data:** 2026-09-04

## Contexto

O projeto já possuía `ProviderAdapter`, failover por tipo de falha e checkpoints, mas ainda não tinha provider real, telemetria nem bootstrap executável. O material estudado mostrou valor em quotas, leases e painel de consumo, ao mesmo tempo em que expôs risco ao usar endpoints internos e rotação de contas.

## Decisão

1. Codex continua sendo o condutor e autoridade de síntese.
2. Google Antigravity é a primeira integração externa a ser provada.
3. O núcleo aceita somente integração oficial ou documentada; transporte interno fica em módulo experimental separado e desabilitado.
4. Providers de cota incluída, gratuita ou local são preferidos para trabalho reversível.
5. API paga nunca é fallback implícito.
6. Toda quota e consumo carregam evidência e classificação de origem.
7. Não há rotação de identidades para contornar limite.
8. Toda mudança em configuração externa exige preview, backup e restauração.

## Consequências

- O painel pode existir antes do coletor, mostrando “não coletado” em vez de dados fictícios.
- GLM e Hermes entram no catálogo como candidatos desabilitados até prova individual.
- Fable/Opus não são classificados como gratuitos sem evidência do plano corrente.
- A implementação avança por uma integração real de cada vez.
