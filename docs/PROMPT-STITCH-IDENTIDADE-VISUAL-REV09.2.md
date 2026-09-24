# Prompt para Stitch: identidade visual do Gamb Maestro

Crie a identidade visual e o sistema de interface do **Gamb Maestro**, uma plataforma de orquestração de agentes e modelos de IA para desenvolvimento de software.

## O que é o produto

O Gamb Maestro funciona como um maestro de execução. O usuário descreve uma tarefa em linguagem natural e o sistema:

1. entende a intenção;
2. descobre stack, arquivos e padrões do projeto;
3. transforma o pedido em um plano executável;
4. resolve quais skills são obrigatórias e quais são contextuais;
5. protege workspace, arquivos críticos e trabalho já existente;
6. escolhe provider/modelo conforme capacidade, custo, contexto, sensibilidade e quota;
7. executa a tarefa;
8. roda testes, segurança e acessibilidade;
9. gera evidência, checkpoint e handoff para continuidade.

O produto deve transmitir **controle, precisão, inteligência, continuidade, segurança e velocidade**, sem parecer uma ferramenta corporativa genérica.

## Público e ambiente

Uso principal por desenvolvedores, designers, web designers, arquitetos e pessoas que coordenam múltiplos agentes em VS Code e ferramentas de IA.

A interface principal tende a existir como:
- extensão/painel do VS Code;
- dashboard local;
- seletor de skills;
- catálogo de capabilities;
- painel de providers/quota;
- páginas de status e evidência;
- landing/documentação web;
- fluxos administrativos de instalação, update e rollback.

## Conceito visual

Quero uma linguagem visual tecnológica, precisa e modular, com sensação de "control room", mas limpa e utilizável por muitas horas.

Evitar:
- excesso de neon;
- aparência gamer;
- glassmorphism em excesso;
- dashboards genéricos cheios de cards iguais;
- estética "AI purple";
- ilustrações infantis;
- complexidade visual sem função.

Buscar:
- hierarquia muito clara;
- ritmo visual técnico;
- tipografia com personalidade;
- densidade controlada;
- estados de sistema fáceis de reconhecer;
- componentes compactos;
- ótima leitura em dark mode e light mode;
- excelente contraste e foco visível;
- sensação de produto profissional feito para operação real.

## Design System obrigatório

Usar como base o **Gamb Design System v1.0.2**.

CDN de referência:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/gamberine/gamb_variaveis@v1.0.2/dist/gamb-design-system.min.css">
```

As variáveis abaixo são parte fixa da identidade e devem ser respeitadas como tokens de origem:

```css
--gamb-font-primary: 'Oxanium', ui-sans-serif, system-ui, sans-serif;
--gamb-font-secondary: 'Saira Semi Condensed', ui-sans-serif, system-ui, sans-serif;
--gamb-font-number: 'Share Tech Mono', ui-monospace, monospace;

--gamb-primary: #ed3224;
--gamb-secondary: #1b5866;
--gamb-accent: #ff4089;

--gamb-success: #16a34a;
--gamb-warning: #f59e0b;
--gamb-danger: #dc2626;
--gamb-info: #5ca8ff;
--gamb-help: #8da4dd;

--gamb-background: #f2f4f7;
--gamb-background-muted: #dfe2e7;
--gamb-surface: #ffffff;
--gamb-contrast: #191b1c;
--gamb-muted: #b2bed1;
--gamb-neutral: #575f6d;
--gamb-grey: #c7cfdb;

--gamb-text: #191b1c;
--gamb-text-muted: #575f6d;
--gamb-text-light: #b2bed1;
--gamb-on-dark: #ffffff;
```

O Design System já exporta variantes de hover/active, escalas, utilities, botões e tokens de integração.

### Uso simplificado das pontes Tailwind e PrimeNG

Não quero adicionar Tailwind ou PrimeNG como dependências apenas para construir o Maestro.

Quero:
- aproveitar tokens `--gamb-*`;
- aproveitar botões e utilities que já existam no Gamb Design System;
- quando houver PrimeNG em uma tela, mapear os tokens PrimeNG para os tokens Gamb;
- quando houver Tailwind em um projeto consumidor, mapear os tokens de tema para `--gamb-*`;
- não duplicar paleta;
- não criar outro Design System paralelo.

Princípio:

**Gamb Design System first. Framework bridge only when the framework already exists.**

## Componentes principais a desenhar

### 1. Dashboard Maestro

Precisa mostrar rapidamente:
- tarefa ativa;
- estado;
- progresso;
- provider atual;
- quota/consumo quando confiável;
- origem da medição: official, measured, estimated ou manual;
- skills ativas;
- bloqueios;
- quality gates;
- próximo passo;
- checkpoint/handoff.

### 2. Skill Selector

Esse componente é muito importante.

Existem apenas dois grupos:

#### Ativas obrigatoriamente

São relações `requires`.

Comportamento:
- entram automaticamente;
- não aparecem como checkbox;
- não podem ser desmarcadas;
- aparecem em uma área informativa compacta;
- cada item possui ícone/tooltip no hover;
- tooltip mostra:
  - "Obrigatório";
  - motivo específico;
  - condição/regra que tornou a skill obrigatória.

Visualmente deve parecer proteção do sistema, não uma opção desabilitada.

#### Skills de contexto

Unifica as antigas categorias "recomendadas" e "sugeridas".

Comportamento:
- lista única;
- algumas chegam pré-selecionadas;
- usuário pode marcar/desmarcar;
- cada item mostra motivo;
- permitir busca quando houver muitas skills.

Ações visíveis:
- **Confirmar**
- **Sem mais skills de contexto**
- **Personalizar**

### 3. Capability Catalog

Cards/rows para:
- skill;
- provider;
- connector;
- quality gate;
- workflow;
- tool.

Cada capability precisa mostrar:
- nome;
- versão;
- status: experimental, active, deprecated ou archived;
- origem;
- risco;
- compatibilidade;
- dependências;
- update disponível;
- ação install/update/enable/disable/rollback.

### 4. Provider Router

Criar uma representação clara de:
- provider atual;
- providers disponíveis;
- disponibilidade;
- custo;
- quota;
- sensibilidade permitida;
- velocidade;
- health;
- fallback.

Não transformar isso em tabela pesada.

### 5. Continuity Guard

Representar os estados:

- acima de 5%: normal;
- entre 5% e 2%: checkpoint + decisão CONTINUE/ROUTE;
- 2% ou menos: RESERVE MODE.

Quero uma visualização que explique que o provider pode parar, mas a missão continua em outro provider/janela.

### 6. Workspace / Critical Change Guard

Estados importantes:
- OPEN;
- DIRTY;
- LOCKED;
- CHANGED;
- NORMAL;
- SHARED;
- CRITICAL;
- FORBIDDEN.

Precisam ser reconhecíveis sem depender apenas de cor.

### 7. Quality Gates

Criar um padrão visual comum para:
- Tests;
- Security;
- Accessibility;
- futuramente Performance, SEO e Code Quality.

Estados:
- pending;
- running;
- pass;
- warning;
- fail;
- not tested;
- not applicable.

### 8. Admin Operations

Representar três modos:
- AUTO;
- GUIDED;
- PREPARE.

A interface precisa explicar claramente o nível de autonomia e sempre mostrar validação pós-save.

### 9. Instalação / Update

A instalação global é feita com uma linha:

```powershell
irm https://gamberine.github.io/gamb-maestro/install.ps1 | iex
```

Criar uma experiência visual simples para:
- copiar comando;
- baixar pacote;
- ver versão atual;
- ver update;
- ver SHA-256;
- rollback.

## Arquitetura conceitual

Considere esta hierarquia:

```text
GAMB MAESTRO
├── Global Bootstrap
├── Task Intelligence
│   ├── Task Composer
│   └── Prompt Task
├── Skill Selector
│   ├── requires automático
│   └── contextual
├── Capability Plane
│   ├── Capability Registry
│   └── Capability Admin
├── Guards
│   ├── Workspace
│   ├── Critical Change
│   ├── Reuse
│   └── Continuity
├── Routers
│   ├── Capability
│   └── Provider
├── Execution
│   ├── Code Operations
│   └── Admin Operations
├── Quality Gates
└── Evidence / Validation / Handoff
```

A identidade visual deve ajudar o usuário a entender essa arquitetura sem precisar ler documentação extensa.

## Layout e responsividade

Criar padrões para:
- VS Code side panel estreito;
- painel central médio;
- dashboard desktop largo;
- documentação web;
- mobile para consulta/status.

Usar grid consistente e componentes que reduzam bem em largura.

Não desenhar apenas desktop 1440.

## Estados e acessibilidade

Precisamos de:
- hover;
- focus-visible;
- active;
- selected;
- disabled;
- loading;
- success;
- warning;
- error;
- locked;
- required;
- experimental;
- deprecated.

Garantir:
- contraste WCAG;
- foco visível;
- ícone + texto para estados críticos;
- não depender apenas de cor;
- touch target adequado;
- zoom/reflow.

## Ícones

Preferir ícones lineares simples e técnicos.

Sugestões conceituais:
- Maestro/orquestração: nós conectados, regência abstrata, routing;
- Workspace Guard: escudo + arquivo;
- Critical Change: shield/lock;
- Continuity: fluxo contínuo / handoff;
- Provider Router: rotas/nós;
- Skill Selector: módulos/check;
- Capability Admin: package/module + gear;
- Security: shield;
- Accessibility: accessibility;
- Evidence: check/document;
- Handoff: arrow/transfer.

Evitar usar claves musicais ou maestro literal como símbolo principal. A metáfora deve ser sofisticada e tecnológica.

## Identidade e logo

Criar propostas de marca para "Gamb Maestro".

Explorar:
- monograma G/M;
- módulos/nós em orquestração;
- sinal de routing;
- continuidade entre pontos;
- símbolo simples que funcione em 16x16, sidebar do VS Code e favicon.

Entregar:
- símbolo;
- wordmark;
- versão horizontal;
- versão compacta;
- monocromática;
- dark/light;
- favicon/app icon.

## Tipografia

Usar:
- Oxanium para títulos/identidade e elementos de comando;
- Saira Semi Condensed para UI compacta, labels e metadados;
- Share Tech Mono para quotas, hashes, IDs, comandos, timestamps e métricas.

Não usar fonte monoespaçada em grandes blocos de texto.

## Direção de cor

A cor primária vermelha `#ed3224` deve ser identidade e ação principal, não estado de erro.

Erro usa `--gamb-danger`.

A cor secundária `#1b5866` deve organizar navegação, superfícies técnicas e estados informativos.

Accent `#ff4089` deve ser pontual, usada para destaque de inteligência/roteamento, sem dominar a interface.

Criar dark mode coerente derivando superfícies, sem trocar arbitrariamente as cores de marca.

## Entregáveis solicitados no Stitch

Crie:
1. página de identidade visual;
2. dashboard principal;
3. Skill Selector completo;
4. Capability Catalog;
5. Provider/Quota panel;
6. Task/Checkpoint detail;
7. Security + Accessibility gate;
8. instalação/update;
9. landing/documentação;
10. versão compacta para sidebar VS Code.

Para cada tela, fornecer:
- desktop;
- estado responsivo;
- dark/light quando fizer sentido;
- componentes reutilizáveis;
- estados de interação.

Também entregue uma página de Design System com:
- tokens;
- tipografia;
- espaçamento;
- grid;
- border radius;
- shadows;
- ícones;
- buttons;
- inputs;
- selects;
- tooltips;
- badges;
- status;
- cards;
- tables/list rows;
- progress;
- tabs;
- accordions;
- modal/drawer;
- empty states;
- loading/skeleton;
- toasts/notificações.

## Regra final

A interface deve parecer o painel de controle de uma equipe de agentes, não uma coleção de widgets de IA.

Quero reconhecer o Gamb Maestro à primeira vista mesmo sem o logo.
