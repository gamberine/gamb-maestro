# Gamb Maestro — Distribuição global REV.09.3.3

## Objetivo

Instalar uma única vez no perfil do usuário, sem clone permanente do repositório e sem alterar workspaces.

## Comando

```powershell
irm https://gamberine.github.io/gamb-maestro/install.ps1 | iex
```

## Pipeline

```text
main
  ↓
GitHub Actions
  ↓
monta pacote público aprovado
  ↓
SHA-256
  ↓
GitHub Pages
  ├── install.ps1
  ├── channel.json
  ├── registry.json
  ├── download/gamb-maestro-global.zip
  ├── apresentação
  ├── manual
  └── selector.html
```

O workflow não publica `packages/core`, `apps`, secrets, sessões, arquivos privados do projeto nem o histórico Git.

## Instalação

O bootstrap:
1. baixa `channel.json`;
2. baixa o ZIP;
3. confere SHA-256;
4. instala em `~/.gamb-maestro/versions/<versão>`;
5. atualiza `current`;
6. injeta o bootstrap global delimitado nos clientes suportados;
7. instala as skills no escopo global do Codex;
8. grava `state/install.json`;
9. disponibiliza `gamb status|skills|doctor|update|rollback`.

## Workspace

Invariante:

**GLOBAL INSTALL MUST NOT MUTATE PROJECT WORKSPACES.**

## Update

`gamb update` reaplica o bootstrap stable.

A política permanece `notify-before-install` para notificações automáticas. O usuário também pode atualizar explicitamente.

## Rollback

A versão anterior é preservada em `versions/` e registrada no estado. `gamb rollback` retorna à versão anterior sem restaurar ou alterar arquivos do workspace.

## GitHub Pages privado

GitHub Pages pode usar repositório privado em planos GitHub compatíveis, mas o site Pages é público.

A ativação inicial pode exigir:
`Settings → Pages → Build and deployment → Source: GitHub Actions`.

Se o plano da conta não oferecer Pages para o repositório privado, a distribuição deve migrar para um repositório público mínimo que contenha somente artefatos aprovados.
