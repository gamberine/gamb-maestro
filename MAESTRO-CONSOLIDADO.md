# Gamb Maestro: consolidação canônica

<!-- REV09-CURRENT-STATE -->
## Estado canônico atual — REV.09.2

**Atualizado:** 2026-09-24  
**Ecossistema de skills:** 0.9.2 / REV.09.2  
**Runtime VS Code comprovado:** 0.7.0 / REV.07  
**Repositório:** `gamberine/gamb-maestro`, privado, canal estável `main`

A REV.09.2 consolida o master `gamb-maestro`, o registry `gamb-*`, Skill Selector e distribuição global via GitHub Pages. Ela não declara uma nova versão do VSIX: o runtime comprovado continua 0.7.0 até uma revisão própria.

Fontes operacionais atuais:
- `docs/GAMB-MAESTRO-REV09-CONSOLIDACAO.md`: arquitetura, invariantes e sub-skills;
- `gamb-skills/registry.json`: catálogo versionado;
- `docs/STATUS.md`: estado comprovado e pendências;
- `distribution/channel-stable.json`: metadados do canal;
- `docs/DISTRIBUICAO-REV09.2.md`: distribuição global sem clone;
- `docs/SKILL-SELECTOR-REV09.2.md`: required/contextual;
- `docs/PROMPT-STITCH-IDENTIDADE-VISUAL-REV09.2.md`: direção visual;
- `INSTALL.md`: instalação global de uma linha.

Invariantes atuais: proteger alterações existentes e arquivos críticos; Design System/Framework/reuso antes de CSS novo; continuidade com checkpoint em <=5% e reserva em <=2%; Security e Accessibility como Quality Gates; Admin Ops em AUTO/GUIDED/PREPARE; Task Composer + Prompt Task; `requires` automático e `contextual` controlável; instalação global não modifica workspaces.


### Distribuição e seleção REV.09.2

- comando alvo: `irm https://gamberine.github.io/gamb-maestro/install.ps1 | iex`;
- pacote global em `~/.gamb-maestro`, sem clone Git permanente;
- GitHub Actions monta apenas artefatos públicos aprovados e calcula SHA-256;
- bootstrap global modelado para Codex, Gemini/Antigravity e Copilot;
- `gamb-skill-selector` resolve required automaticamente e mostra somente skills contextuais como escolhas;
- recomendados e sugeridos foram unificados em `contextual`;
- documentação visual usa Gamb Design System v1.0.2 sem adicionar Tailwind/PrimeNG como dependências.

O conteúdo histórico abaixo permanece preservado como evidência das revisões anteriores.

---

**Atualizado:** 2026-09-13
**Versão comprovada:** 0.7.0 / REV.07
**Repositório:** `gamberine/gamb-maestro`, privado, branch principal `main`
**Função deste arquivo:** ponto único de leitura para entender, operar e continuar o projeto

## Resultado da consolidação

A busca não encontrou outra implementação mais nova ou concorrente do Gamb Maestro nos demais projetos locais. O código mais atualizado está neste repositório, no commit `ad9a16e`, marcado com a tag `v0.7.0` e sincronizado com `origin/main`.

O material útil que estava espalhado pelos chats e documentos converge para uma arquitetura única:

1. Codex conduz, planeja, revisa e fecha o aceite.
2. Workers recebem unidades pequenas, com provider, orçamento, escopo, evidência e próximo passo.
3. Antigravity é o primeiro worker externo comprovado por uma interface oficial.
4. GLM e Hermes são candidatos, continuam desativados e não podem gerar gasto ou execução implícita.
5. Toda alteração de código feita por worker precisa passar por staging, testes e revisão de diff.
6. Métricas precisam declarar origem `official`, `measured`, `estimated` ou `manual`.
7. Prompts, respostas, cookies, tokens, chaves e credenciais não pertencem aos checkpoints nem ao Git.
8. O dashboard mostra estado real e controla checkpoints. Ele ainda não dispara o executor delegado.

O resultado prático da consolidação foi separar o que já funciona do que apareceu apenas como ideia histórica. O backlog ao final deste arquivo substitui listas dispersas como referência para a próxima revisão.

## O que foi pesquisado

- 67 tarefas e conversas acessíveis no aplicativo, incluindo itens fixados, recentes e arquivados;
- 14 candidatos relacionados por título, resumo ou projeto;
- 18 páginas da conversa principal `#proj_gamb_maestro`, até o fim do histórico disponível;
- projetos locais salvos `gamb_maestro`, `gamb_rhid`, `gamb-php-serve` e `gamb_codex_tarefas_gerais`;
- arquivos rastreados, histórico Git, documentação, skills, testes, catálogo de providers e extensão VS Code deste repositório.

Algumas tarefas associadas ao projeto Maestro eram atividades do site ISA e foram descartadas como falsos positivos. Nenhuma implementação adicional do Maestro foi encontrada em `gamb_rhid`, `gamb-php-serve` ou `gamb_codex_tarefas_gerais`.

A busca cobre somente conteúdo acessível à conta e ao aplicativo nesta data. Conversas apagadas, inacessíveis ou fora dos projetos conectados não podem ser comprovadas.

## Estado atual do produto

### Núcleo

O pacote `packages/core` fornece:

- catálogo de providers com papel, capacidade, prioridade, custo, confiança e estado de habilitação;
- política de roteamento com preferência por recursos locais, gratuitos ou incluídos e bloqueio de fallback pago sem consentimento;
- `ExecutionGuard` para executar adapters habilitados e classificar sucesso, pausa e falha;
- `FileCheckpointStore` com gravação atômica e recuperação por backup;
- `TaskRecord` com schema fechado para metadados operacionais;
- `AntigravityAdapter` por CLI oficial, com tratamento de timeout, quota e erros transitórios;
- `WorkspaceLeaseManager` para impedir ciclos concorrentes no mesmo workspace/provider;
- `StagingSandbox` para restringir alterações ao escopo e produzir resumo de diff;
- `DelegatedCycleRunner` para orçamento, retomada, staging, testes e aceite final do condutor.

### Extensão VS Code 0.7.0

A extensão `gamberine.gamb-maestro-vscode` fornece:

- ativação automática e atalho `Maestro 0.7` na barra de status;
- comando `Gamb Maestro: Abrir painel`;
- painel com estado observado de Codex, Antigravity, GLM e Hermes;
- criação de checkpoint com objetivo e worker preferido;
- pausa e retomada de tarefas persistidas no perfil atual;
- atualização manual do estado local;
- comando `Gamb Maestro: Configurar chave GLM` com armazenamento no `SecretStorage`;
- comando `Gamb Maestro: Remover chave GLM`;
- guia de uso incluído no VSIX e acessível pelo botão `Como usar`.

Criar ou retomar um checkpoint não executa um provider. O painel registra a intenção e o estado para revisão do Codex.

### Instalação comprovada

O VSIX `outputs/gamb-maestro-REV.07.vsix` está instalado com versão 0.7.0 nos perfis:

- padrão;
- `Gamberine_VsCode_Desktop`;
- `GamberineVscodeGit`;
- `Agents`.

SHA-256 do artefato local: `30A934300F18C078DD42512F079A9517D7BEE372BE161836B146A78467FF79CE`.

### Implantação global comprovada em 2026-09-13

- Hosts conectados e acessíveis: somente `Local`.
- Extensão 0.7.0 reinstalada e verificada nos perfis padrão, `Gamberine_VsCode_Desktop`, `GamberineVscodeGit` e `Agents`.
- Skills `gamb-maestro-entry`, `gamb-maestro-pilot` e `gamb-maestro-continue` presentes e com hashes idênticos em Codex, Antigravity e Copilot.
- Orientação global presente em `C:/Users/gambe/.codex/AGENTS.md`, `C:/Users/gambe/.gemini/GEMINI.md` e `C:/Users/gambe/.copilot/instructions/gamb-maestro.instructions.md`.
- Entrada automática inserida nos projetos locais `gamb_maestro`, `gamb_codex_tarefas_gerais`, `gamb_rhid` e `gamb-php-serve`.
- Cinco projetos ChatGPT foram inventariados, mas não expõem diretório local nem mecanismo de instalação de `AGENTS.md` por esta superfície.

Outros computadores físicos não apareceram como hosts conectados. A instalação neles exige que o dispositivo esteja conectado ao Codex ou que receba o VSIX e as configurações por um canal de sincronização próprio.

## Como o Maestro deve operar

1. Registrar uma unidade curta, sem conteúdo sensível.
2. Definir arquivos permitidos, provider preferido, duração, tentativas e política de custo.
3. Confirmar disponibilidade real do provider e a origem dessa evidência.
4. Obter lease exclusivo para o workspace/provider.
5. Executar em staging ou cópia isolada.
6. Rodar os checks adequados ao projeto.
7. Entregar diff e evidências condensadas ao Codex.
8. O Codex aceita, rejeita, pausa ou solicita correção.
9. Persistir checkpoint e instrução de retomada.
10. Integrar somente o diff aceito.

O worker não pode concluir sozinho a tarefa, ampliar o escopo, ativar API paga, trocar silenciosamente de provider ou gravar respostas completas no checkpoint.

## Providers consolidados

| Provider | Estado atual | Evidência | Uso permitido |
| --- | --- | --- | --- |
| Codex | ativo | `measured` | condutor, planejamento, revisão e aceite |
| Google Antigravity | adapter e runtime local comprovados | `measured` | worker prioritário em ciclo delimitado e revisado |
| GLM | cadastrado, experimental e desativado | documentação `official`; execução ausente | guardar chave no `SecretStorage`; nenhuma chamada até habilitação explícita |
| Hermes | cadastrado, experimental e desativado | documentação `official`; CLI local ausente | estudar CLI/ACP e provar instalação antes de criar adapter |
| Ollama/Continue | referência histórica | sem verificação atual | revalidar instalação, modelos, licença e contrato antes de cadastrar |

GLM-4.7-Flash foi mantido como candidato gratuito. Modelos mais novos ou outros transportes podem ter preço diferente e precisam de nova verificação no momento da ativação. Hermes pode usar providers locais ou externos; ser open source não torna inferência, portal ou provider automaticamente gratuitos.

## Segurança e preservação de entradas e saídas

- O Webview usa Content Security Policy com nonce criptográfico.
- Conteúdo dinâmico é escapado antes de entrar no HTML.
- O host aceita somente uma lista fechada de mensagens e valida tamanho, provider e transição de estado.
- Chaves da extensão ficam no `SecretStorage`.
- Checkpoints aceitam metadados operacionais, não prompts, respostas ou credenciais.
- Dependências, builds, caches, bancos, sessões, outputs, ZIPs e VSIX permanecem ignorados pelo Git.
- `.agents/** -text` preserva os bytes usados pelo manifesto do AG Kit.
- Não existe fallback pago automático.

Na REV.07, Vitest foi atualizado de 3.2.7 para 5.0.0 e esbuild para 0.28.2. `npm audit` e `npm audit --omit=dev` retornaram zero vulnerabilidades conhecidas. Isso verifica a base pública de advisories npm; não equivale a teste de invasão.

## O que está pronto para uso

- abrir o dashboard no VS Code;
- observar quais providers estão ativos, disponíveis, configurados ou ausentes;
- registrar tarefas como checkpoints locais;
- pausar e retomar checkpoints;
- executar o Antigravity pelo adapter e pelo ciclo delegado a partir do núcleo, com condução do Codex;
- manter staging, lease, orçamento, retomada, testes e revisão de diff;
- instalar e usar a extensão 0.7.0 nos quatro perfis verificados;
- retomar o desenvolvimento a partir deste arquivo e de `docs/STATUS.md`.

## O que ainda não está pronto

- botão do dashboard que inicia `DelegatedCycleRunner`;
- visualização completa de diff, orçamento e logs condensados no painel;
- coletor oficial de consumo/quota por provider;
- adapter GLM executável e habilitado;
- instalação e adapter Hermes;
- roteador completo com classes históricas `CHEAP`, `BALANCED`, `PREMIUM` e `RESERVE`;
- catálogo navegável de skills com busca;
- scheduler permanente ou execução recorrente.

Esses itens não devem ser descritos como funcionais até haver código, teste e evidência de execução.

## Decisões recuperadas dos chats

### Mantidas

- economizar quota do Codex usando workers adequados para tarefas operacionais e longas;
- preservar Codex como condutor;
- preferir local, gratuito ou incluído;
- exigir consentimento explícito para gasto;
- separar assistente de IDE, modelo local, agente CLI e provider de API;
- usar módulos nativos para controle de consumo, não somente uma skill textual;
- usar skills por chamada e divulgação progressiva;
- manter Antigravity como primeira integração externa;
- distinguir configuração, disponibilidade, execução, medição e aceite.

### Superadas ou corrigidas

- O dashboard deixou de ser um catálogo estático e passou a controlar checkpoints.
- O nonce deixou de usar `Math.random`.
- A interpolação direta de conteúdo no HTML foi substituída por escape.
- A versão publicada deixou de ser 0.1.0 e passou a 0.7.0.
- P1, P2, P3 e P4 da continuidade REV.06 estão concluídos; a linha P4 duplicada foi removida.
- O argumento `launchArgs` duplicado no teste do VS Code foi corrigido.
- O aviso moderado da árvore Vitest foi removido por atualização compatível e nova validação.

### Ideias preservadas para nova avaliação

- Ollama com Qwen, DeepSeek ou CodeLlama;
- Continue, Codeium, Amazon Q, Gemini Code Assist e Tabnine;
- painel de consumo por conta/provider;
- classes de orçamento e reserva;
- gerenciador de skills com origem, diff, rollback e suporte a vários agentes.

Essas referências são backlog histórico. Não representam instalação, licença, quota ou integração comprovada.

## Índice de chats consolidados

| Título exibido | ID | Conteúdo aproveitado |
| --- | --- | --- |
| `#proj_gamb_maestro` | `6a83bbaa-61a4-41f2-87f4-04194e38bcf9` | roteador, economia de quota, classes de provider, consumo e backlog de workers |
| `Detalhar continuidade` | `6a9e8c64-3bc8-4d74-9a26-87d0acc2d927` | continuidade delimitada e diferença entre plano e execução |
| `Próxima etapa do Maestro` | `01a07434-d944-7f70-b210-54e45ec25acc` | prioridade e prova do Antigravity |
| `Maestro: plano e skill de continuidade` | `01a07435-b41f-77c3-8346-67b58c2d82c3` | instalação global, entrada automática e limites de skills |
| `Analisar APIs gratuitas no Maestro` | `01a04e13-4d31-73c1-a54b-fe6b6c56a1c7` | bootstrap, custo, Antigravity, VS Code e dashboard |
| `Integração da skill Maestro` | `01a03acd-19c6-7450-a4e3-f14b23dfba88` | proteções e desenho do piloto |
| `Iniciar Gamb Maestro Pilot` | `01a054db-378d-7e51-ad29-51ca0da4c77e` | uso do piloto em unidade delimitada |
| `$monitor Consumo IA` | `6a2dfb8f-9b41-423d-a3d9-55affbe2baed` | requisito de medição e privacidade |
| tarefa de repositório e REV.07 | `01a07af5-1f3a-7fd0-b56b-9e12d75a2e2d` | publicação privada, segurança, sincronização, dashboard e providers |

## Arquivos que comprovam o estado

| Área | Arquivo principal |
| --- | --- |
| status | `docs/STATUS.md` |
| uso da extensão | `apps/vscode-extension/GUIA-REV.07.md` |
| auditoria da REV.07 | `docs/SEGURANCA-REV.07.md` |
| política de providers | `packages/core/src/providers/catalog.ts` e `routing-policy.ts` |
| checkpoints | `packages/core/src/execution/file-checkpoint-store.ts` e `task-record.ts` |
| Antigravity | `packages/core/src/execution/antigravity-adapter.ts` |
| ciclo delegado | `packages/core/src/execution/delegated-executor.ts` |
| isolamento | `packages/core/src/execution/staging-sandbox.ts` e `workspace-lease-manager.ts` |
| dashboard | `apps/vscode-extension/src/webview/dashboard.ts` e `extension.ts` |
| histórico de continuidade | `docs/CONTINUIDADE-REV.06.md` |

## Backlog único priorizado

### P1: ligar dashboard e executor

Adicionar uma ação separada para iniciar uma unidade já revisada. Exigir confirmação de escopo, arquivos permitidos, provider, custo, duração e tentativas. Mostrar staging e diff antes do aceite.

### P2: consumo verificável

Criar coletor com amostra, unidade, janela, timestamp e origem. Exibir ausência como indisponível. Não capturar conteúdo de conversa.

### P3: GLM

Confirmar novamente modelo gratuito, endpoint, termos e quota aplicáveis à conta. Implementar adapter com testes simulados e uma prova real autorizada. Manter desativado até o aceite.

### P4: Hermes

Instalar em ambiente delimitado, comprovar CLI/ACP, definir provider de inferência e custo, depois implementar adapter e testes. Não presumir inferência gratuita.

### P5: catálogo de skills e providers locais

Revalidar Ollama/Continue e demais referências históricas. Criar busca e detalhes sob demanda, com origem, versão e estado observável.

## Protocolo de retomada

Ao continuar o projeto:

1. ler este arquivo e `docs/STATUS.md`;
2. confirmar `git status`, `HEAD` e `origin/main`;
3. escolher somente uma prioridade do backlog;
4. registrar objetivo, escopo, orçamento, provider e aceite;
5. criar checkpoint antes da alteração;
6. executar `npm run check`, `npm test`, `npm run check:agents` e `npm run test:antigravity`;
7. revisar diff e conteúdo do índice antes de qualquer push;
8. atualizar este arquivo somente quando uma decisão consolidada mudar.

Este é o arquivo canônico. Documentos de revisão permanecem como evidência histórica e não devem substituir o estado consolidado aqui.
