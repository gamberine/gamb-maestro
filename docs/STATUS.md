# Status do Gamb Maestro

**Atualizado:** 2026-09-24  
**Revisão de arquitetura/skills:** REV.09.2 / 0.9.2  
**Runtime VS Code comprovado:** 0.7.0 / REV.07  
**Etapa ativa:** instalação global via GitHub Pages, Skill Selector e documentação visual  
**Estado:** REV.09.2 preparada para integração; runtime VS Code permanece REV.07 até atualização própria

## Verdades atuais

- O repositório oficial é `gamberine/gamb-maestro`, privado, com `main` como canal estável.
- A REV.09/09.1 substitui `gamb-maestro-pilot` como entrada principal por `gamb-maestro`; skills antigas permanecem somente para compatibilidade/migração.
- O registry oficial das novas skills está em `gamb-skills/registry.json`.
- O núcleo de código REV.07 continua contendo política de provider/custo, `ExecutionGuard`, `FileCheckpointStore`, `AntigravityAdapter`, `WorkspaceLeaseManager`, `StagingSandbox` e `DelegatedCycleRunner`.
- A extensão VS Code comprovada continua em 0.7.0. A versão 0.9.0 refere-se ao ecossistema de skills e às regras da REV.09, não ao VSIX.
- Antigravity continua como integração externa comprovada. Outros providers só podem ser tratados como disponíveis após evidência atual.
- Checkpoints e relatórios não devem armazenar prompts, respostas, cookies, tokens ou credenciais.

## Invariantes REV.09

- RE-READ BEFORE EDIT.
- NEVER OVERWRITE UNKNOWN CHANGES.
- NEVER TOUCH CRITICAL DATA WITHOUT APPROVAL.
- DESIGN SYSTEM FIRST → FRAMEWORK SECOND → SEARCH EXISTING → EXTEND → CREATE ONLY IF NECESSARY.
- CHECK RESOURCES → CHECK WORKSPACE → CHECKPOINT BEFORE RISK → NEVER LOSE TASK STATE.
- <=5% de quota confiável: checkpoint + plano restante + decisão CONTINUE/ROUTE.
- <=2%: reserve mode; somente checkpoint, relatório, handoff e routing.
- Nunca inventar quota; sempre registrar origem da medição.

## Distribuição

- Canal: `distribution/channel-stable.json`.
- Instalação: `INSTALL.md` + `scripts/install-gamb-maestro.ps1`.
- Verificação: `scripts/check-gamb-maestro-update.ps1`.
- Política: `notify-before-install`.
- Cada instalação grava `~/.gamb-maestro/install.json`.
- O repositório é privado; consulta/instalação remota exige GitHub autenticado.

## Quality/Guards adicionados

- `gamb-capability-admin`
- `gamb-skill-selector`
- `gamb-workspace-guard`
- `gamb-critical-change`
- `gamb-reuse`
- `gamb-continuity-guard`
- `gamb-security`
- `gamb-accessibility`
- `gamb-css-to-variable`
- `gamb-css-to-framework`
- `gamb-admin-ops`
- `gamb-php-wordpress`
- `gamb-design`
- `gamb-automation`
- `gamb-handoff`
- `gamb-task-composer`
- `gamb-prompt-task`

## Skill Selector REV.09.2

- `requires` é automático, obrigatório e não aparece como checkbox.
- Required aparece apenas em seção informativa com tooltip de motivo.
- `contextual` unifica recomendados e sugeridos.
- Ações: Confirmar, Sem mais skills de contexto, Personalizar.
- Relações vivem no registry.

## Distribuição global REV.09.2

- instalador de uma linha preparado para `https://gamberine.github.io/gamb-maestro/install.ps1`;
- instalação em `~/.gamb-maestro`, sem clone local;
- package gerado pelo GitHub Actions e validado por SHA-256;
- bootstrap global para Codex, Gemini/Antigravity e Copilot;
- nenhum workspace é alterado;
- Pages publica apenas artefatos aprovados;
- ativação efetiva do Pages ainda depende do ambiente/plano GitHub e deve ser verificada após merge.

## Extensibilidade REV.09.1

- `gamb-capability-admin` foi adicionada ao registry.
- Nova capacidade deve ser registrada por contrato/manifest, não hardcoded no Master.
- O contrato prevê múltiplas origens: local, Git, package, manifest e criação guiada.
- Automação total pelo painel ainda é evolução de runtime.

## Design System

- documentação visual usa Gamb Design System v1.0.2;
- camada local usa tokens, botões e bridges existentes;
- Tailwind e PrimeNG não são adicionados como dependências.

## Validação

A consolidação e os arquivos de distribuição foram preparados via GitHub. Os checks locais de runtime (`npm run check`, `npm test`, `npm run check:agents`, `npm run test:antigravity`) ainda precisam ser executados em um checkout antes de declarar uma atualização de código/VSIX concluída.

## Próximo passo único

Após merge da REV.09.2, validar o workflow Pages, a URL pública, o hash do pacote e o bootstrap PowerShell. Checks do runtime VS Code continuam separados.
