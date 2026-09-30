# Gamb Maestro 1.0.0

Este repositório público contém o runtime, a extensão VS Code, as skills Gamb distribuíveis e a documentação operacional. Ferramentas internas de desenvolvimento e materiais históricos não fazem parte da distribuição pública.

Orquestração segura de condutores, providers e ferramentas para desenvolvimento assistido.

O Maestro mantém cada tarefa sob um condutor identificado, limita workers por escopo e orçamento, exige consentimento para custo pago e preserva evidências sem armazenar prompts, respostas ou credenciais.

## Instalação no Windows

1. Baixe `gamb-maestro-1.0.0-windows.zip` na página de Releases.
2. Confira o SHA-256 publicado.
3. Extraia o ZIP.
4. Execute `install.ps1` no PowerShell.
5. Abra o painel **Gamb Maestro** no VS Code.

O pacote inicial instala as skills e, quando presente no pacote, a extensão VSIX. Nenhum modelo, provider, CLI ou API paga é instalado ou ativado automaticamente.

Depois da instalação inicial, `~/.gamb-maestro/update.ps1` atualiza separadamente VSIX, skills ou runtime Windows diretamente de uma GitLab Release. O fluxo exige `-Approve`, valida SHA-256, mantém backup local e restaura automaticamente em caso de falha. Ele não depende de Git nem de uma pasta `.git`.

## Componentes

- `packages/core`: registry, roteamento, execução delegada, checkpoints e adapters.
- `apps/vscode-extension`: painel 1.0.0, SecretStorage e controles por perfil.
- `gamb-skills`: skills oficiais do ecossistema.
- `distribution`: canal estável, manifests e documentação de instalação.
- `public`: página de apresentação para GitLab Pages.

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
- Ativar um provider não autoriza execução nem custo.
- Providers pagos exigem consentimento explícito por tarefa.
- SSH usa aliases do OpenSSH; senhas não entram no projeto.
- Alterações de workers passam por staging, testes, diff e revisão do condutor.

Consulte [INSTALL.md](INSTALL.md), [manual da extensão](apps/vscode-extension/GUIA-1.0.0.md) e [política de segurança](SECURITY.md).
