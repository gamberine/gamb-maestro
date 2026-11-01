# Painel Gamb Maestro

Marco 01.11.2026, versão 1.1.0.

Painel de controle do Universo Gamb Maestro no VS Code. Organiza providers, checkpoints e configuração de projetos. A criação de um checkpoint não inicia execução de modelos.

Abra **Gamb Maestro: Abrir painel** na paleta de comandos. Para inspecionar o documento ativo antes de uma alteração, use **Gamb Maestro: Inspecionar buffer antes de editar**. O resultado informa URI, versão e estado não salvo sem alterar o documento.

O VSIX contém 22 skills em `bundle/skills`, como recursos passivos. Não instala skills globalmente nem configura providers ou credenciais. A distribuição Windows integrada no [GitLab oficial](https://gitlab.com/gamberine/gamb-maestro/-/releases) fornece instalador e atualizador explícitos.

Requer VS Code 1.100 ou superior. Compatibilidade com outros hosts deve ser testada separadamente. Controle remoto por navegador ou celular está fora desta versão.

Configurações do painel e credenciais existentes permanecem no perfil do editor. Credenciais inseridas no painel usam SecretStorage. Não há telemetria externa adicionada por esta versão.

Consulte o guia incluído para limites e a licença do titular para condições de uso.
