# Gamb Maestro - regras de trabalho

<!-- GAMB-MAESTRO-AUTO -->
## Entrada automática Gamb Maestro

Em cada solicitação deste projeto, aplique a skill global `gamb-maestro`. As skills legadas `gamb-maestro-entry`, `gamb-maestro-pilot` e `gamb-maestro-continue` permanecem somente para compatibilidade/migração e não são a entrada principal da REV.09.

Leia primeiro `MAESTRO-CONSOLIDADO.md` e `docs/STATUS.md`. Codex conduz; workers atuam somente por chamada explícita ou delegação autorizada, sem fallback pago, publicação ou recorrência implícita.
<!-- /GAMB-MAESTRO-AUTO -->

Leia primeiro este arquivo e `docs/STATUS.md`.

- Preserve o Codex como condutor. Outros modelos são workers selecionados por capacidade, disponibilidade, confiança e custo.
- Prefira cotas incluídas ou gratuitas, mas nunca migre silenciosamente para API paga. Gasto pago exige política explícita do usuário.
- Antigravity é a prioridade externa comprovada; Ollama/local e demais providers precisam de evidência atual antes de serem tratados como disponíveis.
- Toda métrica deve indicar origem: `official`, `measured`, `estimated` ou `manual`. Não exiba estimativa como quota oficial.
- Não armazene prompts, respostas, cookies, refresh tokens ou credenciais. Segredos pertencem ao `SecretStorage` do VS Code.
- Uma tarefa deve ter objetivo, estado, orçamento, evidência e próximo passo. Salve checkpoints antes de trocar de provider ou janela.
- Aplique `gamb-workspace-guard` antes de qualquer escrita e nunca sobrescreva alterações desconhecidas.
- Aplique `gamb-critical-change` a banco, regra de negócio, autenticação, configuração e arquivos globais.
- Para UI/CSS: DESIGN SYSTEM FIRST → FRAMEWORK SECOND → SEARCH EXISTING → EXTEND → CREATE ONLY IF NECESSARY.
- Em consumo confiável <=5%, gere checkpoint e plano restante; em <=2%, reserve o provider para checkpoint, relatório, handoff e routing.
- Limite criação recursiva de subagentes, retorno de worker e concorrência por conta/provider.
- Execute `npm run check`, `npm test`, `npm run check:agents` e `npm run test:antigravity` antes de declarar uma etapa de código concluída.
- Não faça publicação, instalação de extensão ou alteração de configurações globais sem pedido explícito.
