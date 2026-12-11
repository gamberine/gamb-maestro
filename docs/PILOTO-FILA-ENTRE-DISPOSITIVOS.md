# Piloto: tarefas entre dispositivos

O painel mantém os fluxos atuais e ganha blocos recolhíveis, uma área de rascunho local e a chamada explícita ao atualizador existente. O rascunho piloto é do painel local; ainda não é a lista de anotações da conta.

O núcleo tem um receptor independente do editor para o primeiro teste de conectividade. O ticket contém apenas ID da tarefa, dispositivo, workspace cadastrado, horário inicial, prazo e o tipo connectivity-check. Não carrega comandos, credenciais, caminhos, URLs de projeto, diffs ou instruções para um modelo. Esse tipo de tarefa confirma que o executor recebeu a instrução e que o workspace está autorizado; não executa IA nem altera o projeto.

O cliente só faz chamadas HTTPS de saída a um endereço explicitamente provisionado. O serviço central ainda precisa autenticar, vincular o token ao dispositivo e à conta, expor POST /dispatch/pull e POST /dispatch/ack, persistir a fila até confirmar o recibo e deduplicar recibos pela identidade do dispositivo e pelo ID da tarefa. Não há broker público, integração com FortiToken ou configuração de inicialização automática neste piloto.

O executor local registra antes de confirmar. Se a conexão cair depois do registro, um novo recebimento reenvia o mesmo resultado. Se houver interrupção entre os registros, a tarefa não é tratada como concluída nem repetida silenciosamente. Use uma única instância por dispositivo e um diretório de estado privado da conta do executor. Atrasos de consulta recomendados começam em um minuto e chegam a quinze em caso de falha. A janela de rede autorizada não é contornada.

Próximos aceites: broker privado e identidade por dispositivo, teste entre dois ambientes autorizados (incluindo reinício e indisponibilidade), permissão para execução em segundo plano, integração de tarefas agendadas no painel e validação do atualizador no editor antes de qualquer release estável. Não usar este piloto para dados do Tribunal sem aprovação do ambiente.


O receptor pode ser preparado com node scripts/build-dispatch-agent.mjs. Use o artefato de teste outputs/maestro-dispatch-agent.cjs com --once ou --watch, somente em ambiente aprovado. O executor exige Node.js 22, endereço HTTPS do broker, credencial de dispositivo fornecida pelo ambiente, ID de dispositivo, IDs de workspaces autorizados e pasta local reservada. A instalação como processo de segundo plano, ACLs e identidade de serviço são requisitos de homologação, não são configurados pelo script.

A sincronização anterior de metadados pelo Settings Sync fica desativada por padrão neste piloto. O usuário só deve habilitá-la em perfil e ambiente onde o compartilhamento seja permitido. Isso não habilita execução remota nem substitui a fila do Maestro.
