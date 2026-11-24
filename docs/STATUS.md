# Estado operacional

## Unidade computer-use, 24.11.2026

- id: computer-use-1.1.1; estado: done para incorporacao e publicacao.
- objetivo: incorporar ao GitLab a capacidade local de outubro, atualizada e opcional, e gerar a distribuicao 1.1.1.
- escopo autorizado: adapter de instrucoes, manifesto, registry, validacao, notas, metadados de versao e publicacao; preservar capacidades existentes.
- exclusoes: runtime de terceiros, credenciais, politicas do Windows, custo pago, Marketplace e automacao do envio antigo no Portal Sicom.
- condutor: Codex; workers: nenhum; concorrencia 1; quota/contexto: unknown; sem gasto adicional autorizado.
- checkpoint: snapshot oficial main a482be7d em pasta nova isolada; perfil instalado 1.1.0 tem 22 skills, adapter 0.1.0 separado; GitLab lista somente v1.0.0.
- decisao: incorporar como experimental com dependencia Computer Use 26.1117.41037; descartar instalador paralelo e usar recuperacao transacional existente.
- aceite: checks, testes, build, 23 skills nos pacotes, dependencia local conferida; commit integrado, pipeline e release confirmados separadamente.
- evidencias locais: check, 73 testes existentes aprovados e um opt-in ignorado, quatro testes do adapter, publicador, Pages, build e empacotamento aprovados; 23 skills nos tres componentes, hashes conferidos e 22 entradas anteriores preservadas. Instalacao/reinstalacao/update/rollback isolados aprovados. Documentacao upstream local validada. Auditoria sem findings high/critical, duas moderadas preexistentes no empacotador.
- publicacao: MR !2 integrada no commit a4e52124a94c8f239de091e2456f7ab4c80cec02. Pipeline de revisao 3109148514, main 3109156587 e lancamento 3109158713 aprovados. Tag v1.1.1 protegida, criacao limitada a Maintainers; sem permissao nova nem Marketplace habilitado.
- evidencia externa: https://gitlab.com/gamberine/gamb-maestro/-/releases/v1.1.1 ; oito assets baixados do Generic Package Registry, cinco payloads conferidos contra os dois manifestos SHA-256; canal da release com publication_status=published. Fonte do canal continua pending-validation por contrato.
- instalacao em uso: permanece 1.1.0, sem mudanca de perfil real nesta unidade; o verificador reconheceu 1.1.1 disponivel. Captura/input por @oai/sky continuam nao verificados.
- proximo passo: atualizar a instalacao local para a release oficial quando solicitado; testes operacionais de interface exigem uma tarefa permitida e dependencia disponivel.

## Unidade link fixo, 19.11.2026

- objetivo: endereço único para baixar o instalador completo mais recente da main, extensão e skills nos dois editores.
- estado: running; instalador existente confirmado HTTP 200; catálogo apontava para cópia antiga no Drive.
- escopo: alias sem versão no Pages, catálogo, links, teste de atualização do alias e documentação; integrar na main antes da distribuição pela CI.
- condutor: Codex; nenhum worker, gasto pago, recorrência ou alteração dos perfis locais.
- aceite: URL fixa responde com os mesmos bytes do instalador versionado gerado pela CI; testes, pipeline e consulta pública.
- próximo passo: validar, integrar e verificar publicação.

Regra de entrega: qualquer alteração deve ser validada e integrada à base oficial do GitLab antes de instalar, distribuir ou atualizar pacotes. A instalação local antecipada da unidade Cursor foi uma falha de sequência; a correção desta unidade integra primeiro o código à main e confere a CI.

## Unidade Cursor, 09.11.2026

- objetivo: integrar Cursor após Antigravity para tarefas delimitadas com cota gratuita.
- estado: done para implementação, autenticação e prova CLI; login concluído e about confirmou subscriptionTier Free, modelo Auto.
- escopo: worktree 54ec, catálogo, sucessão, adapter CLI, painel e testes; ativação local autorizada pelo usuário.
- exclusões: gasto pago, fallback pago, publicação, recorrência e edição do checkout oficial.
- condutor: Codex; nenhum worker para implementar esta unidade; orçamento de quota indisponível.
- aceite: ordem Codex, Antigravity, Cursor, Claude; preservar ordem existente; executar somente com autenticação e cota gratuita comprovadas; checks/testes/build.
- checkpoint: alterações locais anteriores em outputs/MANIFEST-SHA256.txt preservadas; 73 testes aprovados, um opt-in ignorado; check e build aprovados. Prova pelo adapter real retornou CURSOR_MAESTRO_OK. VSIX local instalado por CLI nos dois editores, sem fechar janelas ou salvar buffers.
- limite: tarefas Cursor em modo plan geram proposta para revisão; cota numérica indisponível; nenhuma execução recorrente. Janelas já abertas precisam carregar a nova extensão para refletir o painel atualizado.
- evidência final local: checks, 73 testes, build e VSIX finais aprovados; host VS Code isolado ativou automaticamente e registrou delegateCursor, preservando o teste de buffer sujo. Prova externa CLI CURSOR_MAESTRO_OK. Integração à main e CI são os gates externos desta correção.
- próximo passo: carregar a extensão atualizada nas janelas existentes e usar Delegar análise no cartão Cursor ou Gamb Maestro: Delegar análise ao Cursor.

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
