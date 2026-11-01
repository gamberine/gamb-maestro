# Validação 1.1.0, em 01.11.2026

| Camada | Resultado observado |
| --- | --- |
| TypeScript e Pages | npm run check aprovado |
| Unitários | 10 da extensão e 58 do núcleo aprovados; 1 opt-in Antigravity ignorado |
| Publicador | Integração local aprovada: dry-run sem rede, tag não protegida bloqueada, cinco uploads, readback de conteúdo, retentativa sem reenvio e rejeição de arquivo remoto adulterado |
| Build e cadastro | Build aprovado; check-release confirma versões 1.1.0 e 22 origens válidas |
| Pacotes | ZIP integrado contém instalador, VSIX e licença; VSIX e ZIP de skills têm 22 skills, sem pesquisa, .agents ou credenciais |
| Instalação | Perfil temporário recebeu 22 skills e Continue sem duplicata |
| Recuperação | Configuração extra preservada; reinstalação, atualização usando os pacotes reais locais e rollback aprovados |
| Antigravity | VSIX instalado via CLI oficial em perfil temporário; ativação automática, painel e inspeção de dirty/unknown aprovados |
| VS Code | Instalação existente indisponível por atualização; host oficial portátil 1.144.0 e VSIX instalado em perfil temporário passaram pelos mesmos aceites |
| Sintaxe PowerShell | Parser aprovou scripts; testes standalone do updater aprovados |
| Dependências | npm audit encontrou 2 alertas moderados em @vscode/vsce/minimatch, sem correção automática; 0 altos e críticos |
| GitLab público | main 52579c6; árvore idêntica à base inicial; v1.1.0 ausente; somente release v1.0.0 na consulta pública |
| Autenticação | Dry-run de push autorizado pelo GitLab; VSCE_PAT e estado local de publisher ausentes |

As validações de host usam perfis temporários e o VSIX instalado como extensão de desenvolvimento no host de teste. Isso comprova o pacote em execução isolada e não atualização dos perfis reais do usuário. Nenhum modelo externo foi chamado pelos testes do Maestro. Avisos internos dos hosts não foram tratados como aprovação de execução de providers.

Não foram comprovados pipeline remoto, release pública 1.1.0, Marketplace, atualização de outro dispositivo ou recuperação de versão anterior da extensão nos perfis reais. O comando de inspeção não intercepta escritores externos. O canal fonte permanece pending-validation.

Não foram incluídos logs brutos de host, tokens, endpoints internos, prompts ou transcrições. Evidências foram condensadas em resultados e comandos. Para instalação local reproduzível: scripts/test-release-install.ps1 exige outputs/validation-install inexistente e não sobrescreve evidências prévias.
