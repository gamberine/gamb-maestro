# Lista e auditoria das skills do Gamb Maestro

Data de corte: 1 de novembro de 2026.
Projeto oficial: `D:/ProjetosGit/gamb-maestro-gitlab`.

Escopo: leitura das instruções das skills, referências pertinentes, cadastro e instalador. Esta revisão não comprova aplicação das proteções pelo programa. Nenhuma skill foi alterada nesta etapa.

## As 22 pastas

1. **gamb-maestro**: orquestrador principal. Interpreta o pedido, seleciona especialistas e exige proteção e validação.
2. **gamb-maestro-entry**: entrada automática. Aplica as regras iniciais e encaminha para Pilot e Continue quando necessário.
3. **gamb-maestro-pilot**: administra a unidade de trabalho. Escolhe a disciplina, delimita o escopo e conduz até a verificação.
4. **.gamb-maestro-continue**: orienta a retomada e o desenvolvimento do próprio Maestro, com checkpoint, revisão e testes.
5. **gamb-task-composer**: transforma o pedido em uma definição de tarefa com objetivo, escopo, impacto e critérios de aceite.
6. **gamb-prompt-task**: transforma essa definição aprovada em instruções para um executor.
7. **gamb-workspace-guard**: protege arquivos e alterações concorrentes usando releitura, Git, hashes e bloqueios.
8. **gamb-critical-change**: exige análise e autorização para mudanças críticas, como autenticação, banco e configurações centrais.
9. **gamb-context-guard**: reduz releituras e contexto, preservando decisões, restrições e evidências.
10. **gamb-continuity-guard**: preserva o trabalho quando a cota diminui, preparando checkpoint e retomada.
11. **gamb-handoff**: organiza a transferência da tarefa entre sessões, agentes ou provedores.
12. **gamb-reuse**: procura componentes e soluções existentes antes de criar algo novo.
13. **gamb-capability-admin**: administra inclusão, instalação, atualização, ativação e reversão de capacidades.
14. **gamb-security**: revisa segurança, vulnerabilidades, permissões e exposição de dados sensíveis.
15. **gamb-accessibility**: verifica acessibilidade, incluindo teclado, foco, contraste, formulários e responsividade.
16. **gamb-design**: orienta Figma, interface, experiência, identidade visual e sistema de design.
17. **gamb-css-to-variable**: identifica valores repetidos e propõe variáveis CSS, preservando aparência e comportamento.
18. **gamb-css-to-framework**: substitui CSS próprio por recursos do framework existente quando isso simplifica a manutenção.
19. **gamb-php-wordpress**: orienta desenvolvimento PHP e WordPress, incluindo templates, ACF, hooks e segurança.
20. **gamb-admin-ops**: orienta ou executa cadastros em painéis administrativos e verifica se foram persistidos.
21. **gamb-automation**: estrutura automações com entrada, processamento, saída, falhas, tentativas limitadas e retomada.
22. **.gamb_maestro_research_006**: pasta de pesquisa, sem skill diretamente na raiz. Contém outra versão da Pilot e documentação de estudo.

São 22 pastas: 21 possuem SKILL.md diretamente na raiz; a pasta de pesquisa contém a outra Pilot em `.agents/skills/gamb-maestro-pilot`.

## Organização definida pelo usuário

- O ponto no início do nome serve para organização e localização no início da listagem. Não indica conteúdo descartável, antigo ou duplicado.
- A pasta `.gamb-maestro-continue` é a principal escolhida pelo usuário.
- Ao pedir posicionamento no início, o usuário permite essa estratégia, desde que sejam verificadas as referências e o funcionamento.
- A pasta `gamb-maestro` deve manter o nome atual por enquanto: o instalador resolve o caminho pelo nome cadastrado no registro.

## Repetições e sobreposições

- **Pilot em duas versões:** a pasta principal declara REV.08. A cópia de pesquisa se apresenta como roteador manual. O SKILL.md e as seis referências comuns diferem. A principal possui também `references/rhid-safety.md` e `references/task-administration.md`. Não são cópias idênticas; conciliar antes de remover qualquer versão.
- **Maestro, Entry e Pilot:** compartilham orientação e roteamento. Os papéis são distinguíveis, mas precisam de hierarquia explícita para evitar repetir planejamento.
- **Context Guard, Continuity Guard e Handoff:** compartilham dados de checkpoint. Podem usar um registro comum, mantendo funções separadas.
- **Composer e Prompt Task:** são etapas complementares, de definição da tarefa e preparação de instruções para execução.
- **Design, Reuse e as duas skills de CSS:** têm áreas próximas, sem duplicação integral.
- **Continue sem ponto:** antes da remoção pelo usuário, as duas pastas completas foram comparadas: os mesmos dois arquivos, com conteúdo idêntico, sem referência exclusiva encontrada à cópia sem ponto. A listagem atual contém somente a principal com ponto.

## Conflitos e lacunas

1. **Backup:** `.gamb-maestro-continue/SKILL.md` exige cópia recuperável antes de editar. Isso conflita com a orientação posterior do usuário de não criar backups extras por tarefa. Deve ser conciliado preservando recuperação pelo Git quando aplicável.
2. **Medição indisponível:** `gamb-context-guard/SKILL.md` manda não iniciar sem medição; sua referência `references/budget-policy.md` manda informar indisponibilidade sem declarar garantia. Falta unificar quando bloquear. Não inventar percentuais.
3. **Percentuais:** `gamb-maestro/SKILL.md` usa a palavra consumo ao aplicar os limites de 5% e 2%; as regras de continuidade tratam esses limites como reserva restante. Tornar a redação inequívoca e separar cota de provedor de contexto da sessão.
4. **Cadastro:** `registry.json` tem 18 skills; Entry, Pilot e Continue não constam nele. `scripts/install-gamb-maestro.ps1` percorre esse registro e resolve a origem pelo nome da skill. Esse fluxo não inclui as três skills adicionais.
5. **Referências ausentes:** a Continue exige `docs/STATUS.md` e `docs/CONTINUIDADE-REV.06.md`, ausentes nesses caminhos no projeto atual. `MAESTRO-CONSOLIDADO.md`, citado condicionalmente pela principal, também não está na raiz atual.
6. **Buffer do editor:** `gamb-workspace-guard/SKILL.md` descreve verificações de disco e estados DIRTY, mas não exige explicitamente consulta ao buffer não salvo do editor. Isso comprova uma lacuna textual; não comprova ausência da proteção no programa.

## Prioridades para a consolidação autorizada

1. Confrontar as três conversas com o projeto oficial para verificar se a proteção do buffer, segurança de CSS e risco FTP/autosave já foram implementados.
2. Conciliar a regra legada de backup com a orientação atual do usuário.
3. Definir hierarquia entre Maestro, Entry e Pilot e resolver a coexistência das duas versões da Pilot.
4. Alinhar medição, cadastro e referências sem enfraquecer proteções aprovadas.

A cápsula de 10 de outubro de 2026 registra pendências históricas. Não tratá-las como defeitos atuais sem verificar o código e as decisões posteriores. A consolidação das três conversas ainda não foi concluída nesta revisão.

## Evidências e limites

- Listagem atual das pastas, inclusive nomes com ponto.
- Leitura dos 21 SKILL.md diretos e da Pilot aninhada.
- Leitura das referências de administração, desenvolvimento e orçamento pertinentes à comparação.
- Leitura de `registry.json` e inspeção do uso dos nomes pelo instalador.
- Comparação prévia das duas pastas Continue e das duas versões da Pilot.
- Verificação de existência dos documentos citados nos caminhos atuais.
- Não houve teste de runtime, instalação, publicação ou alteração das skills.
