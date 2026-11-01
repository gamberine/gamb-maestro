# Administração de tarefa

Use este protocolo em toda execução da skill.

## Registro mínimo

Mantenha mentalmente ou no tracker já adotado:

- `id`: identificador curto e estável;
- `objetivo`: uma condição final observável;
- `estado`: `intake`, `ready`, `running`, `paused`, `verification`, `done` ou `blocked`;
- `escopo`: arquivos, sistemas e pessoas autorizados;
- `fora`: exclusões explícitas;
- `aceite`: critérios testáveis;
- `providerPolicy`: condutor, workers permitidos e se gasto pago foi autorizado;
- `budget`: limites de tempo, tokens, profundidade, concorrência ou custo disponíveis;
- `checkpoint`: última verdade persistida e ponto seguro de retomada;
- `evidence`: comandos, testes, fontes ou inspeções que sustentam o estado;
- `next`: um único próximo passo.

## Ciclo

1. **Intake** - extraia objetivo e autorização real do pedido.
2. **Ready** - resolva a próxima unidade, aceite e fora de escopo.
3. **Running** - execute a menor alteração coerente; atualize checkpoint em fronteiras.
4. **Paused** - use para limite, quota, espera externa ou falta de provider elegível; registre condição de retomada.
5. **Verification** - execute o feedback loop proporcional ao risco.
6. **Done** - somente quando todos os critérios da unidade estiverem provados.
7. **Blocked** - somente quando não houver ação segura dentro do escopo; diga qual entrada externa falta.

## Roteamento de providers

- Codex é o condutor padrão: interpreta objetivo, decide arquitetura, sintetiza e fecha.
- Workers fazem pesquisa delimitada, varredura, geração, teste ou transformação reversível.
- Se houver faixa incluída/gratuita elegível, ela precede API paga.
- API paga exige autorização/política explícita; se for a única opção e não estiver autorizada, pause.
- Integração experimental não entra em roteamento automático.
- Um worker pode solicitar decisão; não toma decisão irreversível pelo condutor.

## Delegação e contexto

- Delegue apenas unidades independentes e com saída definida.
- Não copie a conversa inteira quando um briefing curto resolve.
- Prefira apontadores para arquivos e evidências persistidas.
- Limite a resposta do worker e preserve achados extensos em artefato local quando autorizado.
- Não permita recrutamento recursivo ilimitado; respeite a capacidade real do host.

## Consumo e veracidade

Classifique cada medição como `official`, `measured`, `estimated` ou `manual`.
Registre coletor, versão e horário. Ausência de dado é `indisponível`, nunca zero.
Não presuma que assinatura, OAuth ou interface humana autoriza automação, scraping
ou multiplexação de contas.

## Fechamento

Atualize `docs/STATUS.md` quando existir e responda com:

1. resultado;
2. artefatos;
3. validações/evidências;
4. riscos/bloqueios;
5. próximo passo único.

Separe local, Git, publicação e produção.
