---
name: gamb-admin-ops
description: Executa ou orienta cadastros em CMS/backoffice com modos AUTO, GUIDED e PREPARE, escopo protegido e validação de persistência.
---
# Gamb Admin Ops

Modos:
- AUTO: navegar, preencher, salvar, reabrir e validar;
- GUIDED: passos exatos com caminho, campo, valor, itens a não alterar e checklist;
- PREPARE: fila estruturada pronta para cadastro.

Quando possível crie Admin Schema de campos, tipos, obrigatoriedade e taxonomias.

Respeite ALLOWED / REVIEW / BLOCKED. Nunca altere banco diretamente como atalho. Pare se a interface encontrada divergir da esperada. Publicar não encerra a tarefa: reabra e valide persistência/front-end.
