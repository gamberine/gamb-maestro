# Entrega do Marco 01.11.2026

Versão 1.1.0. Código funcional: commit 94f4c0edc479d26cf3a51e6dc3683178d6ec1f04 na branch codex/marco-01-11-2026. A atualização do checkout oficial e dos perfis reais não foi executada. Mudanças preexistentes em public foram preservadas e excluídas do commit.

## GitLab

[Pipeline 15 aprovado](https://gitlab.com/gamberine/gamb-maestro/-/pipelines/3015315704), com validate e build aprovados. Três arquivos tiveram download público HTTP 200 e conferência contra o manifesto da própria CI:

- [ZIP integrado](https://gitlab.com/api/v4/projects/87031464/jobs/17647848758/artifacts/outputs/gamb-maestro-1.1.0-windows.zip)
- [Skills](https://gitlab.com/api/v4/projects/87031464/jobs/17647848758/artifacts/outputs/gamb-maestro-skills-1.1.0.zip)
- [VSIX](https://gitlab.com/api/v4/projects/87031464/jobs/17647848758/artifacts/outputs/gamb-maestro-vscode-1.1.0.vsix)
- [Manifesto da CI](https://gitlab.com/api/v4/projects/87031464/jobs/17647848758/artifacts/outputs/MANIFEST-SHA256.txt)

Artefatos de job têm retenção configurada de 30 dias. Não são release permanente. A tag v1.1.0 não foi criada, pois não foi possível comprovar/configurar sua proteção. A autenticação Git existente permite push, mas as consultas de protected_tags e runners responderam 403. A sessão de controle do navegador não permitiu acessar as configurações. Não foi removido esse gate para forçar publicação.

## Biblioteca complementar aprovada

Após autorização explícita do usuário e confirmação de titularidade, os quatro arquivos foram enviados à [pasta #Gamb-Maestro](https://drive.google.com/drive/folders/1SYVARki-ZQmSVtQHWq0pfnEZbCXJlRt6). Metadados de cada ID confirmaram nome, pasta e tamanho:

- [ZIP integrado, 122732 bytes](https://drive.google.com/file/d/1U2J5SMxg3caORLo3z1OxuDGanniusaZU/view?usp=drivesdk)
- [Skills, 33686 bytes](https://drive.google.com/file/d/1ByvuNIsKNGslc_Vhw69-zObJVy-Q9iug/view?usp=drivesdk)
- [VSIX, 57986 bytes](https://drive.google.com/file/d/1p0Y9ZghtYt5sFYZQdSQhPie2kzms74V0/view?usp=drivesdk)
- [Manifesto desse build local, 290 bytes](https://drive.google.com/file/d/1Y0fFtTXxWt5QMUsHuql6IyxuVDBPXiyO/view?usp=drivesdk)

Permissões não foram alteradas; acesso público não foi declarado. O build local do Drive e o build Linux da CI possuem seus próprios manifestos. Não misture hashes dos dois conjuntos.

## Automação e bloqueios finais

npm run release:tag -- --push prepara a tag após commit e versão reconciliados. A CI executa validações, testes, build e pacote; tags protegidas habilitam upload verificável e release. Marketplace depende também de GAMB_MARKETPLACE_ENABLED e autenticação protegida válida. Publisher gamberine declarado no manifest não prova posse ou autorização editorial.

Falta intervenção do titular para configurar a tag protegida e a identidade do publisher, sem enviar tokens no chat nem aceitar acordos legais por automação. O canal fonte continua pending-validation. Instalação/atualização global e atualização em outro computador não foram declaradas concluídas.

Provas: 68 testes unitários aprovados e um opt-in ignorado; testes de host com o VSIX em perfis isolados de VS Code e Antigravity; instalação de 22 skills; preservação de configuração; reinstalação, update real com arquivos locais e rollback; publicador local com retentativa e rejeição de adulteração. Há dois alertas moderados na ferramenta de empacotamento, sem correção automática disponível. Meta 2 continua fora do escopo.
