# Painel Gamb Maestro

Marco 01.11.2026, versão 1.1.0.

Painel de controle do Universo Gamb Maestro no VS Code. Organiza providers, checkpoints e configuração de projetos. A criação de um checkpoint não inicia execução de modelos.

Abra **Gamb Maestro: Abrir painel** na paleta de comandos. Para inspecionar o documento ativo antes de uma alteração, use **Gamb Maestro: Inspecionar buffer antes de editar**. O resultado informa URI, versão e estado não salvo sem alterar o documento.

O VSIX contém 22 skills em `bundle/skills`, como recursos passivos. Não instala skills globalmente nem configura providers ou credenciais. A distribuição Windows integrada no [GitLab oficial](https://gitlab.com/gamberine/gamb-maestro/-/releases) fornece instalador e atualizador explícitos.

Requer VS Code 1.100 ou superior. Compatibilidade com outros hosts deve ser testada separadamente. Controle remoto por navegador ou celular está fora desta versão.

Configurações do painel e credenciais existentes permanecem no perfil do editor. Credenciais inseridas no painel usam SecretStorage. Não há telemetria externa adicionada por esta versão.

Consulte o guia incluído para limites e a licença do titular para condições de uso.

## Catálogo de skills

Abra **Gamb Maestro → Catálogo de skills** na barra lateral. Cada linha descreve uma skill do pacote. Passe o mouse para ver seu estado em cada destino. Use Ctrl ou Cmd para selecionar várias e acione **Usar skills selecionadas**. No chat, cole a chamada copiada. No terminal, selecione primeiro a sessão do agente e complete a tarefa antes de pressionar Enter.

A primeira ativação distribui o pacote incluído no VSIX. Arquivos divergentes são indicados no catálogo. **Buscar e instalar atualização** consulta a release publicada no GitLab, confere o SHA-256 do VSIX e solicita a instalação no editor atual. Recarregue a janela para sincronizar as skills.
