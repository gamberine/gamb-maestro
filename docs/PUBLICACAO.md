# Lançamento e atualização

GitLab é a fonte oficial. `npm run package:release` valida e gera núcleo empacotado no VSIX, as skills cadastradas no registry, ZIP Windows integrado e manifesto SHA-256. `node scripts/publish-release.mjs --dry-run` verifica os arquivos e simula o plano, sem rede nem criação de release.

Após revisão e commit, `npm run release:tag -- --push` cria uma tag nova correspondente ao manifest e a envia ao origin. O comando recusa árvore de trabalho pendente e tag existente. Não faz commit, merge, force push nem publica em cada salvamento.

O titular deve configurar previamente tags protegidas `v*` no GitLab e confirmar disponibilidade e custo permitido do runner. A CI executa validações, testes, auditoria de gravidade alta, build e empacotamento uma vez. O job release publica os arquivos no Generic Package Registry com CI_JOB_TOKEN, confere o conteúdo remoto e cria a release com links permanentes. Retentativa recusa sobrescrever conteúdo diferente na mesma versão. O canal publicado é asset da release; o canal do código permanece pending-validation até evidência de publicação.

Marketplace é um canal separado. Defina `GAMB_MARKETPLACE_ENABLED=true` somente depois de confirmar posse do publisher `gamberine` e configurar autenticação válida na variável protegida e mascarada `VSCE_PAT` do CI. Não coloque credenciais em arquivos, comandos compartilhados ou chats. O job envia exatamente o VSIX já construído. Sem configuração, o job não executa e a release GitLab continua independente.

Em 01.11.2026, a documentação da Microsoft informa que Trusted Publishing não atende outros provedores CI além dos métodos documentados para GitHub Actions e Azure Pipelines. Não foi criado GitHub nem modificada a fonte GitLab. PAT global será aposentado em 01.12.2026; autenticação organizacional com privilégio mínimo ou integração Entra exige configuração do titular. A publicação profissional permanece bloqueada enquanto a identidade do publisher e a autenticação não forem comprovadas. Nenhum acordo legal foi aceito.

Fontes oficiais: [publicação VS Code](https://code.visualstudio.com/api/working-with-extensions/publishing-extension), [Generic Package Registry](https://docs.gitlab.com/user/packages/generic_packages/), [CI_JOB_TOKEN](https://docs.gitlab.com/ci/jobs/ci_job_token/).

Não foi confirmado um canal oficial de loja para o Antigravity atual. O VSIX pode ser testado e instalado explicitamente pelo mecanismo suportado do host; Open VSX não é presumido como canal dele.

Para atualizar outro computador, baixe o ZIP integrado e o manifesto da release confirmada, verifique SHA-256, extraia e execute `install.ps1`. O instalador instala skills apenas quando executado; o VSIX sozinho não altera perfis de skills. Para instalar só skills use `-SkipVsix`. `-TargetCodexHome` e `-StateRoot` delimitam perfis de teste. Atualização existente exige `update.ps1 -Approve`; recuperação usa `update.ps1 -RollbackLatest -Approve`. Skills e scripts têm recuperação transacional. A reinstalação de VSIX anterior e o estado real de cada host devem ser verificados separadamente.

Reversão de uma versão de loja usa nova versão corretiva ou reinstalação explícita do VSIX anterior, conforme política do host. Não apague tags nem substitua arquivos de uma release já consumida para simular rollback. Não altere configurações do usuário ou permissões do Drive.
