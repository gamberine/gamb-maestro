# Gamb Maestro

Orquestração de assistentes com Codex como condutor, workers por capacidade/custo e ecossistema modular de skills `gamb-*`.

Leia primeiro [MAESTRO-CONSOLIDADO](MAESTRO-CONSOLIDADO.md) e [STATUS](docs/STATUS.md).

## REV.09.2 — ecossistema global de skills

A REV.09.2 consolida o master `gamb-maestro`, registry de sub-skills, Skill Selector, Capability Admin, guards, Quality Gates e distribuição global via GitHub Pages, sem clone local obrigatório.

A especificação completa está em [docs/GAMB-MAESTRO-REV09-CONSOLIDACAO.md](docs/GAMB-MAESTRO-REV09-CONSOLIDACAO.md).

## Instalação e atualização

Ponto estável:
[INSTALL.md](INSTALL.md)

Canal estável:
[distribution/channel-stable.json](distribution/channel-stable.json)

Instalação global:
```powershell
irm https://gamberine.github.io/gamb-maestro/install.ps1 | iex
```

Plano atual:
[docs/DISTRIBUICAO-REV09.2.md](docs/DISTRIBUICAO-REV09.2.md)

O canal usa política `notify-before-install`: detectar nova versão informa a necessidade de atualização, mas não instala silenciosamente.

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

`apps/vscode-extension` contém o painel VS Code; `packages/core` contém contratos, seleção de providers e guard de execução. `.agents` contém o AG Kit usado pelos checks. `gamb-skills` contém as fontes oficiais das skills Gamb.

A extensão VS Code comprovada continua em 0.7.0 até uma revisão específica do runtime. A REV.09.2 refere-se ao ecossistema de skills e à distribuição global, não ao VSIX.

## Entradas e saídas

Os contratos `ProviderAdapter`, `ExecutionResult`, `ExecutionCheckpoint` e tipos de consumo permanecem preservados. O executor recebe adapters previamente autorizados; não oferece sozinho sandbox, consentimento pago ou controle de concorrência.

Entradas de tarefas, respostas de providers, credenciais, sessões e checkpoints reais permanecem fora do Git. Segredos de runtime devem usar SecretStorage. Ausência de consumo significa indisponibilidade, nunca quota zero.

Backups e entregas locais ficam em `outputs/`; builds em `dist/`; dependências são recuperadas pelo lockfile. Revisar cada diff antes de enviar.

Este repositório não conecta contas nem publica o produto automaticamente. O material de terceiros mantém suas atribuições de origem.


## Skill Selector

- `requires`: obrigatório, automático e fora da seleção;
- `contextual`: grupo único que substitui recomendados/sugeridos;
- ações: Confirmar, Sem mais skills de contexto, Personalizar.

## Documentação pública

Após o Pages estar habilitado, a documentação e o pacote global ficam em:

https://gamberine.github.io/gamb-maestro/
