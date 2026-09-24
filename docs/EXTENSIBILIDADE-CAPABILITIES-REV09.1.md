# Extensibilidade e administração de capacidades

**Revisão:** REV.09.1  
**Data:** 2026-09-24

## Requisito

O Gamb Maestro deve aceitar novas funcionalidades sem transformar o Master em um bloco monolítico. Inclusão e administração precisam ser simples, seguras, rápidas, rastreáveis e, quando possível, automatizadas.

Também é requisito existir mais de uma fonte/forma de inclusão. Nenhuma integração deve depender exclusivamente de um fluxo proprietário ou de edição manual de código central.

## Capability Plane

A arquitetura passa a separar:

```text
GAMB MAESTRO
   ↓
Capability Registry
   ↓
gamb-capability-admin
   ├── Discovery
   ├── Compatibility
   ├── Security
   ├── Install / Update
   ├── Enable / Disable
   ├── Rollback
   └── Evidence
        ↓
Skills | Providers | Connectors | Gates | Workflows | Tools
```

## Origens suportadas pelo contrato

1. **Local Workspace:** pasta local versionada ou em desenvolvimento.
2. **Git Repository:** repositório e ref conhecidos, autenticados quando privados.
3. **Package:** pacote aprovado contendo manifest e hashes.
4. **Manifest:** JSON/YAML consumido pelo Maestro.
5. **Guided:** Task Composer gera estrutura e manifest.

A REV.09.1 define o contrato e a skill de administração. Automação total via painel/marketplace permanece evolução de runtime e não deve ser descrita como pronta.

## Lifecycle

`DISCOVER → VALIDATE → COMPATIBILITY → SECURITY → STAGE → INSTALL → REGISTER → ENABLE → VERIFY → OBSERVE`

Atualização e remoção devem prever rollback. Capacidade experimental não ganha status active sem validação.

## Administração

Operações desejadas:
- add/import;
- inspect;
- validate;
- install;
- enable/disable;
- update;
- rollback;
- deprecate/archive;
- remove quando seguro.

O registry central evita que o Master precise conhecer cada implementação.

## Regra

**EXTEND BY CONTRACT, NOT BY HARDCODE.**

Toda nova capacidade deve declarar contrato, origem, versão, risco, dependências e compatibilidade.
