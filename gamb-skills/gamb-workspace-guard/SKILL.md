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

Antes de editar arquivo existente, consulte no host URI exata, versão e isDirty. Se isDirty=true, pare sem salvar, fechar, recarregar ou sobrescrever. Git/hash de disco não substitui essa consulta. Se o host não permitir consultar, informe o bloqueio e peça exceção explícita limitada ao ambiente isolado. Revalide versão e hash imediatamente antes da escrita. O comando gambMaestro.inspectEditor fornece inspeção no host, sem modificar o buffer; não bloqueia escritores externos.

Para CSS, preserve a cascata e valide visualmente a superfície afetada. Detecte risco de FTP/autosave antes de salvar: nenhum upload implícito está autorizado. Instruções não equivalem a bloqueio técnico de ferramentas externas.
