# Painel Gamb Maestro 1.0.1

O **Painel Gamb Maestro** é a instalação dashboard de controle e configuração do **Universo Gamb Maestro**. Ele pode ser aberto pela atividade **Gamb Maestro**, pela barra inferior ou pelo comando `Gamb Maestro: Abrir painel`.

## Continuidade inteligente

- Cada tarefa recebe uma cápsula de contexto incremental, com objetivo, decisões, pendências, validações e próximo passo.
- A ordem de orquestradores configurada no Painel define o orquestrador oficial e os substitutos autorizados.
- A transferência automática usa autoridade persistente, prazo de validade, heartbeat, epoch e fencing token para impedir dois orquestradores ativos na mesma tarefa.
- O retorno ao orquestrador oficial acontece somente em um ponto seguro de continuidade.
- Métricas não comprovadas aparecem como `Sem medição disponível` e nunca são tratadas como zero.

## Autorização por contrato

A criação da tarefa autoriza uma única vez os orquestradores configurados e o provedor escolhido dentro do escopo registrado. Uma nova confirmação só é necessária quando houver mudança relevante de autoridade, como:

- caminho fora do escopo aprovado;
- provedor não autorizado;
- custo pago não autorizado;
- ação crítica não contemplada no contrato.

## Segurança operacional

- Ativar um provedor apenas o torna elegível. Não autoriza custo pago.
- APIs pagas continuam bloqueadas sem autorização explícita no contrato.
- Credenciais ficam no `SecretStorage` do perfil do VS Code.
- Prompts, respostas, cookies e tokens não entram em checkpoints nem em cápsulas de contexto.

## Sincronização de tarefas

O Painel sincroniza somente metadados operacionais saneados das tarefas pelo Settings Sync do VS Code. Para usar em dois computadores, entre na mesma conta, habilite o Settings Sync e configure o mesmo `gambMaestro.projectId` nos espaços de trabalho equivalentes. Caminhos de arquivos, erros detalhados, credenciais, prompts, respostas e metadados livres permanecem locais.

## Atualização

O instalador inicial inclui Painel, skills e documentação. Atualizações posteriores podem ser aplicadas por componente, com verificação SHA-256, backup e restauração automática em caso de falha.
