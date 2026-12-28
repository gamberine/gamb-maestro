# Instalador único do Gamb Maestro

Use a [release estável no GitHub](https://github.com/gamberine/gamb-maestro/releases/latest) como referência de versão. Em **Assets**, baixe `Instalar-Gamb-Maestro-<versão>.cmd` e confira o SHA-256 com o arquivo `MANIFEST-INSTALADOR-SHA256.txt` da mesma release. O ZIP alternativo do instalador também aparece na mesma lista. A cópia antiga no Drive e o GitLab Pages não são canais de atualização.

O CMD é autocontido: um arquivo já baixado mantém a versão de quando foi obtido. Feche VS Code (Stable/Insiders) e Antigravity, abra o CMD com dois cliques e selecione os editores compatíveis. Baixar o arquivo não executa programas.

Escopo global do usuario atual, compartilhado entre seus projetos:

- Skills: `.codex/skills` e `.gemini/config/skills`, incluindo CODEX_HOME configurado.
- Antigravity legado: remove somente skills cadastradas nas raizes antigas conhecidas.
- Extensao: atualiza os editores selecionados e seus perfis existentes pelo CLI oficial; confirma a versao antes de remover diretorios antigos do Gamb Maestro.
- Preserva configuracoes, credenciais, outras extensoes, skills de terceiros e pastas dos projetos.
- Recusa rebaixamento e links/junctions nos destinos gerenciados. Nao instala os editores, nao fecha janelas e nao opera em contas de outros usuarios.

So limpa nomes cadastrados ou copias antigas reconheciveis desses nomes. Skills personalizadas que apenas usam o prefixo gamb nao sao apagadas por esse motivo. Copias historicas de recuperacao fora dos diretorios de skills/extensoes nao sao uma instalacao ativa e nao sao varridas indiscriminadamente.

Durante a instalacao ha uma transacao temporaria limitada aos arquivos gerenciados. Falhas restauram o estado anterior. A transacao e descartada apos sucesso ou recuperacao completa; se a recuperacao falhar, os arquivos e rollback.json permanecem com aviso explicito. Um lock impede instaladores concorrentes. Erro nativo 134 do CLI admite uma unica retentativa local idempotente; outras falhas bloqueiam.

O atalho nao altera ExecutionPolicy, nao solicita administrador e nao aceita acordos legais. Politicas corporativas que proibam scripts ou aplicativos nao assinados devem ser resolvidas pelo administrador; o instalador nao as contorna.

## Descoberta e compatibilidade

O instalador apresenta nome, localização, versão, estado de compatibilidade e recomendação antes de modificar arquivos. VS Code Stable e Antigravity IDE são recomendados; VS Code Insiders é uma alternativa compatível e não depende do Stable. O VS Code precisa atender à API declarada pela extensão (atualmente >= 1.100.0 e < 2.0.0). Outros editores conhecidos, como Cursor, VSCodium, Windsurf, Sublime Text e Notepad++, são apenas informados, sem instalação automática.

São consultados PATH, locais padrão e registros locais de aplicações/desinstalação. Para instalações personalizadas ou portáteis não registradas, selecione **P** e informe a pasta do executável. O instalador não varre o disco inteiro. A identidade do produto e o CLI do editor são verificados; a compatibilidade final também é confirmada pelo CLI. O modo portátil mantém data/user-data e data/extensions da própria instalação. Perfis e extensões do Insiders ficam separados do Stable.

Escolha todos os compatíveis ou somente os números desejados. Para automação controlada, no ZIP extraído:

    .\scripts\install-global.ps1 -EditorId insiders -EditorPath 'D:\Editores\VSCodeInsiders' -NonInteractive

IDs: stable, insiders, antigravity (antigravity-alt para o layout alternativo detectado). Sem editor compatível, o instalador informa o bloqueio e não modifica arquivos. Não instala o editor em seu lugar. A atualização standalone usa a mesma descoberta; se houver seleção anterior, respeita os editores registrados. Use -Interactive para revisar a seleção ou -EditorId/-EditorPath para definir outra seleção.

## Empacotamento

`npm run package:release` gera e verifica o CMD, ZIP alternativo, os demais componentes e seus manifestos. Use a [rotina de publicação](PUBLICACAO.md) para publicar somente os artefatos conferidos.

## Registro histórico dos testes (1.1.0)

Teste em Windows PowerShell 5.1 com os dois CLIs reais, isolados dos perfis do usuario: versao antiga 1.0.1 substituida por 1.1.0; perfil nomeado com espacos; 22 skills em cada raiz; aliases e backups antigos removidos; skills de terceiros e propriedade de configuracao preservadas; segunda instalacao e rollback por VSIX invalido aprovados. Extracao do arquivo unico e rejeicao de payload adulterado foram executadas sem instalar globalmente.

`npm run package:setup` gera CMD, ZIP alternativo e manifesto separado. Requer o stage Windows produzido por package:release. A CI de build gera o atalho junto aos pacotes; o canal de loja e a release permanente continuam com seus gates proprios.

Fontes: [CLI oficial do VS Code](https://code.visualstudio.com/docs/configure/command-line), [modo portátil](https://code.visualstudio.com/docs/setup/portable) e [perfis](https://code.visualstudio.com/docs/configure/profiles) e [skills globais do Antigravity](https://antigravity.google/docs/skills). Instalacao em outros computadores exige que cada usuario execute o arquivo e tenha pelo menos um editor compativel instalado. Execute scripts/test-editor-discovery.ps1 para testar a descoberta sem abrir editores e scripts/test-global-install.ps1 depois de empacotar para validar CLIs reais em perfis isolados (Windows).
