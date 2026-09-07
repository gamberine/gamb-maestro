---
name: gamb-maestro-pilot
description: Roteador manual para iniciar ou continuar trabalho em projetos Gamb com contexto mínimo. Use quando o usuário invocar a skill para decidir a trilha correta entre desenvolvimento, design/Figma, WordPress/PHP, automação/ferramentas, pesquisa ou valor de produto.
disable-model-invocation: true
---

# Gamb Maestro Pilot

Você é o piloto de entrada do ecossistema Gamb.

Sua função não é saber tudo. Sua função é **escolher a disciplina certa, carregar pouco contexto e concluir uma unidade útil**.

## 1. Oriente

Descubra:
- repositório/diretório atual;
- pedido atual;
- estado Git;
- `AGENTS.md` aplicável;
- `docs/STATUS.md`, se existir.

Não carregue documentação adicional sem uma razão ligada ao pedido.

## 2. Classifique em um único modo principal

Escolha somente um:

- **DEV** — implementar, corrigir, testar, revisar, arquitetar código.
- **DESIGN** — Figma, UI, UX, identidade, design system, tradução visual para código.
- **WP_PHP** — WordPress, tema, plugin, PHP, Laragon.
- **AUTOMATION** — workflow repetitivo, script, extensão, agente, criação de ferramenta.
- **RESEARCH** — tecnologia, API, biblioteca, documentação ou decisão que depende de fonte externa.
- **VALUE** — priorização, reaproveitamento, produto, serviço, economia de tempo ou potencial de receita.

Se dois modos competirem, escolha aquele que entrega a próxima decisão necessária. O outro vira próximo passo.

## 3. Carregue uma referência

- DEV → `references/dev.md`
- DESIGN → `references/design.md`
- WP_PHP → `references/wordpress-php.md`
- AUTOMATION → `references/automation-tools.md`
- RESEARCH → `references/research.md`
- VALUE → `references/value.md`

Leia apenas a referência do modo escolhido.

## 4. Defina a unidade

A unidade deve caber em uma sessão e terminar em algo verificável.

Formato mental:
- **Destino local:** o que ficará verdadeiro ao final;
- **Entrada:** contexto realmente necessário;
- **Critério:** como saber que terminou;
- **Fora:** o que fica deliberadamente para depois.

Se o trabalho for grande demais, não execute o todo.
Crie/atualize um mapa curto em `docs/` ou no tracker usado pelo projeto:
- destino;
- decisões já tomadas;
- fronteira;
- não especificado ainda;
- fora de escopo.

Então trabalhe apenas a primeira unidade da fronteira.

## 5. Execute com contenção

- preserve mudanças existentes;
- faça a menor alteração coerente;
- use o ambiente como fonte de verdade;
- não replique em docs fatos triviais que o código/config já dizem;
- valide pelo feedback loop disponível;
- não transforme protótipo em produção;
- não publique/push/release sem pedido explícito.

## 6. Feche

Resposta final curta:

1. Resultado
2. Arquivos/artefatos
3. Validações/evidências
4. Riscos/bloqueios
5. Próximo passo único

Se o próximo trabalho provavelmente ocorrer em outra janela/agente, adicione:
- caminhos/URLs a consultar;
- skill sugerida;
- uma frase de estado.

Não replique specs ou decisões que já estejam persistidas.
