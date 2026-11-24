# Gamb Maestro 1.1.1 | Computer Use opcional

Incorpora ao catalogo oficial a capacidade Gamb Computer Use 0.2.0, anteriormente instalada apenas como adaptacao local. A distribuicao passa a conter 23 skills; as 22 anteriores e o nucleo existente sao preservados.

A integracao e opcional e experimental. Requer Windows, host Codex com Computer Use habilitado, `node_repl` e runtime `@oai/sky` fornecido pela OpenAI. A revisao de referencia e 26.1117.41037. O plugin proprietario nao e redistribuido nem instalado pelo Maestro; VS Code/Antigravity e o VSIX, sozinhos, nao fornecem esse runtime.

Manifesto e testes verificam cadastro, hashes e dependencias sem executar input. `npm run check:computer-use -- --plugin-root <pasta-do-plugin>` acrescenta conferencia local da documentacao de referencia. As instrucoes remetem as proibicoes, confirmacoes e recuperacao da skill original. Integridade de arquivos nao prova captura, cursor ou resultado de uma tarefa de interface.

Usa o instalador e atualizador transacionais existentes, sem instalador paralelo, novos providers, permissoes, credenciais ou servicos pagos. O formato principal continua sendo o CMD completo em URL fixa, com ZIP e manifestos de integridade. Marketplace permanece canal separado e nao foi habilitado por esta versao.
