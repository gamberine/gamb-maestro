# Painel Gamb Maestro 1.0.0

O **Painel Gamb Maestro** é a instalação dashboard de controle e configuração do **Universo Gamb Maestro**. Ele pode ser aberto pela atividade **Gamb Maestro**, pela barra inferior ou pelo comando `Gamb Maestro: Abrir painel`.

## Segurança operacional

- Ativar um provider apenas o torna elegível. Não autoriza execução, promoção de condutor nem custo.
- Cada tarefa registra seus condutores aprovados e providers autorizados.
- APIs pagas exigem consentimento explícito por tarefa.
- Credenciais ficam no `SecretStorage` do perfil do VS Code.
- Prompts, respostas, cookies e tokens não entram em checkpoints.

## Providers

O catálogo inclui Codex, Antigravity, Claude, Ollama, llamafile, DeepSeek, Gemini, GLM, Copilot e Hermes. Estados observados não são garantia de quota, licença ou custo.

## Sincronização de tarefas

O Painel Gamb Maestro sincroniza somente metadados operacionais saneados das tarefas pelo Settings Sync do VS Code. Para usar em dois computadores, entre na mesma conta, habilite o Settings Sync e configure o mesmo `gambMaestro.projectId` nos workspaces equivalentes. Caminhos de arquivos, erros detalhados, credenciais, prompts, respostas e metadados livres permanecem locais.

## SSH e preparação SFTP

Cadastre somente aliases existentes em `~/.ssh/config`. O Maestro não guarda senhas. A abertura remota usa o Remote SSH do VS Code e preserva a verificação de host key do OpenSSH.

## Atualização

O instalador inicial inclui extensão, skills e documentação. Atualizações posteriores podem ser obtidas separadamente na página de Releases, sempre com confirmação antes da instalação.
