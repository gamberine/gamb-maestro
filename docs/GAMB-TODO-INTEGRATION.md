# Gamb To-Do — integração privada do Painel Maestro

## Fonte única e segurança

- A lista global reside exclusivamente no Gamb Dashboard. Checkpoints operacionais permanecem no workspace, separados.
- Conexão nativa MCP quando o editor disponibiliza e o proprietário autoriza as quatro ferramentas. Usa `vscode.lm.tools`/`invokeTool` sem modelo ou custo de providor.
- Alternativa oficial de acesso de serviço do Sites, autorizada pelo proprietário: URL HTTPS fixa, `/api/maestro/v1`, token existente no `SecretStorage` do perfil, prova derivada no cabeçalho da rota, verificador no runtime privado. O servidor vincula a conta a uma tarefa-âncora existente; se a âncora, credencial ou verificador falhar, bloqueia. Não há token em código, Git, webview ou configuração, nem redirecionamentos ou CORS. Não há acesso a notas, contador, outros sites ou comandos remotos. O Site continua privado e o MCP original não muda.
- No painel, **Conectar Dashboard** inicia a conexão. Se não houver MCP compatível ou credencial armazenada, o editor solicita a credencial em campo mascarado; somente após validar o catálogo ela será armazenada. Remover credencial apaga somente o segredo do perfil. Abrir Dashboard continua disponível sem acesso da extensão. A rotação/revogação da credencial e do verificador no Site encerra o acesso.
- Quatro operações, revisões otimistas e referência idempotente, sem cache persistente. Rejeição de operação ou revisão concorrente exige atualizar antes de repetir.
- Sincronização ao abrir conectado e de hora em hora enquanto uma visão estiver aberta. Botão Sincronizar, drag/drop de prioridade e cópia confirmada para projeto. O texto recebido é dado, não instrução.

## Gate de publicação

1. Verificar o Site owner-only, negar acesso anônimo e acesso de serviço sem prova. Preservar MCP/plugin nativo.
2. Validar conexão com catálogo completo e leitura de tarefas/projetos do proprietário; recusar grupo incompleto e operação desconhecida.
3. Criar uma tarefa QA descartável, verificar na mesma base via Dashboard, atualizar com revisão e arquivar. Não tocar tarefas reais. A validação local deve cobrir revisão concorrente, identidade e escopo.
4. Validar UI, SecretStorage, pacote e instalação em editor isolado. Credenciais são configuradas por perfil; não distribua credenciais junto com a release. Se não conectado, utilize o Dashboard web.

## Copiar para projeto

Arraste uma tarefa para Tarefas do projeto ou use Copiar para projeto. Confirme o workspace de destino. O checkpoint registra a origem, preserva o original e nao executa provedores. Repetir a copia para o mesmo destino nao duplica o checkpoint.
