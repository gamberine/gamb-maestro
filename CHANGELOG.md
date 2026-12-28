## 1.2.3 | 28.12.2026

- Consolida as melhorias da 1.2.2: painel, descoberta de editores, Sala de Conversa e perfis SSH/SFTP.
- Integra Google Stitch via MCP de forma opcional, com credencial no SecretStorage e confirmacao de operacoes; nao configura outros editores automaticamente.
- Usa MCP SDK e elimina a dependencia vulneravel do SDK Stitch.
- Gate obrigatorio de criacao de repositorios: proteger a branch principal contra exclusao e force push, preservando pushes normais.

- Minhas tarefas (Dashboard): sincronizacao manual e horaria no painel aberto, drag-and-drop de prioridade e copia confirmada para o workspace e janela destacavel.
- Indicador de atualização na barra de status, com consulta silenciosa e instalação somente por confirmação.
- Gamb To-Do: autenticação MCP nativa ou acesso de serviço privado autorizado, com credencial no SecretStorage do perfil; leitura, criação, edição por revisão e sincronização verificadas contra a mesma base do Dashboard.

- Visoes internas destacaveis: Gamb To-Do, Sala de Conversa e Manual na aba unica, com Voltar e Destacar visao.
- Cabecalho com atalhos compactos, mensagens de carregamento sem deslocamento e indicador de versao na barra inferior.
- Retira o rascunho de anotacao unica do painel; tarefas pessoais ficam separadas de checkpoints do workspace.

## 1.2.2

- Descoberta de VS Code Stable, Insiders e Antigravity com seleção de destinos compatíveis; preservação de perfis.
- Painel com grupos pai sem borda, provedores em grade responsiva, cartões exclusivos, status e scroll interno, e ícones distintos para recarregar e atualizar.
- Sala de Conversa com retorno fixo ao painel; catálogo de skills integrado ao painel e seção conceitual de personas sintéticas.
- Gestão SSH/SFTP em formulário próprio; importação local de aliases e sincronização opcional de metadados pelo perfil do editor, sem chaves ou senhas.
- A sessão e o canal de publicação continuam sujeitos à validação local; sem chamadas externas automáticas.

## 1.2.1

- Abre um único painel por janela no menu lateral e na barra de status, com identidade e versão lidas da extensão instalada.
- Recolhe seções e cartões de provedores por padrão. Distingue disponibilidade de autorização de execução.
- Separa recarregar o painel de buscar e instalar atualização verificada no canal oficial do GitHub.
- Recupera o piloto opt-in Sala de Conversa, com confirmação por rodada e sem chamadas automáticas. Contas reais não foram testadas nesta entrega.

## 1.2.0

- Gamb Security 2.0 e referência de validação WordPress.
- Catálogo de skills e atualização pelo editor.
- Gamb GitTask para revisão e distribuição de releases.

# 1.1.1 | 24.11.2026

- Incorpora Gamb Computer Use 0.2.0 como capacidade opcional e experimental.
- Catalogo com 23 skills, dependencia OpenAI explicita e testes de integridade.
- Usa instalacao e rollback transacionais existentes. Ver docs/RELEASE-1.1.1.md.

# 1.1.0 | Marco 01.11.2026

Skills reconciliadas, observabilidade preservada, distribuição única e lançamento por tag protegida. Inspeção de buffer no host. Ver docs/RELEASE-1.1.0.md.

# Changelog

## 1.0.1 - 2026-10-04

- Cápsula de contexto incremental para retomar pelo próximo passo sem reler toda a conversa.
- Envelope de contexto sanitizado e limitado, disponível para execução no adaptador Antigravity.
- Orçamento de contexto com decisões de continuar, dividir, transferir ou preservar reserva.
- Base deduplicada de erros e estratégias que não devem ser repetidas.
- Autoridade persistente do orquestrador com heartbeat, epoch e fencing token.
- Tomada de condução por substituto e retorno ao orquestrador oficial somente em ponto seguro.
- Contrato de execução com autorização única por escopo, provedor e ação crítica.
- Nova skill `gamb-context-guard`, elevando o registry para 18 skills.
- Nomes e descrições das skills apresentados em português, preservando os identificadores técnicos.
- Empacotamento e instalação orientados pela versão canônica, com canal bloqueado enquanto estiver em validação.
- Teste externo do Antigravity alterado para opt-in, evitando consumo silencioso de modelo.

## Apresentação e identidade - 2026-10-01

- Definição oficial do Universo Gamb Maestro como ecossistema completo.
- Definição oficial do Painel Gamb Maestro como instalação dashboard de controle e configuração.
- Apresentação GitLab Pages consolidada com índice e navegação horizontal em GSAP.
- Cronologia versionada com adições, substituições e remoções.
- Versões, links, registry, pipeline, Release e commits alimentados pelo repositório e pela API pública do GitLab.
- Remoção de versões antigas como estado atual da apresentação, preservando-as somente na cronologia.

## 1.0.0 - 2026-09-28

- Registry versionado de providers, connectors e tools.
- Sucessão configurável de Codex, Antigravity e Claude.
- Codex habilitado também como worker.
- Catálogo para Ollama, llamafile, DeepSeek, Gemini, GLM, Copilot e Hermes.
- Adapter HTTP com OpenAI, Anthropic, Gemini e Ollama, timeout e cancelamento.
- Painel Gamb Maestro no sidebar e barra inferior com toggles, tarefas, connectors, SSH e configurações.
- Perfis Remote SSH sem armazenamento de senha e política segura para SFTP.
- Instalador Windows, pacotes separados, hashes e página GitLab Pages.
- Nenhuma telemetria própria e nenhum fallback pago automático.
