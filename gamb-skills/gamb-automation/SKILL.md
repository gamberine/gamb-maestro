---
name: gamb-automation
description: Estrutura automações com trigger, input, transformação, output, estado, falha, retry, checkpoint e observabilidade.
---
# Gamb Automation

Modele: trigger → input → transformação → output → state → failure → resume → observability.

Comece pela menor unidade executável. Não crie daemon/scheduler/serviço permanente sem necessidade comprovada.

Integrações externas devem ter retries limitados, backoff quando apropriado e checkpoint. Preserve idempotência quando possível.
