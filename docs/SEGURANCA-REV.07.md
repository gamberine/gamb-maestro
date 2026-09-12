# Revisão de segurança da REV.07

Data: 2026-09-12.

## Escopo verificado

- dependências npm de produção e desenvolvimento;
- conteúdo rastreado e alterações da REV.07;
- entrada, renderização e mensagens da Webview;
- persistência de tarefas e armazenamento da chave GLM;
- conteúdo que será incluído no VSIX;
- presença de padrões comuns de chaves privadas e tokens no workspace rastreável.

## Correções realizadas

1. A dependência Vitest 3.2.7 trazia o alerta moderado `GHSA-82fw-gwwq-j7x9` por sua árvore de desenvolvimento. Vitest foi atualizado para 5.0.0 e esbuild para 0.28.2 como par compatível. `npm audit` e `npm audit --omit=dev` passaram sem vulnerabilidades conhecidas.
2. O HTML anterior interpolava texto do catálogo sem escape. A REV.07 escapa providers, tarefas, workspace e mensagens antes de renderizar.
3. O nonce anterior usava `Math.random`. A REV.07 usa `crypto.randomBytes` e exige nonce tanto para estilo quanto para script na Content Security Policy.
4. A Webview agora aceita somente mensagens conhecidas. Objetivo, provider, ID e transições de estado são validados no host da extensão.
5. A chave GLM é coletada por campo protegido e gravada no `SecretStorage`. Configurar a chave não habilita o provider nem realiza chamada.
6. O argumento duplicado no teste do Extension Development Host foi removido, restaurando uma única origem para o workspace de teste.

## Evidências

- `npm audit`: 0 vulnerabilidades conhecidas em 135 dependências contabilizadas;
- `npm audit --omit=dev`: 0 vulnerabilidades conhecidas;
- varredura por padrões comuns de PEM, chaves Google, GitHub, OpenAI e senha literal: nenhum resultado;
- `npm pack --dry-run`: somente `dist/extension.cjs`, `package.json` e `GUIA-REV.07.md` entram no pacote npm da extensão;
- teste de escape impede que objetivo ou nome de workspace sejam interpretados como HTML;
- teste real do VS Code confirmou ativação automática, versão 0.7.0, comandos e abertura da Webview.

## Riscos residuais

- `npm audit` cobre vulnerabilidades publicadas na árvore npm; não equivale a teste de invasão.
- O texto livre do objetivo pode conter informação sensível se o usuário ignorar a orientação. O armazenamento continua local, mas o usuário deve registrar apenas objetivo resumido.
- GLM não foi chamado e Hermes não está instalado. Disponibilidade, quota, autenticação e comportamento desses workers continuam sem prova de execução.
- O painel não aciona o executor delegado. Essa ligação precisa de uma etapa específica para preservar staging, lock, orçamento e revisão do diff.

## Decisão

A REV.07 está apta para empacotamento e instalação local após os checks do projeto. A ativação de GLM, instalação de Hermes e execução externa continuam bloqueadas até pedido e prova próprios.
