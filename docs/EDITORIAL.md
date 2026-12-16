# Gamb Editorial

Peça ao Maestro para criar ou revisar um livro. O agente gamb-agent-editorial usa a mesma skill em qualquer modelo capaz de receber texto. A disponibilidade de um motor, a autorização da tarefa e a conclusão de uma prova são registradas separadamente.

## Primeira execução local

Com Node 22+ e as dependências do projeto instaladas, execute na raiz:

```sh
node scripts/build-portable.mjs
node outputs/portable/gamb-maestro/portable.mjs route "Criar um e-book para Kindle"
node outputs/portable/gamb-maestro/portable.mjs activate editorial outputs/gamb-domain-editorial-1.2.0.json --project livro
node outputs/portable/gamb-maestro/portable.mjs read gamb-editorial autoria --project livro --task aula
node outputs/portable/gamb-maestro/portable.mjs pilot editorial meu-livro --project livro
quarto render meu-livro
python meu-livro/qa.py meu-livro/build/porcentagens.epub meu-livro/build/porcentagens.pdf
```

A instalação distribuída coloca portable.mjs junto ao SKILL.md de gamb-maestro. O pacote padrão inclui o índice. Ative a revisão adequada ao projeto para obter as etapas, o perfil Kindle e a fonte editável do piloto. O comando pilot cria uma pasta nova e preserva um manuscrito existente. Ao criar outro título, substitua o identificador EPUB, autoria, metadados, texto e imagens do modelo.

O livro-piloto chama-se **Porcentagens na prática**. A fonte e a figura foram geradas com IA para este projeto. O texto explica os dados da figura e da tabela e inclui a solução comentada. O responsável pela submissão deve declarar o uso de IA conforme as regras do KDP. O Kindle Previewer e o Kindle Create são ferramentas opcionais de desktop. A produção do EPUB usa Quarto e a do PDF usa o Typst fornecido pelo Quarto.

## Provas de entrega

O script QA requer EPUBCheck oficial, Ace by DAISY e Poppler. Para um JAR use --epubcheck-jar CAMINHO. O parâmetro --ace aceita o caminho do executável Ace disponível. O relatório distingue aprovação, reprovação e prova pendente. Retornos 0, 1 e 2 indicam respectivamente aceite completo, falha e pendência. Um relatório novo contém os hashes, logs e as páginas renderizadas.

Use --proofs ARQUIVO.json para fornecer as verificações manuais kindle-previewer, epub-reading e pdf-visual. Cada registro inclui status, sha256 do livro examinado, tool e observations. Use o Previewer para verificar leitura em dispositivos e fontes ampliadas. Para Print Replica siga o perfil Kindle em um host com Kindle Create.

## Memória e compatibilidade

O adaptador fornece o SKILL.md canônico, os critérios de saída e apenas as referências textuais da etapa. --caps descreve ferramentas disponíveis. Na extensão, selecione as skills e escolha “Envelope portátil (copiar)” para um host genérico. O condutor segue a política e a autorização do perfil. Para transferir uma tarefa use o mesmo projeto, tarefa e diretório de estado ou transporte o checkpoint pelo canal autorizado.

Ao fechar uma unidade, passe um resultado ao comando record. A revisão vem do comando read. Registre a evidência resumida e uma técnica somente depois de verificá-la. Repetir a mesma execução é idempotente. O próximo read consulta as técnicas do projeto e a cápsula existente. --state DIRETÓRIO escolhe o armazenamento. O arquivo de estado é local. A promoção entre projetos exige exemplo verificável e revisão da fonte canônica. Para adotar uma nova versão use activate com --project ID --adopt. rollback editorial --project ID recupera a revisão anterior.

Os quatro ZIPs serviram de referência. Os hashes completos, revisões, autores, licenças e escopos selecionados estão no inventário do domínio. Os motores de produção e os pesos dos modelos usados em homologação ficam fora dos pacotes do Maestro.
