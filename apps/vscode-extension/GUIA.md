# Guia do Painel Gamb Maestro

## Abrir e navegar

Abra **Gamb Maestro: Abrir painel** na paleta de comandos ou use os atalhos na barra lateral e na barra de status. Ambos levam ao painel, onde ficam as configurações e o catálogo. Na versão com painel unificado, os blocos começam recolhidos e o indicador no cabeçalho resume o estado exibido. Abra apenas o bloco que precisa consultar.

A **Visão geral dos provedores** tem uma área interna de rolagem e exibe os status com texto e cor. Abra um provedor para ver detalhes; abrir outro recolhe o anterior. Os botões de ícone no cabeçalho recarregam o painel ou consultam a atualização da extensão; passe o cursor para ver o nome da ação.

Na **Sala de Conversa**, o botão **Voltar ao painel** permanece visível enquanto o conteúdo rola. A sala conserva seu estado ao voltar ao painel.

O **Catálogo de Skills**, agora abaixo de **Agentes de persona sintética**, indica o estado das skills do pacote. Selecione as skills e use **Usar skills selecionadas** para copiar a chamada para um chat ou inseri-la no terminal ativo, sem executar automaticamente. Revise a chamada e o escopo antes de enviar. Presença no catálogo não comprova disponibilidade, acesso nem execução em outro dispositivo.

A seção de personas oferece referências conceituais, explicitamente não executáveis nesta versão. Personas sintéticas geram hipóteses, não substituem pesquisa com usuários reais.

## Instalar e atualizar

1. Para a primeira instalação no Windows, siga o [guia de instalação](../../INSTALL.md) e baixe o CMD da [release estável no GitHub](https://github.com/gamberine/gamb-maestro/releases/latest).
2. Em uma instalação compatível, use **Buscar e instalar atualização** no painel ou na paleta de comandos. Confira a versão e aprove a instalação quando o editor solicitar. Recarregue o editor após concluir.
3. Se o painel antigo ainda apontar para o GitLab ou não oferecer o comando, siga a [migração para o GitHub](../../docs/MIGRACAO-DISTRIBUICAO-GITHUB.md). Se a consulta falhar, mantenha a instalação atual e não ignore a verificação de integridade.

O instalador e o atualizador trabalham com componentes e arquivos gerenciados. Não instalam modelos, providers nem credenciais. Antes de atualizar, feche atividades que possam usar os arquivos da extensão e guarde o trabalho do editor.

## Provedores e permissões

A configuração de um provedor não autoriza execução nem custo. Escolha as ferramentas adequadas à tarefa e revise o escopo antes de aprovar uma ação. Use os controles do editor para credenciais; não cole segredos em tarefas nem no repositório.


### Google Stitch (homologação local 1.2.3)

Abra Conectores e ferramentas → Google Stitch → Conectar. Cole a chave no campo protegido; o Maestro valida ferramentas via endpoint oficial e guarda a chave apenas no SecretStorage deste perfil. O status ativo representa a última consulta bem-sucedida, não disponibilidade contínua. Testar conexão repete apenas a descoberta de ferramentas. Usar ferramenta permite seleção explícita do catálogo suportado, mostra esquema JSON e solicita confirmação antes de qualquer consulta/envio. Não há envio automático do workspace, repetição de operações com custo, nem exclusão de projetos. Saídas são abertas em documento JSON local; a exportação só disponibiliza o retorno/URLs do Stitch (não baixa arquivos automaticamente). Desconectar remove apenas a credencial do Maestro. Configurações MCP próprias de Codex, Antigravity e do editor continuam independentes.

## Novidades 1.2.3

- Consolida as melhorias da 1.2.2: painel, descoberta de editores, Sala de Conversa e perfis SSH/SFTP.
- Integra Google Stitch via MCP de forma opcional, com credencial no SecretStorage e confirmacao de operacoes; nao configura outros editores automaticamente.
- Usa MCP SDK e elimina a dependencia vulneravel do SDK Stitch.
- Gate obrigatorio de criacao de repositorios: proteger a branch principal contra exclusao e force push, preservando pushes normais.


### Minhas tarefas (Dashboard)

Conecte o Dashboard privado: use o MCP autorizado do editor ou a credencial de serviço autorizada pelo proprietário, armazenada somente no SecretStorage do perfil. Não cole credenciais em configurações, terminal, código ou Git. Sincronize manualmente ou aguarde a leitura horaria enquanto pelo menos um painel estiver aberto e conectado. Arraste entre prioridades; copiar para projeto exige confirmar o workspace, preserva o original e cria apenas checkpoint. As tarefas operacionais do workspace continuam separadas.

O botao Destacar tarefas abre uma aba dedicada e, quando suportado pelo editor, move a aba para uma janela flutuante nativa. As duas telas usam a mesma conexão autorizada em memória.

O indicador Maestro na barra inferior consulta a release estavel ao iniciar e a cada hora. O clique permite verificar e, se houver versao nova, confirmar a instalacao; nao reinstala automaticamente.

## Padrao de interface: Visao interna destacavel

Novas telas do Painel Gamb Maestro devem abrir dentro da aba unica, sem criar uma segunda aba automaticamente. A navegacao inclui Voltar ao painel e Destacar visao (icone de janela/seta, nome acessivel e tooltip). Destacar e opcional: reutiliza o estado da mesma funcionalidade, evita duplicacao de janelas e nunca executa acoes por si. O editor usa janela flutuante nativa quando disponivel, com fallback para aba dedicada. Preservar rascunhos, resultados e limites de autorizacao durante a navegacao.

Aplicar a Gamb To-Do, Sala de Conversa e Manual. Catalogo de Skills permanece no painel ate uma evolucao futura aprovada.
