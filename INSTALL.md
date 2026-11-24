# Instalação do Painel e do Universo Gamb Maestro 1.1.1

O **Universo Gamb Maestro** é o ecossistema completo de skills, runtime, providers, guards, automações e qualidade. O **Painel Gamb Maestro** é a instalação dashboard no VS Code usada para controlar e configurar esse universo.

## Método principal: instalador único

**[Baixar instalação completa](https://drive.google.com/file/d/1OsSohJcig_vRr5C_gAE5crE2fSBR5Zru/view)**

Feche VS Code e Antigravity, baixe o CMD e execute com dois cliques. Ele instala extensão e 23 skills nos perfis globais do usuário atual, com limpeza das versões antigas gerenciadas. Não precisa extrair nem abrir o PowerShell manualmente. [Detalhes e limites](docs/INSTALADOR-UNICO.md).

O arquivo único completo é o padrão das novas versões. As instruções abaixo descrevem alternativas avançadas e compatibilidade.

## Pacote inicial alternativo

Baixe `gamb-maestro-1.1.1-windows.zip`, valide o arquivo `MANIFEST-SHA256.txt`, extraia e execute:

```powershell
.\install.ps1
```

O instalador:

- cria backup recuperável das skills existentes;
- instala as skills no diretório do Codex;
- instala o VSIX do Painel Gamb Maestro quando o comando `code` estiver disponível;
- grava apenas metadados operacionais em `%USERPROFILE%\.gamb-maestro\install.json`;
- não instala providers, modelos, CLIs ou credenciais.

Por padrão, o instalador usa somente os diretórios globais do usuário: `%USERPROFILE%\.codex\skills` e `%USERPROFILE%\.gamb-maestro`. Os parâmetros `-TargetCodexHome` e `-StateRoot` existem para ambientes controlados e testes isolados.

Atualizações são notificadas pelo canal estável. Uma única autorização com `-Approve` cobre os componentes informados no comando, sem confirmações repetidas durante a mesma execução. Mudanças fora desse contrato continuam bloqueadas.

## Atualização standalone

O atualizador não depende de checkout Git nem de `.git`. Para consultar o canal:

```powershell
& "$env:USERPROFILE\.gamb-maestro\check-update.ps1"
```

Escolha somente os componentes desejados e autorize a execução uma vez:

```powershell
& "$env:USERPROFILE\.gamb-maestro\update.ps1" -Component vsix,skills -Approve
```

Os componentes aceitos são `vsix`, `skills` e `windows`. Antes de instalar, o script baixa o manifesto da mesma GitLab Release e exige SHA-256 válido para cada artefato. Cada alteração cria backup em `%USERPROFILE%\.gamb-maestro\backups` e uma falha dispara rollback automático.

O componente `vsix` atualiza somente o **Painel Gamb Maestro**. O componente `skills` atualiza o ecossistema de skills sem alterar o Painel. O componente `windows` atualiza os scripts e a documentação operacional. Todos os destinos são do usuário e não escrevem em outros repositórios.

Para restaurar manualmente o backup mais recente:

```powershell
& "$env:USERPROFILE\.gamb-maestro\update.ps1" -RollbackLatest -Approve
```

## Marco 01.11.2026

O ZIP integrado contém painel e 23 skills. O VSIX contém skills passivas e não as instala globalmente. Publicação e automação: docs/PUBLICACAO.md. Instalação preserva propriedades locais do estado; rebaixamento exige rollback explícito.
