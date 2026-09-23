---
name: gamb-css-to-framework
description: Gancho sob demanda para migrar CSS/classes para recursos nativos do framework detectado, respeitando a versão real do projeto.
---
# Gamb CSS to Framework

Execute somente sob demanda ou quando gamb-reuse identificar oportunidade clara.

Detecte framework e versão por arquivos/configuração. Pesquise documentação compatível quando necessário. Se não for possível comprovar a versão, pergunte ao usuário.

Prefira Design System do projeto; depois framework. Migre apenas quando reduzir manutenção sem alterar comportamento. Não introduza Tailwind/Bootstrap/outro framework em projeto que não o utiliza sem decisão explícita.
