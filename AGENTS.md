# Gamb Maestro — regras de trabalho

Leia primeiro este arquivo e `docs/STATUS.md`.

- Preserve o Codex como condutor. Outros modelos são workers selecionados por capacidade, disponibilidade, confiança e custo.
- Prefira cotas incluídas ou gratuitas, mas nunca migre silenciosamente para API paga. Gasto pago exige política explícita do usuário.
- Antigravity é a prioridade atual de integração. Use somente interfaces oficiais ou documentadas no núcleo; adaptações de endpoints internos ficam isoladas como experimento descartável.
- Toda métrica deve indicar origem: `official`, `measured`, `estimated` ou `manual`. Não exiba estimativa como quota oficial.
- Não armazene prompts, respostas, cookies, refresh tokens ou credenciais. Segredos pertencem ao `SecretStorage` do VS Code.
- Uma tarefa deve ter objetivo, estado, orçamento, evidência e próximo passo. Salve checkpoints antes de trocar de provider ou pausar.
- Limite criação recursiva de subagentes, retorno de worker e concorrência por conta/provider.
- Execute `npm run check`, `npm test`, `npm run check:agents` e `npm run test:antigravity` antes de declarar uma etapa concluída.
- Não faça push, publicação, instalação de extensão ou alteração de configurações globais sem pedido explícito.
