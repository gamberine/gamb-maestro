# Gamb Maestro 1.2.2

- Instalador unificado: VS Code Stable, VS Code Insiders e Antigravity IDE, com inventário, caminho e versão, seleção dos destinos compatíveis e registro dos perfis. Outros editores detectados são informativos enquanto não homologados; não se instala um editor automaticamente.
- Painel: grupos pai sem borda amarela, cartões filhos com borda discreta, lista de provedores em grade responsiva e detalhes exclusivos, cores de severidade conforme evidência local, ícones diferentes para recarregar e buscar atualização.
- Sala de Conversa: controle de retorno fixo e área de conteúdo rolável; mantém a rodada em andamento ao voltar ao painel.
- Catálogo de Skills integrado ao painel em vez de uma árvore lateral. Seção Agentes de persona sintética: catálogo conceitual, não representa agentes executáveis ainda.
- SSH/SFTP: importação do OpenSSH, formulário próprio, validação não destrutiva, perfis sincronizados por opt-in pelo mecanismo do editor. A disponibilidade da sincronização depende de Settings Sync ativado e suporte do host; chaves, senhas, diretivas executáveis e caminhos locais não são publicados nem sincronizados.
- Sem alteração da lógica de autorização, execução autônoma, cobrança ou armazenamento de credenciais.

Este pacote de homologação não altera o canal estável remoto. A publicação deve suceder teste real com o instalador e os editores do Windows. Consulte [guia do painel](../apps/vscode-extension/GUIA.md), [instalador único](INSTALADOR-UNICO.md) e [validação](VALIDACAO-1.2.2.md).
