# Inventário — mattpocock/skills

## Categorias observadas

### Engineering
Itens de maior interesse para Gamb:
- ask-matt — roteamento entre workflows;
- code-review — revisão por padrões e aderência à spec;
- codebase-design — módulos profundos, seams e adapters;
- diagnosing-bugs — loop disciplinado de diagnóstico;
- domain-modeling — linguagem compartilhada;
- grill-with-docs — alinhamento + documentação;
- implement — execução baseada em spec/tickets;
- improve-codebase-architecture — levantamento de oportunidades;
- prototype — protótipos descartáveis;
- research — pesquisa baseada em fontes primárias;
- resolving-merge-conflicts — resolução por intenção;
- tdd — red/green/refactor;
- to-spec — transformar conversa em especificação;
- to-tickets — fatias verticais com dependências;
- wayfinder — mapa de grandes trabalhos;
- wizard — condução de passos humanos.

### Productivity
Itens de maior interesse:
- grill-me / grilling — reduzir ambiguidade;
- handoff — transferência compacta de contexto;
- wait-what — reexplicar usando linguagem do projeto;
- writing-for-agents — engenharia de documentos para agentes.

### Misc
- git-guardrails-claude-code;
- setup-pre-commit;
- scaffold-exercises;
- migrate-to-shoehorn.

### In progress
O repositório mantém uma área beta explícita.
Skills em beta ficam fora da distribuição principal até amadurecerem.

## Padrões arquiteturais encontrados

| Padrão | Valor para Gamb | Prioridade |
|---|---|---|
| Skills pequenas/componíveis | evita skill monolítica | crítica |
| Router skill | um comando humano para vários fluxos | crítica |
| Model-invoked vs user-invoked | controla contexto permanente | crítica |
| Progressive disclosure | economia de tokens | crítica |
| Handoff por referências | continuidade entre janelas | crítica |
| Shared language | menos ambiguidade/tokens | alta |
| Tracer bullets | tarefas cabem em sessão | alta |
| Fog of war | grandes projetos sem overplanning | alta |
| Prototype | decisões visuais/lógicas mais rápidas | alta |
| Deep modules | arquitetura AI-navigable | alta |
| Estados beta/deprecated | governança de skills | média |
| Setup por repositório | customização local | média |
