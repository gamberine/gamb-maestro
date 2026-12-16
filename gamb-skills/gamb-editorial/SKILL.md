---
name: gamb-editorial
description: Produz e revisa e-books, guias e materiais didáticos. Use para projetos editoriais e para o perfil Kindle/KDP.
---

# Gamb Editorial

O agente gamb-agent-editorial coordena pauta, autoria, produção e qualidade. Comece pelo objetivo do leitor, formato solicitado, idioma, fontes disponíveis e direitos de uso. Aproveite o briefing existente. Siga diretamente para a etapa pedida em trabalhos de revisão.

1. Ative o pacote de domínio versionado com `node ../gamb-maestro/portable.mjs activate editorial --project ID` a partir desta pasta. Para uma distribuição local, informe o caminho do pacote JSON depois de editorial. A ativação verifica o hash publicado no catálogo e guarda a revisão em cache.
2. Leia a etapa com `node ../gamb-maestro/portable.mjs read gamb-editorial pauta`. Use também autoria, producao ou qualidade. Passe o identificador do projeto e a tarefa para recuperar as lições aplicáveis. O executor declara as capacidades disponíveis usando --caps. Uma capacidade ausente deixa a execução dependente pendente.
3. Preserve uma fonte de texto e aplique o perfil Kindle para EPUB dinâmico. Para páginas fixas, confirme a necessidade pedagógica e a compatibilidade dos leitores. Use as capacidades compartilhadas de acessibilidade e reúso.
4. Entregue os arquivos com evidências por formato, procedência editorial e provas pendentes. Registre o resultado antes de retomar ou transferir a tarefa. A submissão ao KDP é uma operação separada.
