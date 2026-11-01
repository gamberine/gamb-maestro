## Marco 01.11.2026, versão 1.1.0

[Consolidação canônica](MAESTRO-CONSOLIDADO.md), [publicação por tag](docs/PUBLICACAO.md) e [notas da versão](docs/RELEASE-1.1.0.md).

# Gamb Maestro 1.1.0

Este repositório público contém o runtime, a extensão VS Code, as skills Gamb distribuíveis e a documentação operacional. Ferramentas internas de desenvolvimento e materiais históricos não fazem parte da distribuição pública.

Orquestração segura de condutores, providers e ferramentas para desenvolvimento assistido.

O Maestro mantém cada tarefa sob um orquestrador identificado, limita executores por escopo e orçamento, exige autorização para custo pago e preserva evidências sem armazenar prompts, respostas ou credenciais. A versão 1.1.0 acrescenta contexto incremental, retomada econômica e autoridade persistente para transferência e retorno da condução.

## Nomenclatura oficial

- **Universo Gamb Maestro**: ecossistema completo de orquestração, skills, runtime, providers, guards, automações, quality gates, distribuição e evolução.
- **Painel Gamb Maestro**: instalação dashboard de controle e configuração do Universo Gamb Maestro no VS Code. O Painel administra e apresenta o ecossistema, mas não representa sozinho todo o Universo.

A apresentação viva do projeto reúne arquitetura, aplicações, vantagens, estado do GitLab e cronologia em [gamb-maestro-a99c98.gitlab.io](https://gamb-maestro-a99c98.gitlab.io/). Versões e links são preenchidos a partir do canal stable, registry e API pública do GitLab.

## Instalação no Windows

1. Baixe `gamb-maestro-1.1.0-windows.zip` na página de Releases.
2. Confira o SHA-256 publicado.
3. Extraia o ZIP.
4. Execute `install.ps1` no PowerShell.
5. Abra o **Painel Gamb Maestro** no VS Code para controlar e configurar o Universo Gamb Maestro.

O pacote inicial instala as skills e, quando presente no pacote, a extensão VSIX. Nenhum modelo, provider, CLI ou API paga é instalado ou ativado automaticamente.

Depois da instalação inicial, `~/.gamb-maestro/update.ps1` atualiza separadamente VSIX, skills ou runtime Windows diretamente de uma GitLab Release. O fluxo exige `-Approve`, valida SHA-256, mantém backup local e restaura automaticamente em caso de falha. Ele não depende de Git nem de uma pasta `.git`.

## Componentes

- `packages/core`: registry, roteamento, execução delegada, cápsulas de contexto, checkpoints e adaptadores.
- `apps/vscode-extension`: Painel Gamb Maestro 1.1.0, SecretStorage e controles por perfil.
- `gamb-skills`: skills oficiais do ecossistema.
- `distribution`: canal estável, manifests e documentação de instalação.
- `public`: apresentação viva do Universo Gamb Maestro para GitLab Pages.
- `distribution/timeline.json`: cronologia canônica de adições, substituições e remoções por versão.

## Desenvolvimento

Requisitos: Node.js 22 ou superior, npm, Python 3 e PowerShell 7 recomendado.

```powershell
npm ci --ignore-scripts
npm run check
npm test
npm run check:agents
npm run test:antigravity
npm run build
```

## Segurança

- Segredos ficam no SecretStorage do VS Code.
- Ativar um provedor não autoriza execução nem custo.
- Provedores pagos exigem autorização explícita no contrato da tarefa.
- A autorização única cobre somente o escopo, os provedores e as ações registrados.
- SSH usa aliases do OpenSSH; senhas não entram no projeto.
- Alterações de workers passam por staging, testes, diff e revisão do condutor.

Consulte [INSTALL.md](INSTALL.md), [manual da extensão](apps/vscode-extension/GUIA-1.1.0.md) e [política de segurança](SECURITY.md).
