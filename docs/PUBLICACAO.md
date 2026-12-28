# Publicação do Gamb Maestro

O [repositório no GitHub](https://github.com/gamberine/gamb-maestro) é a fonte oficial. Uma versão no código não é uma release publicada. Consulte [GitHub Releases](https://github.com/gamberine/gamb-maestro/releases/latest) para identificar a última versão estável.

## Criacao de repositorios

Ao criar um repositorio autorizado, confirme remoto, proprietario, visibilidade e branch principal. Depois de criar a branch principal, aplique uma ruleset ativa apenas a ela, com regras de bloqueio de exclusao e de atualizacao non-fast-forward, sem bypass. Preserve pushes normais e nao exija PR ou checks adicionais sem contrato especifico. No GitHub, verifique as regras efetivas e protected=true; no GitLab, use a protecao equivalente sem bloquear atualizacoes normais. Se faltar permissao ou suporte do plano, registre bloqueio e nao declare o gate concluido. Nunca altere protecoes de outros repositorios sem autorizacao.

## Antes de publicar

1. Confira a versão coerente no código, o histórico de mudanças e a integridade do catálogo.
2. No Windows, execute `npm ci --ignore-scripts` e `npm run package:release`. A rotina executa checks e testes e gera os pacotes, o CMD completo, o ZIP alternativo e os manifestos SHA-256.
3. Confira a instalação e a atualização em um perfil isolado. Valide também o [guia do painel](../apps/vscode-extension/GUIA.md).
4. Com a publicação autorizada, publique a tag aprovada e os artefatos conferidos no GitHub. Não sobrescreva artefatos de uma versão publicada. Só promova a release ao canal estável depois de confirmar os hashes e anexos públicos, inclusive o `channel-stable.json`.

## Apresentação oficial

O [GitHub Pages](https://gamberine.github.io/gamb-maestro/) usa a raiz da branch `main`. O `index.html` da raiz abre a apresentação em `public/`. A apresentação consulta a release publicada e não usa a versão de desenvolvimento para anunciar um download. Se a API estiver indisponível, abra a release estável pelos links do site.

Valide com `npm run check:pages` e `npm run test:pages`. Após integrar, confira a página pública e os destinos dos botões. O GitLab Pages é histórico e não é a fonte de distribuição.

Marketplace é um canal separado. A publicação no GitHub não instala nem atualiza a extensão pela loja. Consulte as [instruções oficiais do VS Code](https://code.visualstudio.com/api/working-with-extensions/publishing-extension) antes de configurar esse canal. Não coloque segredos no repositório nem no chat.
