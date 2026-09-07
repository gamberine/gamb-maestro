# Projeto: Gamb_extens_maestro_equipe_agentes
## Especificação Técnica e Arquitetura Consolidada (V13)

### 1. Visão Geral do Produto
Extensão nativa para o VS Code baseada na arquitetura do Agente Maestro. O objetivo principal é criar um ecossistema de subagentes especialistas que seja leve, resiliente, de baixo custo e com fricção zero para o usuário final.

### 2. Fundações Técnicas Principais

* **1. Interface e Estilização Nativa via CDN Git:** A interface (Webviews) carregará variáveis CSS, Google Fonts e ícones do Flaticon diretamente de uma CDN pública gratuita e segura (ex: jsDelivr integrada ao repositório GitHub de assets do usuário), garantindo customização total de layout sem pesar a extensão.
* **2. Terminal e Inputs Híbridos (Motor Bilíngue):** Aceita entrada de texto e áudio transcrito. O processamento de linguagem natural terá o português como idioma principal, mas contará com dicionário técnico em inglês integrado para reconhecer jargões de programação (ex: *deploy*, *state*, *commit*) sem distorções.
* **3. Injeção de Contexto Dinâmico (Design e Código):**
    * *Drag and Drop:* Suporte para arrastar e soltar arquivos de código, pastas ou arquivos de design exportados (HTML estruturado, imagens de layout JPEG/PNG ou JSON de protótipos do Figma/Stitch) direto na interface.
    * *Menus de Contexto:* Opção "Adicionar arquivo ao Maestro" no botão direito do Explorer e "Adicionar seleção ao Maestro" no editor de código.
* **4. Gestão de Estado, Resiliência e Failover Dinâmico:** Se o provedor principal falhar (Erro 429 - Rate Limit, Erro 500 ou estouro de tokens), o Maestro consulta o painel e migra o contexto imediatamente para outra LLM ativa. O agendamento de espera (leitura dinâmica dos cabeçalhos HTTP `retry-after` ou Backoff Exponencial) só será ativado se não houver nenhum modelo reserva disponível.
* **5. Seleção Dinâmica de Modelos e Controle de Provedores:** Lógica para alternar entre LLMs baseada no custo/complexidade da tarefa. A interface terá chaves comutadoras (*switches*) para o usuário ativar/desativar provedores específicos, controlando rigidamente o orçamento (ex: usar apenas modelos gratuitos ou específicos).
* **6. Arquitetura Multimodelos e Adaptadores (Wrapper):** Toda comunicação com IAs será feita por meio do padrão de projeto *Adapter*. A extensão suportará os modelos principais (Codex, Gemini, Claude) e estará pronta para receber novos modelos (Deepseek, Llama, Copilot) ou ferramentas de design/imagem (Stitch, geradores de assets). Alterações em APIs externas exigirão manutenção apenas no seu respectivo adaptador.
* **7. Armazenamento Seguro de Credenciais:** As chaves de API serão salvas de forma criptografada no sistema operacional do usuário utilizando o `context.secrets` (SecretStorage nativo do VS Code).
* **8. Pipeline de Fechamento e Deploy Automático (MVP1):** A cada sub-tarefa concluída, o sistema faz um commit automático. Ao finalizar a versão, realiza um commit de fechamento (ponto de corte), gera uma Tag Git, empacota a extensão em `.vsix` e faz o deploy na página do GitHub Pages, configurando o link para instalação direta no VS Code.

---

### 3. Roadmap de Execução (Próximos Passos)

* **Fase 1: Fundação e Estrutura Base (O Core)** -> Criar o repositório `Gamb_extens_maestro_equipe_agentes`, estruturar `package.json` com permissões e o `extension.ts` inicial.
* **Fase 2: Interface Visual e Conectividade** -> Criar a Webview com a CDN e o painel de chaves (SecretStorage).
* **Fase 3: Inputs Híbridos e Contexto** -> Implementar áudio bilíngue, drag & drop e menus de contexto.
* **Fase 4: Orquestração e Failover** -> Lógica do Maestro, troca dinâmica de modelos e automação de commits/deploys.