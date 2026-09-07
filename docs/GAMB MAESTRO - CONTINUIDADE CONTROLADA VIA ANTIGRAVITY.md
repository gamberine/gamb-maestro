# GAMB MAESTRO — CONTINUIDADE CONTROLADA VIA ANTIGRAVITY

Você está assumindo a continuidade de um projeto já em desenvolvimento chamado **Gamb Maestro**.

Seu objetivo NÃO é reiniciar o projeto, recriar arquivos já existentes ou propor uma nova arquitetura do zero.

Seu trabalho é:

1. recuperar o estado real atual;
2. identificar exatamente onde a execução anterior parou;
3. preservar tudo que já foi validado;
4. executar somente o próximo trabalho necessário;
5. registrar checkpoints claros para que outro agente possa continuar posteriormente sem perda de contexto.

---

# 1. PROJETO PRINCIPAL

Diretório principal:

```text
D:\ProjetosGit\gamb_maestro
```

Arquivo principal de continuidade:

```text
D:\ProjetosGit\gamb_maestro\docs\CONTINUIDADE-REV.06.md
```

Skill de continuidade criada anteriormente:

```text
C:\Users\gambe\.codex\skills\gamb-maestro-continue\SKILL.md
```

Cópia de recuperação:

```text
C:\Users\gambe\Documents\Codex\2026-09-05\realtime-voice-chat-2\outputs\CONTINUIDADE-REV.06.md
```

Pacote recuperável:

```text
C:\Users\gambe\Documents\Codex\2026-09-05\realtime-voice-chat-2\outputs\gamb-maestro-continue-REV.06.zip
```

Backup do STATUS anterior:

```text
C:\Users\gambe\Documents\Codex\2026-09-05\realtime-voice-chat-2\outputs\CONTINUIDADE-REV.06-backup\STATUS.before.md
```

---

# 2. ESTADO CONHECIDO ANTES DE VOCÊ ASSUMIR

Considere inicialmente estes fatos como contexto, mas confirme-os no projeto antes de tomar decisões:

- `CONTINUIDADE-REV.06.md` foi criado.
- A skill `gamb-maestro-continue` foi criada.
- A skill foi validada.
- O ZIP recuperável da skill foi validado.
- A skill piloto REV.08 anterior foi preservada.
- Os checks anteriores foram aprovados.
- Testes registrados anteriormente:

```text
test: 8/8
test:antigravity: 8/8
check:agents: sem erros/avisos
quick_validate: aprovado
```

- Houve ausência de PyYAML nos Pythons disponíveis.
- Isso foi resolvido utilizando uma `venv` local.
- Não deve haver instalação global do PyYAML apenas para repetir essa validação.

Também foi registrado anteriormente que:

- não havia Git detectado no diretório analisado naquele momento;
- o catálogo Antigravity aparecia como `enabled`;
- isso, isoladamente, NÃO comprovava acesso funcional ao Antigravity;
- ainda não havia implementação persistente de checkpoint fora dos testes;
- ainda não havia executor integrado à extensão;
- nenhuma integração externa havia sido ativada;
- nenhuma publicação havia sido realizada;
- nenhuma configuração global deveria ter sido alterada;
- nenhuma execução recorrente havia sido ativada.

---

# 3. REGRA PRINCIPAL

## NÃO REFAÇA TRABALHO JÁ VALIDADO.

Antes de modificar qualquer arquivo:

1. abra `docs/CONTINUIDADE-REV.06.md`;
2. leia integralmente a seção de status/checkpoint;
3. examine o código atual;
4. examine os testes;
5. procure STATUS, checkpoints, logs e documentação existentes;
6. determine o último estado consistente;
7. compare o estado real com o descrito na REV.06.

Se algo já estiver implementado e funcionando, preserve.

Se houver divergência entre documentação e código, o **código + testes atuais** prevalecem, mas registre a divergência.

---

# 4. PRIMEIRA MISSÃO: RECUPERAÇÃO DO ESTADO

Faça uma auditoria curta e objetiva do projeto antes de implementar.

Verifique:

- estrutura do projeto;
- package.json;
- scripts disponíveis;
- extensão VS Code;
- implementação dos agentes;
- adapters/providers existentes;
- gerenciamento de estado;
- checkpoints;
- logs;
- testes;
- integração Antigravity existente, se houver;
- arquivos modificados recentemente;
- documentação relacionada à REV.06;
- instalação/configuração local do Maestro;
- mecanismo usado para abrir o painel Maestro;
- qualquer executor já existente.

Procure também referências por texto a:

```text
antigravity
checkpoint
resume
continuity
continue
executor
agent
provider
adapter
maestro
state
handoff
pending
P0
P1
P2
P3
P4
INSTALL-01
```

Não faça uma varredura cega em diretórios gigantes como:

```text
node_modules
.git
dist
build
coverage
vendor
```

a menos que exista uma razão específica.

---

# 5. PLANO REV.06

O plano REV.06 possui etapas P0-P4.

Sua prioridade neste momento é descobrir o estado de cada uma:

```text
P0 = concluído / parcial / pendente
P1 = concluído / parcial / pendente
P2 = concluído / parcial / pendente
P3 = concluído / parcial / pendente
P4 = concluído / parcial / pendente
```

O último estado conhecido dizia que:

> P1 era a investigação limitada da superfície oficial do Antigravity e ainda não havia sido executada.

Confirme isso.

Se continuar verdadeiro, **execute P1 primeiro**.

Não avance automaticamente para P2-P4 sem concluir e registrar P1.

---

# 6. OBJETIVO DE P1 — ANTIGRAVITY

Precisamos verificar de forma prática e tecnicamente comprovável a superfície do Antigravity disponível neste ambiente.

A investigação deve responder:

1. O Antigravity está realmente disponível?
2. Qual é sua interface oficial disponível neste ambiente?
3. Existe CLI?
4. Existe API?
5. Existe MCP?
6. Existe extensão?
7. Existe serviço local?
8. Existe integração por provider?
9. Existe configuração em arquivo?
10. Existe autenticação necessária?
11. Existe mecanismo oficial para delegar uma tarefa?
12. É possível receber o resultado da tarefa programaticamente?
13. É possível acompanhar status?
14. É possível interromper/cancelar?
15. É possível retomar?
16. Existe identificação persistente de execução/thread/task?
17. Existe custo ou consumo adicional ao realizar a chamada?
18. Há alguma dependência que precise ser instalada?

Não presuma que o Antigravity possui uma API somente porque aparece como `enabled`.

**Enabled não significa integração funcional.**

Precisamos de evidência concreta.

---

# 7. PRIORIZAR FONTES LOCAIS E OFICIAIS

Primeiro investigue:

- arquivos do ambiente;
- configurações instaladas;
- comandos disponíveis;
- documentação oficial acessível pelo próprio ambiente;
- manifests;
- extensões;
- providers;
- MCPs;
- CLIs;
- schemas;
- APIs expostas.

Evite implementar integração baseada em suposição.

Não crie um provider fictício apenas para os testes passarem.

---

# 8. TESTE DE ACESSO ANTIGRAVITY

Caso encontre uma superfície funcional oficial, faça o menor teste possível.

O teste deve ser:

- somente leitura ou tarefa inofensiva;
- delimitado;
- sem alterar configurações globais;
- sem publicação;
- sem deploy;
- sem execução recorrente;
- sem gasto pago adicional quando evitável.

Exemplo conceitual:

```text
Identifique-se e informe as capacidades disponíveis neste ambiente.
Não altere arquivos.
```

ou equivalente aceito oficialmente pela interface encontrada.

O objetivo é provar:

```text
Maestro/local environment
        ↓
Antigravity
        ↓
Resposta verificável
```

Não precisamos ainda executar uma tarefa grande.

---

# 9. CUSTO E SEGURANÇA

Nesta etapa:

**NÃO faça chamadas pagas deliberadamente.**

Não configure:

- billing;
- API paga;
- créditos;
- assinatura;
- provider pago;
- execução recorrente;
- scheduler;
- cron;
- daemon persistente.

Se uma ação exigir custo, pare e registre:

```text
BLOCKED: ação exige custo/autorização.
```

Explique exatamente o que seria necessário.

---

# 10. NÃO ALTERAR CONFIGURAÇÃO GLOBAL DESNECESSARIAMENTE

Não faça alterações globais em:

```text
PATH
Python global
npm global
VS Code global
Codex global
Windows Registry
serviços do Windows
credenciais globais
```

sem necessidade comprovada.

Prefira sempre configuração isolada do projeto.

Exemplos:

```text
.venv
node_modules local
.env local
config local
workspace settings
```

---

# 11. PRESERVAÇÃO DO AMBIENTE

Não:

- faça logout de navegadores;
- apague cookies;
- limpe sessões;
- remova credenciais;
- redefina VS Code;
- redefina Codex;
- apague configurações existentes;
- reinstale ferramentas que já estejam funcionando.

O Maestro deve ser desenvolvido preservando o ambiente do usuário.

---

# 12. NÃO SUBSTITUIR COMPONENTES EXISTENTES SEM NECESSIDADE

Se já existirem componentes como:

```text
AgentManager
ProviderAdapter
StateManager
CheckpointManager
TaskExecutor
FailoverManager
UsageMonitor
```

ou equivalentes:

**integre neles.**

Não crie duplicatas com nomes diferentes apenas para implementar Antigravity.

Primeiro entenda a arquitetura atual.

---

# 13. ARQUITETURA DESEJADA

Quando chegar o momento da integração, o Antigravity deve se comportar como mais um provider/agente disponível ao Maestro.

Conceitualmente:

```text
Gamb Maestro
   |
   +-- Agent Manager
   |
   +-- Provider / Adapter Layer
          |
          +-- Codex
          +-- Gemini
          +-- Claude
          +-- Antigravity
          +-- futuros providers
```

A lógica central não deve depender diretamente de Antigravity.

Crie isolamento por adapter/provider se essa arquitetura já existir ou for compatível com o código atual.

---

# 14. CONTINUIDADE E CHECKPOINT

Uma das funções essenciais do Maestro será permitir que uma tarefa interrompida por:

- limite de uso;
- encerramento do modelo;
- erro;
- troca de provider;
- queda do processo;
- troca manual de agente;

possa ser retomada.

Precisamos evoluir para algo conceitualmente equivalente a:

```text
Task
 ├── id
 ├── project
 ├── objective
 ├── provider
 ├── agent
 ├── status
 ├── startedAt
 ├── updatedAt
 ├── completedSteps
 ├── pendingSteps
 ├── filesModified
 ├── tests
 ├── blockers
 ├── checkpoint
 └── resumeInstruction
```

Mas NÃO implemente uma nova estrutura paralela se já houver modelo equivalente.

Reutilize o existente.

---

# 15. CHECKPOINT PERSISTENTE

O estado anterior indicava que checkpoints persistentes ainda não estavam implementados fora dos testes.

Confirme isso.

Se for verdade, apenas documente esse gap durante P1.

Não avance silenciosamente para uma implementação grande de checkpoint antes de terminar a investigação Antigravity.

---

# 16. INSTALAÇÃO PENDENTE / INSTALL-01

Existe referência a uma instalação controlada chamada:

```text
INSTALL-01
```

Procure sua definição e estado atual.

Classifique:

```text
INSTALL-01:
[ ] não iniciada
[ ] parcial
[ ] concluída
[ ] bloqueada
```

Se estiver parcial:

- identifique precisamente o que falta;
- não repita passos já realizados;
- preserve configurações existentes.

Se o que falta estiver diretamente relacionado à comprovação do painel Maestro local e puder ser validado sem risco, execute a validação.

Caso dependa de autenticação humana, interface gráfica ou decisão do usuário:

pare nesse ponto e informe claramente.

---

# 17. PAINEL MAESTRO

Descubra como o painel Maestro deve ser aberto atualmente.

Confirme:

- extensão instalada ou modo de desenvolvimento;
- comando da Command Palette;
- Activity Bar;
- WebView;
- view container;
- comando npm;
- launch configuration;

conforme a implementação existente.

Não invente instruções.

Derive o procedimento do código atual.

Ao final, forneça o procedimento exato para abrir/testar o painel.

---

# 18. TESTES

Antes de modificar:

execute os testes já existentes relevantes.

Depois das alterações:

execute novamente.

Registre:

```text
ANTES
- teste X: resultado
- teste Y: resultado

DEPOIS
- teste X: resultado
- teste Y: resultado
```

Não altere testes apenas para ocultar falhas reais.

Se um teste estiver incorreto em relação à implementação atual, explique antes de ajustá-lo.

---

# 19. REGRAS PARA MODIFICAÇÃO DE CÓDIGO

Para qualquer alteração:

1. faça a menor mudança necessária;
2. preserve compatibilidade;
3. não faça refatoração cosmética desnecessária;
4. não renomeie arquivos sem necessidade;
5. não troque stack;
6. não atualize dependências sem justificativa;
7. não adicione bibliotecas se puder utilizar recursos existentes;
8. mantenha os padrões do projeto.

---

# 20. REGISTRO DE CONTINUIDADE

Ao terminar P1, atualize o arquivo:

```text
D:\ProjetosGit\gamb_maestro\docs\CONTINUIDADE-REV.06.md
```

ou crie uma revisão seguinte somente se o padrão do projeto determinar versionamento por revisão.

Não destrua o histórico anterior.

Registre obrigatoriamente:

```markdown
## Checkpoint

Data:
Etapa:
Status:

### Verificado
...

### Implementado
...

### Não implementado
...

### Testes
...

### Antigravity
Interface encontrada:
Forma de acesso:
Autenticação:
Teste executado:
Resultado:

### Bloqueios
...

### Arquivos alterados
...

### Próxima ação exata
...

### Prompt de retomada
...
```

---

# 21. PROMPT DE RETOMADA

O checkpoint deve terminar com uma instrução suficientemente completa para outro agente continuar sozinho.

Exemplo conceitual:

```text
Retome o Gamb Maestro a partir do checkpoint X.
P1 foi concluído.
A interface Antigravity confirmada é Y.
O teste Z passou.
Execute agora somente P2 conforme CONTINUIDADE-REV.06.md.
Não repita P0/P1.
```

Adapte ao estado real encontrado.

---

# 22. CONDIÇÕES DE PARADA

Você DEVE parar quando ocorrer qualquer um destes casos:

### A. autenticação manual necessária

Informe:

```text
AÇÃO DO USUÁRIO NECESSÁRIA
```

e descreva exatamente:

- onde clicar;
- qual tela abrir;
- qual conta utilizar, se isso estiver claramente definido;
- o que esperar após autenticar.

Não solicite senhas.

---

### B. custo adicional necessário

Pare antes da chamada.

---

### C. alteração destrutiva

Pare antes da alteração.

---

### D. decisão arquitetural relevante sem evidência suficiente

Registre opções e recomende a mais compatível com a arquitetura existente.

---

### E. P1 concluído

Pare após:

- investigação;
- teste;
- documentação;
- checkpoint.

**Não avance automaticamente para P2.**

---

# 23. O QUE NÃO FAZER

Não:

```text
- recriar o Maestro do zero
- substituir o plano REV.06
- recriar a skill já existente
- reinstalar dependências já validadas
- executar P2-P4 automaticamente
- configurar scheduler
- criar tarefas recorrentes
- iniciar daemon
- publicar extensão
- fazer deploy
- usar API paga sem autorização
- inserir chaves hardcoded
- apagar checkpoints
- apagar backups
- alterar configurações globais
- afirmar integração sem prova
```

---

# 24. RESULTADO ESPERADO DESTA EXECUÇÃO

Ao terminar, quero receber um relatório objetivo contendo:

## 1. Estado encontrado

```text
P0:
P1:
P2:
P3:
P4:
INSTALL-01:
Painel Maestro:
```

## 2. Antigravity

```text
Disponível: sim/não/parcial
Interface:
Método de acesso:
Autenticação:
Teste realizado:
Resultado:
Limitações:
```

## 3. Alterações realizadas

Liste cada arquivo.

## 4. Testes

Informe comandos e resultados.

## 5. Pendências reais

Somente pendências comprovadas.

## 6. Próximo passo

Uma única próxima etapa recomendada.

## 7. Prompt de continuidade

Forneça o prompt exato para continuar do checkpoint criado.

---

# 25. INÍCIO DA EXECUÇÃO

Comece agora pela recuperação do estado.

A primeira ação deve ser consultar:

```text
D:\ProjetosGit\gamb_maestro\docs\CONTINUIDADE-REV.06.md
```

Em seguida, confronte o documento com o código e testes existentes.

**Não modifique nada antes de compreender o checkpoint atual.**

Depois:

1. determine o estado de P0-P4;
2. determine o estado de INSTALL-01;
3. valide o painel Maestro;
4. se P1 permanecer pendente, execute exclusivamente P1;
5. investigue e comprove a interface Antigravity;
6. realize apenas um teste mínimo e seguro quando possível;
7. atualize o checkpoint;
8. pare.

Não espere novas instruções entre essas etapas quando puder avançar com segurança.

Se encontrar um bloqueio que realmente exija decisão humana, pare exatamente nele e apresente a ação necessária.