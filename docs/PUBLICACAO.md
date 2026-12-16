# Distribuição no GitHub

O repositório gamberine/gamb-maestro no GitHub guarda o código, as tags e as releases. A página de cada release histórica contém os links dos arquivos preservados e seus manifestos originais. Instalações antigas podem conter endereços do serviço anterior. Use o instalador da nova versão GitHub para transferir o perfil.

Execute `npm ci --ignore-scripts`, `npm run package:release` e `node scripts/publish-release.mjs --dry-run` para validar a distribuição sem publicar. O pacote editorial é um asset independente. O catálogo que acompanha a instalação fixa o SHA-256 aceito.

Uma tag protegida correspondente à versão do manifesto aciona a publicação pelo GitHub Actions. O processo cria um rascunho, confere os hashes locais e remotos, retoma uploads incompletos e publica após verificar todos os arquivos. Configure a proteção de tags v* no repositório antes da publicação. A extensão e os instaladores consultam o canal no asset channel-stable.json da última release.

Para revisão mensal das fontes editoriais, use o workflow de manutenção ou rode `node scripts/review-editorial.mjs` localmente. A saída é uma lista de candidatos a revisão. A promoção exige um exemplo de regressão, revisão do diff e uma nova versão do pacote.

O Marketplace é um canal opcional administrado separadamente pelo titular do publisher.
