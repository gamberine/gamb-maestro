# Próximas etapas após a pesquisa Antigravity

## Etapa ativa — Bootstrap funcional

Validar a extensão mínima, barra de status, painel de providers, política de
roteamento e tipos de consumo. Antigravity fica no topo dos workers externos;
Codex permanece como condutor.

## Depois — Sessão e contexto de projeto
- detectar workspace;
- criar Project;
- iniciar/encerrar sessão;
- mostrar estado na barra inferior.

## Depois — Persistência local
Fazer prova técnica da tecnologia de persistência antes de escolher SQLite definitivo.

## Depois — Antigravity oficial + consumo

Implementar um coletor/adapter por vez. O primeiro é Google Antigravity e deve provar:
- execução;
- descoberta oficial de modelos/conta, quando suportada;
- quota ou consumo somente quando documentado;
- classificação de 429/5xx/quota;
- retry-after quando disponível;
- SecretStorage.

Se a superfície oficial não fornecer uma métrica, registrar `indisponível`; não
substituir por scraping de endpoint interno.

## Depois — GLM e Hermes

- provar GLM-4.7-Flash como faixa gratuita separada do GLM Coding Plan pago;
- avaliar Hermes como worker/gateway open source, sem tratá-lo como franquia grátis;
- ativar cada integração somente com teste, limites e termos documentados.

## Depois — Administração visual do Maestro

Após o primeiro adapter e os checkpoints funcionarem:
- criação de subtarefas;
- delegação por papel;
- agregação das respostas;
- retomada de tarefa pausada.
- orçamento e profundidade máximos;
- leases e concorrência por provider;
- painel de evidências e bloqueios.

## Regra de contenção
Cada etapa deve manter build/check/test verdes antes de abrir a próxima.
Fallback para API paga exige consentimento explícito; nunca é automático.
