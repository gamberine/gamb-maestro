# Gamb Maestro Dev — Especificação otimizada

**Versão:** 2.0\
**Status:** pronta para início do desenvolvimento\
**Repositório:** `gamb_maestro_dev`\
**Nome de exibição:** Gamb Maestro Dev

---

## 1. Objetivo

Criar uma solução local, iniciando por uma extensão para VS Code, capaz de registrar e exibir métricas de uso de assistentes de IA por projeto e sessão.

O produto deve começar pequeno e validável:

- identificar o projeto atual;
- iniciar e encerrar sessões;
- registrar métricas manuais ou provenientes de fontes verificáveis;
- mostrar um resumo na barra de status;
- abrir um painel simples;
- persistir o histórico localmente;
- diferenciar dados oficiais, medidos, estimados e manuais.

O sistema não deve prometer uma medição que a ferramenta de IA não disponibilize de forma confiável.

---

## 2. Decisões de escopo

### 2.1 MVP obrigatório

O MVP contém apenas:

1. extensão desktop do VS Code;
2. pacote de domínio compartilhado;
3. camada abstrata de armazenamento;
4. persistência local;
5. barra de status;
6. painel Webview mínimo;
7. registro manual de métricas;
8. investigação controlada de uma fonte automática de métricas;
9. modo privado ativado por padrão;
10. testes essenciais.

### 2.2 Fora do MVP

Não implementar durante o bootstrap:

- aplicativo de bandeja;
- widget flutuante;
- dashboard web separado;
- Electron ou Tauri;
- múltiplos provedores completos;
- roteamento automático de modelos;
- envio automático de prompts;
- captura de texto de prompts;
- cálculo financeiro em reais com cotação automática;
- sincronização em nuvem;
- login ou servidor externo;
- gráficos complexos;
- inteligência artificial dentro da própria extensão.

Esses itens ficam no backlog e só devem ser iniciados após o MVP funcionar e a captura de métricas ser validada.

---

## 3. Princípios obrigatórios

### 3.1 Privacidade

- Processamento local por padrão.
- Não salvar o conteúdo de prompts.
- Não salvar respostas geradas.
- Não salvar chaves, cookies, tokens de sessão ou credenciais.
- `privateMode` deve iniciar como `true`.
- O usuário deve optar explicitamente por qualquer coleta textual futura.
- Logs devem conter somente identificadores técnicos, duração, origem e mensagens de erro sanitizadas.
- Nenhum dado deve sair do computador sem configuração explícita.

### 3.2 Veracidade das métricas

Toda métrica deve informar sua origem:

```ts
type MetricSource =
  | 'official'
  | 'measured'
  | 'estimated'
  | 'manual';
```

Regras:

- `official`: fornecida diretamente por uma fonte oficial e identificável;
- `measured`: calculada a partir de evento ou log local confiável;
- `estimated`: aproximada e nunca exibida como valor exato;
- `manual`: informada pelo usuário.

Toda métrica automática deve registrar também:

```ts
interface MetricEvidence {
  source: MetricSource;
  collectorId: string;
  collectorVersion: string;
  capturedAt: string;
  confidence?: number;
  rawReference?: string;
}
```

`rawReference` deve apontar apenas para uma referência técnica sanitizada, nunca para conteúdo sensível.

### 3.3 Simplicidade

- Usar `npm workspaces`.
- Usar TypeScript.
- Evitar frameworks de interface no MVP.
- Usar HTML, CSS e JavaScript/TypeScript simples na Webview.
- Não criar pacote vazio para funcionalidade futura.
- Não adicionar dependência sem uso imediato.
- Cada etapa deve resultar em algo executável ou testável.

### 3.4 Segurança da Webview

- Carregar CSS e JavaScript localmente.
- Aplicar Content Security Policy.
- Restringir `localResourceRoots`.
- Usar variáveis de tema do VS Code como padrão.
- Não depender de CDN.
- Um CDN visual poderá ser estudado futuramente, somente com autorização explícita e sem impedir o funcionamento offline.

A configuração abaixo fica apenas como compatibilidade futura:

```env
GAMB_STYLE_CDN=
```

Ela não deve ser usada no MVP.

---

## 4. Estrutura inicial do repositório

Criar somente o necessário:

```text
gamb_maestro_dev/
├─ apps/
│  └─ vscode-extension/
│     ├─ src/
│     │  ├─ extension.ts
│     │  ├─ commands/
│     │  ├─ services/
│     │  ├─ status-bar/
│     │  └─ webview/
│     ├─ media/
│     ├─ test/
│     ├─ package.json
│     └─ tsconfig.json
├─ packages/
│  ├─ core/
│  │  ├─ src/
│  │  ├─ test/
│  │  ├─ package.json
│  │  └─ tsconfig.json
│  └─ storage/
│     ├─ src/
│     ├─ test/
│     ├─ package.json
│     └─ tsconfig.json
├─ docs/
│  ├─ PROJECT.md
│  ├─ ROADMAP.md
│  ├─ DECISIONS.md
│  ├─ STATUS.md
│  ├─ SECURITY.md
│  └─ DATA_SOURCES.md
├─ .env.example
├─ .gitignore
├─ AGENTS.md
├─ package.json
├─ tsconfig.base.json
└─ README.md
```

Não criar `tray-app`, `dashboard`, `model-router`, `task-analyzer` ou `shared-ui` antes de existir uma tarefa aprovada para eles.

---

## 5. Stack do MVP

- TypeScript;
- Node.js compatível com o Extension Host da versão mínima suportada do VS Code;
- npm workspaces;
- esbuild para bundle da extensão;
- `tsc --noEmit` para verificação de tipos;
- ESLint;
- testes unitários com solução leve;
- API nativa do VS Code;
- persistência local atrás de uma interface.

### 5.1 Regra para SQLite

Não escolher uma biblioteca SQLite no bootstrap.

Primeiro criar:

```ts
interface StoragePort {
  initialize(): Promise<void>;
  upsertProject(project: Project): Promise<Project>;
  createSession(session: WorkSession): Promise<WorkSession>;
  endSession(sessionId: string, endedAt: string): Promise<void>;
  createTask(task: AiTask): Promise<AiTask>;
  createMetric(metric: UsageMetric): Promise<UsageMetric>;
  getCurrentSession(projectId: string): Promise<WorkSession | null>;
  getUsageSummary(query: UsageSummaryQuery): Promise<UsageSummary>;
  dispose(): Promise<void>;
}
```

Implementar inicialmente:

- `InMemoryStorage` para testes;
- um adaptador local mínimo para validação do fluxo.

Antes da implementação definitiva do SQLite, executar uma prova técnica para verificar:

- compatibilidade com o Extension Host;
- funcionamento no Windows;
- empacotamento em `.vsix`;
- instalação em máquina limpa;
- necessidade ou não de binários nativos;
- comportamento em VS Code Remote/WSL.

Somente após essa prova, registrar a biblioteca escolhida em `docs/DECISIONS.md`.

---

## 6. Modelo de domínio inicial

### 6.1 Projeto

```ts
interface Project {
  id: string;
  name: string;
  workspaceUri: string;
  normalizedPath?: string;
  gitRemote?: string;
  createdAt: string;
  updatedAt: string;
}
```

### 6.2 Sessão

```ts
interface WorkSession {
  id: string;
  projectId: string;
  startedAt: string;
  endedAt?: string;
  source: 'vscode' | 'manual';
  status: 'active' | 'completed' | 'interrupted';
}
```

### 6.3 Tarefa

```ts
interface AiTask {
  id: string;
  sessionId: string;
  projectId: string;
  title?: string;
  status: 'started' | 'running' | 'completed' | 'failed' | 'cancelled';
  model?: string;
  provider?: 'openai' | 'anthropic' | 'google' | 'local' | 'unknown';
  startedAt: string;
  endedAt?: string;
}
```

### 6.4 Métrica

```ts
interface UsageMetric {
  id: string;
  taskId?: string;
  sessionId: string;
  projectId: string;

  inputTokens?: number;
  cachedInputTokens?: number;
  outputTokens?: number;
  reasoningTokens?: number;
  totalTokens?: number;

  estimatedCostUsd?: number;

  source: 'official' | 'measured' | 'estimated' | 'manual';
  collectorId: string;
  collectorVersion: string;
  confidence?: number;

  capturedAt: string;
  deduplicationKey?: string;
}
```

### 6.5 Regras de validação

- Tokens nunca podem ser negativos.
- `confidence`, quando informado, deve ficar entre `0` e `1`.
- `totalTokens` deve ser calculado de forma consistente ou vir identificado pela fonte.
- Métricas duplicadas devem ser rejeitadas por `deduplicationKey`.
- IDs devem ser gerados localmente.
- Datas devem usar ISO 8601 em UTC.
- Custo em BRL não faz parte do domínio inicial.
- Conversão para BRL será apenas uma visualização futura, com cotação e data da cotação identificadas.

---

## 7. Fontes de dados e coletores

Cada fonte deve ser implementada como coletor isolado:

```ts
interface UsageCollector {
  readonly id: string;
  readonly version: string;

  isAvailable(): Promise<boolean>;
  collect(context: CollectorContext): Promise<CollectorResult>;
  dispose(): Promise<void>;
}
```

Coletores previstos:

1. `ManualUsageCollector`;
2. `CodexTelemetryCollector`, somente após prova técnica;
3. futuros coletores de outros provedores.

### Regras

- O coletor manual é obrigatório no MVP.
- O coletor automático deve poder ser desligado.
- Falha de coletor não pode desativar a extensão.
- A extensão não deve ler arquivos indefinidos em todo o computador.
- Qualquer caminho observado deve ser documentado e configurável.
- Nenhum coletor pode salvar conteúdo textual por padrão.

---

## 8. Interface do MVP

### 8.1 Barra de status

Estados iniciais:

```text
$(pulse) Gamb Maestro: sem sessão
$(pulse) Gamb Maestro: sessão ativa · sem métricas
$(pulse) Gamb Maestro: 18,4K tokens · manual
$(warning) Gamb Maestro: dados estimados
```

Não exibir “ritmo moderado”, percentual de meta ou custo enquanto o cálculo correspondente não estiver implementado e testado.

### 8.2 Comandos

Criar inicialmente:

```text
Gamb Maestro: Abrir painel
Gamb Maestro: Iniciar sessão
Gamb Maestro: Encerrar sessão
Gamb Maestro: Registrar métrica manual
Gamb Maestro: Alternar modo privado
Gamb Maestro: Exibir diagnóstico
```

### 8.3 Painel

O painel inicial deve mostrar somente:

- projeto atual;
- status da sessão;
- modo privado;
- total por origem;
- últimas métricas;
- botão para registrar métrica;
- diagnóstico dos coletores.

Sem gráficos no primeiro painel.

---

## 9. Configurações

Usar configurações da extensão para preferências do usuário.

Configurações iniciais:

```ts
interface GambMaestroSettings {
  enabled: boolean;
  autoStartSession: boolean;
  privateMode: boolean;
  showStatusBar: boolean;
  storagePath?: string;
  enabledCollectors: string[];
}
```

Valores padrão:

```text
enabled = true
autoStartSession = false
privateMode = true
showStatusBar = true
enabledCollectors = ["manual"]
```

O início automático da sessão deve ser opcional para evitar registros incorretos.

---

## 10. Plano de execução

## Etapa 0 — Diagnóstico do ambiente

Objetivo: evitar criar uma base incompatível.

Verificar:

- Git;
- Node.js;
- npm;
- VS Code;
- GitHub CLI;
- autenticação do GitHub CLI;
- existência da pasta de destino;
- existência prévia do repositório remoto;
- versão mínima de VS Code a ser suportada.

Saída: `docs/STATUS.md` com o diagnóstico, sem dados sensíveis.

Não instalar ferramentas globais sem necessidade.

## Etapa 1 — Bootstrap executável

Criar:

- repositório local ou clonar o remoto existente;
- branch `feat/bootstrap`;
- npm workspaces;
- extensão mínima;
- comando “Abrir painel”;
- item na barra de status;
- pacote `core` com um teste;
- documentação inicial;
- scripts `check`, `build` e `test`.

Critério de aceite:

- dependências instalam;
- verificação de tipos passa;
- build passa;
- teste passa;
- extensão abre no Extension Development Host;
- nenhuma persistência real ainda.

## Etapa 2 — Sessões e projetos

Implementar:

- detecção do workspace;
- identificação do projeto;
- início e encerramento manual de sessão;
- `InMemoryStorage`;
- testes do domínio;
- atualização da barra de status.

Critério de aceite:

- sessão inicia e encerra;
- projeto é reconhecido;
- desativar a extensão encerra ou marca sessão interrompida;
- fluxo funciona sem banco.

## Etapa 3 — Persistência local

Executar a prova técnica de SQLite e registrar decisão.

Depois implementar:

- migrations;
- repositórios;
- versionamento do schema;
- caminho configurável;
- backup mínimo antes de migration;
- testes de persistência.

Critério de aceite:

- histórico sobrevive ao reinício;
- banco não entra no Git;
- `.vsix` instala e funciona no Windows;
- falha de banco gera diagnóstico sem quebrar a extensão.

## Etapa 4 — Registro manual e painel

Implementar:

- formulário de métrica manual;
- resumo por sessão;
- lista das últimas métricas;
- origem da métrica;
- CSP e recursos locais;
- atualização do painel por mensagens.

Critério de aceite:

- métrica é validada;
- métrica duplicada é rejeitada;
- painel atualiza sem recarregar;
- funciona em painel estreito e em alto contraste.

## Etapa 5 — Investigação do Codex

Criar `docs/DATA_SOURCES.md` com:

- fonte pesquisada;
- disponibilidade;
- campos obtidos;
- método de ativação;
- impacto de privacidade;
- estabilidade;
- limitações;
- estratégia de deduplicação.

Implementar somente um protótipo isolado do coletor.

Critério de aceite:

- dados oficiais/medidos são identificados;
- prompt e resposta não são armazenados;
- indisponibilidade da fonte é tratada;
- nenhuma estimativa é rotulada como oficial.

## Etapa 6 — Metas e alertas

Implementar somente após os dados básicos estarem confiáveis.

- meta diária por tokens;
- percentuais configuráveis;
- alertas não bloqueantes;
- indicação clara da origem dos dados.

## Etapa 7 — Backlog pós-MVP

Prioridade sugerida:

1. relatório de eficiência;
2. preparador de tarefas;
3. classificador local por regras;
4. recomendador de modelo;
5. múltiplos provedores;
6. app de bandeja;
7. widget flutuante;
8. sincronização opcional.

---

## 11. Forma de trabalho para economizar tokens

### 11.1 Documentos de contexto

- `docs/PROJECT.md`: objetivo e regras permanentes;
- `docs/ROADMAP.md`: etapas e checklist;
- `docs/DECISIONS.md`: decisões aprovadas;
- `docs/STATUS.md`: estado atual, comandos e bloqueios;
- `AGENTS.md`: regras curtas para o agente.

O agente deve ler primeiro `AGENTS.md` e `docs/STATUS.md`.

Ler os outros documentos apenas quando a tarefa exigir.

### 11.2 Uma tarefa por execução

Cada prompt deve conter:

```text
ETAPA
OBJETIVO
ESCOPO
NÃO FAZER
CRITÉRIOS DE ACEITE
VALIDAÇÕES
FORMATO DA RESPOSTA
```

Não misturar criação de interface, banco, captura automática e relatórios na mesma execução.

### 11.3 Alterações mínimas

- Não reescrever arquivo inteiro quando uma alteração localizada resolver.
- Não refatorar código fora do escopo.
- Não criar funcionalidades futuras.
- Não repetir código completo na resposta.
- Não apresentar longos tutoriais depois de executar.
- Atualizar `docs/STATUS.md` ao finalizar.

### 11.4 Resposta curta do agente

Ao final de cada etapa, responder somente com:

1. resultado;
2. arquivos alterados;
3. validações executadas;
4. pendências ou riscos;
5. próximo passo único.

---

## 12. Scripts mínimos esperados

Na raiz:

```json
{
  "scripts": {
    "build": "npm run build --workspaces --if-present",
    "check": "npm run check --workspaces --if-present",
    "test": "npm run test --workspaces --if-present",
    "clean": "npm run clean --workspaces --if-present"
  }
}
```

Na extensão:

```text
check = verificação TypeScript sem emissão
build = bundle de desenvolvimento
package = verificação de tipos + bundle de produção
test = testes da extensão
```

Os nomes exatos podem ser ajustados, mas devem ser consistentes e documentados.

---

## 13. Git

Fluxo inicial:

```text
main
└─ feat/bootstrap
```

Regras:

- não criar repositório remoto duplicado;
- não forçar push;
- não alterar credenciais;
- não incluir segredos;
- commits pequenos e descritivos;
- só fazer push quando houver autenticação e permissão;
- registrar no resumo quando o push não puder ser realizado.

Commit sugerido para a primeira etapa:

```text
chore: bootstrap VS Code extension workspace
```

---

## 14. Definition of Done

Uma etapa só está concluída quando:

- escopo pedido foi implementado;
- código compila;
- tipos foram verificados;
- testes relacionados passaram;
- nenhuma dependência não utilizada foi adicionada;
- não há segredo versionado;
- documentação de estado foi atualizada;
- limitações reais foram registradas;
- resposta não reproduz arquivos completos.

---

## 15. Regras permanentes para o agente

1. Antes de editar, leia `AGENTS.md` e `docs/STATUS.md`.\
   1.1. Caso não existam esses arquivos, interpretar o contexto inteiro da solicitação, analisar o conteúdo do restante do chat, filtrar o que tem relacionamento e gerar ou complementar os `AGENTS.md` e `docs/STATUS.md`. 
2. Execute somente a etapa solicitada.
3. Preserve decisões registradas.
4. Não invente disponibilidade de API, log ou telemetria.
5. Não classifique estimativa como dado oficial.
6. Não implemente integração externa sem autorização.
7. Não use CDN na Webview do MVP.
8. Não capture conteúdo de prompt ou resposta.
9. Não altere arquivos fora do repositório, exceto quando a tarefa autorizar.
10. Não crie novas aplicações ou pacotes por antecipação.
11. Não faça push, publicação ou release sem solicitação explícita.
12. Ao encontrar bloqueio, entregue o diagnóstico e o menor próximo passo possível.
