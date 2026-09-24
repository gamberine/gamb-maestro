# Status do Gamb Maestro

**Atualizado:** 2026-09-24  
**Revisão de arquitetura/skills:** REV.09.1 / 0.9.1  
**Runtime VS Code comprovado:** 0.7.0 / REV.07  
**Etapa ativa:** extensibilidade, documentação visual e distribuição estável  
**Estado:** REV.09 preparada para integração; runtime VS Code permanece REV.07 até atualização própria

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

## Extensibilidade REV.09.1

- `gamb-capability-admin` foi adicionada ao registry.
- Nova capacidade deve ser registrada por contrato/manifest, não hardcoded no Master.
- O contrato prevê múltiplas origens: local, Git, package, manifest e criação guiada.
- Automação total pelo painel ainda é evolução de runtime.

## Validação

A consolidação e os arquivos de distribuição foram preparados via GitHub. Os checks locais de runtime (`npm run check`, `npm test`, `npm run check:agents`, `npm run test:antigravity`) ainda precisam ser executados em um checkout antes de declarar uma atualização de código/VSIX concluída.

## Próximo passo único

Validar a REV.09 em checkout local, especialmente `check:agents` e os scripts PowerShell, antes de promover qualquer mudança futura no runtime VS Code.
