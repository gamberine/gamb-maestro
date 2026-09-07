# Revisao de seguranca e repositorio REV.06

Data: 2026-09-07. Escopo: selecao de fontes para Git, dependencias npm e revisao estatica do bootstrap. Nao e pentest nem garantia de ausencia de vulnerabilidades.

## Conteudo e preservacao

Versionar codigo, testes, lockfile, configuracoes de build, especificacoes atuais e futuras, fontes das skills e AG Kit necessario aos checks. Excluir dependencias instaladas, caches, VS Code de teste, configuracoes pessoais do editor, outputs, backups, arquivos compactados, bundles, bancos, sessoes e segredos. Nenhum arquivo local excluido do Git foi apagado.

Os cinco arquivos de memoria do AG Kit foram revisados: contem convencoes do kit e placeholders, sem historico pessoal. Sao exigidos pelo validador. Futuras alteracoes precisam de revisao de privacidade. `mcp_config.json` contem apenas YOUR_API_KEY, nao uma credencial. Nunca substituir o placeholder por segredo em arquivo versionado.

Os contratos de entrada e saida do core e o codigo de runtime nao foram alterados. Os planos P1 a P4 permanecem preservados, sem executar integracoes por implicacao.

## Achados

| Achado | Evidencia e impacto | Tratamento |
| --- | --- | --- |
| Dependencias npm | npm audit retornou 0 vulnerabilidades conhecidas nesta data | Preservar lockfile e repetir audit em atualizacoes; nao cobre ferramentas baixadas por npx ou Python |
| HTML dinamico sem escape | dashboard.ts interpola label, note e costClass; hoje o catalogo e estatico e scripts estao desabilitados | Escapar texto antes de aceitar catalogos ou respostas externos; risco futuro de injecao de conteudo |
| Nonce nao criptografico | extension.ts usa Math.random para nonce de estilo | Adotar crypto.randomBytes antes de ampliar a Webview; CSP atual bloqueia scripts |
| Autorizacao fora do executor | ExecutionGuard executa todos os adapters enabled recebidos, sem aplicar selectProvider internamente | Entregar somente adapters autorizados; bloquear integracao paga ate composicao e testes de consentimento |
| Checkpoints genericos e erros | payload generico no contrato; failure.message pode conter texto do provider | Persistencia futura deve usar schema fechado de metadados e erros sanitizados; nunca gravar prompts ou respostas |
| Hook nao e sandbox | validate-tool-call.mjs usa regex e permite JSON invalido/sem comando | Nao confiar no hook para isolar workers; exigir escopo, permissoes, limites e isolamento no executor futuro |
| Cadeia de fornecimento MCP | Context7 via npx sem versao fixa no template | Fixar versao revisada antes de ativar; nenhuma chamada MCP foi feita nesta auditoria |
| Direitos de terceiros | AG Kit e material de pesquisa possuem origem externa; nao ha LICENSE raiz comprovada | Manter repositorio privado e atribuicoes; revisar licencas antes de distribuir publicamente |

## Limites

A extensao atual apresenta um catalogo. Os achados condicionais acima nao comprovam exploracao no ambiente. Nao houve login em providers, teste ofensivo, gasto em API, deploy ou alteracao global. A varredura de segredos usa padroes e revisao manual, podendo ter falsos negativos. Arquivos privados do GitHub tambem exigem controle de acesso e revisao de cada commit.

## Evidencias de verificacao

- 277 arquivos selecionados, aproximadamente 1,6 MB de fontes antes da conclusao documental.
- Busca no indice Git por formatos comuns de tokens GitHub, AWS, chaves privadas e credenciais em URL: nenhuma ocorrencia; busca por nomes de arquivos sensiveis e artefatos excluidos: nenhuma ocorrencia.
- npm run check aprovado; npm test 8/8; check:agents sem erros/avisos; test:antigravity 8/8; build aprovado.
- Copia exportada somente do indice Git, com npm ci --ignore-scripts: mesmos checks e build aprovados. Nenhuma dependencia de outputs ou pacotes ZIP identificada.
- Corrigida reproducibilidade dos hashes do AG Kit com .gitattributes: .agents/** -text preserva bytes originais e evita conversao CRLF/LF.
- Nao foi repetido o teste de host VS Code; runtime nao foi alterado nesta unidade.
