# Validação do Gamb Maestro 1.2.1

- Verificação TypeScript, páginas e suíte automatizada em Windows com Node.js 22.
- Testes de atualização: versão maior, estado já atualizado, publicação não disponível, checksum ausente ou duplicado e conteúdo divergente.
- Validação de editor com perfil isolado: abertura do painel pelos comandos da extensão, reutilização da mesma aba e abertura da Sala de Conversa.
- As rodadas da Sala de Conversa usam respostas simuladas nos testes. Credenciais reais, cobrança e disponibilidade externa não fazem parte da validação.
- O instalador global exige conferência do pacote, da versão e das extensões instaladas. A reabertura do editor carrega o host atualizado.