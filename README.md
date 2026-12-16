# Gamb Maestro

O GitHub é o repositório principal de código e distribuição. Os downloads publicados estão em [GitHub Releases](https://github.com/gamberine/gamb-maestro/releases). Para criar um e-book a partir de um manuscrito, consulte o [guia do braço Editorial](docs/EDITORIAL.md).

## Gamb Maestro 1.2.0

A versão reúne Gamb Security 2.0, o catálogo do editor e a esteira Gamb GitTask. O código e a distribuição passam a usar o GitHub. Consulte as [notas da versão](docs/RELEASE-1.2.0.md).

## Atualizacao 24.11.2026, versao 1.1.1

Inclui a capacidade opcional e experimental Gamb Computer Use, elevando o catalogo a 23 skills. O plugin OpenAI permanece dependencia externa do host. [Notas e limites](docs/RELEASE-1.1.1.md).

# Gamb Maestro: instalação completa simplificada

**[Baixar o instalador único para Windows](https://github.com/gamberine/gamb-maestro/releases/latest)**

Feche VS Code e Antigravity, baixe o arquivo e abra com dois cliques. O instalador reúne extensão e skills, atualiza os perfis existentes do usuário atual e limpa versões antigas gerenciadas. Configurações e outros componentes são preservados.

Este é o método principal de distribuição. Novas versões devem gerar o CMD completo, o ZIP alternativo e o manifesto próprio. O Pages e as releases priorizam esse formato. [Detalhes](docs/INSTALADOR-UNICO.md).

## Marco 01.11.2026, versão 1.1.0

[Consolidação canônica](MAESTRO-CONSOLIDADO.md), [publicação por tag](docs/PUBLICACAO.md) e [notas da versão](docs/RELEASE-1.1.0.md).

## Gamb Maestro 1.1.1

Este repositório público contém o runtime, a extensão VS Code, as skills Gamb distribuíveis e a documentação operacional. Ferramentas internas de desenvolvimento e materiais históricos não fazem parte da distribuição pública.

Orquestração segura de condutores, providers e ferramentas para desenvolvimento assistido.

O Maestro mantém cada tarefa sob um orquestrador identificado, limita executores por escopo e orçamento, exige autorização para custo pago e preserva evidências sem armazenar prompts, respostas ou credenciais. A versão 1.1.0 acrescenta contexto incremental, retomada econômica e autoridade persistente para transferência e retorno da condução.

## Nomenclatura oficial

- **Universo Gamb Maestro**: ecossistema completo de orquestração, skills, runtime, providers, guards, automações, quality gates, distribuição e evolução.
- **Painel Gamb Maestro**: instalação dashboard de controle e configuração do Universo Gamb Maestro no VS Code. O Painel administra e apresenta o ecossistema, mas não representa sozinho todo o Universo.

A apresentação viva do projeto reúne arquitetura, aplicações, vantagens, estado do GitHub e cronologia em [gamberine.github.io/gamb-maestro](https://gamberine.github.io/gamb-maestro/). Versões e links são preenchidos a partir do canal stable, registry e API pública do GitHub.

## Instalação no Windows

1. Baixe o instalador único pelo botão principal da apresentação.
2. Feche VS Code e Antigravity.
3. Abra o arquivo CMD com dois cliques e aguarde a confirmação.
4. Abra novamente seu editor e uma nova sessão do Codex/Antigravity.

O instalador completo reúne extensão e skills e limpa versões anteriores gerenciadas. ZIP, skills e VSIX avulsos são alternativas para uso específico. Não instala providers, modelos ou credenciais. Para atualizações completas, prefira sempre o instalador único da nova versão; o atualizador por componentes continua disponível para fluxos avançados compatíveis.

## Componentes

- `packages/core`: registry, roteamento, execução delegada, cápsulas de contexto, checkpoints e adaptadores.
- `apps/vscode-extension`: Painel Gamb Maestro 1.1.1, SecretStorage e controles por perfil.
- `gamb-skills`: skills oficiais do ecossistema.
- `distribution`: canal estável, manifests e documentação de instalação.
- `public`: apresentação viva do Universo Gamb Maestro para GitHub Pages.
- `distribution/timeline.json`: cronologia canônica de adições, substituições e remoções por versão.

## Desenvolvimento

Requisitos: Node.js 22 ou superior, npm, Python 3 e PowerShell 7 recomendado.

```powershell
npm ci --ignore-scripts
npm run check
npm test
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
