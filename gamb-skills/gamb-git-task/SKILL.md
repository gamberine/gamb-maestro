---
name: gamb-git-task
description: Conduz a esteira Gamb Maestro de releases, do inventário de branches e PRs ao merge, tag, ZIP, SHA-256 e verificação da distribuição. Use para preparar ou publicar uma versão e sincronizar changelog, manual e apresentação.
---

# Gamb GitTask

## Gate de criacao de repositorios

Ao criar um repositorio autorizado, confirme remoto, proprietario, visibilidade e branch principal. Depois de criar a branch principal, aplique uma ruleset ativa apenas a ela, com regras de bloqueio de exclusao e de atualizacao non-fast-forward, sem bypass. Preserve pushes normais e nao exija PR ou checks adicionais sem contrato especifico. No GitHub, verifique as regras efetivas e protected=true; no GitLab, use a protecao equivalente sem bloquear atualizacoes normais. Se faltar permissao ou suporte do plano, registre bloqueio e nao declare o gate concluido. Nunca altere protecoes de outros repositorios sem autorizacao.


Esteira Git do Maestro.

Antes de agir, confirme repositório, branch de destino, versão, canal e permissões para push, merge, tag, release e instalação. Uma etapa não autoriza as demais. Use o [passo a passo](references/release.md) para executar ou explicar a esteira.

1. **Inventário.** Registre o estado do worktree, a base remota, os PRs/MRs abertos (inclusive rascunhos) e as branches locais e remotas com trabalho não integrado. Classifique como parte da versão, fora de escopo, ou vínculo incerto. Uma branch sem PR pode conter trabalho válido; um merge por squash muda o hash. Não apague, feche ou integre itens fora de escopo. Diga quando só foi possível checar o remoto.
2. **Preparação.** Use um checkout isolado. Revise o diff, fixe a versão segundo a convenção do projeto e escreva no changelog as mudanças que o usuário perceberá. Gere as seções de novidades do manual e da apresentação a partir da mesma entrada do changelog. Atualize à parte as instruções, os exemplos e as capturas que mudaram. Use o gerador do projeto ou implemente-o num PR separado quando solicitado; uma proposta não é automação implantada.
3. **Projeto WordPress.** Se for um plugin com distribuição pelo GitHub, verifique se a integração já funciona. Se faltar ou estiver incompleta, inclua a implementação na mesma tarefa e no diff, antes do merge: configuração da release e do workflow no GitHub, ZIP instalável com identidade e versão corretas e integração com o mecanismo de atualizações do WordPress. Reuse `gamb-wp-github-updater` quando disponível. Preserve o canal oficial se o plugin já é distribuído pelo WordPress.org ou por outro canal aprovado. Se faltar acesso, registre o bloqueio; não marque a distribuição como pronta.
4. **Gate de merge.** Rode os testes locais e confirme no GitHub ou GitLab os checks obrigatórios para o HEAD exato do PR/MR. Faça o merge apenas do escopo aprovado, após revisões exigidas e sem contornar as proteções. Confirme o SHA na branch de destino; reavalie mudanças concorrentes antes de colocar uma tag.
5. **Gate de release.** Se autorizado, publique a partir do commit validado. Confira tag, versão interna e notas. Use uma única rota de publicação: se a tag aciona a esteira, acompanhe-a antes de criar a release manualmente. Não retague nem substitua um artefato publicado para mascarar falha. Testes e pré-releases ficam fora do canal estável.
6. **Gate de distribuição.** Baixe o asset publicado da forma que o consumidor o acessa, valide ZIP/estrutura/versão e compare o SHA-256 com o checksum publicado. Se houver Pages, confira separadamente a versão e as novidades no manual e na apresentação publicados. Em plugin WordPress, confirme também descoberta no updater e, quando autorizado, instalação e smoke test em homologação. Use `gamb-wp-github-updater` se disponível para implementar ou reparar a integração, não para substituir os gates desta skill.

Encerre com status separados: **commit/PR**, **merge/CI**, **tag/release**, **artefatos**, **documentação publicada**, **oferta de atualização no WordPress** e **instalação efetiva**. Inclua links e identificadores verificáveis e marque os gates pendentes. Não chame “distribuída” uma versão apenas publicada no GitHub.
