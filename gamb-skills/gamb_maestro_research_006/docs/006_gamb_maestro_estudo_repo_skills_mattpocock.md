# 006 — Estudo do repositório mattpocock/skills aplicado ao Gamb Maestro

**Data:** 2026-08-21  
**Fonte principal:** `mattpocock/skills`  
**Objetivo:** extrair padrões, não copiar mecanicamente skills.

## 1. Conclusão executiva

O maior valor do repositório estudado não está em uma skill isolada. Está na arquitetura de trabalho:

1. skills pequenas e componíveis;
2. separação entre orquestração e disciplina reutilizável;
3. contexto carregado sob demanda;
4. linguagem comum do projeto;
5. tarefas pequenas com critério claro de conclusão;
6. handoff que aponta para artefatos em vez de duplicá-los;
7. planejamento de trabalhos grandes como mapa de decisões;
8. protótipos baratos para reduzir incerteza;
9. feedback loops fortes: tipos, testes, execução e revisão;
10. ciclo explícito de maturidade para skills.

Esse desenho combina diretamente com o Gamb Maestro porque o projeto já busca:
- baixo custo;
- economia de contexto/tokens;
- equipe de agentes;
- failover entre modelos;
- execução por etapas;
- reuso entre projetos.

## 2. Princípios adotados

### 2.1 Maestro como roteador, não enciclopédia

O Maestro não deve carregar toda disciplina de desenvolvimento, design, WordPress, PHP,
automação e negócio ao mesmo tempo.

Ele deve:
1. classificar o trabalho;
2. escolher um modo;
3. carregar somente a referência necessária;
4. entregar uma unidade pequena;
5. registrar o próximo passo.

### 2.2 Progressive disclosure

Conteúdo comum e obrigatório fica curto no `SKILL.md`.

Conhecimento especializado fica em `references/` e só é aberto quando a tarefa cai naquela
ramificação.

Objetivo: reduzir carga de contexto permanente.

### 2.3 Linguagem compartilhada

Criar/usar um glossário curto por projeto quando houver jargão recorrente.

No Maestro, termos recomendados:

- **missão**: resultado maior desejado;
- **ticket**: unidade executável que cabe em uma sessão;
- **mapa**: conjunto de decisões/tickets de uma missão grande;
- **fronteira**: tickets sem bloqueios e prontos para trabalhar;
- **checkpoint**: estado persistido para retomada;
- **seam**: ponto onde um adapter pode variar;
- **adapter**: implementação concreta conectada a um seam;
- **handoff**: resumo mínimo para outro agente/sessão continuar;
- **modo**: disciplina carregada para a tarefa atual.

### 2.4 Uma sessão = uma unidade coerente

Para tarefas de implementação:
- preferir uma fatia vertical demonstrável;
- declarar bloqueios;
- evitar horizontais gigantes;
- manter build/check/test verdes.

Para missões maiores:
- criar mapa;
- resolver decisões;
- não tentar prever toda a estrada antes da hora.

## 3. Padrões de maior valor para o Maestro

### A. Context pointers

O ponteiro deve dizer:
- o que existe;
- em quais condições carregar.

Exemplo ruim:
> Leia `references/design.md`.

Exemplo melhor:
> Para Figma, layout, UX, UI, identidade visual ou tradução visual para código, leia `references/design.md`.

### B. Handoff sem duplicação

O handoff deve:
- apontar para specs, ADRs, issues e commits existentes;
- registrar só estado atual, decisões novas, bloqueios e próximo passo;
- nunca repetir documentação já persistida;
- omitir segredos.

Isso é especialmente importante quando mais de uma janela/agente trabalha em paralelo.

### C. Mapa para grandes ambições

Grandes ideias — como o Maestro completo, gerador de ferramentas, automações, plataforma de
agentes ou produto comercial — devem ser tratadas como **missões**.

Cada missão possui:
- destino;
- decisões tomadas;
- fronteira;
- névoa ainda não especificável;
- fora de escopo da missão atual.

### D. Tracer bullets

Cada ticket deve produzir um caminho vertical verificável.

Exemplo:
não "fazer camada de banco", depois "fazer backend", depois "fazer UI".

Preferir:
"usuário cria uma sessão e consegue vê-la persistida depois de reiniciar".

### E. Prototype before architecture when uncertainty is visual/behavioral

Quando a dúvida principal for:
- "como deveria parecer?" → protótipo UI descartável;
- "esse fluxo/estado faz sentido?" → protótipo lógico pequeno.

Decisão validada entra no produto. O protótipo não vira produção por acidente.

### F. Deep modules

O Maestro deve favorecer módulos com:
- interface pequena;
- comportamento profundo;
- complexidade escondida;
- adapters apenas onde há variação real.

Aplicação imediata:
- `ExecutionGuard`;
- `DesignSystemLoader`;
- adapters de LLM;
- StoragePort;
- coletores.

## 4. Relação com o ecossistema Gamb

O GitHub conectado mostra projetos que reforçam a necessidade de skills reutilizáveis:
- `gamb_rhid`;
- `gamb_variaveis`;
- `gamb-php-serve`;
- `gamb_time_site_load_extension`;
- `gamb_cache_reset_extensao`;
- `gamb-ext-img-down`;
- `projeto_plugin_wcf`;
- `projeto_agente_de_buscas`;
- `-proj_gerador_fluxos_oficial---Docs-BDDs-0826`;
- projetos Laragon.

Esses nomes indicam famílias recorrentes:
- extensões/ferramentas;
- PHP/ambiente local;
- design system;
- automação;
- agentes;
- geração de fluxos;
- aplicações web.

A análise não presume detalhes internos desses repositórios sem lê-los.

## 5. Trilhas permanentes do Maestro

### Desenvolvimento

Objetivo:
- diagnóstico;
- implementação;
- arquitetura;
- testes;
- revisão;
- Git;
- handoff.

### Design / Figma

Objetivo:
- extrair intenção do design;
- traduzir tokens visuais;
- prototipar variações;
- validar responsividade/acessibilidade;
- preservar design system.

### WordPress / PHP

Objetivo:
- trabalhar em tema/plugin;
- preservar hooks, templates e convenções;
- reduzir mudanças amplas;
- validar PHP e fluxo WordPress;
- manter segurança básica.

### Automação / Ferramentas

Objetivo:
- transformar trabalho repetitivo em ferramenta;
- identificar entrada, processamento, saída e falha;
- começar por script/protótipo;
- promover a produto somente após provar utilidade.

### Valor / Receita

Objetivo:
- conectar construção técnica a valor real;
- detectar ativos reutilizáveis;
- identificar automações que economizam horas;
- priorizar ferramentas que podem virar produto/serviço;
- não transformar toda tarefa técnica em "feature comercial" sem evidência.

## 6. Top 10 ideias adotáveis

1. Progressive disclosure para reduzir tokens.
2. Router skill para reduzir carga cognitiva humana.
3. Handoff por referência, sem duplicação.
4. Glossário de domínio para reduzir verbosidade e ambiguidade.
5. Tracer-bullet tickets.
6. Mapa/fog-of-war para projetos grandes.
7. Protótipos descartáveis para decisões incertas.
8. Deep modules e seams reais.
9. Review em eixos separados: aderência à spec + qualidade técnica.
10. Estados de maturidade de skill.

## 7. Maturidade das skills Gamb

Proposta:

- `experimental`: pode mudar sem aviso;
- `active`: uso normal;
- `deprecated`: ainda disponível, não recomendado;
- `archived`: mantida apenas como histórico.

Skills experimentais não devem ser escolhidas automaticamente pelo Maestro.

## 8. O que não copiar

Não copiar cegamente:
- nomes/branding;
- processos dependentes de Claude;
- uso obrigatório de trackers externos;
- suposições sobre contexto de 100K tokens;
- workflows muito específicos do autor.

Adaptar princípios para:
- Codex;
- VS Code;
- Windows;
- GitHub;
- projetos Gamb;
- múltiplos provedores.

## 9. Licença

O repositório analisado usa MIT License.

Isso permite uso e modificação, desde que copyright e licença sejam preservados em cópias
ou porções substanciais.

Este estudo deliberadamente reimplementa os princípios em linguagem e estrutura próprias.
Não contém cópia substancial das skills originais.

## 10. Decisão imediata

Criar uma skill `gamb-maestro-pilot` como **router user-invoked**.

Ela:
- inicia com contexto mínimo;
- escolhe uma única trilha;
- carrega só a referência daquela trilha;
- produz uma única unidade de trabalho;
- encerra com handoff/próximo passo curto.

Essa skill pode ser usada antes da extensão Gamb Maestro estar pronta.
