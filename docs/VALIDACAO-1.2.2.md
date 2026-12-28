# Validação do Gamb Maestro 1.2.2

Registro de homologação: ambiente Linux de desenvolvimento; verificação de entrada Windows 5.1 e sincronização real entre dispositivos não confirmadas. Nenhum perfil, configuração SSH, conta, segredo ou servidor real foi alterado durante a análise.

A publicação como estável depende da verificação no Windows, com perfil isolado e sem sobrescrever a instalação em uso.

## Verificações realizadas

- TypeScript, apresentação, integridade do catálogo e 101 testes automatizados aprovados (29 extensão, 68 núcleo, 4 integridade; um teste externo opt-in ignorado).
- PowerShell 7.5.4 em Linux: descoberta sintética de Insiders isolado e dos três editores, instalação personalizada, layout versionado do Insiders 1.152.0 conferido em leitura no notebook, portáteis, incompatibilidade de versão, identidade inválida e preservação dos perfis; instalação via entrada global com CLI sintético e rollback de VSIX inválido. Atualização por componente com fixtures locais.
- Webviews renderizadas com os modelos reais do código e dados fictícios em Chromium headless: grade de quatro e três colunas, próximo accordion visível, seleção exclusiva, seleção de skills, navegação fixa na sala; formulário SSH com validação de campos, opt-in de sincronização e ações separadas, sem rolagem horizontal em 375 px.
- Não verificado: instalação real Windows 5.1 e Antigravity, login do editor e sincronização entre máquinas, túnel/autenticação SSH real e execução de personas. Não habilitar agentes automaticamente.
- Pacote 1.2.2 gerado pelo pipeline local: 24 skills, VSIX, CMD autocontido e ZIPs. Bootstrap extrai pacote íntegro e rejeita adulteração; manifestos SHA-256 e leitura integral dos ZIP/VSIX conferidos.
- Ambiente Windows de homologação: VS Code Insiders 1.152.0-insider, CLI em pasta versionada; Antigravity com API 1.107.0. A sessão PowerShell está restrita (ConstrainedLanguage); nenhuma instalação real foi alterada ou tentada por contorno da restrição.
