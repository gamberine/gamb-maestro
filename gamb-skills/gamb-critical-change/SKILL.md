---
name: gamb-critical-change
description: Bloqueia ou exige aprovação para DB, regras de negócio, autenticação, configurações e arquivos globais.
---
# Gamb Critical Change

Classifique antes de escrever:
- NORMAL: permitido;
- SHARED: análise de impacto;
- CRITICAL: aprovação;
- FORBIDDEN: não alterar automaticamente.

Banco de dados, migrations, schema, secrets, auth, permissões, rotas globais, wp-config/.env e configuração central merecem proteção elevada.

Nunca use alteração direta no banco como atalho para uma tarefa de código ou cadastro admin.

Para CRITICAL, apresente: recurso, motivo, impacto, patch/plano, rollback e validação. Aguarde aprovação.
