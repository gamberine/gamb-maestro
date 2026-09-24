# Gamb Maestro — instalação global

**Canal:** stable  
**Ecossistema de skills:** 0.9.2 / REV.09.2  
**Runtime VS Code comprovado:** 0.7.0 / REV.07

## Instalação recomendada

Uma linha no PowerShell:

```powershell
irm https://gamberine.github.io/gamb-maestro/install.ps1 | iex
```

Não é necessário clonar o repositório.

O instalador:
- consulta `channel.json` no GitHub Pages;
- baixa somente o pacote global aprovado;
- verifica SHA-256;
- instala em `~/.gamb-maestro`;
- mantém versões e backups;
- configura o bootstrap global nos clientes suportados;
- copia skills para o escopo global do Codex;
- não cria arquivos no workspace.

## Links fixos

- Home / documentação: https://gamberine.github.io/gamb-maestro/
- Instalador: https://gamberine.github.io/gamb-maestro/install.ps1
- Download global: https://gamberine.github.io/gamb-maestro/download/gamb-maestro-global.zip
- Canal stable: https://gamberine.github.io/gamb-maestro/channel.json
- Registry público: https://gamberine.github.io/gamb-maestro/registry.json
- Seletor de skills: https://gamberine.github.io/gamb-maestro/selector.html

## Pasta global

```text
~/.gamb-maestro/
├── current/
├── versions/
├── backups/
├── state/install.json
└── bin/
```

Comandos após a instalação:

```powershell
gamb status
gamb skills
gamb doctor
gamb update
gamb rollback
```

## Contexto automático

A instalação adiciona um bloco Gamb delimitado às instruções globais dos clientes suportados.

Clientes modelados nesta revisão:
- Codex;
- Gemini / Antigravity;
- Copilot.

Isso não significa integração universal com qualquer LLM existente. Novos clientes precisam de adapter/instrução global comprovada.

## Skill Selector

O modelo oficial possui somente:
- `requires`: automático, obrigatório e não marcável;
- `contextual`: lista única que substitui recomendados e sugeridos.

Itens required aparecem apenas como informação "Ativas obrigatoriamente", com tooltip explicando o motivo.

Ações de seleção:
- Confirmar;
- Sem mais skills de contexto;
- Personalizar.

## Segurança

O comando `irm | iex` é a forma curta pedida para instalação.

Para inspeção manual, abra primeiro:

https://gamberine.github.io/gamb-maestro/install.ps1

O pacote é validado pelo SHA-256 publicado no canal stable.

## GitHub Pages

O deploy é feito por GitHub Actions e publica somente os artefatos aprovados em `site/` mais o pacote global criado durante o build.

O restante do repositório privado não é publicado.

GitHub Pages em repositório privado depende de plano GitHub compatível e o site publicado continua público. Se a conta não permitir Pages a partir do repositório privado, será necessário mover apenas os artefatos de distribuição para um repositório público mínimo.
