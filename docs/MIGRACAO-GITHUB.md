# Migração do Gamb Maestro para o GitHub

O GitHub preserva a ponta 059d4d89 do GitLab, as cinco branches de desenvolvimento e as tags anotadas v1.0.0 e v1.1.1. A PR #4 integrou o histórico na main. A PR #5 mantém como rascunho a MR !6, que continuava aberta.

Os 12 arquivos históricos foram baixados, comparados com os manifestos, copiados para a branch archive/release-assets e baixados novamente do GitHub para conferir os hashes. As páginas das duas releases contêm links imutáveis para os arquivos. O canal de compatibilidade distribution/github-stable.json aponta para esses arquivos no GitHub. A partir da próxima publicação, o workflow envia os binários e os manifestos para GitHub Releases.

O site usa GitHub Pages na configuração existente, main e raiz. O índice encaminha para public/. O catálogo e a versão publicada são carregados de arquivos deste repositório. Os instaladores antigos preservam os URLs da época. Para adotar o novo atualizador, instale o pacote de homologação ou uma release posterior construída desta revisão.

Antes de arquivar o projeto anterior, valide o instalador nos editores Windows alvo, a publicação do novo canal e as dependências privadas do GitLab, como agendamentos e webhooks. O arquivamento preserva o histórico de revisões. Excluir o projeto é uma operação diferente.
