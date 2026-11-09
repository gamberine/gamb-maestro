# Cursor no fluxo Maestro

Ordem inicial e migração dos perfis existentes: Codex, Antigravity, Cursor, Claude. A migração ocorre uma vez; reordenações posteriores no painel são preservadas.

A CLI oficial Windows é resolvida em AppData/Local/cursor-agent/versions. O adapter usa node.exe e index.js do mesmo pacote, sem executar o nome ambíguo agent do PATH, sem shell e sem bypass de ExecutionPolicy. Autenticação é feita pelo login oficial do Cursor, sem copiar credenciais.

Comando do painel: Gamb Maestro: Delegar análise ao Cursor. Recebe tarefa delimitada, consulta o plano Free antes de cada pedido e retorna o resultado em documento para revisão do condutor. Usa modo plan e modelo Auto, sem force, yolo, aprovação automática de MCP ou edição autônoma. O workspace explicitamente delegado é passado com trust; isso não libera outros diretórios. Para código, retorna proposta revisável. Não cria loop nem altera a política paga.

O cadastro habilitado não prova login nem cota. O painel consulta about em JSON; o adapter exige freeUsageVerified do condutor e verifica subscriptionTier Free antes de enviar o prompt, removendo chaves e endpoint externos do ambiente. Saldo numérico permanece indisponível. Ao esgotar o gratuito, interromper; não adicionar chaves, crédito ou assinatura automaticamente.

Documentação: https://cursor.com/docs/cli/headless e https://cursor.com/docs/cli/installation.
