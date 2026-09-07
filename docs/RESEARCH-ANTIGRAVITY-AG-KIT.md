# Pesquisa aplicada — Antigravity Maestro e AG Kit

**Data:** 2026-09-04  
**Escopo:** ideias reutilizáveis no Gamb Maestro, riscos e fronteira de implementação.  
**Referências examinadas:** material visual fornecido pelo usuário, código-fonte dos dois repositórios e documentação oficial dos fornecedores.

## Veredito

Os dois projetos são úteis, mas em camadas diferentes:

- **Antigravity Maestro** é a melhor referência de produto para painel de providers, contas, quotas, consumo e gateway local.
- **AG Kit** é a melhor referência de operação para regras, skills, workflows, validação, atualização com merge e empacotamento para Antigravity.
- Nenhum deles deve ser incorporado integralmente. O primeiro usa endpoints internos do Google; o segundo foi produzido como toolkit genérico e precisa de um contrato embutido no nosso workspace.

O desenho resultante mantém o **Codex como condutor**, coloca **Google Antigravity como primeiro worker externo a provar** e exige consentimento antes de qualquer fallback pago.

## O que foi comprovado no código

### Antigravity Maestro

Snapshot analisado: `husamettinulutas/antigravity-maestro` em `a98a1a6cd672a010b6f37cbd534e9381032c7c65`, versão 1.0.9.

Padrões aproveitáveis:

1. catálogo separado de provider, conta e modelo;
2. quotas agrupadas por família de modelos;
3. amostras separadas de quota e consumo de tokens;
4. histórico limitado e deduplicação de snapshots invariáveis;
5. lease por conta, limite de concorrência, cooldown e espera máxima;
6. gateway apenas em loopback com autenticação;
7. backup e restauração antes de alterar configurações de outras ferramentas;
8. rotas compatíveis com Messages, Responses e Chat Completions;
9. painel que expõe estado e não apenas resultado final.

Risco crítico: a integração Google chama endpoints `v1internal` de Cloud Code, envia cabeçalhos que se identificam como cliente Antigravity e administra várias contas para rotação. Isso cria risco de quebra, suporte e termos. A arquitetura pode copiar os **padrões**, mas o núcleo do Gamb Maestro não deve depender dessa técnica.

Fontes: [repositório Antigravity Maestro](https://github.com/husamettinulutas/antigravity-maestro), [documentação oficial de extensões do Antigravity](https://www.antigravity.google/docs/ide/extensions/), [uso e quotas no CLI oficial](https://antigravity.google/docs/cli/commands/usage), [Termos do Google](https://policies.google.com/terms?hl=en-US).

### AG Kit

Snapshot analisado: `vudovn/ag-kit` em `549ba3dc2eb1d40fccb5b6d792eba4101c80cd69`, release 2026.8.31.

Padrões aproveitáveis:

1. `.agents/` como contrato portável de regras, agentes, skills e workflows;
2. manifestos com SHA-256 e atualização por merge de três vias;
3. doctor por fases: descoberta, MCP, hooks, orquestração, plugin e validação;
4. gate de comandos destrutivos;
5. empacotador reprodutível de plugin Antigravity;
6. separação entre pesquisa, síntese, implementação e verificação;
7. memória em arquivos pequenos e roteamento progressivo de contexto.

Adaptação necessária: o doctor original pressupõe que o workspace contenha o monorepo completo do AG Kit (`cli/`, `web/`, versões e documentos de distribuição). O Gamb Maestro usa agora uma declaração explícita dos arquivos e fontes de versão que realmente pertencem a ele.

Fontes: [repositório AG Kit](https://github.com/vudovn/ag-kit), [pacote npm](https://www.npmjs.com/package/@vudovn/ag-kit), [plugins oficiais do Antigravity](https://www.antigravity.google/docs/plugins).

## Leitura crítica do carrossel

| Afirmação/ideia | Aproveitar? | Tratamento no Maestro |
|---|---:|---|
| “Modelo caro planeja; barato executa” | Sim, como heurística | Roteamento por capacidade e risco, não apenas preço. Decisão irreversível sobe ao condutor. |
| “Não repassar saída bruta” | Sim | Worker devolve envelope curto com resultado, evidências, arquivos e bloqueios. |
| Contexto isolado por subagente | Sim | Entrada mínima e saída limitada; estado durável vai para checkpoint/arquivo. |
| Prefixo estável para cache | Sim | Prompt-base versionado; dados voláteis no fim. Não inventar economia quando o provider não expõe cache. |
| Limite de profundidade, tokens e saída | Sim | Guardas obrigatórias antes de delegação recursiva. |
| Uma assinatura equivale a API ilimitada | Não | Assinaturas têm políticas, janelas e superfícies suportadas. Não automatizar fora dos termos. |
| Rodar “zero chaves de API” por OAuth de produto | Somente oficialmente | OAuth autorizado e SecretStorage; nunca extrair cookie ou refresh token de outro aplicativo. |
| Rotacionar contas para continuar após quota | Não no núcleo | Pode caracterizar contorno de limite. Failover ocorre entre providers autorizados, não entre identidades para burlar quota. |

## Modelos e planos citados

- **Google Antigravity:** há produto e superfícies oficiais, inclusive extensão/CLI, modelos e comando de uso. É a primeira prova recomendada.
- **GLM:** existem API e modelos gratuitos específicos, como GLM-4.7-Flash; GLM-5/5.1 e o Coding Plan são pagos. Portanto “GLM grátis” precisa nomear exatamente o modelo e a franquia. Fontes: [modelos Z.AI](https://docs.z.ai/guides/overview/overview) e [preços Z.AI](https://docs.z.ai/guides/overview/pricing).
- **Hermes:** Hermes Agent é um agente open source que conecta vários providers; não é por si só uma franquia de inferência gratuita. Pode ser estudado como worker/gateway e sistema de skills. Fonte: [documentação Hermes Agent](https://hermes-agent.nousresearch.com/docs/).
- **Claude Fable 5 e Opus 5:** são modelos reais atuais, mas não constituem automaticamente uma faixa gratuita. Devem entrar como opções caras de planejamento/revisão somente quando o plano e a superfície de uso forem confirmados. Fontes: [Fable 5](https://www.anthropic.com/news/claude-fable-5-mythos-5?type=company) e [Opus 5](https://www.anthropic.com/news/claude-opus-5).

## Backlog absorvido

### Agora

- contrato de catálogo e política de roteamento;
- bloqueio de fallback pago sem consentimento;
- tipos de consumo com evidência e origem;
- painel VS Code com estado honesto;
- AG Kit validável em modo embutido;
- skill Maestro capaz de administrar uma unidade de trabalho.

### Próxima prova

- descobrir a superfície oficial disponível do Antigravity no computador;
- coletar apenas quota/uso documentado;
- persistir amostras locais sem prompt ou resposta;
- apresentar conta/modelo/renovação com fonte e horário;
- testar cooldown e indisponibilidade sem rotação de identidades.

### Depois

- adapter GLM-4.7-Flash, se a conta e os termos confirmarem gratuidade;
- Hermes como worker opcional ou referência de gateway, não como “API grátis” presumida;
- telemetria agregada por sessão;
- leases, concorrência por provider e orçamento por tarefa;
- gateway local autenticado somente se houver mais de um consumidor real.
