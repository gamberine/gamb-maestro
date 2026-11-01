# Auditoria de capacidades externas para o Gamb Maestro

**Data:** 2026-10-27
**Método:** clones públicos rasos, inspeção estática e revisão por commit. Nenhum script externo foi executado.
**Decisão arquitetural:** extensão, skill, MCP e serviço permanecem categorias distintas. Uma ideia útil pode ser adaptada para um contrato do Maestro sem importar o produto inteiro.

## Critérios

- compatibilidade com o Maestro e com Codex condutor;
- licença verificável no commit auditado;
- manutenção e revisão identificáveis;
- permissões mínimas;
- tratamento de credenciais, contas e sessões;
- scripts de instalação e dependências;
- operação local, custo e telemetria explícitos;
- rollback e possibilidade de desativação.

## Matriz de decisão

| Projeto e revisão auditada | Proposta e compatibilidade | Licença | Riscos principais | Decisão |
|---|---|---|---|---|
| `xiangz19/codex-ratelimit-vscode` `0bc56a2f0f9d1fb01659efd84a5b6cfa1856f446` | Extensão VS Code que lê eventos `token_count` dos rollouts locais e mostra janelas de uso. Compatível como fonte local de evidência. | MIT, arquivo presente | Lê arquivos de sessão completos para extrair poucos campos; campos ausentes viram zero; formato interno pode mudar. | **Adaptar** parsing mínimo, origem `measured`, estado `unknown` quando ausente e leitura incremental. Não incorporar a extensão. |
| `genesis-ai-dev/codex-editor` `7fc26ca8f240c2de3a97f6cfff4caa9ddba09a4a` | Editor de tradução bíblica com notebooks, sincronização Git e LLM. Domínio diferente do Maestro. | MIT, arquivo presente | Superfície muito ampla, dependências numerosas, auto-sync e chave de API configurável em settings. | **Rejeitar** para o núcleo e para skills do Maestro. Manter apenas como referência de produto externo. |
| `JEdward7777/codex-reflection` `be7875c51089c4efcdfe2bc7aadbd2b65cf1780f` | Revisão iterativa por LLM para traduções, com até dez rodadas. Domínio diferente. | MIT, arquivo presente, embora `package.json` não declare o campo | Chave OpenAI em setting comum, custo iterativo e escrita de sugestões sem contrato de orçamento do Maestro. | **Rejeitar**. Não reutilizar armazenamento de chave nem loop de custo. |
| `jqknono/codex-account-switch` `39929fbf9b31df71833768afd62e1019c61b16d0` | CLI e extensão para copiar `auth.json`, alternar contas e renovar tokens. | `package.json` declara MIT, mas não há arquivo de licença na revisão | Copia access e refresh tokens, exporta contas e incentiva rotação de identidade. Incompatível com segurança e política de quota. | **Rejeitar** integralmente. Não instalar, adaptar ou distribuir. |
| `JEdward7777/codex_worker_frontend` `1fcd253510baef272977bb223c2bf1fd2ea5df9c` | Extensão de jobs GPU por GitLab, dependente de autenticação Frontier e GitLab privado. | MIT, arquivo presente | Host e usuário worker específicos, concessão automática de acesso Developer, dependência externa não aplicável e extensão ainda `0.0.1`. | **Rejeitar** como integração. Adaptar somente a ideia de descobrir projeto pelo remote, usando GitLab oficial e menor privilégio. |
| `youngunghan/codex-session-tabs` `334b46835e25e7eb8964e5a2e2cd5cad9a65e2d1` | Abre sessões Codex em abas e adiciona títulos automáticos. | MIT, arquivo presente | Inspeciona bundle da extensão oficial, baixa SDK Python fixo, cria ambiente privado e escreve padrões sincronizados. Compatibilidade frágil. | **Adiar**. Reavaliar somente se o produto oficial não oferecer abas e títulos. |
| `BiViPi/AG-Manager` `403f4bf73fec94e8191c090f4cc249ef86b6d422` | Painel de quota Antigravity, Codex e Claude. | MIT, arquivo presente | Lê `.claude/.credentials.json`, usa token OAuth, descobre CSRF em processos e chama endpoints internos. Alto risco de credencial e quebra de compatibilidade. | **Rejeitar** para o Maestro. A instalação externa existente não é endossada e não será ativada pelo Maestro. |
| `genesis-ai-dev/codex-project-manager` `d944560ade737d5a141d71f8feb377665034799d` | Gerencia projetos de tradução bíblica e fontes USFM. | MIT, arquivo presente | Última revisão de 2024, domínio específico e migrações/configuração sem relação com projetos Gamb. | **Rejeitar**. O `gamb-task-composer` e o projeto GitLab já cobrem o problema relevante. |
| `leandrosilvaferreira/claude-agents-view-vscode` `9816f6af06955939f84027513bdc6b17d9144b62` | Monitor local de sessões Claude, Antigravity e Codex com watchers e polling. | Apache-2.0, `LICENSE` e `NOTICE` presentes | Acesso amplo a transcrições locais e abertura manual de logs completos. Precisa minimização e desligamento global confiável. | **Adaptar** leitura incremental, watcher mais polling e desligamento fail-closed. Manter como extensão externa, sem copiar código. |
| `Atoll92/agent-standup` `940f7b83d0efa23640835f254a8a9ec5516ba6a1` | Visualização rica de sessões, subagentes, espera, replay, voz e vídeo. | MIT, arquivo presente | Lê conteúdo detalhado de sessões; compartilhamento de uso é opt-in, mas existe; voz e tradução podem usar modelo; grande superfície. | **Adaptar** somente estados e relações. **Adiar** instalação ou integração de conteúdo, voz e telemetria. |
| `camiloruizx/dotpilot` `13045384bae41eaa46e07ed8bab7ca68438997db` | Executa projetos e expõe ferramentas MCP locais com confirmação. | MIT, arquivo presente | Pode iniciar e encerrar processos, editar configs globais MCP e operar Docker/Laragon. Exige workspace confiável e revisão por ação. | **Adaptar** contrato de ferramentas delimitadas e confirmação. **Adiar** instalação automática, pois é uma ferramenta externa, não uma skill. |

## Incorporação aprovada

Foi criada a skill `gamb-session-observability` com quatro adaptações limpas:

1. leitura local mínima e incremental;
2. watchers com polling limitado e desligamento fail-closed;
3. estados normalizados sem conteúdo de conversa;
4. separação entre observação e execução, com confirmação para mutações.

Não houve cópia de código. A proveniência por commit e licença está em `gamb-skills/gamb-session-observability/references/PROVENANCE.md`.

## GitLab e acesso entre dispositivos

O projeto canônico já está no GitLab público `gamberine/gamb-maestro`. O modelo recomendado é:

- GitLab para fonte, histórico, CI, releases e canal de atualização;
- pacote Windows, skills e VSIX assinados por manifesto SHA-256;
- instalação local em cada dispositivo pelo release, sem sincronizar credenciais;
- `gambMaestro.projectId` igual apenas nos workspaces equivalentes para metadados fechados de tarefa;
- Google Drive somente para documentos e artefatos opcionais, se o usuário escolher isso separadamente;
- navegador para documentação e downloads, não como substituto do runtime local.

O plugin GitHub conectado não pôde ser usado porque a conta vinculada respondeu 403 por suspensão. A busca oficial de plugins não retornou um conector GitLab instalável. Neste dispositivo, a extensão oficial `GitLab Workflow 7.3.0` já está instalada no VS Code e no Antigravity. Para automação do repositório, o caminho atual é Git, CI do GitLab e API oficial com credencial de menor privilégio quando uma operação autenticada exigir.

## Bloqueios que não devem ser contornados

- não pedir ou registrar token em conversa;
- não copiar `auth.json` entre máquinas;
- não usar rotação de contas para ampliar quota;
- não considerar um VSIX local como publicação no Marketplace;
- não considerar código em `main` como release antes de tag, assets, hashes e downloads públicos funcionarem.
