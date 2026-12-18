# Proteções permanentes do Gamberine RHiD

Use esta referência em qualquer alteração no `gamb_rhid`.

- Antes de editar, registre branch, commit, versão, estado do worktree e validações disponíveis. Preserve mudanças preexistentes do usuário.
- Desenvolva em branch de homologação indicada e use versão SemVer de pré-lançamento; não confunda homologação com produção.
- Trate backend, autenticação, geolocalização, automações, histórico oficial, SQLite, segredos e PWA como protegidos, mesmo em pedidos visuais.
- Preserve contratos, rotas, acessibilidade, responsividade e fluxos aprovados. Reutilize componentes e tokens antes de reescrever comportamento.
- Não publique sem pedido explícito. Em Hostinger, limite o frontend a `public_html/gambrhid`; backend, dados privados e configurações externas ficam fora de escopo sem autorização específica.
- Não declare ausência de regressão apenas por lint, testes ou build. Informe o que foi comprovado e o que ainda exige teste integrado, autenticado, visual ou em dispositivo real.
- Para mudanças que alcancem fluxos sensíveis, valide autenticação, sincronização oficial, retorno automático, registro, saldos, histórico e recuperação de sessão conforme o alcance real.
