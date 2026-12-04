---
name: gamb-maestro-release
description: Conduz a esteira Gamb Maestro de releases, do inventário de branches e PRs ao merge, tag, ZIP, SHA-256 e verificação da distribuição. Use para preparar ou publicar uma versão e sincronizar changelog, manual e apresentação.
---

# Gamb Maestro Release

Antes de agir, confirme repositório, branch de destino, versão, canal e permissões para push, merge, tag, release e instalação. Uma etapa não autoriza as demais. Use o [passo a passo](references/release.md) para executar ou explicar a esteira.

1. **Inventário.** Registre o estado do worktree, a base remota, os PRs/MRs abertos (inclusive rascunhos) e as branches locais e remotas com trabalho não integrado. Classifique como parte da versão, fora de escopo, ou vínculo incerto. Uma branch sem PR pode conter trabalho válido; um merge por squash muda o hash. Não apague, feche ou integre itens fora de escopo. Diga quando só foi possível checar o remoto.
2. **Preparação.** Use um checkout isolado. Revise o diff, fixe a versão segundo a convenção do projeto e escreva no changelog as mudanças que o usuário perceberá. Gere as seções de novidades do manual e da apresentação a partir da mesma entrada do changelog. Atualize à parte as instruções, os exemplos e as capturas que mudaram. Use o gerador do projeto ou implemente-o num PR separado quando solicitado; uma proposta não é automação implantada.
3. **Gate de merge.** Rode os testes locais e confirme no GitHub ou GitLab os checks obrigatórios para o HEAD exato do PR/MR. Faça o merge apenas do escopo aprovado, após revisões exigidas e sem contornar as proteções. Confirme o SHA na branch de destino; reavalie mudanças concorrentes antes de colocar uma tag.
4. **Gate de release.** Se autorizado, publique a partir do commit validado. Confira tag, versão interna e notas. Use uma única rota de publicação: se a tag aciona a esteira, acompanhe-a antes de criar a release manualmente. Não retague nem substitua um artefato publicado para mascarar falha. Testes e pré-releases ficam fora do canal estável.
5. **Gate de distribuição.** Baixe o asset publicado da forma que o consumidor o acessa, valide ZIP/estrutura/versão e compare o SHA-256 com o checksum publicado. Se houver Pages, confira separadamente a versão e as novidades no manual e na apresentação publicados. Em plugin WordPress, confirme também descoberta no updater e, quando autorizado, instalação e smoke test em homologação. Use `gamb-wp-github-updater` se disponível para implementar ou reparar a integração, não para substituir os gates desta skill.

Encerre com status separados: **commit/PR**, **merge/CI**, **tag/release**, **artefatos**, **documentação publicada**, **oferta de atualização no WordPress** e **instalação efetiva**. Inclua links e identificadores verificáveis e marque os gates pendentes. Não chame “distribuída” uma versão apenas publicada no GitHub.
