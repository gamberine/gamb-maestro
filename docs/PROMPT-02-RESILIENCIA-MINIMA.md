# Prompt 02 — Resiliência mínima sem inflar o bootstrap

Use este prompt no agente de código **depois que o Prompt 01 estiver concluído e validado**.

```text
PROJETO
Gamb Maestro.

OBJETIVO
Adicionar duas capacidades mínimas e desacopladas:
1. fallback do Gamb Design System;
2. controle de execução/failover básico entre adapters.

ANTES DE ALTERAR
- Leia AGENTS.md.
- Leia docs/STATUS.md.
- Leia docs/DECISIONS.md.
- Confirme que build/check/test atuais passam.
- Não reestruture o monorepo.

ESCOPO A — DESIGN SYSTEM LOADER
Criar um loader pequeno na Webview que:
- tente primeiro a CDN configurada;
- suporte integrity/crossorigin quando configurados;
- use timeout padrão de 2000 ms;
- em erro ou timeout carregue o CSS local;
- retorne somente a origem utilizada e motivo do fallback.
O carregamento local deve funcionar offline.

CDN ATUAL
https://cdn.jsdelivr.net/gh/gamberine/gamb_variaveis@v1.0.2/dist/gamb-design-system.min.css

SRI ATUAL
sha384-0RkaeBVrvP5nmOc5Xw/bAfB5NtpGWffBEUlQ3Kl5mWJJnehmZUXOc3XEzPMSF66h

ESCOPO B — EXECUTION GUARD
Criar no core:
- ProviderAdapter;
- classificação de falha:
  rate_limited | quota_exhausted | transient | fatal;
- ExecutionGuard;
- checkpoint de execução.

REGRAS
- Tentar providers ativos em ordem.
- Erro recuperável tenta próximo provider.
- Se não houver reserva, estado vira paused.
- Se houver retry-after conhecido, persistir retryAt.
- Erro fatal não deve ficar ciclando entre providers.
- Nunca armazenar chave, prompt ou resposta no checkpoint.

NÃO FAZER
- Não criar scheduler.
- Não criar polling.
- Não criar daemon.
- Não implementar roteamento inteligente.
- Não implementar painel financeiro.
- Não adicionar provider real sem necessidade.
- Não alterar a arquitetura geral.
- Não fazer release/push sem autorização.

TESTES MÍNIMOS
- CDN indisponível -> CSS local.
- CDN timeout -> CSS local.
- primeiro provider 429 -> segundo provider executa.
- quota no último provider -> tarefa paused.
- erro fatal -> failed.
- nenhum provider ativo -> paused.

VALIDAÇÕES
npm run check
npm run test
npm run build

AO FINAL
Atualize docs/STATUS.md e docs/DECISIONS.md.
Responda somente:
1. resultado;
2. arquivos alterados;
3. testes/validações;
4. pendências;
5. próximo passo único.
```
