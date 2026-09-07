# Histórico filtrado e direção da skill REV.08

## Linha evolutiva relevante

1. **V13 — visão ampla:** extensão VS Code com equipe de agentes, contexto selecionado, adapters e failover dinâmico.
2. **V14 — contenção:** foram implementados apenas `DesignSystemLoader` e `ExecutionGuard`; telemetria, scheduler e escolha inteligente ficaram explicitamente fora.
3. **Especificação Dev 2.0:** reduziu o começo a sessão, painel e métricas rastreáveis, com privacidade local e origem da medição.
4. **AG Kit 2026.8.31:** trouxe regras, skills, workflows, doctor, hooks e plugin Antigravity, mas foi copiado sem o contrato raiz necessário para rodar neste workspace.
5. **Pesquisa Antigravity:** confirmou o painel de providers/quotas como direção de produto e definiu Antigravity como primeira integração, sem incorporar endpoints internos.

## O que a skill anterior fazia bem

- orientava pelo repositório, Git, `AGENTS.md` e `docs/STATUS.md`;
- escolhia uma única disciplina;
- carregava só uma referência;
- exigia unidade pequena, validação e fechamento preciso;
- preservava regras de valor e segurança do RHiD.

## Lacuna que a REV.08 resolve

A skill era um roteador manual: escolhia uma trilha, mas não mantinha um ciclo operacional da tarefa. A revisão nova precisa administrar:

- identidade e objetivo da unidade;
- estado (`intake`, `ready`, `running`, `paused`, `verification`, `done`, `blocked`);
- critérios de aceite e validações;
- orçamento e política de provider;
- checkpoint e evidências;
- próximo passo único;
- distinção entre conclusão local, Git, publicação e produção.

## Fronteira da revisão

A REV.08 administra a tarefa e produz/atualiza `docs/STATUS.md`; ela não implementa sozinha um daemon, painel gráfico de filas ou integração paga. Quando o host oferece agentes, a skill pode planejar delegação, mas deve obedecer as permissões e limites do ambiente atual.

## Próximo nível

O painel VS Code passa a ser a representação dessa administração: providers, estado, consumo, bloqueios e retomada. A primeira fatia já criada mostra o catálogo e a prioridade Antigravity; a próxima conecta um coletor oficial e substitui “não coletado” por evidência real.
