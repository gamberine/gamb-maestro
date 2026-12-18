# Instalador unico do Gamb Maestro

## Endereço fixo atualizado pela CI

Download principal: [Baixar no GitHub Releases](https://github.com/gamberine/gamb-maestro/releases/latest) (selecione o arquivo .cmd da versao estavel).

A cada publicação aprovada da main, a CI gera o pacote completo e publica os mesmos bytes também nesse nome fixo. O endereço acompanha o build mais recente publicado, incluindo extensão e skills, sem depender da atualização manual da cópia no Drive. O catálogo e os quatro botões principais usam esse endereço. A versão efetiva está em data/project.json; o nome do link não precisa mudar.

Baixe novamente pelo endereço fixo para obter o pacote atual. Um CMD já salvo é autocontido e mantém o pacote da data em que foi baixado; ele não faz atualização automática pela rede. Feche os editores e abra o arquivo baixado com dois cliques. Instalação global do usuário atual, nos editores e perfis existentes, com limpeza apenas dos componentes Maestro reconhecidos.

Payload 1.1.0, instalador revisao 2. O codigo da extensao e o conjunto das skills permanecem na versao ja validada. Esta entrega acrescenta instalacao e limpeza unificadas, sem substituir os quatro arquivos anteriormente entregues.

Baixe `Instalar-Gamb-Maestro-1.1.0.cmd`, feche VS Code e Antigravity e abra o arquivo com dois cliques. O download sozinho nao executa programas. O arquivo contem o pacote completo, verifica sua integridade e extrai os componentes numa pasta temporaria. Nao depende de abrir o PowerShell manualmente, instalar Node.js ou baixar providers.

Escopo global do usuario atual, compartilhado entre seus projetos:

- Skills: `.codex/skills` e `.gemini/config/skills`, incluindo CODEX_HOME configurado.
- Antigravity legado: remove somente skills cadastradas nas raizes antigas conhecidas.
- Extensao: atualiza os editores instalados detectados e seus perfis existentes pelo CLI oficial; confirma a versao antes de remover diretorios antigos do Gamb Maestro.
- Preserva configuracoes, credenciais, outras extensoes, skills de terceiros e pastas dos projetos.
- Recusa rebaixamento e links/junctions nos destinos gerenciados. Nao instala os editores, nao fecha janelas e nao opera em contas de outros usuarios.

So limpa nomes cadastrados ou copias antigas reconheciveis desses nomes. Skills personalizadas que apenas usam o prefixo gamb nao sao apagadas por esse motivo. Copias historicas de recuperacao fora dos diretorios de skills/extensoes nao sao uma instalacao ativa e nao sao varridas indiscriminadamente.

Durante a instalacao ha uma transacao temporaria limitada aos arquivos gerenciados. Falhas restauram o estado anterior. A transacao e descartada apos sucesso ou recuperacao completa; se a recuperacao falhar, os arquivos e rollback.json permanecem com aviso explicito. Um lock impede instaladores concorrentes. Erro nativo 134 do CLI admite uma unica retentativa local idempotente; outras falhas bloqueiam.

O atalho nao altera ExecutionPolicy, nao solicita administrador e nao aceita acordos legais. Politicas corporativas que proibam scripts ou aplicativos nao assinados devem ser resolvidas pelo administrador; o instalador nao as contorna.

## Provas desta entrega

Teste em Windows PowerShell 5.1 com os dois CLIs reais, isolados dos perfis do usuario: versao antiga 1.0.1 substituida por 1.1.0; perfil nomeado com espacos; 22 skills em cada raiz; aliases e backups antigos removidos; skills de terceiros e propriedade de configuracao preservadas; segunda instalacao e rollback por VSIX invalido aprovados. Extracao do arquivo unico e rejeicao de payload adulterado foram executadas sem instalar globalmente.

`npm run package:setup` gera CMD, ZIP alternativo e manifesto separado. Requer o stage Windows produzido por package:release. A CI de build gera o atalho junto aos pacotes; o canal de loja e a release permanente continuam com seus gates proprios.

Fontes: [CLI oficial do VS Code](https://code.visualstudio.com/docs/configure/command-line) e [skills globais do Antigravity](https://antigravity.google/docs/skills). Instalacao em outros computadores exige que cada usuario execute o arquivo e tenha pelo menos um dos editores instalado.


## Padrão de distribuição aprovado

A instalação completa por arquivo único é o download principal do Pages e das novas versões. O cadastro distribution/downloads.json aponta para o nome fixo servido pelo próprio Pages. O gerador mantém esse endereço nas próximas versões e copia para ele o CMD do build publicado, evitando anunciar uma cópia antiga do Drive como atual. ZIP completo e manifesto acompanham o mesmo build. Não há upload automático ao Drive nem alteração de permissões.

package:release exige a geração do instalador. O check de artefatos e o publicador de releases exigem CMD, ZIP completo alternativo e manifesto do instalador, além dos componentes compatíveis. Skills e VSIX avulsos permanecem alternativas. A release permanente e o Marketplace mantêm seus gates de acesso separados.
