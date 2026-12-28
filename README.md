# Gamb Maestro

**Orquestração de agentes, modelos de IA, skills e ferramentas para desenvolvimento assistido.**

O Gamb Maestro organiza o trabalho de desenvolvimento em um fluxo coordenado: interpretar a demanda, definir o escopo, escolher capacidades, executar com controle e validar com evidências. O Codex atua como condutor; os demais agentes e provedores participam conforme disponibilidade, compatibilidade e autorização.

[![Release estável](https://img.shields.io/github/v/release/gamberine/gamb-maestro?label=release%20est%C3%A1vel&color=2c7a7b)](https://github.com/gamberine/gamb-maestro/releases/latest)
[![Repositório](https://img.shields.io/badge/GitHub-reposit%C3%B3rio-24292f)](https://github.com/gamberine/gamb-maestro)

**[Baixar versão estável](https://github.com/gamberine/gamb-maestro/releases/latest)** · [Apresentação oficial](https://gamberine.github.io/gamb-maestro/) · [Manual do painel](apps/vscode-extension/GUIA.md) · [Instalador único](docs/INSTALADOR-UNICO.md)

## Visão geral

- **Universo Gamb Maestro** — ecossistema que reúne orquestrador, runtime, catálogo de skills, providers, conectores, ferramentas, guards, automações, quality gates e distribuição.
- **Painel Gamb Maestro** — interface de controle e configuração no VS Code e editores compatíveis. Administra e apresenta o ecossistema, sem substituir o runtime ou o condutor.
- **Gamb Skills** — capacidades modulares e reutilizáveis, selecionadas conforme cada tarefa, com regras de escopo e validação.

## Recursos

| Área | O que oferece |
| --- | --- |
| Orquestração | Registro de capacidades, roteamento, composição de tarefas e execução delegada quando autorizada. |
| Continuidade | Checkpoints, cápsulas de contexto, handoff e retomada controlada de tarefas. |
| Painel | Catálogo de skills, estado dos provedores, controles por perfil e atualização gerenciada. |
| Qualidade e proteção | Guards de workspace e alterações críticas, staging, revisão de diferenças e testes. |
| Distribuição | Instalador único, pacotes individuais, controle de versão, manifestos SHA-256 e rollback. |
| Gamb To-Do | Tarefas pessoais e projetos sincronizados com o Dashboard privado; prioridades, filtros, cópia confirmada e visão destacável. |
| Sala de Conversa | Piloto opt-in de interação entre modelos, sem execução automática de tarefas. |

As capacidades dependem dos editores, conectores, provedores e permissões disponíveis no ambiente. A presença de uma skill no catálogo não comprova que ela esteja disponível ou autorizada em outro ambiente.

## Estado do projeto

O **GitHub é o canal oficial** de código, releases, instalação, atualização e apresentação. O GitLab e suas páginas anteriores permanecem como referências históricas.

| Canal | Estado em 28/12/2026 |
| --- | --- |
| Release publica estavel | [1.2.3](https://github.com/gamberine/gamb-maestro/releases/tag/v1.2.3), disponivel para instalacao. |
| Desenvolvimento e homologacao | 1.2.2 incorporada a 1.2.3; novas capacidades em revisao. |
| Evolucao em andamento | Sincronizacao compartilhada de tarefas entre interfaces, sujeita a homologacao. |

A versão exibida no painel identifica a extensão instalada. Ela pode ser diferente da última release publicada. Para distribuição ao público, utilize o canal estável; versões em homologação não substituem a release até passarem pelos gates de publicação.

Acompanhe as [releases](https://github.com/gamberine/gamb-maestro/releases), a [cronologia de mudanças](distribution/timeline.json) e as [propostas em revisão](https://github.com/gamberine/gamb-maestro/pulls).

## Instalação e atualização no Windows

### Instalação completa (recomendada)

1. Abra os **Assets** da [release estável](https://github.com/gamberine/gamb-maestro/releases/latest).
2. Baixe `Instalar-Gamb-Maestro-<versão>.cmd` e confira o SHA-256 no `MANIFEST-INSTALADOR-SHA256.txt` da mesma release.
3. Salve seu trabalho e feche VS Code e Antigravity.
4. Execute o CMD e aguarde a confirmação.
5. Reabra o editor e inicie uma nova sessão.

O instalador reúne a extensão e as skills gerenciadas, detecta editores e perfis compatíveis e preserva configurações, credenciais e componentes de terceiros. Não instala editores, modelos, provedores ou credenciais, não faz downgrade e não contorna políticas de segurança do Windows.

### Atualização pelo painel

Abra **Gamb Maestro: Abrir painel** pela paleta de comandos, barra lateral ou barra de status. Use **Buscar e instalar atualização**, confira a versão oferecida e autorize a instalação. Recarregar o painel apenas atualiza a interface.

Se estiver utilizando uma instalação antiga que ainda aponta para o GitLab, siga o [guia de migração do canal](docs/MIGRACAO-DISTRIBUICAO-GITHUB.md).

### Pacotes individuais

Cada release também fornece ZIP de instalação, ZIP para Windows, pacote de skills, extensão VSIX e manifestos. Use o VSIX quando precisar atualizar apenas a extensão de um editor ou perfil. Para atualizar o ecossistema completo, prefira o instalador único.

## Como funciona

1. **Contexto e contrato:** delimitação do projeto, objetivos, critérios de aceitação e permissões.
2. **Condução:** seleção das skills, ferramentas e provedores elegíveis para a tarefa.
3. **Execução:** alterações controladas, com checkpoints e proteção do workspace.
4. **Validação:** revisão, testes e evidências antes de integrar ou publicar.
5. **Continuidade:** registro do estado e transferência de contexto para retomada segura.

## Estrutura do repositório

| Diretório | Responsabilidade |
| --- | --- |
| `packages/core` | Runtime, registry, roteamento, adaptadores, execução delegada e continuidade. |
| `apps/vscode-extension` | Painel Gamb Maestro, catálogo, SecretStorage e controles por perfil. |
| `gamb-skills` | Skills oficiais do ecossistema. |
| `distribution` | Canal estável, manifests e histórico de versões. |
| `public` | Apresentação oficial no GitHub Pages. |
| `scripts` | Build, empacotamento, verificações e publicação. |
| `docs` | Manuais e documentação técnica. |

## Desenvolvimento

Requisitos: Node.js 22 ou superior, npm, Python 3 e PowerShell 7 recomendado.

```bash
npm ci --ignore-scripts
npm run check
npm test
npm run build
```

Para preparar artefatos de uma release, utilize `npm run package:release`. A publicação é uma etapa separada, conforme a [documentação de distribuição](docs/INSTALADOR-UNICO.md).

## Segurança e responsabilidades

- Credenciais de provedores ficam no SecretStorage do editor; não devem aparecer no Git, em logs ou em contratos de tarefas.
- Configurar um provedor não autoriza execução nem consumo; custos e permissões seguem o escopo autorizado.
- SSH utiliza aliases e gerenciamento de chaves do OpenSSH, sem armazenar senhas no repositório.
- Alterações dos workers passam por staging, diff, testes e revisão do condutor.
- A instalação respeita proteções do sistema operacional e mantém as configurações de terceiros.
- Não envie credenciais ou informações sensíveis em issues públicas.

Consulte a [política de segurança](SECURITY.md), o [guia de instalação](INSTALL.md) e a [licença](LICENSE.md).

---

**Gamberine Comunicação Digital** · Universo Gamb Maestro
