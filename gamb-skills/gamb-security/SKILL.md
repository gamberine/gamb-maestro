---
name: gamb-security
description: Audita e valida segurança de aplicações e operações por risco, com referência WordPress.
display_name: Gamb Security
language: pt-BR
version: 2.1.0
status: active
---

# gamb-security

## 1. Ação principal

**Audita, classifica, corrige e valida riscos de segurança de aplicações, infraestrutura, dependências, pipelines, agentes de IA e operações, exigindo evidência antes de aprovar qualquer tarefa.**

A skill deve descobrir o contexto técnico real, identificar superfície de ataque e ativos críticos, selecionar controles compatíveis com o stack, executar auditoria por risco, aplicar ou propor correções seguras, validar com testes, registrar risco residual e impedir `DONE` quando houver risco crítico sem tratamento ou aceite explícito.

Para WordPress, `references/wordpress/SEGURANCA.md` é a referência específica de maior precedência dentro desta skill.

Para auditoria defensiva WordPress e portais estáticos derivados, incluindo relatórios F5/WAS, ZAP ou Nuclei e evidências de Apache/Nginx, abra [Audit Safe](references/wordpress/AUDIT-SAFE.md) antes de escolher verificações. O perfil importa e classifica evidências; não dispara scanners nem executa procedimentos adversariais. O baseline continua como referência de revisão, não como autorização de aplicação.

## 2. Quando usar

Ativar quando houver autenticação, autorização, sessão, banco, APIs, webhooks, CORS, uploads, entrada de usuário, secrets, dependências, CI/CD, deploy, servidor, proxy, PHP, Node, container, cloud, WordPress, MCP, LLM, RAG, agentes, tools, handoff, automação com ação real, mudança crítica, CVE ou pedido de auditoria/hardening.

Não ativar apenas para produzir checklist decorativo. A skill precisa ter um objeto real de auditoria.

## 3. Requisitos

### 3.1 Contexto técnico
Levantar stack e versões, framework/CMS, SO, servidor/proxy/CDN/WAF, runtime, banco, package manager, containers, CI/CD e ambientes.

### 3.2 Limites e autorização
Registrar escopo autorizado, onde leitura/escrita/teste são permitidos, ações destrutivas proibidas, dados sensíveis que não devem ser exibidos e ações que exigem aprovação humana.

### 3.3 Workspace
Exigir `gamb-workspace-guard` antes de escrever.

### 3.4 Fontes
Priorizar: projeto real → documentação oficial → standards → scanner → inferência. Scanner nunca é fonte única de verdade.

## 4. Entradas

Repositório, diff, configs, relatórios SAST/DAST/SCA, logs sanitizados, headers, manifests/lockfiles, SBOM, CI/CD, Docker/Kubernetes, APIs, arquitetura, threat model, Task Contract, trace de agentes, relatório JEV e `SEGURANCA.md` para WordPress.

Nunca exigir segredo quando bastar verificar existência, caminho, tipo ou configuração.

## 5. Modos

### SECURITY_FAST
Diff, secrets, input/output, auth/authz afetados, dependências alteradas, arquivos sensíveis e testes relacionados.

### SECURITY_STANDARD
FAST + superfície, configuração, sessão, CORS/CSRF, SSRF, upload/path, logs, headers, supply chain, CI/CD, data protection e dependências.

### SECURITY_DEEP
STANDARD + threat modeling, trust boundaries, abuso de negócio, infraestrutura, container/cloud, provenance, branch/release protections, histórico de secrets, transitivas, resiliência, observabilidade, testes adversariais autorizados e agentic/LLM/MCP.

### SECURITY_WATCH
Monitorar CVEs, EOL, dependências, certificados, advisories, baseline e regressão. Não autoriza atualização destrutiva automática.

## 6. Fluxo de trabalho obrigatório

### Etapa 1 — Descobrir
Ler instruções, identificar stack/versões, ambientes, superfície, auth/authz, dados sensíveis, integrações, supply chain, automações/agentes e itens não verificados.

### Etapa 2 — Classificar
Classificar o escopo: WEB_APP, API, WORDPRESS, PHP, NODE, FRONTEND, BACKEND, DATABASE, INFRA, CONTAINER, CICD, SUPPLY_CHAIN, AGENTIC_AI, MCP, ADMIN_OPS ou MIXED.

### Etapa 3 — Modelar ameaça
Responder: o que proteger, de quem, por quais entradas, trust boundaries, privilégios, pior impacto plausível, controles existentes e controles dependentes de infraestrutura.

### Etapa 4 — Auditar

#### Aplicação
Broken Access Control, Security Misconfiguration, Supply Chain, Cryptography, Injection, Insecure Design, Authentication, Integrity, Logging/Alerting e Exceptional Conditions.

#### Entrada/saída
SQLi, XSS, template injection, command injection, path traversal, deserialization, SSRF, XXE quando aplicável, open redirect, encoding e unsafe rendering.

#### Auth/autorização
MFA/2FA quando exigido, sessão, cookies, logout, RBAC/ABAC, IDOR/BOLA, privilege escalation, reset, enumeration e service accounts.

#### Dados
Classificação, minimização, transporte, armazenamento, backup, retenção, logs, criptografia e segregação de ambientes.

#### API
Auth, autorização por objeto, schema validation, rate limiting, replay, idempotency, CORS, webhook signature, mass assignment e abuso.

#### Arquivos
Upload, MIME, extensão, path, storage, execução, temporários e malware scanning quando exigido.

#### Supply chain
Dependências diretas/transitivas, lockfiles, pacotes abandonados, typosquatting, integrity/provenance, install scripts, artifact signing, releases, SBOM e plugins/extensões.

#### Repositório/CI/CD
Secrets, token permissions, branch protection, review, pinned dependencies, workflows perigosos, artifacts, environments, deploy, rollback e provenance.

#### Infraestrutura
Servidor, proxy, TLS, headers, portas, filesystem, permissões, containers, capabilities, volumes, cloud IAM, network exposure, backups, logs e patch level.

#### Observabilidade
Falhas de auth, elevação de privilégio, mudanças críticas, auditoria administrativa, alertas, retenção e dados sensíveis em logs.

#### Agentes, LLM e MCP
Prompt injection direta/indireta, tool misuse, excessive agency, identity/privilege abuse, improper output handling, secret/context leakage, memory/context poisoning, insecure inter-agent communication, rogue agents, cascading failures, agentic supply chain, MCP trust, tool schema validation, approval gates, sandbox boundaries, filesystem/network scope, provenance, handoff integrity e unbounded consumption.

### Etapa 5 — Priorizar
Cada finding deve conter: id, title, category, severity, confidence, asset, evidence, impact, likelihood, exploitability, affected_scope, recommended_action, action_type, verification, residual_risk e status.

Severidade: CRITICAL, HIGH, MEDIUM, LOW, INFO.
Confiança: CONFIRMED, PROBABLE, POSSIBLE, NOT_VERIFIED.
Nunca misturar gravidade com confiança.

### Etapa 6 — Corrigir

SAFE_FIX: local, reversível, sem impacto de negócio, sem segredo, sem produção crítica, sem destruição e com teste.

REVIEW_REQUIRED: auth, CORS, CSP, sessão, privilégio, schema, major dependency, API pública, pipeline, infraestrutura ou integração.

MANUAL_CRITICAL: produção, banco, credenciais, chaves, firewall, DNS, certificado, purge, remoção, rotação, privilégio elevado ou irreversibilidade.

### Etapa 7 — Validar
Nunca aprovar porque “o código parece correto”. Usar lint, unit, integration, HTTP, security test, scan, headers, permission check, negative test, regression, browser, environment check e re-scan conforme aplicável.

### Etapa 8 — Auditar resultado
Registrar finding original, mudança, executor, arquivos, diff, testes, evidência, ambiente, data, resultado, risco residual e não verificado.

### Etapa 9 — Gate final
Estados: APPROVED, APPROVED_WITH_RESIDUAL_RISK, REVIEW_REQUIRED, BLOCKED, NOT_VERIFIED.
`APPROVED` exige evidência.

## 7. WordPress: referência de maior precedência

Quando WORDPRESS estiver ativo:
1. carregar `references/wordpress/SEGURANCA.md`;
2. tratá-lo como referência máxima específica;
3. seguir sua ordem operacional;
4. não reescrever/resumir/melhorar silenciosamente os apêndices aplicados;
5. manter idempotência `BEGIN WPSEG / END WPSEG`;
6. preservar regras do projeto;
7. não apagar arquivos sem autorização;
8. não exibir secrets;
9. aplicar Apache/Nginx conforme arquitetura real;
10. validar PHP/WordPress/plugins/temas;
11. executar testes de confirmação;
12. registrar não verificados.

Melhoria no baseline WordPress deve virar proposta: atualizar primeiro a referência canônica após aprovação e só então propagar.

Mesmo com o baseline WordPress aprovado, continuar verificando GitLab/CI/CD, supply chain, dependências, containers, infraestrutura, secrets no histórico, deploy, backups, cloud/proxy/CDN, integrações, agentes/IA e riscos de negócio quando aplicável.

## 8. Baselines externos

Aplicações web: OWASP ASVS 5.0.0 e OWASP Top 10:2025.
Secure development: NIST SSDF SP 800-218 e SP 800-218A quando houver GenAI.
Supply chain: SLSA, OpenSSF Scorecard e advisories oficiais.
Agentic AI/LLM: OWASP Top 10 for LLM Applications 2025, OWASP Top 10 for Agentic Applications 2026 e OWASP Securing Agentic Applications V2.

Revalidar versões quando a tarefa exigir informação atual.

## 9. Integração com Gamb Maestro

Antes: `gamb-critical-change` + `gamb-workspace-guard` + `gamb-security` quando aplicável.
Durante: pode solicitar especialistas WordPress/PHP, infra, CI/CD, agentic/MCP, banco, frontend e API.
JEV pode verificar cobertura, evidência, escopo e risco de retrabalho, mas nunca substitui scanner, teste, regra determinística ou revisão humana crítica.

Completion Supervisor não pode marcar DONE com finding CRITICAL aberto, HIGH sem tratamento/aceite, correção sem teste, item crítico NOT_VERIFIED sem comunicação ou secret exposto sem mitigação apropriada.

## 10. Dados gerados

Quando útil: `security-context.json`, `security-findings.json`, `security-audit.md`, `security-validation.md`, `security-residual-risk.md`, evidências sanitizadas, não verificados e plano priorizado.

## 11. Auditoria obrigatória

Registrar demanda, modo, escopo, stack, executor/agente, início/fim, arquivos lidos/alterados, ferramentas, findings, correções, testes, evidências, falhas, exceções, risco residual e estado final.

Nunca registrar senha, token, API key, cookie de sessão, secret, dump sensível ou prompt privado desnecessário.

## 12. Validação da própria auditoria

Antes de entregar, checar: descoberta do stack; findings com evidência; severidade justificada; confidence separada; cada correção com teste; externos marcados NOT_VERIFIED; ausência de secret leakage; nenhuma mudança fora do escopo; risco residual; WordPress aderente ao baseline; agentes/IA avaliados quando presentes.

## 13. Falhas e bloqueios

Falta de acesso: NOT_VERIFIED + instrução de verificação.
Scanner indisponível: continuar manual/estático e registrar limitação.
Ambiente fora do escopo: não testar.
Correção perigosa: MANUAL_CRITICAL.
Resultado contraditório: reexecutar/buscar evidência/escalar.
Finding sem reprodução: não declarar confirmado.

## 14. Continuidade

Checkpoint mínimo:
```yaml
security:
  mode:
  scope:
  completed_checks: []
  open_findings: []
  applied_fixes: []
  validations: []
  not_verified: []
  residual_risks: []
  remaining_work: []
  next_priority:
```
Outro agente deve conseguir continuar sem refazer a auditoria do zero.

## 15. Saída esperada

1. Resultado
2. Achados por prioridade
3. Correções aplicadas
4. Validações executadas
5. Risco residual
6. Não verificado
7. O que falta, em ordem
8. Próxima ação

Nunca declarar “seguro” de forma absoluta. Preferir “controles verificados no escopo X”, “nenhum achado crítico confirmado no escopo testado”, “risco residual Y permanece” e “Z não foi verificado”.

## 16. Invariantes

1. SECURITY BY EVIDENCE.
2. READ BEFORE CHANGE.
3. NEVER EXPOSE SECRETS.
4. NEVER CLAIM VERIFIED WITHOUT TESTING.
5. NEVER USE A SCANNER AS THE ONLY SOURCE OF TRUTH.
6. NEVER FIX OUTSIDE SCOPE.
7. CRITICAL CHANGES REQUIRE APPROVAL.
8. SECURITY MUST SURVIVE HANDOFF.
9. WORDPRESS USES THE CANONICAL SEGURANCA.md.
10. AGENTS AND TOOLS GET LEAST PRIVILEGE.
11. EVERY SECURITY FIX NEEDS A CONFIRMATION TEST.
12. RESIDUAL RISK MUST BE EXPLICIT.
