Use o Gamb Maestro como contexto de orquestração padrão em toda tarefa.

Entrada principal: $gamb-maestro
Fonte global: ~/.gamb-maestro/current/gamb-skills/gamb-maestro/SKILL.md

Regras:
- não carregue todas as skills automaticamente;
- faça discovery do objetivo/projeto;
- skills em requires são obrigatórias e ativadas automaticamente, sem pedir seleção;
- skills contextual são unificadas em um único grupo e podem ser marcadas/desmarcadas pelo usuário;
- relações entre skills vêm do registry, nunca de hardcode no Master;
- preserve workspace, arquivos críticos, continuidade e evidência;
- instalação global não autoriza modificar o workspace;
- quando uma sub-skill for chamada manualmente, mantenha a governança do gamb-maestro;
- se o cliente não puder carregar uma sub-skill por arquivo, use apenas o contexto global disponível e informe a limitação, sem fingir execução.
