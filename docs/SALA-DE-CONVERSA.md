# Sala de Conversa do Gamb Maestro

O Maestro coordena a conversa e o Codex assume a responsabilidade técnica pela decisão. Cada participante recebe o objetivo e as mensagens pertinentes à sua fase. O painel mostra autoria, modelo e mensagens referenciadas.

## Primeira entrega

A sala abre pelo Painel Gamb Maestro ou pela paleta de comandos. Codex conduz de dois a quatro participantes no total. Gemini, Claude e Ollama são os colaboradores disponíveis no piloto. Selecione quem entra, informe os IDs de modelos disponíveis nas contas correspondentes e confirme a rodada.

1. O Codex abre a conversa com perguntas e critérios.
2. Os colaboradores apresentam propostas independentes.
3. Cada colaborador que respondeu revisa uma contribuição de outro modelo. Com dois participantes, o colaborador revisa a abertura do Codex à luz da própria proposta.
4. O Codex recebe as propostas, revisões e falhas registradas. Ele decide ou declara a condição que impede decidir. A interface permite abrir a ata em um editor Markdown.

O registro fica na sala durante a sessão. A ata pode ser salva pelo editor. Cancelar interrompe o fluxo e futuras chamadas. Uma rodada sem revisão ou sem resposta final do Codex fica incompleta. Uma falha de provedor aparece na conversa e a rodada segue com os participantes que responderam quando ainda houver revisão possível.

## Arquitetura

A base do piloto é o [MR !6 do painel e da fila entre dispositivos](https://gitlab.com/gamberine/gamb-maestro/-/merge_requests/6), na revisão `3e35dd6d`. A V13 trouxe adaptadores multimodelo e SecretStorage. O painel 1.2.0 trouxe a eleição do condutor, os perfis e os checkpoints. A sala reutiliza o catálogo, as credenciais do perfil e o registro de adaptadores HTTP. A orquestração da rodada fica em `packages/core/src/conversation/model-room.ts`.

O Codex desta sala usa o modelo informado via OpenAI Responses API. Gemini e Claude usam as APIs dos respectivos provedores. Ollama usa o servidor local. As chamadas enviam o texto inserido e as respostas pertinentes. Cada rodada exige confirmação para enviar os dados e autorizar o possível custo, com até oito chamadas e 2.048 tokens de saída por chamada. Cota real, preço e disponibilidade dependem de cada conta. Turnos e resultados aparecem como texto. O piloto encerra a discussão com uma ata e mantém a execução do projeto no fluxo de tarefas do painel.

## Evolução prevista

- Integrar a ata ao checkpoint existente, com retomada explícita por projeto e controle sobre o conteúdo salvo.
- Homologar o Codex autenticado no editor e canais do Antigravity para participação na sala pelos perfis existentes.
- Permitir que cada participante use skills do catálogo conforme o seu papel. Servidores MCP expõem ferramentas e fontes de contexto ao Maestro, com permissões concedidas por tarefa.
- Validar uma rodada autenticada no VS Code e no Antigravity. Conferir escolha de modelos, cotas, interrupção durante uma chamada e recuperação de contexto.

## Referências do print

| Nome legível | Aplicação sugerida |
| --- | --- |
| Chief of Staff | Coordenação da rodada, atribuição de papéis e organização dos pareceres. |
| Anatomy | Investigar a estrutura de um projeto e preparar o contexto que os participantes recebem. |
| Teach | Explicar a decisão e registrar seus critérios no fechamento. |
| Marketing Psychology | Perspectiva opcional em tarefas de comunicação, UX e conversão. |
| Quinto item | O nome ainda não aparece no quadro enviado. |

As aplicações acima são interpretações para o Gamb Maestro; o quadro exibe os nomes, sem detalhar suas funções.
