# Validacao 1.1.1

Base oficial: main a482be7df5bea1f63adf6b955e4b2bd9e0f29a9d, consultada em 24.11.2026. A integracao local de 20.10.2026 nao constava nessa base; instalacao local 1.1.0 continha 22 skills gerenciadas e `gamb-computer-use` 0.1.0 separada.

Decisao: incorporar o adapter como skill opcional/experimental 0.2.0, rever a dependencia instalada 26.1117.41037 e usar o instalador transacional 1.1.0 existente. Nao incorporar os scripts antigos de instalacao isolada, caminhos pessoais nem diagnosticos historicos como regras permanentes. A atribuicao OpenAI e a licenca proprietaria permanecem explicitas.

Gates desta unidade: check, testes do nucleo/painel e manifesto, testes do publicador e Pages, build, pacotes com 23 skills, instalacao/rollback isolados e conferencia da documentacao da dependencia local. Resultados e estado externo ficam em docs/STATUS.md; esta nota nao comprova uma release futura.

Limite: nao foi executada tarefa de clique/digitacao pelo runtime `@oai/sky`. Os problemas de cursor/captura relatados em outubro nao sao considerados corrigidos por validar arquivos. Nenhum provider, segredo, configuracao de seguranca, permissao do Windows ou assinatura paga foi alterado.
