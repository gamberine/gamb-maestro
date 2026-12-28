import {todoStyles,todoHtml,todoScript} from './todo.js';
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
  local?: boolean;
  synced?: boolean;
  conflict?: boolean;
}

export interface SkillCatalogView {
  name: string;
  descriptionPtBr: string;
  status: string;
  installation: string;
}

export interface DashboardSnapshot {
  providers: readonly ProviderDescriptor[];
  runtime: readonly ProviderRuntimeState[];
  connectors: readonly CapabilityManifest[];
  stitch?: {configured:boolean; verified:boolean; count:number};
  conductorOrder: readonly string[];
  tasks: readonly TaskRecord[];
  remoteProfiles: readonly RemoteProfileView[];
  skills?: readonly SkillCatalogView[];
  workspaceName: string;
  version?: string;
  name?: string;
  actionMessage?:string;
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
    : !runtime.available ? ['error', 'Indisponível']
    : !runtime.healthy ? ['warn', 'Atenção']
    : ['ok', 'Disponível'];
  return `<details class="card provider-card" name="maestro-provider" data-provider-card="${escapeHtml(provider.id)}">
    <summary><strong>${escapeHtml(provider.label)}</strong><span class="badge severity ${tone}"><span class="dot ${tone}" aria-hidden="true"></span>${status}</span></summary>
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

export type DashboardView = 'dashboard'|'tasks'|'tasks-detached';
export function renderDashboardHtml(snapshot: DashboardSnapshot, nonce: string, view:DashboardView='dashboard'): string {
  const providers = snapshot.providers.map((item) => renderProvider(snapshot, item)).join('');
  const skills = snapshot.skills?.length ? snapshot.skills.map(skill => `<label class="skill-card"><input type="checkbox" data-skill value="${escapeHtml(skill.name)}" /><span><strong>${escapeHtml(skill.name)}</strong><small>${escapeHtml(skill.descriptionPtBr)}</small><small>${escapeHtml(skill.status)} · ${escapeHtml(skill.installation)}</small></span></label>`).join('') : '<p class="empty">Catálogo indisponível. Recarregue o painel para tentar novamente.</p>';
  const connectors = snapshot.connectors.map((item) => `<article class="compact-card"><strong>${escapeHtml(item.name)}</strong><span>${escapeHtml(CAPABILITY_TYPE_LABELS[item.type] ?? item.type)} · ${escapeHtml(CAPABILITY_STATUS_LABELS[item.status] ?? item.status)}</span><small>${escapeHtml(item.capabilities.join(', '))}</small>${item.id === 'stitch' && snapshot.stitch ? `<small>${snapshot.stitch.verified ? `${snapshot.stitch.count} ferramentas verificadas no último teste` : snapshot.stitch.configured ? 'Credencial cadastrada; validação pendente' : 'Cadastre sua chave Google no campo protegido'}</small><div class="links"><button data-action="configure-stitch">${snapshot.stitch.configured ? 'Trocar chave' : 'Conectar'}</button>${snapshot.stitch.configured ? `<button class="secondary" data-action="check-stitch">Testar conexão</button><button class="secondary" data-action="disconnect-stitch">Desconectar</button>` : ''}${snapshot.stitch.verified ? '<button data-action="invoke-stitch">Usar ferramenta</button>' : ''}</div>` : ''}</article>`).join('');
  const conductors = snapshot.conductorOrder.map((id, index) => `<li><span>${index + 1}. ${escapeHtml(snapshot.providers.find((p) => p.id === id)?.label ?? id)}</span><span><button class="icon" data-action="move-conductor-up" data-provider-id="${escapeHtml(id)}" aria-label="Subir">↑</button><button class="icon" data-action="move-conductor-down" data-provider-id="${escapeHtml(id)}" aria-label="Descer">↓</button></span></li>`).join('');
  const options = snapshot.providers.filter((p) => p.roles.includes('worker')).map((p) => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.label)}</option>`).join('');
  const remotes = snapshot.remoteProfiles.length ? snapshot.remoteProfiles.map((p) => `<article class="task-row"><div><strong>${escapeHtml(p.hostAlias)}</strong><small>${escapeHtml(p.remotePath)}</small>${p.conflict ? '<span class="badge severity warn">Conflito local</span>' : p.local === false ? '<span class="badge severity warn">Disponível para sincronizar</span>' : p.synced ? '<span class="badge severity ok">Sincronizado</span>' : p.local ? '<span class="badge">Configuração local</span>' : ''}</div><button data-action="open-remote" data-profile-id="${escapeHtml(p.id)}">Abrir SSH</button></article>`).join('') : '<p class="empty">Nenhum perfil remoto cadastrado.</p>';
  const feedback = snapshot.feedback ? `<div class="feedback ${snapshot.feedback.kind}" role="status">${escapeHtml(snapshot.feedback.message)}</div>` : '';
  return `<!doctype html><html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';"><style nonce="${nonce}">
  :root{color-scheme:light dark}*{box-sizing:border-box}body{max-width:1240px;margin:auto;padding:20px;color:var(--vscode-foreground);background:var(--vscode-editor-background);font-family:var(--vscode-font-family)}h1,h2{margin:0}h1{font-size:24px}h2{font-size:17px}.topbar,.heading,header,footer,.task-row,li{display:flex;align-items:center;justify-content:space-between;gap:12px}.topbar{position:sticky;top:0;z-index:2;padding:10px 0;background:var(--vscode-editor-background)}.subtitle,small,dt{color:var(--vscode-descriptionForeground)}section{margin-top:28px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px}.card,.compact-card,.task-list,.boundary{border:1px solid var(--vscode-panel-border);background:var(--vscode-sideBar-background)}.card{padding:14px}.compact-card{padding:12px;display:grid;gap:5px}.card p{min-height:48px}.card header span,.badge{padding:2px 7px;border-radius:10px;background:var(--vscode-badge-background);color:var(--vscode-badge-foreground);font-size:11px}dl{font-size:12px}dl div{display:flex;justify-content:space-between;gap:8px}dd{margin:0;text-align:right}.dot{display:inline-block;width:8px;height:8px;margin-right:7px;border-radius:50%}.dot.ok{background:var(--vscode-charts-green)}.dot.warn{background:var(--vscode-charts-yellow)}.dot.off{background:var(--vscode-disabledForeground)}footer{margin-top:10px;padding-top:10px;border-top:1px solid var(--vscode-panel-border)}button,input,select{min-height:32px;font:inherit;border:1px solid var(--vscode-input-border,var(--vscode-panel-border));border-radius:3px}button{padding:5px 10px;border-color:transparent;color:var(--vscode-button-foreground);background:var(--vscode-button-background);cursor:pointer}button.secondary,button.icon{color:var(--vscode-foreground);background:transparent;border-color:var(--vscode-panel-border)}button.danger{background:var(--vscode-inputValidation-warningBackground)}form{display:grid;grid-template-columns:1fr 190px auto;gap:8px}input,select{padding:6px 8px;color:var(--vscode-input-foreground);background:var(--vscode-input-background)}.task-row{padding:10px 12px;border-bottom:1px solid var(--vscode-panel-border)}.task-row:last-child{border-bottom:0}.task-row small,.compact-card span,.compact-card small{display:block}.order{max-width:540px;padding:0;list-style:none}.order li{padding:6px 0;border-bottom:1px solid var(--vscode-panel-border)}.links{display:flex;flex-wrap:wrap;gap:8px}.boundary,.feedback,.empty{padding:12px}.boundary{border-left:3px solid var(--vscode-charts-yellow)}.feedback{margin-top:12px;border-left:3px solid var(--vscode-charts-green);background:var(--vscode-textBlockQuote-background)}.feedback.error{border-left-color:var(--vscode-errorForeground)}@media(max-width:700px){.topbar,.heading,.task-row{align-items:flex-start;flex-direction:column}form{grid-template-columns:1fr}}
details[name=maestro]{margin:12px 0;border:1px solid var(--vscode-panel-border);border-radius:4px}summary{cursor:pointer;font-weight:600;padding:12px}summary:focus-visible,button:focus-visible{outline:2px solid var(--vscode-focusBorder);outline-offset:2px}.accordion-body{padding:0 12px 12px}.provider-list{display:grid;gap:8px;margin-top:12px}.provider-list>.provider-card{border-radius:8px;padding:0;min-width:0}.provider-card summary{display:flex;justify-content:space-between;align-items:center;gap:10px;list-style:none}.provider-card summary::-webkit-details-marker{display:none}.provider-card summary strong::before{content:'›';display:inline-block;margin-right:8px}.provider-card[open] summary strong::before{transform:rotate(90deg)}.provider-body{padding:4px 12px 12px;overflow-wrap:anywhere}.provider-body p{min-height:0}.provider-body footer{flex-wrap:wrap;justify-content:flex-start}.overview-help{margin:0 0 12px;color:var(--vscode-descriptionForeground)}.topbar .links button{border-color:var(--action-color,var(--vscode-panel-border))}.topbar .links button.secondary:hover{background:var(--vscode-toolbar-hoverBackground)}.topbar [data-action=open-model-room]{--action-color:var(--vscode-charts-red)}.topbar [data-action=open-docs]{--action-color:var(--vscode-textLink-foreground)}.topbar [data-action=open-releases]{--action-color:var(--vscode-charts-purple)}.topbar [data-action=open-settings]{--action-color:var(--vscode-charts-yellow)}.topbar [data-action=refresh]{--action-color:var(--vscode-charts-green)}.topbar [data-action=check-update]:hover{background:var(--vscode-button-hoverBackground)}.task-columns{display:grid;grid-template-columns:minmax(0,1fr);gap:16px}.task-columns section{margin:4px 0;min-width:0}.task-columns form{grid-template-columns:minmax(0,1fr);margin:8px 0}.task-columns small{display:block}.task-columns textarea{width:100%;min-height:7em;font:inherit;padding:8px;margin:8px 0;color:var(--vscode-input-foreground);background:var(--vscode-input-background);border:1px solid var(--vscode-input-border,var(--vscode-panel-border));resize:vertical}.task-row strong{overflow-wrap:anywhere}@media(max-width:700px){.task-columns{grid-template-columns:minmax(0,1fr)}}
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
  /* Hierarquia e estado sem alterar as cores do tema. */
  details[name=maestro]{border:0;background:var(--vscode-sideBar-background,var(--vscode-editor-background));border-radius:8px;margin:10px 0}
  details[name=maestro]>summary{padding:14px;line-height:1.3}
  .accordion-body{padding:4px 14px 14px}
  #providers[open]{position:sticky;top:var(--maestro-topbar-height,90px);z-index:1}
  #providers[open]>.accordion-body{max-height:50vh;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
  .provider-list{grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;margin-top:8px}
  .provider-list>.provider-card{background:transparent;border:1px solid var(--vscode-panel-border);border-color:color-mix(in srgb,var(--vscode-panel-border,var(--vscode-foreground)) 60%,transparent)}
  .provider-card summary{display:grid;grid-template-columns:minmax(0,1fr);gap:6px;justify-items:start;align-content:start;min-height:76px}
  .provider-card summary strong{overflow-wrap:anywhere}
  .provider-card summary .badge{display:inline-flex;align-items:center;max-width:100%;white-space:normal;line-height:1.4}
  .provider-card[open]{grid-column:1/-1}
  .provider-card[open] summary{grid-template-columns:minmax(0,1fr) auto;min-height:0;align-items:center}
  .provider-card[open] .provider-body dl div{flex-wrap:wrap}.provider-card[open] .provider-body dd{text-align:left}
  .dot.error{background:var(--vscode-charts-red,var(--vscode-errorForeground))}
  .severity{--severity:var(--vscode-disabledForeground);color:var(--severity);background:color-mix(in srgb,var(--severity) 10%,transparent);border:1px solid color-mix(in srgb,var(--severity) 50%,transparent);font-weight:600}
  .severity.ok{--severity:var(--vscode-charts-green,var(--vscode-testing-iconPassed))}
  .severity.warn{--severity:var(--vscode-charts-yellow,var(--vscode-editorWarning-foreground))}
  .severity.error{--severity:var(--vscode-errorForeground)}
  .severity.off{--severity:var(--vscode-descriptionForeground)}
  .dot{flex-shrink:0}
  .topbar .links{max-width:100%}
  .topbar .action-icon{display:inline-grid;place-items:center;min-width:36px;padding:6px}
  .action-icon svg{width:19px;height:19px}
  .topbar [data-action=refresh]{color:var(--vscode-charts-green,var(--vscode-textLink-foreground));background:var(--vscode-editor-background);border-color:currentColor}
  .topbar [data-action=refresh]:hover{background:var(--vscode-toolbar-hoverBackground)}
  .topbar [data-action=check-update]{color:var(--vscode-button-foreground);background:var(--vscode-button-background);border-color:var(--vscode-button-border,transparent)}
  .skills-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;justify-content:space-between;margin:8px 0 12px}
  .skill-catalog{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(265px,100%),1fr));gap:8px}
  .skill-card{display:flex;align-items:flex-start;gap:10px;padding:12px;border:1px solid var(--vscode-panel-border);border-color:color-mix(in srgb,var(--vscode-panel-border,var(--vscode-foreground)) 60%,transparent);border-radius:8px;cursor:pointer}
  .skill-card input{margin:3px 0 0;min-height:auto;accent-color:var(--vscode-button-background)}
  .skill-card span{min-width:0}.skill-card small{display:block;overflow-wrap:anywhere;margin-top:4px}
  .skill-card:focus-within{outline:2px solid var(--vscode-focusBorder);outline-offset:2px}
  .persona-list{margin-top:12px}.persona-list .compact-card{background:transparent;border-radius:8px;border-color:color-mix(in srgb,var(--vscode-panel-border,var(--vscode-foreground)) 60%,transparent)}
  .topbar button:disabled,button:disabled{opacity:.65;cursor:default}
  @media(min-width:1150px){.provider-list{grid-template-columns:repeat(4,minmax(0,1fr))}}
  @media(max-width:779px){.provider-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
  @media(max-width:500px){.provider-list{grid-template-columns:minmax(0,1fr)}.provider-card[open] summary{grid-template-columns:minmax(0,1fr)}}
  .topbar .links .action-icon{width:36px;height:36px;min-width:36px;border:0;background:transparent;color:var(--action-color,var(--vscode-textLink-foreground));box-shadow:none}
  .topbar .links .action-icon:hover{background:transparent;color:var(--vscode-editor-foreground)}
  .topbar .links .action-icon:focus-visible{outline:2px solid var(--vscode-focusBorder);outline-offset:2px}
  .topbar .links .action-icon[data-action=refresh]{--action-color:var(--vscode-charts-green,var(--vscode-textLink-foreground))}
  .topbar .links .action-icon[data-action=check-update]{--action-color:var(--vscode-charts-blue,var(--vscode-textLink-foreground))}
  ${todoStyles}
  body[data-view]:not([data-view="dashboard"])>details:not(#shared-todo):not(#tasks){display:none}
  body[data-view]:not([data-view="dashboard"])>.topbar .links{display:none}
  body[data-view]:not([data-view="dashboard"])>.topbar .subtitle{display:none}
  .topbar{position:relative;padding-bottom:22px}
  .action-feedback{position:absolute;right:0;bottom:2px;left:0;height:17px;font-size:11px;text-align:right;color:var(--vscode-descriptionForeground);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none}
  .action-feedback.loading::after{content:'';position:absolute;bottom:0;right:0;width:65px;height:2px;background:var(--vscode-progressBar-background,var(--vscode-textLink-foreground));animation:maestro-loading 1s ease-in-out infinite alternate}
  @keyframes maestro-loading{from{opacity:.2;transform:translateX(-30px)}to{opacity:1;transform:translateX(0)}}
  @media(prefers-reduced-motion:reduce){.action-feedback.loading::after{animation:none}}
  .view-navigation{display:flex;gap:8px;align-items:center;margin:8px 0}
  @media(min-width:1050px){body[data-view]:not([data-view="dashboard"]){display:grid;grid-template-columns:minmax(0,1.7fr) minmax(0,1fr);gap:12px}body[data-view]:not([data-view="dashboard"])>.topbar,body[data-view]:not([data-view="dashboard"])>.view-navigation,body[data-view]:not([data-view="dashboard"])>.feedback{grid-column:1/-1}}
</style></head><body data-view="${view}">
  <div class="topbar"><div><h1>${escapeHtml(snapshot.name ?? "Painel Gamb Maestro")} <small>${escapeHtml(snapshot.version ?? "")}</small></h1><p class="subtitle">Controle e configuração do Universo Gamb Maestro, com provedores verificáveis,<br>continuidade cercada e custo sem fallback silencioso.</p></div><div class="links"><button class="secondary" data-action="open-model-room">Sala de Conversa</button><button class="secondary" data-action="open-tasks-view">Gamb To-Do</button><button class="action-icon" data-action="open-docs" aria-label="Manual" title="Manual"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 7a7 7 0 0 0-5-2H3v14h4a7 7 0 0 1 5 2 7 7 0 0 1 5-2h4V5h-4a7 7 0 0 0-5 2Zm0 0v14"/></svg></button><button class="action-icon" data-action="open-settings" aria-label="Configurações" title="Configurações"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M10 3h4l.5 2.5 2 .9 2.2-1.4 2.8 2.8-1.4 2.2.9 2L23 12v4l-2.5.5-.9 2 1.4 2.2-2.8 2.8-2.2-1.4-2 .9L14 25h-4l-.5-2.5-2-.9-2.2 1.4-2.8-2.8 1.4-2.2-.9-2L1 16v-4l2.5-.5.9-2L3 7.3l2.8-2.8L8 5.9l2-.9L10 3Z" transform="translate(2 0) scale(.83)"/><circle cx="12" cy="12" r="3"/></svg></button><button class="action-icon" data-action="refresh" aria-label="Recarregar painel" title="Recarregar painel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 11a8 8 0 1 0-2.2 6M20 4v7h-7"/></svg></button><button class="action-icon" data-action="check-update" aria-label="Atualizar Maestro" title="Atualizar Maestro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg></button></div><div id="action-feedback" role="status" aria-live="polite" class="action-feedback">${escapeHtml(snapshot.actionMessage??'')}</div></div>${feedback}
  ${view==='dashboard'?'':'<nav class="view-navigation"><button class="secondary" data-action="back-dashboard">Voltar ao painel</button>'+(view==='tasks'?'<button class="secondary" data-action="todo-popout" title="Destacar visão" aria-label="Destacar visão">Destacar visão</button>':'')+'</nav>'}
  ${view==='dashboard'?todoHtml:todoHtml.replace('name="maestro" id="shared-todo"','id="shared-todo" open').replace('<button type="button" id="todo-popout" class="secondary">Destacar visão</button>','')}
  <details ${view==='dashboard'?'name="maestro"':'open'} id="tasks"><summary>Tarefas do projeto</summary><div class="accordion-body"><div class="task-columns"><section><h2>Tarefas de projeto</h2><small>Workspace: ${escapeHtml(snapshot.workspaceName)}</small><form id="task-form"><input id="objective" aria-label="Objetivo da tarefa" maxlength="400" required autocomplete="off" placeholder="Objetivo curto, sem segredos"><select id="provider" aria-label="Provedor executor"><option value="none">Sem worker</option>${options}</select><button type="submit">Criar checkpoint</button></form><div class="task-list">${snapshot.tasks.length ? snapshot.tasks.map(renderTask).join('') : '<p class="empty">Nenhuma tarefa registrada.</p>'}</div></section></div></div></details>
  <details name="maestro" id="providers"><summary>Visão geral dos provedores</summary><div class="accordion-body"><p class="overview-help">Habilitar um provedor não autoriza execução nem gasto.</p><div class="provider-list">${providers}</div></div></details>
  <details name="maestro" id="conductors"><summary>Eleger assistente responsável</summary><div class="accordion-body"><p>Escolha quem lidera as tarefas e em que ordem os substitutos assumem.</p><p><strong>Responsável principal:</strong> ${escapeHtml(snapshot.providers.find(p => p.id === snapshot.conductorOrder[0])?.label ?? snapshot.conductorOrder[0] ?? "Não definido")}</p><h2>Lista de prioridade</h2><ol class="order">${conductors}</ol></div></details>
  <details name="maestro" id="personas"><summary>Agentes de persona sintética</summary><div class="accordion-body"><p><strong>Catálogo conceitual</strong> <span class="badge severity off">Ainda não habilitado</span></p><p class="overview-help">Personas sintéticas representam perspectivas de usuários e ajudam a orientar hipóteses e critérios de aceitação. Não são pesquisas com pessoas reais, nem agentes ativos nesta versão.</p><div class="grid persona-list"><article class="compact-card"><strong>Usuário iniciante</strong><small>Clareza das instruções, descoberta de funcionalidades e prevenção de erros.</small><span>Modelo proposto · não executável</span></article><article class="compact-card"><strong>Usuário recorrente</strong><small>Eficiência, atalhos, consistência e previsibilidade das tarefas.</small><span>Modelo proposto · não executável</span></article><article class="compact-card"><strong>Usuário de tecnologia assistiva</strong><small>Hipóteses de navegação por teclado e tecnologias assistivas; exige testes reais.</small><span>Modelo proposto · não executável</span></article></div></div></details>
  <details name="maestro" id="skills"><summary>Catálogo de Skills</summary><div class="accordion-body"><div class="skills-toolbar"><small>Selecione as skills a utilizar no chat ou no terminal ativo.</small><button type="button" id="use-skills" data-action="use-skills" disabled>Usar skills selecionadas</button></div><div class="skill-catalog">${skills}</div></div></details>
  <details name="maestro" id="connectors"><summary>Conectores e ferramentas</summary><div class="accordion-body"><small>Escritas externas exigem confirmação.</small><div class="grid">${connectors}</div><section class="remote-section"><div class="heading remote-heading"><h2>Servidores SSH/SFTP</h2><button data-action="add-remote">Gerenciar perfis</button></div><div class="task-list">${remotes}</div></section></div></details>
  <details name="maestro" id="quick-commands"><summary>Comandos rápidos</summary><div class="accordion-body"><div class="links"><button class="secondary" data-action="open-command-palette">Paleta de comandos</button><button class="secondary" data-action="open-ssh-config">Configuração SSH</button><button class="secondary" data-action="open-releases">Baixar atualização</button></div></div></details>
  <details name="maestro" id="operational-boundary"><summary>Cabresto operacional</summary><div class="accordion-body"><p class="boundary">habilitação não concede autorização. Mudanças continuam em staging, com escopo, orçamento, testes, diff e aceite do condutor ativo.</p></div></details>
  <script nonce="${nonce}">const vscode=acquireVsCodeApi();const state={...vscode.getState()};const panels=Array.from(document.querySelectorAll('details[name=maestro]'));const last=panels.find(p=>p.id===state.panel);if(last&&document.body.dataset.view==='dashboard')last.open=true;
if(document.body.dataset.view==='dashboard'){for(const selector of ['#shared-todo > summary','#tasks > summary'])document.querySelector(selector).addEventListener('click',e=>{e.preventDefault();vscode.postMessage({type:'open-tasks-view'})});}
const topbar=document.querySelector('.topbar');const overview=document.querySelector('#providers');const overviewBody=overview.querySelector('.accordion-body');
function fitOverview(){const header=topbar.getBoundingClientRect().height;document.documentElement.style.setProperty('--maestro-topbar-height',header+'px');const next=overview.nextElementSibling.querySelector('summary').getBoundingClientRect().height;const summary=overview.querySelector('summary').getBoundingClientRect().height;const start=Math.max(header,overview.getBoundingClientRect().top);overviewBody.style.maxHeight=Math.max(96,window.innerHeight-start-summary-next-42)+'px'}
for(const p of panels)p.addEventListener('toggle',()=>{if(p.open)for(const other of panels)if(other!==p)other.open=false;state.panel=panels.find(x=>x.open)?.id;vscode.setState(state);if(overview.open)fitOverview()});
const cards=Array.from(document.querySelectorAll('[data-provider-card]'));const openCard=cards.find(p=>p.dataset.providerCard===state.provider);if(openCard)openCard.open=true;
for(const card of cards)card.addEventListener('toggle',()=>{if(card.open)for(const other of cards)if(other!==card)other.open=false;state.provider=cards.find(p=>p.open)?.dataset.providerCard;vscode.setState(state)});
window.addEventListener('resize',fitOverview);new ResizeObserver(fitOverview).observe(topbar);fitOverview();
const skillBoxes=Array.from(document.querySelectorAll('[data-skill]'));const useSkills=document.querySelector('#use-skills');const savedSkills=Array.isArray(state.skills)?state.skills:[];for(const box of skillBoxes)box.checked=savedSkills.includes(box.value);
function selectSkills(){state.skills=skillBoxes.filter(box=>box.checked).map(box=>box.value);useSkills.disabled=!state.skills.length;vscode.setState(state)}for(const box of skillBoxes)box.addEventListener('change',selectSkills);selectSkills();document.querySelector('#task-form').addEventListener('submit',e=>{e.preventDefault();vscode.postMessage({type:'createTask',objective:document.querySelector('#objective').value,provider:document.querySelector('#provider').value})});const actionFeedback=document.querySelector('#action-feedback');let actionBusy=false;let feedbackTimer;if(actionFeedback.textContent)feedbackTimer=setTimeout(()=>{actionFeedback.textContent=''},6000);function actionState(message,busy){actionBusy=busy;actionFeedback.textContent=message;actionFeedback.classList.toggle('loading',busy);for(const b of document.querySelectorAll('[data-action=refresh],[data-action=check-update]'))b.disabled=busy;clearTimeout(feedbackTimer);if(!busy)feedbackTimer=setTimeout(()=>{actionFeedback.textContent=''},6000)}window.addEventListener('message',e=>{if(e.data?.type==='dashboard-action-state')actionState(e.data.message,e.data.busy===true)});document.addEventListener('click',e=>{const b=e.target.closest('button[data-action]');if(!b)return;if(['refresh','check-update'].includes(b.dataset.action)){if(actionBusy)return;actionState(b.dataset.action==='refresh'?'Recarregando painel...':'Verificando atualização...',true)}vscode.postMessage({type:b.dataset.action,providerId:b.dataset.providerId,taskId:b.dataset.taskId,profileId:b.dataset.profileId,skills:b.dataset.action==='use-skills'?state.skills:undefined})});
${todoScript}
</script>
  </body></html>`;
}
