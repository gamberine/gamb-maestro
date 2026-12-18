# Gamb Maestro

Orquestração de condutores, provedores e ferramentas para desenvolvimento assistido.

**[Release estável no GitHub](https://github.com/gamberine/gamb-maestro/releases/latest)** | [Apresentação oficial](https://gamberine.github.io/gamb-maestro/) | [Guia do painel](apps/vscode-extension/GUIA.md)

## Nomenclatura oficial

- **Universo Gamb Maestro**: ecossistema completo de orquestração, skills, runtime, providers, guards, automações, quality gates, distribuição e evolução.
- **Painel Gamb Maestro**: interface de controle e configuração do Universo Gamb Maestro no VS Code. O Painel administra e apresenta o ecossistema, mas não representa sozinho todo o Universo.

O repositório principal e a distribuição ficam no GitHub. Consulte a [release estável](https://github.com/gamberine/gamb-maestro/releases/latest), o [guia do instalador](docs/INSTALADOR-UNICO.md) e as [orientações para mudar o canal de atualização](docs/MIGRACAO-DISTRIBUICAO-GITHUB.md). A apresentação antiga no GitLab Pages é histórica.

## Instalação no Windows

1. Na [release estável](https://github.com/gamberine/gamb-maestro/releases/latest), baixe o arquivo CMD da versão publicada. Confira o SHA-256 pelo manifesto da mesma release.
2. Feche VS Code e Antigravity.
3. Abra o arquivo CMD com dois cliques e aguarde a confirmação.
4. Abra novamente seu editor e uma nova sessão do Codex/Antigravity.

O instalador completo reúne extensão e skills e limpa versões anteriores gerenciadas. ZIP, skills e VSIX avulsos são alternativas para uso específico. Não instala providers, modelos ou credenciais. Para atualizações completas, prefira sempre o instalador único da nova versão; consulte a seção de atualização no [guia do painel](apps/vscode-extension/GUIA.md) para instalações compatíveis.

## Componentes

- `packages/core`: registry, roteamento, execução delegada, cápsulas de contexto, checkpoints e adaptadores.
- `apps/vscode-extension`: Painel Gamb Maestro, SecretStorage e controles por perfil.
- `gamb-skills`: skills oficiais do ecossistema.
- `distribution`: canal estável, manifests e documentação de instalação.
- `public`: apresentação viva do Universo Gamb Maestro no GitHub Pages.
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

Consulte [INSTALL.md](INSTALL.md), [manual da extensão](apps/vscode-extension/GUIA.md) e [política de segurança](SECURITY.md).
