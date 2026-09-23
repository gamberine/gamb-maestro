---
name: gamb-workspace-guard
description: Protege alterações locais e concorrência entre usuário/agentes com re-read, Git diff, hash, locks, fila e recovery.
---
# Gamb Workspace Guard

Antes de editar: releia do disco, verifique git status/diff/staged e capture hash dos arquivos-alvo.

Fluxo: `READ → HASH → LOCK → VERIFY → WRITE → DIFF`.
Se hash mudou: `STOP → RELOAD → RECONCILE`.

Estados: OPEN informativo; DIRTY alto risco; LOCKED bloqueia; CHANGED bloqueia até reconciliação.

Alterações locais existentes pertencem ao usuário até prova em contrário. Nunca revertê-las para facilitar a tarefa.

Use Change Queue e locks com owner, task, baseHash, heartbeat e timeout. Após validação, confira hashes novamente; mudança invalida a validação.
