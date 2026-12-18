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
  version?: string;
  name?: string;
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
  const [tone, status] = !runtime.enabled ? ['off', 'Desativado']
    : !runtime.configured ? ['warn', 'Configuração pendente']
    : !runtime.available ? ['warn', 'Indisponível']
    : !runtime.healthy ? ['warn', 'Atenção']
    : ['ok', 'Disponível'];
  return `<details class="card provider-card" name="maestro-provider">
    <summary><strong>${escapeHtml(provider.label)}</strong><span class="badge"><span class="dot ${tone}" aria-hidden="true"></span>${status}</span></summary>
    <div class="provider-body"><span class="badge">${escapeHtml(COST_LABELS[provider.costClass] ?? provider.costClass)}</span>
    <p>${escapeHtml(provider.note)}</p>
    <dl><div><dt>Papéis</dt><dd>${escapeHtml(roles)}</dd></div><div><dt>Transporte</dt><dd>${escapeHtml(transport)}</dd></div><div><dt>Evidência</dt><dd>${escapeHtml(EVIDENCE_LABELS[runtime.evidence] ?? 'Sem medição disponível')}</dd></div></dl>
    <div class="provider-state"><span class="dot ${runtime.healthy ? 'ok' : runtime.available ? 'warn' : 'off'}"></span>${escapeHtml(runtime.detail)}</div>
    <footer><button class="${runtime.enabled ? 'danger' : ''}" data-action="toggle-provider" data-provider-id="${escapeHtml(provider.id)}">${runtime.enabled ? 'Desativar' : 'Ativar'}</button>${provider.id === 'cursor' && runtime.enabled && runtime.available ? '<button class="secondary" data-action="delegate-cursor">Delegar análise</button>' : ''}${provider.requirements?.some((item) => /chave/i.test(item)) ? `<button class="secondary" data-action="configure-provider" data-provider-id="${escapeHtml(provider.id)}">Credencial</button>` : ''}</footer>
  </div></details>`;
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
details[name=maestro]{margin:12px 0;border:1px solid var(--vscode-panel-border);border-radius:4px}summary{cursor:pointer;font-weight:600;padding:12px}summary:focus-visible,button:focus-visible{outline:2px solid var(--vscode-focusBorder);outline-offset:2px}.accordion-body{padding:0 12px 12px}.provider-list{display:grid;gap:8px;margin-top:12px}.provider-list>.provider-card{border-radius:8px;padding:0;min-width:0}.provider-card summary{display:flex;justify-content:space-between;align-items:center;gap:10px;list-style:none}.provider-card summary::-webkit-details-marker{display:none}.provider-card summary strong::before{content:'›';display:inline-block;margin-right:8px}.provider-card[open] summary strong::before{transform:rotate(90deg)}.provider-body{padding:4px 12px 12px;overflow-wrap:anywhere}.provider-body p{min-height:0}.provider-body footer{flex-wrap:wrap;justify-content:flex-start}.overview-help{margin:0 0 12px;color:var(--vscode-descriptionForeground)}.topbar .links button{border-color:var(--action-color,var(--vscode-panel-border))}.topbar .links button.secondary:hover{background:var(--vscode-toolbar-hoverBackground)}.topbar [data-action=open-model-room]{--action-color:var(--vscode-charts-red)}.topbar [data-action=open-docs]{--action-color:var(--vscode-textLink-foreground)}.topbar [data-action=open-releases]{--action-color:var(--vscode-charts-purple)}.topbar [data-action=open-settings]{--action-color:var(--vscode-charts-yellow)}.topbar [data-action=refresh]{--action-color:var(--vscode-charts-green)}.topbar [data-action=check-update]:hover{background:var(--vscode-button-hoverBackground)}.task-columns{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.task-columns section{margin:4px 0;min-width:0}.task-columns form{grid-template-columns:minmax(0,1fr);margin:8px 0}.task-columns small{display:block}.task-columns textarea{width:100%;min-height:7em;font:inherit;padding:8px;margin:8px 0;color:var(--vscode-input-foreground);background:var(--vscode-input-background);border:1px solid var(--vscode-input-border,var(--vscode-panel-border));resize:vertical}.task-row strong{overflow-wrap:anywhere}@media(max-width:700px){.task-columns{grid-template-columns:minmax(0,1fr)}}
  button{border-radius:8px}
  .topbar>div:first-child{flex:1;min-width:0}
  .topbar .links{flex:0 0 auto;justify-content:flex-end}
  .topbar .links button{white-space:nowrap}
  #draft-task{display:block;margin-left:auto}
  #task-form button[type=submit]{justify-self:end}
  .remote-section{margin-top:12px}
  #connectors .grid:not(:empty){margin-top:8px;grid-template-columns:repeat(auto-fit,minmax(min(250px,100%),1fr))}
  #operational-boundary .boundary{margin:0}
  .remote-heading{padding-bottom:.5rem}
  @media(max-width:900px){.topbar{align-items:flex-start;flex-direction:column}.topbar .links{justify-content:flex-start}}
  </style></head><body>
  <div class="topbar"><div><h1>${escapeHtml(snapshot.name ?? "Painel Gamb Maestro")} <small>${escapeHtml(snapshot.version ?? "")}</small></h1><p class="subtitle">Controle e configuração do Universo Gamb Maestro, com provedores verificáveis,<br>continuidade cercada e custo sem fallback silencioso.</p></div><div class="links"><button class="secondary" data-action="open-model-room">Sala de Conversa</button><button class="secondary" data-action="open-docs">Manual</button><button class="secondary" data-action="open-releases">Releases</button><button class="secondary" data-action="open-settings">Configurações</button><button data-action="refresh">Recarregar painel</button><button data-action="check-update">Atualizar Maestro</button></div></div>${feedback}
  <details name="maestro" id="providers"><summary>Visão geral dos provedores</summary><div class="accordion-body"><p class="overview-help">Habilitar um provedor não autoriza execução nem gasto.</p><div class="provider-list">${providers}</div></div></details>
  <details name="maestro" id="conductors"><summary>Eleger assistente responsável</summary><div class="accordion-body"><p>Escolha quem lidera as tarefas e em que ordem os substitutos assumem.</p><p><strong>Responsável principal:</strong> ${escapeHtml(snapshot.providers.find(p => p.id === snapshot.conductorOrder[0])?.label ?? snapshot.conductorOrder[0] ?? "Não definido")}</p><h2>Lista de prioridade</h2><ol class="order">${conductors}</ol></div></details>
  <details name="maestro" id="tasks"><summary>Tarefas</summary><div class="accordion-body"><div class="task-columns"><section><h2>Anotações</h2><small>Rascunhos deste painel. Nada roda sozinho.</small><textarea id="quick-note" aria-label="Anotação" maxlength="400"></textarea><button type="button" id="draft-task">Transformar em tarefa</button></section><section><h2>Tarefas de projeto</h2><small>Workspace: ${escapeHtml(snapshot.workspaceName)}</small><form id="task-form"><input id="objective" aria-label="Objetivo da tarefa" maxlength="400" required autocomplete="off" placeholder="Objetivo curto, sem segredos"><select id="provider" aria-label="Provedor executor"><option value="none">Sem worker</option>${options}</select><button type="submit">Criar checkpoint</button></form><div class="task-list">${snapshot.tasks.length ? snapshot.tasks.map(renderTask).join('') : '<p class="empty">Nenhuma tarefa registrada.</p>'}</div></section></div></div></details>
  <details name="maestro" id="connectors"><summary>Conectores e ferramentas</summary><div class="accordion-body"><small>Escritas externas exigem confirmação.</small><div class="grid">${connectors}</div><section class="remote-section"><div class="heading remote-heading"><h2>Servidores SSH/SFTP</h2><button data-action="add-remote">Adicionar perfil</button></div><div class="task-list">${remotes}</div></section></div></details>
  <details name="maestro" id="quick-commands"><summary>Comandos rápidos</summary><div class="accordion-body"><div class="links"><button class="secondary" data-action="open-command-palette">Paleta de comandos</button><button class="secondary" data-action="open-ssh-config">Configuração SSH</button><button class="secondary" data-action="open-releases">Baixar atualização</button></div></div></details>
  <details name="maestro" id="operational-boundary"><summary>Cabresto operacional</summary><div class="accordion-body"><p class="boundary">habilitação não concede autorização. Mudanças continuam em staging, com escopo, orçamento, testes, diff e aceite do condutor ativo.</p></div></details>
  <script nonce="${nonce}">const vscode=acquireVsCodeApi();const state={...vscode.getState()};const panels=Array.from(document.querySelectorAll('details[name=maestro]'));const last=panels.find(p=>p.id===state.panel);if(last)last.open=true;for(const p of panels)p.addEventListener('toggle',()=>{state.panel=panels.find(x=>x.open)?.id;vscode.setState(state)});const note=document.querySelector('#quick-note');if(typeof state.note==='string')note.value=state.note;note.addEventListener('input',()=>{state.note=note.value;vscode.setState(state)});document.querySelector('#draft-task').addEventListener('click',()=>{const input=document.querySelector('#objective');const value=note.value.trim();if(!value)return;if(input.value.trim()&&input.value!==value){input.focus();return}input.value=value;input.focus()});document.querySelector('#task-form').addEventListener('submit',e=>{e.preventDefault();vscode.postMessage({type:'createTask',objective:document.querySelector('#objective').value,provider:document.querySelector('#provider').value})});document.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b)return;vscode.postMessage({type:b.dataset.action,providerId:b.dataset.providerId,taskId:b.dataset.taskId,profileId:b.dataset.profileId})});</script>
  </body></html>`;
}
