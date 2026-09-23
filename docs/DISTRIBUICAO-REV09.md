# Gamb Maestro — Plano de Distribuição REV.09

## Objetivo

Manter um ponto fixo de instalação do Gamb Maestro e fazer cada instalação identificar quando existe uma versão estável mais nova, sem atualização silenciosa.

## Fonte estável

O canal estável é definido em:

`distribution/channel-stable.json`

Links permanentes após merge em `main`:

- Instalação: https://github.com/gamberine/gamb-maestro/blob/main/INSTALL.md
- Instalador: https://github.com/gamberine/gamb-maestro/blob/main/scripts/install-gamb-maestro.ps1
- Canal estável: https://github.com/gamberine/gamb-maestro/blob/main/distribution/channel-stable.json

Como o repositório é privado, o usuário/dispositivo precisa estar autenticado no GitHub.

## Instalação

O instalador:

1. lê `gamb-skills/registry.json`;
2. copia apenas skills `gamb-*` realmente presentes;
3. cria backup de skills existentes antes de substituir;
4. grava `~/.gamb-maestro/install.json`;
5. instala o verificador local em `~/.gamb-maestro/check-update.ps1`.

O instalador não altera credenciais, não publica nada e não atualiza silenciosamente.

## Atualização e notificação

A política é `notify-before-install`.

O verificador:

1. lê a versão instalada em `~/.gamb-maestro/install.json`;
2. executa `git fetch origin main` no repositório-fonte autenticado;
3. lê `distribution/channel-stable.json` em `origin/main`;
4. compara versões;
5. se houver nova versão, exibe a necessidade de atualização e o link fixo de instalação;
6. não instala sem ação explícita.

O `gamb-maestro` deve solicitar/rodar esta checagem no início de sessões relevantes quando o ambiente permitir.

## Regra de release

Toda atualização estável deve:

1. alterar a versão do registry;
2. atualizar o canal estável;
3. registrar escopo/changelog;
4. atualizar STATUS/canônico quando o estado funcional mudar;
5. validar a skill e o código afetado;
6. revisar diff;
7. somente então integrar em `main`.

## Próxima evolução

A extensão VS Code poderá consumir o mesmo canal e exibir notificação visual nativa. Isso deve reutilizar `channel-stable.json`, sem criar uma segunda fonte de versão.
