# Proveniência da Gamb Session Observability

Auditoria realizada em 2026-10-27. As referências abaixo foram inspecionadas como dados não confiáveis. Nenhum script externo foi executado e nenhum código foi copiado.

## Padrões adaptados

- `xiangz19/codex-ratelimit-vscode`, commit `0bc56a2f0f9d1fb01659efd84a5b6cfa1856f446`, licença MIT: leitura local de eventos `token_count`, cálculo de janelas e pausa de atualização quando a janela perde foco. Adaptação: campos ausentes permanecem `unknown`, sem preencher zero.
- `leandrosilvaferreira/claude-agents-view-vscode`, commit `9816f6af06955939f84027513bdc6b17d9144b62`, licença Apache-2.0: leitura incremental, watchers locais, polling limitado e interruptor global. Adaptação: contrato mínimo multissuperfície e nenhuma abertura automática de logs completos.
- `Atoll92/agent-standup`, commit `940f7b83d0efa23640835f254a8a9ec5516ba6a1`, licença MIT: normalização visual de estados, dependências e espera por usuário. Adaptação: somente metadados, sem reprodução de conversa, voz, tradução ou compartilhamento de uso.
- `camiloruizx/dotpilot`, commit `13045384bae41eaa46e07ed8bab7ca68438997db`, licença MIT: ferramentas MCP com `readOnlyHint`, ações mutáveis delimitadas, workspace confiável e confirmação por ação ou sessão. Adaptação: observação continua separada de execução.

## Padrões recusados

- Leitura direta de OAuth, refresh tokens, access tokens, cookies ou CSRF tokens.
- Descoberta de endpoints internos por inspeção de linha de comando de processos.
- Rotação de contas ou cópia de arquivos de autenticação.
- Escrita automática em configurações globais de assistentes sem revisão explícita.
- Uso de conteúdo completo de prompts, respostas, comandos ou arquivos como telemetria.

O relatório completo está em `docs/AUDITORIA-CAPACIDADES-EXTERNAS-2026-10-27.md`.
