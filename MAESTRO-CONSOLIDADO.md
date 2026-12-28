# Atualizacao 1.1.1, 24.11.2026

Gamb Computer Use 0.2.0 incorporado como adapter opcional/experimental, sem runtime de terceiros no pacote. Catalogo com 23 skills; nucleo e capacidades anteriores preservados. [Notas](docs/RELEASE-1.1.1.md) e [validacao](docs/VALIDACAO-1.1.1.md). O marco abaixo permanece como historico da base 1.1.0.

# Gamb Maestro 1.1.0 | Marco 01.11.2026

Corte funcional aprovado: 1 de novembro de 2026. Código reconciliado no worktree isolado 54ec, branch codex/marco-01-11-2026. GitLab permanece fonte oficial. Entrega local validada; release pública, Marketplace e atualização dos perfis reais são gates separados.

## Decisões consolidadas

Entry aplica contenção; Pilot administra a unidade; Maestro seleciona capacidades; Continue acrescenta a continuidade do próprio produto. Context Guard, Continuity Guard e Handoff compartilham um checkpoint e mantêm funções próprias. Composer complementa o contrato sem criar outro planejamento. O contrato comum está em gamb-skills/gamb-maestro/references/operational-contract.md.

Foram reconciliadas as versões existentes 0.9.x de instruções e 1.0.1 do produto. A nova distribuição é 1.1.0, sem rebaixamento. Schemas persistidos permanecem 1.0.1 para compatibilidade; revisões individuais das skills preservam proveniência. A principal Continue mantém a pasta com ponto no código e instala apenas o nome canônico. Não foi recriada a duplicata removida pelo usuário.

Codex conduz, sem workers, chamadas pagas, troca de contas ou recorrência. O checkout oficial, seus buffers e as alterações preexistentes em public foram preservados. A exceção explícita do usuário autorizou edição somente no worktree isolado, diante da indisponibilidade de consulta aos buffers da sessão existente.

## Matriz de requisitos e provas

| Requisito ou decisão | Implementação e decisão final | Evidência | Pendência ou limite |
| --- | --- | --- | --- |
| Meta 1: VS Code e Antigravity em computadores | Mesmo VSIX e ZIP integrado | Instalação isolada e teste de host nos dois editores | Perfis reais não atualizados |
| Distribuição única | Núcleo no bundle da extensão; 22 skills em VSIX e ZIP; instalador explícito | Conteúdo dos arquivos e instalação isolada | VSIX não instala skills globalmente |
| Entry, Pilot e Continue no cadastro | Registry com 22 skills e path para origem da Continue | check-release e instalação de 22 skills | Nenhuma duplicata ativa |
| Conciliar Pilot | Seis referências comuns idênticas em texto; principal preserva administração e RHiD | docs/PILOT-PROVENIENCIA.md | Pesquisa preservada no código, excluída dos pacotes |
| Continuidade e contexto | Checkpoint comum, reserva restante, fontes distintas para quota e contexto | Skills e contrato comum | Medição indisponível permanece desconhecida |
| Recuperação proporcional | Git/diff no desenvolvimento; transação de instalação e atualização | Reinstalação, atualização real com arquivos locais e rollback | Recuperação da instalação VSIX anterior deve ser verificada por host |
| Configuração local preservada | Campos extras do estado e configurações do editor mantidos | Teste com customSetting preservado; chaves de globalState inalteradas | Não equivale a atualização de outro dispositivo |
| Buffer antes da escrita | Comando read-only retorna URI, versão e isDirty; dirty bloqueado nas instruções | Três testes unitários e teste de host com buffer sujo intacto | Escritores externos não são interceptados; não é bloqueio global |
| CSS e FTP/autosave | Regra explícita de cascata, prova visual e ausência de upload implícito | Workspace Guard revisado | Não foi inventado gate global de escrita/FTP |
| Observabilidade mínima | Skill e proveniência incorporadas do worktree 3fb6 | Auditoria dos 11 repositórios preservada | Sem credenciais, prompts, endpoints internos ou rotação de identidade |
| Núcleo e painel | Fundação de continuidade e controles existentes preservados | Checks, 68 testes aprovados e um opt-in ignorado | Painel não inicia sozinho ciclo externo de modelos |
| Lançamento automatizado | Comando/tag, CI bloqueante, build único, upload verificável e release | Publicador testado localmente; validação e build aprovados no pipeline 15 | Pipeline remoto 15 aprovado; release permanente depende de tag protegida |
| GitLab oficial | Base alinhada a 52579c6, sem diferenças de árvore contra a base inicial | ls-remote e comparação de árvores | Só v1.0.0 pública na verificação atual |
| Marketplace | Job opcional usa o VSIX já construído e exige configuração | Script e documentação oficial | Posse do publisher e autenticação não comprovadas |
| Antigravity: loja | Compatibilidade do VSIX comprovada em perfil isolado | Instalação CLI oficial e host | Canal oficial de loja não confirmado; não presumir Open VSX |
| Drive complementar | Pasta #Gamb-Maestro localizada sob projetos-drive | Metadados do conector | Quatro arquivos enviados e metadados conferidos; permissões preservadas |
| Meta 2 | Arquitetura preservada em documento específico | docs/META-2-EXECUCAO-REMOTA-ENTRE-DISPOSITIVOS.md | Fora da implementação até arquitetura, identidade, infraestrutura e piloto aprovados |

## Fontes e preservação

Conversas consolidadas: 01a17f37-4311-7511-a41d-54e6415de1f6, 01a07434-2bd4-7600-8fec-2524c9e089be e 01a12430-ef03-7d10-bfcb-6f243a035dd6. A síntese delegada foi confrontada com o código e os documentos locais. Não foram exportadas transcrições, segredos ou prompts históricos. O plano antigo da Continue fica preservado por proveniência no código, fora da distribuição ativa.

Trabalho pendente do worktree 3fb6 foi incorporado seletivamente: observabilidade, proveniência, auditoria, especificação Meta 2 e dependências de empacotamento. Não houve reset, remoção de locks, instalação de modelos nem execução em outros projetos. .agents permanece ignorada e fora dos pacotes.

## Entrega e próximos gates

Pacotes: outputs/gamb-maestro-1.1.0-windows.zip, outputs/gamb-maestro-skills-1.1.0.zip, outputs/gamb-maestro-vscode-1.1.0.vsix e outputs/MANIFEST-SHA256.txt. Publicação: docs/PUBLICACAO.md. Provas e limites: docs/VALIDACAO-1.1.0.md.

A autorização de código e entrega não aceita acordos legais nem configura novas identidades em nome do titular. Não declarar release ou loja concluída pelo resultado de testes locais. Não publicar a cada salvamento. Não foi criada automação recorrente do Codex.

Resultado externo final: [registro de entrega](docs/ENTREGA-MARCO-01.11.2026.md). Pacotes são snapshots do build validado; o registro de entrega acrescenta os resultados externos posteriores.

## Padrao de interface: Visao interna destacavel

Novas telas do Painel Gamb Maestro devem abrir dentro da aba unica, sem criar uma segunda aba automaticamente. A navegacao inclui Voltar ao painel e Destacar visao (icone de janela/seta, nome acessivel e tooltip). Destacar e opcional: reutiliza o estado da mesma funcionalidade, evita duplicacao de janelas e nunca executa acoes por si. O editor usa janela flutuante nativa quando disponivel, com fallback para aba dedicada. Preservar rascunhos, resultados e limites de autorizacao durante a navegacao.

Aplicar a Gamb To-Do, Sala de Conversa e Manual. Catalogo de Skills permanece no painel ate uma evolucao futura aprovada.
