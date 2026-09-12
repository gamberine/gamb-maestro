# Gamb Maestro 0.7.0: funcionalidades e uso

## Abrir o painel

Use a Paleta de Comandos do VS Code e execute `Gamb Maestro: Abrir painel`, ou clique em `Maestro 0.7` na barra de status.

O painel mostra o estado observado de Codex, Antigravity, GLM e Hermes. Cada estado informa a origem da evidência. `measured` significa observação local; `official` significa informação da documentação do provider; `manual` significa registro sem coletor automático.

## Registrar e controlar tarefas

1. Escreva um objetivo curto. Não cole prompts completos, respostas, tokens ou credenciais.
2. Escolha o worker preferido ou `Sem worker`.
3. Clique em `Criar checkpoint`.
4. Use `Pausar` para impedir continuidade e `Retomar` para devolver a tarefa ao estado `ready`.

Esses controles persistem metadados no armazenamento privado da extensão para o perfil atual do VS Code. Criar ou retomar um checkpoint não executa um worker. O Codex precisa revisar o escopo e iniciar separadamente um ciclo delegado, com staging, testes e conferência de diff.

## Providers

- Codex: condutor, planejador e revisor.
- Google Antigravity: worker oficial já comprovado via CLI local. A execução continua sujeita ao ciclo controlado e à revisão do Codex.
- GLM: o candidato gratuito é `GLM-4.7-Flash`. O comando `Gamb Maestro: Configurar chave GLM` armazena a chave no `SecretStorage`; isso não habilita chamadas. Use `Gamb Maestro: Remover chave GLM` para apagar a chave.
- Hermes: a CLI e o modo ACP são candidatos oficiais. A REV.07 somente detecta a presença local da CLI; não instala nem habilita o adapter.

## Segurança e custo

- Scripts do painel usam Content Security Policy com nonce criptográfico.
- Texto de tarefas e dados de provider são escapados antes de entrar no HTML.
- Mensagens do Webview passam por uma lista fechada de ações e validação de tamanho e estado.
- Chaves ficam no `SecretStorage`; checkpoints não devem conter prompts, respostas ou segredos.
- GLM e Hermes permanecem desativados. Não há fallback pago automático.

## Limites desta revisão

O painel não aplica diffs nem conclui tarefas. A execução real deve usar o executor delegado existente, manter lock por workspace/provider, trabalhar em staging e entregar o diff ao Codex para aceite.
