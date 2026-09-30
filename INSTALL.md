# Instalação do Gamb Maestro 1.0.0

## Pacote inicial

Baixe `gamb-maestro-1.0.0-windows.zip`, valide o arquivo `MANIFEST-SHA256.txt`, extraia e execute:

```powershell
.\install.ps1
```

O instalador:

- cria backup recuperável das skills existentes;
- instala as skills no diretório do Codex;
- instala o VSIX quando o comando `code` estiver disponível;
- grava apenas metadados operacionais em `%USERPROFILE%\.gamb-maestro\install.json`;
- não instala providers, modelos, CLIs ou credenciais.

Atualizações são notificadas pelo canal estável e só são aplicadas após confirmação do usuário.
