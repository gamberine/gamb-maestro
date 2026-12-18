# Audit Safe × Gamb WP Static Guard

Comparação estática com o [código do Static Guard em 28ba219](https://github.com/gamberine/gamb-wp-static-guard/tree/28ba219a13438df14b7442ba7e1bac2bb914e023). Não houve acesso a portais, varredura ou inferência sobre versão instalada.

| Controle da Audit Safe | Cobertura no Static Guard | Decisão |
|---|---|---|
| HTML da origem e do pacote | O auditor interno inspeciona o HTML e identifica saídas de erro, indicadores sensíveis e referências internas residuais. O gate final preserva a entrega anterior em caso de bloqueio. | Manter a validação já existente; não duplicar regras e não equiparar marcação de tecnologia a uma exploração confirmada. |
| Evidência do lote e arquivos indevidos | A auditoria do destino registra ambiente, data, manifesto e SHA-256; identifica arquivos suspeitos sem abrir backups, logs ou configurações. | Reutilizar os identificadores para correlacionar evidências do mesmo lote. |
| Integridade de CSS e JavaScript | A publicação aplica SRI aos recursos previstos na política. Na revisão manual do destino, a conferência por amostragem no código comparado verifica o CSS local. | Prioridade: estender a mesma revisão defensiva aos scripts locais vinculados, sem executar JavaScript, sem buscar origens externas e preservando limites e distinção entre falha e não verificado. |
| Cabeçalhos, certificado e F5 | A auditoria do destino tem amostragem HTTP e verifica, entre outros, CSP, HSTS, MIME e exposição de versão. O código não confirma WAF a partir dos cabeçalhos. Não avalia configuração efetiva de Apache/Nginx nem regras F5. | Mostrar as evidências disponíveis; manter certificado e configuração F5/Apache/Nginx com a Infra quando dependem do terminador ou do host. |
| ZAP, Nuclei e relatórios WAS | O conector Tenable lê somente relatório já existente, associa escopo e data e armazena resumo sanitizado; Cymulate permanece não verificado. Não foi identificado conector ZAP, Nuclei ou F5 na revisão. | Se for útil, aceitar evidências sanitizadas já coletadas em formato validado, sem disparar ferramentas. Não bloquear a publicação só porque o relatório externo está ausente. |
| Login, formulários, cron e hardening da origem | O plugin não substitui revisão de autenticação, autorização, formulários, cron, uploads e configuração de servidor de uma instalação WordPress. | Gamb Segurança orienta a análise; Desenvolvimento/Infra corrigem no ponto que controla o comportamento. |

**Fluxo sugerido:** acrescentar verificações locais e passivas à tela que já executa a auditoria do destino, sem criar um novo scanner. Resultados externos são evidência complementar, nunca regra automática de publicação. Testes usam artefatos locais e respostas simuladas.
