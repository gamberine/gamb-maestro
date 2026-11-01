# Estado operacional

- id: marco-2026-11-01
- objetivo: distribuição integrada 1.1.0, Marco 01.11.2026, com lançamento por tag
- estado: verification; entrega local/Drive/CI concluída; release permanente e Marketplace bloqueados por acesso/configuração
- escopo: worktree 54ec; Meta 1; branch codex/marco-01-11-2026
- exclusões: checkout oficial e buffers, outros projetos, Meta 2, gasto pago, workers e recorrência
- condutor: Codex; workers permitidos: nenhum
- orçamento: cota indisponível; sem garantia inventada
- checkpoint: código 94f4c0e enviado; pipeline 15 aprovado; três artefatos públicos da CI verificados; quatro arquivos no Drive com metadados conferidos
- aceite local: checks, 68 testes, build, pacote, dois hosts isolados, instalação, atualização e rollback
- aceite externo: release, Marketplace e perfis reais exigem provas próprias
- autorização de buffers: exceção humana explícita somente para este worktree isolado
- evidências: docs/VALIDACAO-1.1.0.md e MAESTRO-CONSOLIDADO.md
- próximo passo: titular configurar tag protegida v* e autenticação do publisher; API existente respondeu 403 para protected_tags/runners

Documento canônico: [MAESTRO-CONSOLIDADO.md](../MAESTRO-CONSOLIDADO.md).

Entrega externa: [registro](ENTREGA-MARCO-01.11.2026.md).

## Unidade: instalador unico, revisao 2

Pedido autorizado: arquivo de entrada unico para instalar e limpar versoes anteriores do Maestro, skills e extensao, nos dois editores. Escopo global do usuario atual, sem outros usuarios, projetos ou providers. Implementacao: scripts/install-global.ps1 e scripts/package-one-click.mjs. Testes em perfis isolados, sem modificar perfis reais. Estados externos da release e Marketplace permanecem separados.

Aceite do instalador unico: PowerShell 5.1, atualizacao real dos dois CLIs em perfis isolados, perfil nomeado, preservacao de terceiros, limpeza, reinstalacao e rollback aprovados. Bootstrap do CMD com hash e extracao testados; perfis reais nao foram alterados. Ver docs/INSTALADOR-UNICO.md.


## Publicação Pages e padrão de download

Pedido atual autoriza integrar as alterações de hoje à main e publicar a apresentação no Pages. O CMD completo passa a ser principal, com o link Drive confirmado pelo usuário. Geração e publicação de novas versões exigem esse formato. Alterações visuais preexistentes em public/index.html e public/styles.css preservadas; checkout oficial não será sobrescrito. Validação e prova do Pages são gates distintos do push.
