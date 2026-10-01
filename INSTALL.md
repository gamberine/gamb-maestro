# Instalação do Painel e do Universo Gamb Maestro 1.0.0

O **Universo Gamb Maestro** é o ecossistema completo de skills, runtime, providers, guards, automações e qualidade. O **Painel Gamb Maestro** é a instalação dashboard no VS Code usada para controlar e configurar esse universo.

## Pacote inicial

Baixe `gamb-maestro-1.0.0-windows.zip`, valide o arquivo `MANIFEST-SHA256.txt`, extraia e execute:

```powershell
.\install.ps1
```

O instalador:

- cria backup recuperável das skills existentes;
- instala as skills no diretório do Codex;
- instala o VSIX do Painel Gamb Maestro quando o comando `code` estiver disponível;
- grava apenas metadados operacionais em `%USERPROFILE%\.gamb-maestro\install.json`;
- não instala providers, modelos, CLIs ou credenciais.

Atualizações são notificadas pelo canal estável e só são aplicadas após confirmação do usuário.

## Atualização standalone

O atualizador não depende de checkout Git nem de `.git`. Para consultar o canal:

```powershell
& "$env:USERPROFILE\.gamb-maestro\check-update.ps1"
```

Escolha somente os componentes desejados e confirme explicitamente:

```powershell
& "$env:USERPROFILE\.gamb-maestro\update.ps1" -Component vsix,skills -Approve
```

Os componentes aceitos são `vsix`, `skills` e `windows`. Antes de instalar, o script baixa o manifesto da mesma GitLab Release e exige SHA-256 válido para cada artefato. Cada alteração cria backup em `%USERPROFILE%\.gamb-maestro\backups` e uma falha dispara rollback automático.

Para restaurar manualmente o backup mais recente:

```powershell
& "$env:USERPROFILE\.gamb-maestro\update.ps1" -RollbackLatest -Approve
```
