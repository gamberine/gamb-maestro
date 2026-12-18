# Instalador único do Gamb Maestro

Use a [release estável no GitHub](https://github.com/gamberine/gamb-maestro/releases/latest) como referência de versão. Em **Assets**, baixe `Instalar-Gamb-Maestro-<versão>.cmd` e confira o SHA-256 com o arquivo `MANIFEST-INSTALADOR-SHA256.txt` da mesma release. O ZIP alternativo do instalador também aparece na mesma lista. A cópia antiga no Drive e o GitLab Pages não são canais de atualização.

O CMD é autocontido: um arquivo já baixado mantém a versão de quando foi obtido. Feche VS Code e Antigravity, abra o CMD com dois cliques e aguarde a confirmação. Baixar o arquivo não executa programas.

Escopo global do usuario atual, compartilhado entre seus projetos:

- Skills: `.codex/skills` e `.gemini/config/skills`, incluindo CODEX_HOME configurado.
- Antigravity legado: remove somente skills cadastradas nas raizes antigas conhecidas.
- Extensao: atualiza os editores instalados detectados e seus perfis existentes pelo CLI oficial; confirma a versao antes de remover diretorios antigos do Gamb Maestro.
- Preserva configuracoes, credenciais, outras extensoes, skills de terceiros e pastas dos projetos.
- Recusa rebaixamento e links/junctions nos destinos gerenciados. Nao instala os editores, nao fecha janelas e nao opera em contas de outros usuarios.

So limpa nomes cadastrados ou copias antigas reconheciveis desses nomes. Skills personalizadas que apenas usam o prefixo gamb nao sao apagadas por esse motivo. Copias historicas de recuperacao fora dos diretorios de skills/extensoes nao sao uma instalacao ativa e nao sao varridas indiscriminadamente.

Durante a instalacao ha uma transacao temporaria limitada aos arquivos gerenciados. Falhas restauram o estado anterior. A transacao e descartada apos sucesso ou recuperacao completa; se a recuperacao falhar, os arquivos e rollback.json permanecem com aviso explicito. Um lock impede instaladores concorrentes. Erro nativo 134 do CLI admite uma unica retentativa local idempotente; outras falhas bloqueiam.

O atalho nao altera ExecutionPolicy, nao solicita administrador e nao aceita acordos legais. Politicas corporativas que proibam scripts ou aplicativos nao assinados devem ser resolvidas pelo administrador; o instalador nao as contorna.

## Empacotamento

`npm run package:release` gera e verifica o CMD, ZIP alternativo, os demais componentes e seus manifestos. Use a [rotina de publicação](PUBLICACAO.md) para publicar somente os artefatos conferidos.

## Registro histórico dos testes (1.1.0)

Teste em Windows PowerShell 5.1 com os dois CLIs reais, isolados dos perfis do usuario: versao antiga 1.0.1 substituida por 1.1.0; perfil nomeado com espacos; 22 skills em cada raiz; aliases e backups antigos removidos; skills de terceiros e propriedade de configuracao preservadas; segunda instalacao e rollback por VSIX invalido aprovados. Extracao do arquivo unico e rejeicao de payload adulterado foram executadas sem instalar globalmente.

`npm run package:setup` gera CMD, ZIP alternativo e manifesto separado. Requer o stage Windows produzido por package:release. A CI de build gera o atalho junto aos pacotes; o canal de loja e a release permanente continuam com seus gates proprios.

Fontes: [CLI oficial do VS Code](https://code.visualstudio.com/docs/configure/command-line) e [skills globais do Antigravity](https://antigravity.google/docs/skills). Instalacao em outros computadores exige que cada usuario execute o arquivo e tenha pelo menos um dos editores instalado.
