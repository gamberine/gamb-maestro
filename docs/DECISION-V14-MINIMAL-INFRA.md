# V14 — Infraestrutura mínima de resiliência

## Decisão

Adicionar ao núcleo do Gamb Maestro apenas duas capacidades transversais:

1. **DesignSystemLoader**
   - tenta a CDN do Gamb Design System;
   - usa timeout curto;
   - em erro ou timeout, carrega o CSS local;
   - registra apenas a origem utilizada (`cdn` ou `local`).

2. **ExecutionGuard**
   - recebe adapters já configurados;
   - tenta os providers ativos em ordem;
   - em `rate_limited`, `quota_exhausted` ou falha transitória, tenta o próximo;
   - se não houver provider reserva, grava checkpoint `paused`;
   - preserva `retryAfterMs` quando a API fornecer essa informação;
   - não implementa scheduler nesta etapa.

## O que não entra agora

- polling de limite;
- scheduler permanente;
- fila distribuída;
- telemetria financeira;
- previsão de renovação de franquia;
- daemon externo;
- escolha de provider por IA;
- dashboard de custos;
- atualização automática do Design System.

## Motivação

Garantir que falhas de CDN e limites de provedores não interrompam o fluxo,
sem aumentar o bootstrap com serviços que ainda não são necessários.
