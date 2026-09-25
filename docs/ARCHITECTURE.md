# Gamb Maestro — Consolidação REV.09.3

**Data:** 2026-09-23  
**Escopo:** arquitetura operacional, skill master, sub-skills `gamb-*`, continuidade, segurança, acessibilidade, reuso, admin, Skill Selector e distribuição global.

## Invariantes

1. RE-READ BEFORE EDIT.
2. NEVER OVERWRITE UNKNOWN CHANGES.
3. NEVER TOUCH CRITICAL DATA WITHOUT APPROVAL.
4. DESIGN SYSTEM FIRST → FRAMEWORK SECOND → SEARCH EXISTING → EXTEND → CREATE ONLY IF NECESSARY.
5. CHECK RESOURCES → CHECK WORKSPACE → CHECKPOINT BEFORE RISK → NEVER LOSE TASK STATE.
6. Preservar 2% de reserva do provider quando a métrica for confiável.
7. Em <=5%, gerar checkpoint + plano restante e decidir CONTINUE ou ROUTE.
8. Em <=2%, parar execução substantiva; permitir apenas checkpoint, relatório, handoff e routing.
9. Nunca inventar quota/consumo: origem deve ser official, measured, estimated ou manual.
10. Banco, regras de negócio, autenticação, configurações e arquivos globais exigem classificação de risco e aprovação quando críticos.

## Arquitetura

```text
GAMB MAESTRO
├── Skill Registry (gamb-*)
├── Capability Plane
│   └── gamb-capability-admin
├── Task Intelligence
│   ├── gamb-task-composer
│   ├── gamb-prompt-task
│   └── gamb-skill-selector
├── Continuity
│   └── gamb-continuity-guard
├── Guards
│   ├── gamb-workspace-guard
│   ├── gamb-critical-change
│   └── gamb-reuse
├── Specialists
│   ├── gamb-php-wordpress
│   ├── gamb-design
│   ├── gamb-css-to-variable
│   ├── gamb-css-to-framework
│   ├── gamb-admin-ops
│   └── gamb-automation
├── Task / Capability / Provider Router
├── Execution
│   ├── Code Operations
│   └── Admin Operations: AUTO | GUIDED | PREPARE
├── Quality Gates
│   ├── Tests
│   ├── gamb-security
│   └── gamb-accessibility
└── Evidence / Validation / gamb-handoff
```

## CSS e Design System

Ordem obrigatória:

```text
DESIGN SYSTEM
  ↓ não atende
FRAMEWORK
  ↓ não atende
COMPONENTE EXISTENTE
  ↓ não atende
VARIANTE / EXTENSÃO
  ↓ impossível
NOVA ABSTRAÇÃO REUTILIZÁVEL
  ↓ excepcionalmente
CSS ESPECÍFICO DA PÁGINA
```

`gamb-css-to-variable` varre HTML + CSS/SCSS/SASS/LESS para duplicação, seletores idênticos/similares, valores repetidos e oportunidades de tokens/variáveis. Deve preservar resultado visual, compatibilidade, responsividade e acessibilidade.

`gamb-css-to-framework` é gancho sob demanda: detecta o framework e versão do projeto antes de sugerir migração de classes/seletores. Se a versão não puder ser comprovada, consulta o projeto e só pergunta ao usuário quando necessário.

## Workspace e concorrência

Antes de qualquer escrita:
`READ → HASH → LOCK → VERIFY → WRITE → DIFF`.

Se o arquivo mudou:
`STOP → RELOAD → RECONCILE`.

Estados:
- OPEN: informativo;
- DIRTY: risco alto;
- LOCKED: escrita bloqueada;
- CHANGED: escrita bloqueada até reconciliação.

A Change Queue impede dois agentes de alterarem o mesmo arquivo simultaneamente. Locks devem ter owner, task, baseHash, heartbeat e timeout.

## Arquivos críticos

Classificação:
- NORMAL: edição permitida;
- SHARED: análise de impacto;
- CRITICAL: aprovação;
- FORBIDDEN: não alterar automaticamente.

Banco de dados nunca é atalho para resolver tarefa de código ou cadastro administrativo.

## Security Gate

Modos: SECURITY_FAST, SECURITY_STANDARD, SECURITY_DEEP, SECURITY_WATCH.

Cobertura adaptativa: secrets/configuração, supply chain, auth/sessão, autorização, SQLi, XSS, CSRF, CORS, IDOR/BOLA, command injection, path traversal, uploads, headers, logs, criptografia e produção.

Ações:
- SAFE_FIX;
- REVIEW_REQUIRED;
- MANUAL_CRITICAL.

## Accessibility Gate

Modos: A11Y_FAST, A11Y_STANDARD, A11Y_DEEP, A11Y_WATCH.

Cobertura: WCAG/eMAG conforme perfil, HTML semântico, landmarks, headings, forms, ARIA, teclado, foco, contraste, zoom/reflow, touch targets, estados interativos e viewports mobile/tablet/desktop.

Ações:
- SAFE_FIX;
- REVIEW_REQUIRED;
- DESIGN_REVIEW.

## Admin Operations

`gamb-admin-ops` opera em:
- AUTO: executa, salva e valida;
- GUIDED: instruções exatas, funcionais e didáticas;
- PREPARE: prepara fila estruturada sem executar.

Deve produzir Admin Schema quando possível, respeitar escopo permitido e validar persistência após salvar. Clicar não significa concluir.

## Task Composer e Prompt Task

`gamb-task-composer`: intenção → discovery → estrutura semelhante → impacto → Task Blueprint / Execution Contract.

`gamb-prompt-task`: Task Blueprint → prompt específico, enxuto e compatível com o provider selecionado.

Modos de entrada:
- QUICK;
- GUIDED (padrão);
- SPEC.

## Continuity Guard

Usa a menor quota confiável entre janelas aplicáveis e considera contexto da sessão como eixo separado.

- >5%: execução normal.
- <=5% e >2%: checkpoint obrigatório + plano restante; decidir CONTINUE ou ROUTE.
- <=2%: RESERVE MODE; somente checkpoint, relatório, handoff e routing.

O Continuity Report inclui objetivo, concluído, em andamento, pendente, arquivos, validações, decisões, locks, provider, fonte da medição, próxima ação e prompt de continuidade.

## Providers e conectores

Prioridade arquitetural:
- P0: Filesystem/Workspace, Git, VS Code, Ollama/local, Codex, Continuity/Checkpoint;
- P1: Google/Antigravity, Browser/Admin, Figma/MCP, Continue, axe/Lighthouse, npm/composer scanners;
- P2: providers adicionais e telemetria avançada.

Separar:
- PROGRAMMATIC PROVIDER;
- IDE ASSISTANT.

O Router decide por: sensibilidade dos dados, capability, quota, complexidade, custo, contexto, velocidade e saúde.

## Registry

Toda skill usa prefixo `gamb-` e registra:
- version;
- status: experimental | active | deprecated | archived;
- capabilities;
- invocation;
- risk;
- dependencies;
- compatible_stacks;
- source/origin.

## Distribuição

O canal estável vive em `distribution/channel-stable.json`. O link de instalação deve permanecer estável e apontar para `INSTALL.md` / `scripts/install-gamb-maestro.ps1` na branch `main`.

Atualizações futuras devem:
1. incrementar versão;
2. atualizar registry e changelog;
3. atualizar channel-stable.json;
4. clientes instalados com updater habilitado detectam versão diferente;
5. informar atualização disponível; não atualizar silenciosamente sem política explícita.


## Extensibilidade e Capability Administration — REV.09.3.1

Requisito: o Gamb Maestro deve aceitar novas funcionalidades de forma simples, segura, rápida e preferencialmente automatizada, sem concentrar lógica específica no Master.

`gamb-capability-admin` administra o ciclo de vida de skills, providers, connectors, quality gates, workflows e tools.

Fontes/formatos previstos pelo contrato:
- workspace local;
- Git/repositório + ref;
- package/ZIP aprovado;
- manifest JSON/YAML;
- criação guiada pelo Task Composer.

Lifecycle:
`DISCOVER → VALIDATE → COMPATIBILITY → SECURITY → STAGE → INSTALL → REGISTER → ENABLE → VERIFY → OBSERVE`.

Regra: **EXTEND BY CONTRACT, NOT BY HARDCODE.**

A REV.09.3.1 define skill, registry e contrato. Marketplace/painel totalmente automatizado permanece evolução de runtime.


## Skill Selector — REV.09.3.3

Modelo oficial:
- `requires`: obrigatório e automático;
- `contextual`: único grupo opcional/contextual.

`requires` não aparece como checkbox. A UI mostra apenas uma área informativa "Ativas obrigatoriamente", com tooltip "Obrigatório" e motivo específico.

`contextual` unifica recomendações e sugestões. Pode chegar pré-selecionado, mas o usuário mantém controle de marcação.

Ações: Confirmar, Sem mais skills de contexto, Personalizar.

Regra: **REQUIRED IS AUTOMATIC; CONTEXTUAL IS USER-CONTROLLABLE.**

## Instalação global — REV.09.3.3

Comando alvo:

```powershell
irm https://gamberine.github.io/gamb-maestro/install.ps1 | iex
```

O GitHub Actions monta um ZIP contendo somente `gamb-skills` e os adaptadores globais aprovados, calcula SHA-256 e publica no GitHub Pages.

A instalação usa `~/.gamb-maestro`, mantém versões/backups, configura o bootstrap global nos clientes suportados e não altera workspaces.

A documentação visual usa o Gamb Design System v1.0.2 como base. Tailwind e PrimeNG não são dependências do Maestro; somente bridges/tokens já publicados são reutilizados quando aplicável.
