# Gamb Maestro

Orquestracao de assistentes com Codex como condutor e Antigravity como primeira integracao externa comprovada.

Leia primeiro [MAESTRO-CONSOLIDADO](MAESTRO-CONSOLIDADO.md). Ele e a fonte unica para estado atual, funcionalidades, decisoes recuperadas dos chats, limites e backlog priorizado.

## Desenvolvimento

Requisitos: Node.js 22 ou superior, npm e Python 3.

```sh
npm ci
npm run check
npm test
npm run check:agents
npm run test:antigravity
npm run build
```

`apps/vscode-extension` contem o painel VS Code; `packages/core` contem contratos, selecao de providers e guard de execucao. `.agents` contem o AG Kit usado pelos checks. `gamb-skills` conserva fontes de skills e pesquisa, sem ZIPs gerados.

Leia tambem [STATUS](docs/STATUS.md), [guia da extensao](apps/vscode-extension/GUIA-REV.07.md) e [revisao de seguranca REV.07](docs/SEGURANCA-REV.07.md). Documentos antigos descrevem o estado nas respectivas datas.

## Entradas e saidas

Os contratos `ProviderAdapter`, `ExecutionResult`, `ExecutionCheckpoint` e tipos de consumo permanecem preservados. O executor recebe adapters previamente autorizados; nao oferece sozinho sandbox, consentimento pago ou controle de concorrencia.

Entradas de tarefas, respostas de providers, credenciais, sessoes e checkpoints reais permanecem fora do Git. Segredos de runtime devem usar SecretStorage. Ausencia de consumo significa indisponibilidade, nunca quota zero.

Backups e entregas locais ficam em `outputs/`; builds em `dist/`; dependencias sao recuperadas pelo lockfile. Nao usar `git add -f` para publicar arquivos ignorados. Revisar cada diff antes de enviar, inclusive alteracoes nas memorias e configuracoes do AG Kit.

Este repositorio nao instala extensoes, nao conecta contas e nao publica o produto automaticamente. O material de terceiros mantem suas atribuicoes de origem; nenhuma nova licenca de redistribuicao e concedida por este repositorio.
