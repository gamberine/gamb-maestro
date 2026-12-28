# Checklist operacional

1. Confirme o remoto e o branch-base. Em clone isolado: `git status --short --branch`, `git fetch origin --tags`, `git branch -avv`, `git log origin/<base>..origin/<branch>`. No GitHub ou GitLab, liste PRs/MRs abertos e compare base, HEAD e escopo. Para squash, compare o PR mesclado e o diff, não apenas a ancestralidade Git.
2. Compare a última tag estável com o candidato e confirme a versão em todos os arquivos que fazem parte do contrato. Revise se o changelog cobre cada mudança relevante. Faça a CI falhar com versão divergente, entradas faltantes, duplicadas ou saída gerada desatualizada; teste que rodar o gerador duas vezes não produz novo diff. Renderize Markdown/HTML com escape apropriado.
3. Empacote por script/workflow do projeto a partir do SHA validado. Verifique que o ZIP instalável não leva segredos, arquivos de teste ou configuração local. Num plugin WordPress, valide também diretório do plugin, arquivo principal e cabeçalho `Version`; não confunda o ZIP de código-fonte do GitHub com o ZIP de distribuição.
4. Antes da tag, consulte releases/tags; se já existir, compare commit, canal e assets. Combine a tag com o formato do workflow: por exemplo, `vX.Y.Z` se essa for a convenção. Use `gh release view <tag> --repo <owner/repo>` ou a API, quando disponível. Uma release já existente e válida não deve ser recriada; se uma corrida com a esteira falhar, leia o job, compare o estado final e registre a divergência. Se houver divergência ou tentativa parcial, pare antes de substituir uma tag ou um asset.
5. Baixe novamente ZIP e checksum publicados. Confira `sha256sum -c <arquivo>.sha256` a partir do diretório dos assets, ou calcule o hash e compare com o valor exato se o formato for diferente. Use `unzip -t <arquivo>.zip` e verifique identidade e versão interna. Só então avance para o canal de consumo.

## WordPress: configuração e teste da distribuição

- No levantamento, confirme se o plugin usa WordPress.org, GitHub ou outro canal autorizado. Se o canal for GitHub e o updater faltar ou estiver incompleto, configure-o na mesma tarefa: tags de versão, workflow de release com pacote instalável e checksum, seleção de release estável e asset exato, e integração com a checagem nativa do WordPress. Preserve `Update URI`, basename, slug e cabeçalho `Version` conforme o contrato do plugin; se ainda não existir, defina um `Update URI` próprio para o canal externo quando suportado. Para um repositório privado, use acesso de escopo mínimo e armazenamento de segredos; não inclua tokens no ZIP nem no Git.
- Valide em homologação com uma versão anterior: oferta da versão correta, download do ZIP certo e, somente se autorizado, instalação e teste das funções essenciais. Não habilite auto-instalação ou mude o canal de produção por padrão. Se não puder verificar o canal, reporte a pendência.

- Confira que o repositório configurado é o correto, a release estável esperada está visível na origem usada pelo updater e que o nome/formato do asset corresponde ao código. Uma tag, um rascunho, uma pré-release ou uma release com ZIP incorreto não prova oferta ao WordPress.
- Na instância autorizada de homologação, confirme a versão instalada e use a verificação manual do próprio plugin para renovar seu cache. Se o aviso persistir ausente, distinga a resposta do GitHub, cache próprio do plugin, cache de atualizações do WordPress, limitação da API e conectividade/credenciais da hospedagem. Não faça limpeza global de cache ou instalação em produção por padrão. Não exponha tokens.
- Confirme separadamente que a atualização foi **oferecida**, depois, se autorizada, que foi **instalada** e que as funções essenciais continuam disponíveis. Produção precisa de autorização própria, um pacote verificado e plano de recuperação conforme o projeto.

## Perfil: Gamb WP Static Guard

- Use `Atualizações do plugin → Verificar atualizações agora` na instância de teste. O botão força nova consulta do updater; a implementação conferida na 5.6.2 usava cache positivo de 12 horas. Se continuar sem oferta, registre a versão instalada, o repositório configurado e a resposta/erro, sem copiar tokens.
- Confira o manual em `assets/docs/manual.html` e a apresentação em `docs/pages/index.html` contra a versão e a entrada do `CHANGELOG.md`. Preserve o restante do manual. No PR #26, a sincronização automática estava proposta em rascunho; confirme estado e caminhos no branch de destino a cada nova execução antes de depender do recurso. Não relaxe o auditor só para aceitar marcadores nas páginas.

## Quando o projeto e o proprio Gamb Maestro

O repositorio oficial e gamberine/gamb-maestro no GitHub. Comece por docs/PUBLICACAO.md e use os scripts do projeto. O GitLab e historico.

## Criacao de repositorios

Ao criar um repositorio autorizado, confirme remoto, proprietario, visibilidade e branch principal. Depois de criar a branch principal, aplique uma ruleset ativa apenas a ela, com regras de bloqueio de exclusao e de atualizacao non-fast-forward, sem bypass. Preserve pushes normais e nao exija PR ou checks adicionais sem contrato especifico. No GitHub, verifique as regras efetivas e protected=true; no GitLab, use a protecao equivalente sem bloquear atualizacoes normais. Se faltar permissao ou suporte do plano, registre bloqueio e nao declare o gate concluido. Nunca altere protecoes de outros repositorios sem autorizacao.
