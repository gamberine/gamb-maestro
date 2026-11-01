---
name: gamb-session-observability
description: Observa sessões, limites, contexto e bloqueios de agentes por evidência local mínima, sem ler credenciais, alternar contas ou inventar quota.
---

# Gamb Session Observability

Use esta skill quando a solicitação envolver estado de sessões, agentes em execução, limites de uso, contexto, espera por aprovação, bloqueios ou retomada entre Codex, Antigravity e outros executores aprovados.

## Objetivo

Produzir uma visão operacional confiável usando a menor quantidade de dados necessária. A observação deve ser local e somente leitura por padrão. A skill não transforma logs completos em telemetria, não exporta conteúdo de conversa e não executa providers.

## Fluxo obrigatório

1. Identifique a superfície oficial ou o diretório local autorizado.
2. Confirme que a leitura é necessária para a pergunta atual.
3. Leia somente metadados estruturados relevantes, preferencialmente de forma incremental.
4. Classifique cada dado como `official`, `measured`, `manual` ou `unknown`.
5. Diferencie sessão ativa, processo vivo, arquivo recentemente alterado, tarefa aguardando usuário e tarefa concluída.
6. Trate ausência de dado como `unknown`, nunca como zero.
7. Aplique limites de tamanho, janela temporal e frequência de leitura.
8. Exiba o resultado sem prompts, respostas, tokens de autenticação, caminhos sensíveis ou conteúdo de arquivos.
9. Se houver ação mutável, obtenha autorização específica e passe pelo `gamb-critical-change`.

## Contrato de dados mínimos

Campos permitidos quando disponíveis:

- identificador sanitizado da sessão;
- projeto ou workspace, sem caminho absoluto quando não for necessário;
- provedor e modelo declarados pela fonte;
- estado normalizado: `working`, `waiting_user`, `idle`, `completed`, `failed` ou `unknown`;
- instante da última atividade;
- consumo e janela de limite somente quando a origem for identificada;
- reset informado pela fonte;
- quantidade de agentes e relação de dependência, sem conteúdo das mensagens;
- bloqueio e próxima ação sanitizados.

## Proibições

- Não ler `auth.json`, arquivos de credenciais, refresh tokens, access tokens, cookies, chaves ou CSRF tokens.
- Não consultar endpoints internos ou não documentados de IDEs e providers.
- Não trocar contas, identidades ou providers para contornar limite.
- Não copiar credenciais entre dispositivos.
- Não inferir quota global a partir de uma única sessão.
- Não registrar prompts, respostas, comandos completos, diffs ou arquivos de usuário como telemetria.
- Não habilitar compartilhamento externo, analytics, voz, tradução ou chamadas de modelo sem autorização separada.

## Implementação recomendada

- Prefira eventos oficiais e ferramentas conectadas do produto.
- Para logs append-only autorizados, mantenha offset por arquivo, preserve bytes UTF-8 incompletos e releia somente o trecho novo.
- Combine watchers de filesystem com polling limitado como rede de segurança, pausando quando a superfície estiver inativa.
- Valide que o arquivo está dentro da raiz permitida antes de abrir.
- Use parsing tolerante a linhas incompletas, mas não converta campos ausentes em valores numéricos.
- Mantenha um interruptor global que falhe fechado: desativado significa sem watcher, polling ou leitura.
- Separe observação de execução. Um painel pode informar, mas não ganha autorização para agir.

## Compatibilidade e proveniência

Os padrões foram adaptados após auditoria de projetos externos em 2026-10-27. Nenhum código externo foi copiado. Consulte `references/PROVENANCE.md` para commits, licenças, decisões e limites.

## Saída

Prefixe o resultado com `[GAMB-SESSION-OBSERVABILITY]` e informe:

- fontes consultadas;
- classificação de evidência;
- estado observado;
- dados indisponíveis;
- riscos ou leituras recusadas;
- próxima ação única.
