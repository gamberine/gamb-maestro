# Gamb To-Do — adaptador experimental do Painel Maestro

Integracao opcional; requer grupo MCP autorizado no editor.

## Fonte única e segurança

- A lista pessoal e global pertence ao **Gamb Dashboard privado**, não à pasta de checkpoints local. A sincronização VS Code/Settings Sync existente de tarefas operacionais permanece inalterada.
- O painel consulta as ferramentas disponíveis do host por `vscode.lm.tools` e usa `vscode.lm.invokeTool`, sem modelo, sem armazenar token do Dashboard, sem autenticação própria, sem cache persistente dos dados, sem acesso ao conteúdo de projetos locais.
- O proprietário precisa confirmar no diálogo que o grupo MCP listado corresponde ao servidor privado configurado e autorizado no editor. Um grupo parcial, ambíguo, com namespace não reconhecido ou esquema incorreto é recusado. O namespace/schema não autenticam o servidor; a confiança no host e a autorização OAuth do servidor permanecem indispensáveis.
- Só existem operações de listar tarefas, listar projetos, criar e alterar; nenhum acesso a configurações, arquivos do editor ou notas do Keep. Alteração envia o id e a revisão da tarefa; conflito exige atualizar; criação carrega referência idempotente.
- Atualiza ao abrir a seção conectada e, a cada hora, enquanto conectado e com pelo menos um painel aberto, sem operação concorrente. O botão Sincronizar atualiza manualmente; é possível mover prioridades arrastando tarefas entre as colunas ou pressionando o botão de mover. Não grava quando desconectado. Conteúdo de tarefa tratado como dados não confiáveis, nunca interpretado como HTML/instruções.
- Sem grupo MCP autenticado no host, o painel mostra opção **Abrir Dashboard** (mesma página privada) e não tenta acessar via token de serviço ou expor endpoint.

## Gate antes da publicação

1. Publicar o Site com MCP e instalar/conectar o plugin gerado no cliente **ChatGPT/Codex** proprietário. Conferir se a integração Nova do VS Code disponibiliza o servidor em `vscode.lm.tools` e os nomes/esquemas esperados. A disponibilidade do plugin em ChatGPT/Codex não comprova disponibilidade no VS Code.
2. Se disponível, no Maestro abrir Minhas tarefas (Dashboard), Conectar MCP, confirmar o grupo autorizado e validar leitura com os mesmos dados do Dashboard.
3. Criar uma tarefa descartável de homologação pelo Maestro, confirmar no Dashboard; editar prioridade e pendência pelo Dashboard, atualizar no Maestro; repetir com revisão concorrente, checar recusa e sincronização. Arquivar a tarefa; não excluir dados reais.
4. Confirmar comportamento sem login e após revogar o acesso, sem vazamento de conteúdo ou dados para configurações/logs. Testar em VS Code Stable/Insiders e no perfil GamberineVscodeGit. Se falhar, não publicar nem instalar candidato, manter o acesso web.
5. Se a integração do Codex não entrar no catálogo de ferramentas do VS Code, verificar compatibilidade oficial do OAuth da extensão MCP do editor: não copiar token de outro cliente, não abrir acesso anônimo e não tornar o Site público. A documentação do Sites recomenda o plugin nativo para ChatGPT/Codex.

Documentação oficial consultada: https://code.visualstudio.com/api/extension-guides/ai/tools e https://code.visualstudio.com/api/references/vscode-api .

## Copiar para projeto

Arraste uma tarefa para Tarefas do projeto ou use Copiar para projeto. Confirme o workspace de destino. O checkpoint registra a origem, preserva o original e nao executa provedores. Repetir a copia para o mesmo destino nao duplica o checkpoint.
