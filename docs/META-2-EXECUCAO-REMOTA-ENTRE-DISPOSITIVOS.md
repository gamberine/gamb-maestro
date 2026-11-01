# Meta 2: execução remota entre dispositivos

**Data do registro:** 2026-10-28
**Estado:** proposta de arquitetura, sem implementação
**Prioridade:** futura, após decisão explícita de iniciar a Meta 2
**Complexidade:** alta

## Cenário-alvo

1. O dispositivo 1 mantém uma instalação específica do Maestro e o projeto ABC disponível em um workspace local do VS Code ou Antigravity.
2. O usuário autentica-se em um navegador ou celular no dispositivo 2.
3. O usuário seleciona aquela instalação e aquele projeto, envia uma tarefa e acompanha seu estado.
4. A tarefa é recebida e executada no workspace do dispositivo 1 dentro do contrato de autorização.
5. O resultado, as evidências e os bloqueios retornam ao dispositivo 2 sem sincronizar credenciais ou expor uma porta local à internet.

## Decisão de viabilidade

O cenário não é possível com a arquitetura 1.0.1 sem componentes novos.

A base atual oferece:

- execução de ciclos no workspace local pelo núcleo;
- checkpoints, cápsulas e leases persistidos em arquivos locais;
- lease de workspace mantido em memória durante o processo;
- autorização por caminho, provedor, gasto e ação crítica;
- `projectId` configurado no workspace;
- sincronização pelo VS Code Settings Sync de metadados sanitizados da tarefa;
- credenciais mantidas no `SecretStorage` do perfil local;
- abertura de workspace remoto por SSH e operações SFTP protegidas.

A base atual não oferece:

- serviço local residente para receber tarefas por um canal autenticado;
- relay ou plano de controle acessível pelo navegador ou celular;
- cadastro criptográfico de usuário, dispositivo e instalação;
- vínculo autenticado entre instalação, workspace e projeto;
- fila remota com entrega, confirmação, repetição, expiração e cancelamento;
- armazenamento remoto de eventos, resultados e auditoria;
- canal de retorno em tempo real ou por consulta;
- revogação remota de uma instalação;
- isolamento entre usuários ou organizações no plano de controle;
- contrato comprovado para controlar a interface do Antigravity.

O `projectId` atual é um identificador lógico de configuração, não uma credencial. O `deviceId` presente no lease do condutor é um valor fornecido pelo chamador e persistido localmente, não uma identidade de dispositivo cadastrada. O Settings Sync não é um barramento de comandos: ele sincroniza somente metadados sanitizados e deixa caminhos, erros detalhados, credenciais, prompts e respostas no dispositivo local.

## Separação de capacidades

### 1. Execução de tarefas no workspace

É o objetivo do MVP. Um agente local recebe uma tarefa autorizada, chama uma interface oficial e comprovada do executor disponível, aplica os controles do Maestro e devolve evidências.

### 2. Manipulação da interface do IDE

Não faz parte do MVP. Clicar, digitar, trocar abas ou controlar a tela do VS Code ou Antigravity exigiria automação de interface ou área de trabalho remota, com riscos e contratos diferentes. A Meta 2 não presume a existência de uma API de interface do Antigravity.

### 3. Sincronização de arquivos

GitLab, Git, Drive ou SFTP podem transportar arquivos quando explicitamente autorizados, mas não substituem identidade, fila, autorização de execução e retorno de resultados. GitLab permanece a fonte oficial de código e releases. Drive continua opcional como biblioteca futura, não como plano de controle.

### 4. Controle remoto do dispositivo

Tela, teclado e mouse pertencem a uma solução separada de acesso remoto do sistema operacional. Não fazem parte do Maestro nem desta Meta 2.

## Arquitetura necessária

### Agente local no dispositivo 1

- processo ou serviço iniciado somente após habilitação explícita;
- conexão somente de saída para o relay, sem publicar `localhost` na internet;
- identidade própria por instalação, com chave privada protegida no cofre do sistema ou `SecretStorage`;
- cadastro, renovação e revogação do dispositivo;
- allowlist de projetos e workspaces disponíveis para execução remota;
- adaptador de execução para interfaces oficiais e comprovadas, sem automação silenciosa da interface do IDE;
- aplicação do contrato de autorização, leases, fencing token, checkpoints e limites de concorrência;
- sanitização de eventos e resultados antes do envio.

### Plano de controle

- autenticação do usuário e isolamento por conta ou organização;
- cadastro das instalações e dos projetos autorizados;
- API para criar, consultar, cancelar e aprovar tarefas;
- fila durável com identificador idempotente, prioridade, validade, tentativa e backoff;
- lease remoto com epoch e fencing token para impedir execução concorrente ou repetida;
- armazenamento de estado, eventos, resultados, auditoria e proveniência;
- assinatura ou autenticação forte de comandos, TLS e criptografia em repouso;
- limites de taxa, cotas e observabilidade;
- interface web responsiva para navegador e celular.

### Vínculo instalação, workspace e projeto

O vínculo deve combinar:

- identidade criptográfica da instalação;
- identificador estável do projeto;
- impressão do workspace ou repositório;
- autorização explícita do usuário;
- estado de confiança, última atividade e possibilidade de revogação.

O nome da pasta e o `projectId` isoladamente não bastam para autorizar execução.

## Fluxo mínimo

1. O usuário habilita a Meta 2 no dispositivo 1 e conclui o cadastro da instalação.
2. O agente cria sua chave local e recebe um identificador revogável, sem copiar credenciais do IDE.
3. O usuário autoriza o projeto ABC e os caminhos permitidos.
4. O dispositivo 2 autentica o mesmo usuário e lista somente instalações e projetos autorizados.
5. O usuário envia uma tarefa com objetivo, escopo, provedor permitido e validade.
6. O plano de controle grava a tarefa e entrega um lease ao agente local.
7. O agente valida identidade, projeto, contrato, validade e fencing token antes de executar.
8. O agente registra checkpoints e publica eventos sanitizados.
9. Ações críticas ou fora do contrato ficam pausadas aguardando aprovação explícita.
10. O resultado final inclui estado, evidências, alterações, validações e proveniência.

## Critérios de aceite do MVP

- Uma instalação pode ser cadastrada e revogada sem copiar credenciais do VS Code, Antigravity ou provedores.
- O agente funciona com conexão somente de saída e nenhuma porta local é publicada na internet.
- Um navegador ou celular autenticado enxerga somente instalações e projetos autorizados para aquela conta.
- Uma tarefa segura e de leitura pode ser enviada ao projeto ABC e executada no workspace correto.
- Uma tarefa enviada enquanto o dispositivo 1 está offline permanece pendente e é retomada dentro de sua validade.
- A repetição do mesmo comando não produz duas execuções nem duas aplicações de alterações.
- Lease, epoch e fencing token impedem dois agentes de executar a mesma autoridade simultaneamente.
- Cancelamento, expiração, pausa, retomada e revogação do dispositivo possuem comportamento testado.
- Caminho, provedor, gasto ou ação crítica fora do contrato exige nova aprovação.
- Segredos, prompts completos, respostas completas e caminhos locais não são enviados por padrão.
- O resultado mostra dispositivo, instalação, projeto, executor, horários, checkpoints, alterações e validações.
- Testes cobrem repetição de comando, replay, isolamento entre contas, perda de conexão, takeover e revogação.
- Nenhuma parte do MVP depende de controlar visualmente a interface do Antigravity.

## Dependências e decisões pendentes

- definir onde o plano de controle será hospedado e quem o opera;
- escolher autenticação de usuário, banco durável, fila e canal de eventos;
- definir política de retenção, privacidade, backup e exclusão;
- validar uma interface oficial de execução para cada executor aceito;
- escolher entre processo residente, serviço do sistema ou extensão acompanhada por helper local;
- definir custos de infraestrutura antes de qualquer contratação ou chamada paga;
- realizar análise de ameaças e revisão de segurança antes do primeiro piloto externo;
- definir telemetria mínima e procedimento de resposta a incidente;
- decidir se o primeiro piloto aceita somente tarefas de leitura ou também alterações em staging.

## Fora do escopo

- expor `localhost` por túnel público;
- copiar tokens, cookies ou credenciais entre dispositivos;
- usar Settings Sync como fila de comandos;
- assumir uma API inexistente ou não comprovada do Antigravity;
- controlar tela, mouse, teclado ou interface visual do IDE;
- publicar, fazer deploy ou alterar produção sem autorização específica;
- escolher ou contratar infraestrutura paga nesta etapa;
- substituir GitLab como fonte oficial do projeto.

## Gate para iniciar implementação

A implementação só começa após aprovação explícita da arquitetura, do modelo de identidade, do provedor de infraestrutura e do recorte do piloto. Até esse gate, esta Meta 2 permanece somente como registro de produto e segurança.
