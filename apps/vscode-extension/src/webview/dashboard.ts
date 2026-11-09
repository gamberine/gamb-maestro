import type {CapabilityManifest, ProviderDescriptor, TaskRecord} from '@gamb-maestro/core';

export interface ProviderRuntimeState {
  id: string;
  registered: boolean;
  configured: boolean;
  available: boolean;
  enabled: boolean;
  authorized: boolean;
  healthy: boolean;
  transport?: string;
  detail: string;
  evidence: 'official' | 'measured' | 'manual';
}

export interface RemoteProfileView {
  id: string;
  hostAlias: string;
  remotePath: string;
}

export interface DashboardSnapshot {
  providers: readonly ProviderDescriptor[];
  runtime: readonly ProviderRuntimeState[];
  connectors: readonly CapabilityManifest[];
  conductorOrder: readonly string[];
  tasks: readonly TaskRecord[];
  remoteProfiles: readonly RemoteProfileView[];
  workspaceName: string;
  feedback?: {kind: 'success' | 'error'; message: string};
}

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

function providerState(snapshot: DashboardSnapshot, id: string): ProviderRuntimeState {
  return snapshot.runtime.find((item) => item.id === id) ?? {id, registered: true, configured: false, available: false, enabled: false, authorized: false, healthy: false, detail: 'Sem evidência local.', evidence: 'manual'};
}

const COST_LABELS: Record<string, string> = {included: 'Incluído', free_tier: 'Faixa gratuita', paid_api: 'API paga', local: 'Local'};
const EVIDENCE_LABELS: Record<string, string> = {official: 'Oficial', measured: 'Medida', manual: 'Informada manualmente'};
const ROLE_LABELS: Record<string, string> = {conductor: 'orquestrador', planner: 'planejador', worker: 'executor', reviewer: 'revisor'};
const TASK_STATUS_LABELS: Record<string, string> = {ready: 'pronta', running: 'em execução', paused: 'pausada', blocked: 'bloqueada', completed: 'concluída', failed: 'falha'};
const CAPABILITY_TYPE_LABELS: Record<string, string> = {provider: 'provedor', connector: 'conector', tool: 'ferramenta'};
const CAPABILITY_STATUS_LABELS: Record<string, string> = {active: 'ativa', disabled: 'desativada', experimental: 'experimental'};

function renderProvider(snapshot: DashboardSnapshot, provider: ProviderDescriptor): string {
  const runtime = providerState(snapshot, provider.id);
  const roles = provider.roles.map((role) => ROLE_LABELS[role] ?? role).join(', ');
  const transport = runtime.transport ?? provider.transports?.join(' / ') ?? 'não definido';
  return `<article class="card">
    <header><strong>${escapeHtml(provider.label)}</strong><span>${escapeHtml(COST_LABELS[provider.costClass] ?? provider.costClass)}</span></header>
    <p>${escapeHtml(provider.note)}</p>
    <dl><div><dt>Papéis</dt><dd>${escapeHtml(roles)}</dd></div><div><dt>Transporte</dt><dd>${escapeHtml(transport)}</dd></div><div><dt>Evidência</dt><dd>${escapeHtml(EVIDENCE_LABELS[runtime.evidence] ?? 'Sem medição disponível')}</dd></div></dl>
    <div class="provider-state"><span class="dot ${runtime.healthy ? 'ok' : runtime.available ? 'warn' : 'off'}"></span>${escapeHtml(runtime.detail)}</div>
    <footer><button class="${runtime.enabled ? 'danger' : ''}" data-action="toggle-provider" data-provider-id="${escapeHtml(provider.id)}">${runtime.enabled ? 'Desativar' : 'Ativar'}</button>${provider.id === 'cursor' && runtime.enabled && runtime.available ? '<button class="secondary" data-action="delegate-cursor">Delegar análise</button>' : ''}${provider.requirements?.some((item) => /chave/i.test(item)) ? `<button class="secondary" data-action="configure-provider" data-provider-id="${escapeHtml(provider.id)}">Credencial</button>` : ''}</footer>
  </article>`;
}

function renderTask(task: TaskRecord): string {
  const action = task.status === 'ready' || task.status === 'running' ? 'pause' : 'resume';
  const official = task.officialConductor ?? task.conductor;
  const active = task.activeConductor ?? task.conductor;
  return `<article class="task-row"><div><strong>${escapeHtml(task.objective)}</strong><small>Orquestrador oficial: ${escapeHtml(official)} · Ativo: ${escapeHtml(active)} · ${escapeHtml(TASK_STATUS_LABELS[task.status] ?? task.status)}</small></div><button class="secondary" data-action="${action}-task" data-task-id="${escapeHtml(task.id)}">${action === 'pause' ? 'Pausar' : 'Retomar'}</button></article>`;
}

export function renderDashboardHtml(snapshot: DashboardSnapshot, nonce: string): string {
  const providers = snapshot.providers.map((item) => renderProvider(snapshot, item)).join('');
  const connectors = snapshot.connectors.map((item) => `<article class="compact-card"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(CAPABILITY_TYPE_LABELS[item.type] ?? item.type)} · ${escapeHtml(CAPABILITY_STATUS_LABELS[item.status] ?? item.status)}</span><small>${escapeHtml(item.capabilities.join(', '))}</small></article>`).join('');
  const conductors = snapshot.conductorOrder.map((id, index) => `<li><span>${index + 1}. ${escapeHtml(snapshot.providers.find((p) => p.id === id)?.label ?? id)}</span><span><button class="icon" data-action="move-conductor-up" data-provider-id="${escapeHtml(id)}" aria-label="Subir">↑</button><button class="icon" data-action="move-conductor-down" data-provider-id="${escapeHtml(id)}" aria-label="Descer">↓</button></span></li>`).join('');
  const options = snapshot.providers.filter((p) => p.roles.includes('worker')).map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.label)}</option>`).join('');
  const remotes = snapshot.remoteProfiles.length ? snapshot.remoteProfiles.map((p) => `<article class="task-row"><div><strong>${escapeHtml(p.hostAlias)}</strong><small>${escapeHtml(p.remotePath)}</small></div><button data-action="open-remote" data-profile-id="${escapeHtml(p.id)}">Abrir SSH</button></article>`).join('') : '<p class="empty">Nenhum perfil remoto cadastrado.</p>';
  const feedback = snapshot.feedback ? `<div class="feedback ${snapshot.feedback.kind}" role="status">${escapeHtml(snapshot.feedback.message)}</div>` : '';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';"><style nonce="${nonce}">
  :root{color-scheme:light dark}*{box-sizing:border-box}body{max-width:1240px;margin:auto;padding:20px;color:var(--vscode-foreground);background:var(--vscode-editor-background);font-family:var(--vscode-font-family)}h1,h2{margin:0}h1{font-size:24px}h2{font-size:17px}.topbar,.heading,header,footer,.task-row,li{display:flex;align-items:center;justify-content:space-between;gap:12px}.topbar{position:sticky;top:0;z-index:2;padding:10px 0;background:var(--vscode-editor-background)}.subtitle,small,dt{color:var(--vscode-descriptionForeground)}section{margin-top:28px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px}.card,.compact-card,.task-list,.boundary{border:1px solid var(--vscode-panel-border);background:var(--vscode-sideBar-background)}.card{padding:14px}.compact-card{padding:12px;display:grid;gap:5px}.card p{min-height:48px}.card header span,.badge{padding:2px 7px;border-radius:10px;background:var(--vscode-badge-background);color:var(--vscode-badge-foreground);font-size:11px}dl{font-size:12px}dl div{display:flex;justify-content:space-between;gap:8px}dd{margin:0;text-align:right}.dot{display:inline-block;width:8px;height:8px;margin-right:7px;border-radius:50%}.dot.ok{background:var(--vscode-charts-green)}.dot.warn{background:var(--vscode-charts-yellow)}.dot.off{background:var(--vscode-disabledForeground)}footer{margin-top:10px;padding-top:10px;border-top:1px solid var(--vscode-panel-border)}button,input,select{min-height:32px;font:inherit;border:1px solid var(--vscode-input-border,var(--vscode-panel-border));border-radius:3px}button{padding:5px 10px;border-color:transparent;color:var(--vscode-button-foreground);background:var(--vscode-button-background);cursor:pointer}button.secondary,button.icon{color:var(--vscode-foreground);background:transparent;border-color:var(--vscode-panel-border)}button.danger{background:var(--vscode-inputValidation-warningBackground)}form{display:grid;grid-template-columns:1fr 190px auto;gap:8px}input,select{padding:6px 8px;color:var(--vscode-input-foreground);background:var(--vscode-input-background)}.task-row{padding:10px 12px;border-bottom:1px solid var(--vscode-panel-border)}.task-row:last-child{border-bottom:0}.task-row small,.compact-card span,.compact-card small{display:block}.order{max-width:540px;padding:0;list-style:none}.order li{padding:6px 0;border-bottom:1px solid var(--vscode-panel-border)}.links{display:flex;flex-wrap:wrap;gap:8px}.boundary,.feedback,.empty{padding:12px}.boundary{border-left:3px solid var(--vscode-charts-yellow)}.feedback{margin-top:12px;border-left:3px solid var(--vscode-charts-green);background:var(--vscode-textBlockQuote-background)}.feedback.error{border-left-color:var(--vscode-errorForeground)}@media(max-width:700px){.topbar,.heading,.task-row{align-items:flex-start;flex-direction:column}form{grid-template-columns:1fr}}
  </style></head><body>
  <div class="topbar"><div><h1>Painel Gamb Maestro <small>1.1.0</small></h1><p class="subtitle">Controle e configuração do Universo Gamb Maestro, com provedores verificáveis, continuidade cercada e custo sem fallback silencioso.</p></div><div class="links"><button class="secondary" data-action="open-docs">Manual</button><button class="secondary" data-action="open-releases">Releases</button><button class="secondary" data-action="open-settings">Configurações</button><button data-action="refresh">Atualizar</button></div></div>${feedback}
  <section><div class="heading"><h2>Visão geral e providers</h2><small>Ativar permite elegibilidade; não autoriza execução ou custo.</small></div><div class="grid">${providers}</div></section>
  <section><div class="heading"><h2>Sucessão de condutores</h2><small>A ordem é personalizável; cada tarefa aprova seus candidatos.</small></div><ol class="order">${conductors}</ol></section>
  <section><div class="heading"><h2>Tarefas</h2><small>Workspace: ${escapeHtml(snapshot.workspaceName)}</small></div><form id="task-form"><input id="objective" maxlength="400" required autocomplete="off" placeholder="Objetivo curto, sem segredos"><select id="provider"><option value="none">Sem worker</option>${options}</select><button type="submit">Criar checkpoint</button></form><div class="task-list">${snapshot.tasks.length ? snapshot.tasks.map(renderTask).join('') : '<p class="empty">Nenhuma tarefa registrada.</p>'}</div></section>
  <section><div class="heading"><h2>Connectors e ferramentas</h2><small>Escritas externas exigem confirmação.</small></div><div class="grid">${connectors}</div></section>
  <section><div class="heading"><h2>Servidores SSH/SFTP</h2><button data-action="add-remote">Adicionar perfil</button></div><div class="task-list">${remotes}</div></section>
  <section><div class="heading"><h2>Comandos rápidos</h2></div><div class="links"><button class="secondary" data-action="open-command-palette">Paleta de comandos</button><button class="secondary" data-action="open-ssh-config">Configuração SSH</button><button class="secondary" data-action="open-releases">Baixar atualização</button></div></section>
  <section class="boundary"><strong>Cabresto operacional:</strong> habilitação não concede autorização. Mudanças continuam em staging, com escopo, orçamento, testes, diff e aceite do condutor ativo.</section>
  <script nonce="${nonce}">const vscode=acquireVsCodeApi();document.querySelector('#task-form').addEventListener('submit',e=>{e.preventDefault();vscode.postMessage({type:'createTask',objective:document.querySelector('#objective').value,provider:document.querySelector('#provider').value})});document.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b)return;vscode.postMessage({type:b.dataset.action,providerId:b.dataset.providerId,taskId:b.dataset.taskId,profileId:b.dataset.profileId})});</script>
  </body></html>`;
}
