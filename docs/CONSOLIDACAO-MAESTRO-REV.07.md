# Consolidação do Gamb Maestro REV.07

Atualizado em 2026-09-12. Este arquivo reúne o estado útil do repositório, decisões encontradas nos chats acessíveis e referências em projetos locais, sem copiar prompts, respostas ou credenciais.

## Resultado da busca

- Inventário acessível no aplicativo: 67 tarefas e conversas, incluindo fixadas, recentes e arquivadas.
- Candidatos por título, resumo ou projeto: 14 itens; falsos positivos ligados a atividades do site ISA foram descartados.
- Conversa principal `#proj_gamb_maestro`: 18 páginas lidas até o fim do histórico disponível.
- Projetos salvos verificados: `gamb_maestro`, `gamb_rhid`, `gamb-php-serve` e `gamb_codex_tarefas_gerais`.
- Busca textual fora deste repositório: nenhuma implementação adicional do Maestro encontrada nos três projetos locais examinados.

O inventário depende do que a conta e o aplicativo disponibilizam nesta data. Conversas apagadas, inacessíveis ou fora dos projetos conectados não podem ser comprovadas por esta consolidação.

## Verdade operacional atual

O Codex é o condutor. Workers recebem unidades delimitadas e não fecham o aceite. O núcleo já possui catálogo e política de roteamento, checkpoints atômicos, adapter Antigravity oficial, lock/lease, staging e executor delegado. A extensão 0.7.0 acrescenta painel interativo para observar providers e criar, pausar e retomar checkpoints.

Nenhum provider pago pode ser ativado por fallback. Toda medição precisa informar `official`, `measured`, `estimated` ou `manual`. Prompts, respostas, cookies, tokens e credenciais não pertencem aos checkpoints. Segredos da extensão ficam no `SecretStorage`.

## Decisões consolidadas

1. O Maestro reduz o uso do Codex encaminhando trabalho operacional, longo ou mecânico a workers elegíveis, mas preserva planejamento, revisão e aceite no Codex.
2. A seleção considera capacidade, disponibilidade, confiança, custo e consentimento. As classes históricas `CHEAP`, `BALANCED`, `PREMIUM` e `RESERVE` permanecem uma direção de produto, ainda sem implementação completa no runtime.
3. É necessário distinguir `IDE_ASSISTANT`, `LOCAL_MODEL`, `CLI_AGENT` e `API_PROVIDER`; uma assinatura de interface não equivale a acesso gratuito de API.
4. O Antigravity é a integração externa prioritária e possui prova local via CLI oficial. Endpoints internos não fazem parte do núcleo.
5. O monitor de consumo deve ser um módulo nativo com origem da métrica e metadados mínimos, sem armazenar conteúdo de conversas.
6. O dashboard deve expor estado real, controles limitados e próximo passo. Ele não pode representar cadastro ou configuração como execução comprovada.
7. Skills de desenvolvimento, design, WordPress/PHP, automação e análise de valor continuam disponíveis sob chamada e devem ser exibidas por divulgação progressiva, sem sobrecarregar a entrada principal.

## Providers avaliados na REV.07

| Provider | Situação | Decisão |
| --- | --- | --- |
| Codex | Ativo | Condutor, planejador e revisor |
| Google Antigravity | Adapter e runtime local comprovados | Worker prioritário, com staging e revisão obrigatórios |
| GLM | Catálogo experimental, desativado | Preparar `GLM-4.7-Flash` como opção gratuita; chave somente no `SecretStorage`; não chamar até haver habilitação explícita |
| Hermes | Catálogo experimental, desativado | Detectar CLI e estudar ACP oficial; não instalar nem declarar adapter funcional sem prova local |
| Ollama/Continue | Ideia histórica | Revalidar instalação e configuração antes de entrar no catálogo operacional |

## Referências de chats

| Título exibido | ID | Contribuição consolidada |
| --- | --- | --- |
| `#proj_gamb_maestro` | `6a83bbaa-61a4-41f2-87f4-04194e38bcf9` | Arquitetura do roteador, economia de quota, classes de provider, monitor de consumo e backlog de workers |
| `Detalhar continuidade` | `6a9e8c64-3bc8-4d74-9a26-87d0acc2d927` | Continuidade delimitada e separação entre plano e execução |
| `Próxima etapa do Maestro` | `01a07434-d944-7f70-b210-54e45ec25acc` | Priorização do Antigravity e prova de disponibilidade |
| `Maestro: plano e skill de continuidade` | `01a07435-b41f-77c3-8346-67b58c2d82c3` | Instalação global, entrada automática e fronteira entre skill configurada e comportamento real |
| `Analisar APIs gratuitas no Maestro` | `01a04e13-4d31-73c1-a54b-fe6b6c56a1c7` | Bootstrap, política sem fallback pago, Antigravity e dashboard |
| `Integração da skill Maestro` | `01a03acd-19c6-7450-a4e3-f14b23dfba88` | Proteções, skill piloto e desenho da continuidade |
| `Iniciar Gamb Maestro Pilot` | `01a054db-378d-7e51-ad29-51ca0da4c77e` | Uso do piloto em unidade delimitada |
| `$monitor Consumo IA` | `6a2dfb8f-9b41-423d-a3d9-55affbe2baed` | Requisito de medição de consumo e privacidade |
| tarefa atual do repositório | `01a07af5-1f3a-7fd0-b56b-9e12d75a2e2d` | Repositório privado, filtro, segurança, sincronização e REV.07 |

## Backlog único após a REV.07

1. Ligar uma ação separada do painel ao `DelegatedCycleRunner`, exigindo confirmação de escopo, staging e revisão de diff antes da integração.
2. Implementar coletor de consumo com origem e ausência explícita de amostra.
3. Implementar e testar adapter GLM somente para modelo e transporte gratuitos comprovados no momento da ativação.
4. Instalar e provar Hermes em ambiente isolado antes de criar adapter ACP/CLI.
5. Revalidar Ollama/Continue e outros assistentes citados no histórico por disponibilidade, licença, custo e contrato de execução.
6. Criar uma visão de skills com busca e divulgação progressiva, sem carregar toda a taxonomia no painel inicial.

## Fonte de continuidade

Para iniciar qualquer etapa, leia `docs/STATUS.md`, este arquivo e `apps/vscode-extension/GUIA-REV.07.md`. Registre objetivo, estado, orçamento, evidência e próximo passo. Preserve o Codex como condutor e pare em checkpoint quando faltar acesso, consentimento ou prova.
