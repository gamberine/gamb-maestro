# Instalação do Painel e do Universo Gamb Maestro

O **Universo Gamb Maestro** é o ecossistema completo de skills, runtime, providers, guards, automações e qualidade. O **Painel Gamb Maestro** é a interface de controle e configuração desse universo no editor.

## Método principal: instalador único

**[Baixar instalação completa](https://github.com/gamberine/gamb-maestro/releases/latest)**

Em **Assets**, selecione o CMD da versão publicada e confira seu SHA-256 com `MANIFEST-INSTALADOR-SHA256.txt`. Feche VS Code Stable, VS Code Insiders e Antigravity e execute o CMD com dois cliques. Selecione os editores compatíveis detectados. Ele instala extensão e as skills empacotadas nos perfis globais do usuário atual, com limpeza das versões antigas gerenciadas. Não precisa extrair nem abrir o PowerShell manualmente. [Detalhes e limites](docs/INSTALADOR-UNICO.md).

O arquivo único completo é o padrão das novas versões. As instruções abaixo descrevem alternativas avançadas e compatibilidade.

## Pacote inicial alternativo

Baixe o arquivo `gamb-maestro-<versão>-windows.zip` da mesma release, valide o arquivo `MANIFEST-SHA256.txt`, extraia e execute:

```powershell
.\install.ps1
```

O instalador:

- cria backup recuperável das skills existentes;
- instala as skills no diretório do Codex;
- detecta e instala o VSIX nos editores compatíveis (Stable, Insiders, Antigravity), sem exigir VS Code Stable;
- grava apenas metadados operacionais em `%USERPROFILE%\.gamb-maestro\install.json`;
- não instala providers, modelos, CLIs ou credenciais.

Por padrão, o instalador usa somente os diretórios globais do usuário: `%USERPROFILE%\.codex\skills` e `%USERPROFILE%\.gamb-maestro`. Os parâmetros `-TargetCodexHome` e `-StateRoot` existem para ambientes controlados e testes isolados. Use -SkipVsix para somente skills. Para escolher editores use -Interactive, -EditorId insiders ou -EditorPath "D:\Editores\VSCodeInsiders".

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

Os componentes aceitos são `vsix`, `skills` e `windows`. Antes de instalar, o script baixa o manifesto da mesma release estável do GitHub e exige SHA-256 válido para cada artefato. O atualizador redetecta os editores, respeita a seleção registrada e permite -Interactive, -EditorId ou -EditorPath. Cada alteração cria backup em `%USERPROFILE%\.gamb-maestro\backups` e uma falha dispara rollback automático.

O componente `vsix` atualiza somente o **Painel Gamb Maestro**. O componente `skills` atualiza o ecossistema de skills sem alterar o Painel. O componente `windows` atualiza os scripts e a documentação operacional. Todos os destinos são do usuário e não escrevem em outros repositórios.

Para restaurar manualmente o backup mais recente:

```powershell
& "$env:USERPROFILE\.gamb-maestro\update.ps1" -RollbackLatest -Approve
```

## Próximos passos

Consulte o [guia do painel](apps/vscode-extension/GUIA.md) e a [migração de instalações antigas](docs/MIGRACAO-DISTRIBUICAO-GITHUB.md). Instalação preserva propriedades locais do estado; rebaixamento exige rollback explícito.
