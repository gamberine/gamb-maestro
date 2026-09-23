# Instalação do Gamb Maestro

Canal: **stable**  
Repositório: `gamberine/gamb-maestro` (privado)

## Link fixo

Esta página é o ponto estável de instalação e atualização:

https://github.com/gamberine/gamb-maestro/blob/main/INSTALL.md

O instalador permanece em:

https://github.com/gamberine/gamb-maestro/blob/main/scripts/install-gamb-maestro.ps1

## Instalação recomendada no Windows

Pré-requisitos:
- Git autenticado para o repositório privado;
- PowerShell;
- Codex configurado.

Clone ou atualize o repositório e execute:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\install-gamb-maestro.ps1
```

O instalador copia o master e as sub-skills `gamb-*` para o escopo de usuário do Codex e grava um manifesto local de versão.

## Atualizações

`distribution/channel-stable.json` é a fonte de versão do canal estável.

A política é **notify-before-install**: detectar atualização não autoriza instalação silenciosa. A instalação deve informar versão atual, versão disponível e changelog/escopo antes de atualizar.

Como o repositório é privado, instalações precisam de acesso GitHub autenticado. Uma distribuição pública de somente manifest/installer poderá ser criada futuramente sem expor o código privado.
