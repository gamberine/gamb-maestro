# Status do Gamb Maestro

**Atualizado:** 2026-09-13
**Revisão:** REV.07 / versão 0.7.0
**Etapa ativa:** dashboard operacional, consolidação e instalação local
**Estado:** concluído e instalado localmente

## Verdades atuais

- O repositório privado `gamberine/gamb-maestro` tem `main` como referência remota; a REV.07 está sendo preparada na branch `codex/rev-07`.
- O Codex é o condutor. Workers não fecham tarefas nem integram diffs sem revisão.
- O núcleo contém política de provider e custo, `ExecutionGuard`, `FileCheckpointStore`, `AntigravityAdapter`, `WorkspaceLeaseManager`, `StagingSandbox` e `DelegatedCycleRunner`.
- O Antigravity possui adapter oficial e runtime local detectado. A versão local observada nesta revisão é `agy.exe 1.2.2`; a extensão Google Antigravity observada é `1.3.0`.
- GLM e Hermes permanecem experimentais e desativados. A REV.07 permite guardar uma chave GLM no `SecretStorage`, sem habilitar chamadas, e detecta a presença da CLI Hermes.
- A extensão 0.7.0 possui painel interativo para estado de providers e criação, pausa e retomada de checkpoints.
- Checkpoints persistem metadados fechados no armazenamento local da extensão. Prompts, respostas, cookies, tokens e credenciais são proibidos.
- O arquivo canônico está em `MAESTRO-CONSOLIDADO.md`; o guia de uso está em `apps/vscode-extension/GUIA-REV.07.md`.
- A entrada automática está aplicada aos quatro projetos locais conhecidos e às configurações globais de Codex, Antigravity e Copilot; somente o host `Local` estava conectado em 2026-09-13.

## Segurança da REV.07

- Webview com Content Security Policy e nonce criptográfico.
- Escape de conteúdo dinâmico antes da renderização HTML.
- Lista fechada de mensagens e validação de tamanho, provider e transição de estado.
- Chave GLM no `SecretStorage`; nenhum segredo no Git ou nos checkpoints.
- Sem fallback pago e sem chamada GLM/Hermes durante a implementação.
- Dependências atualizadas para remover o alerta de segurança do Vitest; `npm audit` sem vulnerabilidades conhecidas após a atualização.

## Aceite da etapa

- [x] comparar checkout local e remoto antes da alteração;
- [x] revisar alterações mais recentes e corrigir regressões do teste/documentação;
- [x] implementar painel e controles da REV.07;
- [x] consolidar referências acessíveis de chats e projetos;
- [x] documentar GLM, Hermes, funcionalidades e limites;
- [x] aprovar checks, testes unitários, integração VS Code e auditoria final;
- [x] empacotar e instalar o VSIX nos quatro perfis locais;
- [x] revisar o índice Git filtrado para sincronização com o remoto.

## Evidência de instalação

- Artefato: `outputs/gamb-maestro-REV.07.vsix`, mantido somente no ambiente local e ignorado pelo Git.
- SHA-256: `30A934300F18C078DD42512F079A9517D7BEE372BE161836B146A78467FF79CE`.
- Perfis verificados com `gamberine.gamb-maestro-vscode@0.7.0`: padrão, `Gamberine_VsCode_Desktop`, `GamberineVscodeGit` e `Agents`.
- Teste do Extension Development Host: `GAMB_MAESTRO_VSCODE_RUNTIME_OK` com versão 0.7.0.

## Próximo passo único

Planejar a ligação do dashboard ao executor delegado, preservando confirmação de escopo, staging e revisão do diff.

## Limite operacional

Criar ou retomar um checkpoint no dashboard não executa um worker. A ligação do painel ao executor delegado fica para uma etapa própria, com confirmação de escopo, staging, testes e revisão de diff pelo Codex.
