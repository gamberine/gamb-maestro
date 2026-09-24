---
name: gamb-capability-admin
description: Administra o ciclo de vida de novas capacidades do Gamb Maestro de forma simples, segura, rápida, rastreável e preferencialmente automatizada, com suporte a múltiplas fontes e formas de inclusão.
---

# Gamb Capability Admin

Use esta skill quando a solicitação envolver criar, importar, instalar, registrar, ativar, atualizar, desativar, depreciar, arquivar ou reverter uma capacidade do ecossistema Gamb.

## Princípio

Nova funcionalidade não deve exigir alteração manual espalhada pelo núcleo. Prefira contratos, manifests, registry, adapters e discovery.

## Fontes e formas

Suporte arquitetural obrigatório a mais de uma origem:

- LOCAL_WORKSPACE: pasta local com manifest/SKILL.md;
- GIT_REPOSITORY: repositório/ref autenticado ou público;
- PACKAGE: pacote/ZIP aprovado com manifest e hashes;
- MANIFEST: definição JSON/YAML fornecida ao Maestro;
- GUIDED: criação orientada pelo gamb-task-composer.

Uma fonte nova deve implementar contrato comum; não hardcode lógica específica no Master.

## Ciclo de vida

DISCOVER → DESCRIBE → VALIDATE → COMPATIBILITY → SECURITY → STAGE → INSTALL → REGISTER → ENABLE → VERIFY → OBSERVE.

Rollback deve estar disponível sempre que a instalação modificar estado existente.

## Manifest mínimo

Registrar:
- id/name com prefixo gamb-* quando for skill;
- type: skill | provider | connector | quality-gate | workflow | tool;
- version e status;
- source/origin/ref/hash;
- capabilities;
- dependencies;
- compatible_stacks;
- permissions;
- risk;
- install/update/remove hooks quando existirem;
- rollback strategy.

## Regras de segurança

- nunca instalar/ativar silenciosamente código não validado;
- nunca habilitar provider pago sem consentimento;
- nunca gravar secrets em manifest ou Git;
- capabilities CRITICAL exigem aprovação;
- validar source, diff e dependências antes de ativar;
- usar gamb-workspace-guard, gamb-critical-change e gamb-security conforme o risco.

## Administração simplificada

O objetivo é permitir no futuro:
- instalar por painel;
- instalar por CLI/PowerShell;
- importar por manifest;
- adicionar a partir de Git;
- atualizar por stable channel;
- desativar/reverter com um comando;
- consultar status e compatibilidade em um catálogo único.

A UI pode variar; o registry e o contrato de capability são a fonte comum.

## Saída

Prefixe decisões com [GAMB-CAPABILITY-ADMIN] e informe:
fonte, versão, compatibilidade, risco, ações realizadas, validações, rollback e próximo passo.
