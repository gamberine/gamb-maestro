---
name: gamb-reuse
description: Evita duplicação pesquisando Design System, framework, componentes e código existentes antes de criar novas abstrações.
---
# Gamb Reuse

Regra:
DESIGN SYSTEM FIRST → FRAMEWORK SECOND → SEARCH EXISTING → EXTEND → CREATE ONLY IF NECESSARY.

Antes de criar função, componente, template, seletor ou utility:
1. pesquise equivalente existente;
2. procure tokens/variáveis/utilities;
3. prefira variante/extensão;
4. crie nova abstração reutilizável apenas quando necessário;
5. CSS específico de página é último recurso.

Não encapsule framework apenas para duplicar a mesma capacidade.
