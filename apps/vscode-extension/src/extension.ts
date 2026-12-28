import {TodoController} from './todo-controller.js';

import type {TodoTask} from './todo-bridge.js';
import {StitchController} from './stitch-controller.js';
import {createModelRoomController} from './model-room.js';
import {renderManualHtml} from './webview/manual.js';
import {getSkillCatalog, registerSkills} from './skill-catalog.js';
import {registerEditorInspection} from './editor-inspection.js';
import {createHash, randomBytes, randomUUID} from 'node:crypto';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {checkStable, downloadVerifiedVsix, releaseBase} from './release-update.js';
import {execFile} from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {promisify} from 'node:util';
import {CAPABILITY_REGISTRY, DEFAULT_CONDUCTOR_ORDER, includeCursorInConductorOrder, resolveCursorCli, CursorAdapter, FileCheckpointStore, FileContextStateStore, INITIAL_PROVIDER_CATALOG, type ProviderDescriptor, type TaskOperationalStatus} from '@gamb-maestro/core';
import * as vscode from 'vscode';
import {TaskSyncService} from './task-sync.js';
import {RemoteProfileController} from './ssh-controller.js';
import {SSH_SYNC_KEY} from './ssh-profiles.js';
import {renderDashboardHtml, type DashboardSnapshot, type ProviderRuntimeState} from './webview/dashboard.js';

const execFileAsync = promisify(execFile);
const ENABLED_KEY = 'gambMaestro.providers.enabled';
const CONDUCTOR_ORDER_KEY = 'gambMaestro.conductor.order';
const CONDUCTOR_POLICY_REVISION_KEY = 'gambMaestro.conductor.policyRevision';
const secretKey = (providerId: string): string => `gambMaestro.${providerId}.apiKey`;

function nonce(): string { return randomBytes(24).toString('base64url'); }
async function commandExists(command: string): Promise<boolean> {
  try { await execFileAsync('where.exe', [command], {windowsHide: true, timeout: 3000}); return true; } catch { return false; }
}
async function localHealth(url: string): Promise<boolean> {
  try { const response = await fetch(url, {signal: AbortSignal.timeout(1500)}); return response.ok; } catch { return false; }
}
function enabledMap(context: vscode.ExtensionContext): Record<string, boolean> {
  const saved = context.globalState.get<Record<string, boolean>>(ENABLED_KEY, {});
  return Object.fromEntries(INITIAL_PROVIDER_CATALOG.map((provider) => [provider.id, saved[provider.id] ?? provider.defaultEnabled ?? false]));
}

async function collectRuntime(context: vscode.ExtensionContext): Promise<ProviderRuntimeState[]> {
  const enabled = enabledMap(context);
  const userProfile = process.env.USERPROFILE ?? '';
  const antigravityAvailable = fs.existsSync(path.join(userProfile, '.gemini', 'bin', 'agy.exe')) || Boolean(vscode.extensions.getExtension('google.google-antigravity'));
  const cursorCli = resolveCursorCli();
  let cursorAuthenticated = false;
  if (cursorCli) {
    try {
      const env = {...process.env}; delete env.ELECTRON_RUN_AS_NODE; delete env.CURSOR_API_KEY;
      delete env.CURSOR_API_ENDPOINT;
      const status = await execFileAsync(cursorCli.executable, [cursorCli.entry, 'about', '--format', 'json'], {env, windowsHide: true, timeout: 15000});
      const account = JSON.parse(status.stdout) as {subscriptionTier?: string};
      cursorAuthenticated = account.subscriptionTier?.toLowerCase() === 'free';
    } catch { /* Login or network unavailable. */ }
  }
  const availability: Record<string, boolean> = {
    codex: true,
    cursor: cursorAuthenticated,
    'google-antigravity': antigravityAvailable,
    claude: await commandExists('claude'),
    ollama: await localHealth('http://127.0.0.1:11434/api/version'),
    llamafile: await localHealth('http://127.0.0.1:8080/v1/models'),
    hermes: await commandExists('hermes'),
    copilot: Boolean(vscode.extensions.getExtension('github.copilot')),
  };
  const result: ProviderRuntimeState[] = [];
  for (const provider of INITIAL_PROVIDER_CATALOG) {
    if (provider.id === 'cursor') {
      result.push({id: 'cursor', registered: true, configured: Boolean(cursorCli), available: availability.cursor ?? false, enabled: enabled.cursor ?? true, authorized: false, healthy: availability.cursor ?? false, transport: 'cli', evidence: 'measured', detail: !cursorCli ? 'CLI Cursor não encontrada.' : !cursorAuthenticated ? 'Login/plano Free não comprovado.' : 'Plano Free confirmado; após Antigravity, sujeito à cota da conta.'});
      continue;
    }
    const configured = ['codex', 'google-antigravity', 'ollama', 'llamafile', 'hermes', 'copilot'].includes(provider.id)
      ? Boolean(availability[provider.id])
      : Boolean(await context.secrets.get(secretKey(provider.id)));
    const available = availability[provider.id] ?? configured;
    result.push({id: provider.id, registered: true, configured, available, enabled: enabled[provider.id] ?? false, authorized: false, healthy: available, transport: provider.transports?.[0], detail: available ? 'Disponível neste perfil; execução ainda depende da tarefa.' : configured ? 'Configurado, mas indisponível no momento.' : 'Não configurado ou runtime não detectado.', evidence: available ? 'measured' : 'official'});
  }
  return result;
}

function safeString(value: unknown, max: number): string | null { if (typeof value !== 'string') return null; const trimmed = value.trim(); return trimmed && trimmed.length <= max ? trimmed : null; }

class MaestroDashboardController implements vscode.WebviewViewProvider {
  private panel?: vscode.WebviewPanel;
  private todoWindow?:vscode.WebviewPanel;
  private roomWindow?:vscode.WebviewPanel;
  private roomLocation?:'main'|'detached';
  private readonly room:ReturnType<typeof createModelRoomController>;
  private viewMode:'dashboard'|'tasks'|'room'|'manual'='dashboard';
  private manualWindow?:vscode.WebviewPanel;

  private feedback?: DashboardSnapshot['feedback'];
  private actionMessage?:string;
  private readonly remote: RemoteProfileController;
  private readonly stitch: StitchController;
  private readonly todo:TodoController;
  constructor(private readonly context: vscode.ExtensionContext, private readonly store: FileCheckpointStore, private readonly contextStore: FileContextStateStore, private readonly taskSync: TaskSyncService, private readonly projectId: string, syncAvailable: boolean) {
    this.todo=new TodoController(context.secrets);
    this.room=createModelRoomController(context,()=>enabledMap(context),secretKey);
    this.stitch = new StitchController(context);
    this.remote = new RemoteProfileController(context, () => {if (this.panel) void this.render().catch(() => {});}, syncAvailable);
    context.subscriptions.push(this.remote,this.todo,this.room);
  }

  private panelTitle(): string {
    const manifest = this.context.extension.packageJSON;
    return String(manifest.displayName) + ' ' + String(manifest.version);
  }
  resolveWebviewView(view: vscode.WebviewView): void {
    view.title = this.panelTitle();
    view.webview.options = {enableScripts: true};
    const token = nonce();
    view.webview.html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${token}'; script-src 'nonce-${token}'"><style nonce="${token}">body{padding:1rem}button{background:var(--vscode-button-background);color:var(--vscode-button-foreground);border:0;border-radius:6px;padding:.55rem .8rem;cursor:pointer}button:focus-visible{outline:2px solid var(--vscode-focusBorder);outline-offset:2px}</style></head><body><button type="button" id="open">Abrir painel</button><script nonce="${token}">const host=acquireVsCodeApi();document.getElementById('open').addEventListener('click',()=>host.postMessage('open'));</script></body></html>`;
    const open = () => {void vscode.commands.executeCommand('gambMaestro.openDashboard');};
    const messages = view.webview.onDidReceiveMessage(message => {if (message === 'open') open();});
    const visibility = view.onDidChangeVisibility(() => {if (view.visible) open();});
    view.onDidDispose(() => {messages.dispose(); visibility.dispose();});
    if (view.visible) open();
  }
  openPanel(): void {
    if (this.panel) {this.panel.reveal(this.panel.viewColumn ?? vscode.ViewColumn.One); return;}
    const panel = vscode.window.createWebviewPanel('gambMaestro.dashboard', this.panelTitle(), vscode.ViewColumn.One, {enableScripts: true, retainContextWhenHidden: true});
    this.panel = panel;
    panel.iconPath = vscode.Uri.joinPath(this.context.extensionUri, 'resources', 'maestro-color.png');
    const webview=panel.webview;
    const messages = webview.onDidReceiveMessage(message => this.handle(message,webview));
    panel.onDidDispose(() => {messages.dispose(); if (this.panel === panel) {this.todo.detach(webview); if(this.roomLocation==='main'){this.room.unmount();this.roomLocation=undefined;} this.panel = undefined; this.viewMode='dashboard';}});
    void this.render().catch(error => {void vscode.window.showErrorMessage('Painel Gamb Maestro: ' + String(error));});
  }
  private async render(includePopup=false): Promise<void> {
    const snapshot: DashboardSnapshot = {
      version: String(this.context.extension.packageJSON.version),
      name: String(this.context.extension.packageJSON.displayName),
      providers: INITIAL_PROVIDER_CATALOG,
      runtime: await collectRuntime(this.context),
      connectors: await this.stitch.manifests(CAPABILITY_REGISTRY),
      stitch: await this.stitch.state(),
      conductorOrder: this.context.globalState.get<string[]>(CONDUCTOR_ORDER_KEY, [...DEFAULT_CONDUCTOR_ORDER]),
      tasks: await this.taskSync.reconcile(),
      remoteProfiles: await this.remote.profiles(),
      skills: await getSkillCatalog(this.context).catch(() => []),
      workspaceName: vscode.workspace.workspaceFolders?.[0]?.name ?? 'sem workspace', feedback: this.feedback, actionMessage:this.actionMessage,
    };
    if (this.panel&&(this.viewMode==='dashboard'||this.viewMode==='tasks'))this.panel.webview.html=renderDashboardHtml(snapshot,nonce(),this.viewMode);
    if(includePopup&&this.todoWindow)this.todoWindow.webview.html=renderDashboardHtml(snapshot,nonce(),'tasks-detached');
  }
  async openTodoWindow():Promise<void>{
    if(this.todoWindow){this.todoWindow.reveal();return;}
    const commands=await vscode.commands.getCommands(true);
    const panel=vscode.window.createWebviewPanel('gambMaestro.tasks','Minhas tarefas | Gamb Maestro',vscode.ViewColumn.Beside,{enableScripts:true,retainContextWhenHidden:true});
    this.todoWindow=panel;
    const webview=panel.webview;
    const messages=webview.onDidReceiveMessage(message=>this.handle(message,webview));
    panel.onDidDispose(()=>{messages.dispose();this.todo.detach(webview);if(this.todoWindow===panel)this.todoWindow=undefined;});
    await this.render(true);
    if(commands.includes('workbench.action.moveEditorToNewWindow')&&panel.active){
      try{await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow');return;}catch{/* existing panel remains available */}
    }
    void vscode.window.showInformationMessage('Tarefas abertas em uma aba separada. Use Mover para nova janela no menu da aba se o editor oferecer essa opção.');
  }
  async openDashboard():Promise<void>{
    this.openPanel();
    if(this.roomLocation==='main'){this.room.unmount();this.roomLocation=undefined;}
    this.viewMode='dashboard';
    await this.render();
  }
  async openTasksView():Promise<void>{
    this.openPanel();
    if(this.roomLocation==='main'){this.room.unmount();this.roomLocation=undefined;}
    this.viewMode='tasks';
    await this.render();
  }
  async openRoom():Promise<void>{
    if(this.roomWindow){this.roomWindow.reveal();return;}
    this.openPanel();
    if(!this.panel)return;
    this.todo.suspend(this.panel.webview);this.viewMode='room';this.roomLocation='main';
    this.room.mount(this.panel.webview,async()=>{this.roomLocation=undefined;this.viewMode='dashboard';await this.render();},async()=>{this.roomLocation=undefined;this.viewMode='dashboard';await this.render();await this.openRoomWindow();});
  }
  private async openRoomWindow():Promise<void>{
    if(this.roomWindow){this.roomWindow.reveal();return;}
    const commands=await vscode.commands.getCommands(true);
    const panel=vscode.window.createWebviewPanel('gambMaestro.roomDetached','Sala de Conversa | Gamb Maestro',vscode.ViewColumn.Beside,{enableScripts:true,retainContextWhenHidden:true,localResourceRoots:[]});
    this.roomWindow=panel;this.roomLocation='detached';
    panel.onDidDispose(()=>{if(this.roomWindow===panel){if(this.roomLocation==='detached')this.room.unmount();this.roomWindow=undefined;this.roomLocation=undefined;}});
    this.room.mount(panel.webview,async()=>{panel.dispose();await this.openDashboard();});
    if(commands.includes('workbench.action.moveEditorToNewWindow')&&panel.active){
      try{await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow');return;}catch{/* fallback */}
    }
  }
  private async readManual():Promise<string>{return Buffer.from(await vscode.workspace.fs.readFile(vscode.Uri.joinPath(this.context.extensionUri,'GUIA.md'))).toString('utf8');}
  async openManual():Promise<void>{
    this.openPanel();
    if(this.roomLocation==='main'){this.room.unmount();this.roomLocation=undefined;}
    const document=await this.readManual();
    this.viewMode='manual';
    if(this.panel)this.todo.suspend(this.panel.webview);
    if(this.panel)this.panel.webview.html=renderManualHtml(document,nonce());
  }
  private async detachManual():Promise<void>{
    if(this.manualWindow){this.manualWindow.reveal();return;}
    const document=await this.readManual();
    const commands=await vscode.commands.getCommands(true);
    const panel=vscode.window.createWebviewPanel('gambMaestro.manual','Manual | Gamb Maestro',vscode.ViewColumn.Beside,{enableScripts:true,localResourceRoots:[]});
    this.manualWindow=panel;
    const view=panel.webview;const receive=view.onDidReceiveMessage(message=>this.handle(message,view));
    panel.onDidDispose(()=>{receive.dispose();if(this.manualWindow===panel)this.manualWindow=undefined;});
    view.html=renderManualHtml(document,nonce(),true);
    if(commands.includes('workbench.action.moveEditorToNewWindow')&&panel.active){try{await vscode.commands.executeCommand('workbench.action.moveEditorToNewWindow');}catch{}}
  }
  private copyingTodo=false;
  private async createCheckpoint(objective:string,provider:string,imported?:TodoTask):Promise<void>{
        const order = this.context.globalState.get<string[]>(CONDUCTOR_ORDER_KEY, [...DEFAULT_CONDUCTOR_ORDER]); const now = new Date().toISOString(); const taskId = imported ? 'todo-'+createHash('sha256').update(this.projectId+'\0'+imported.id).digest('hex') : randomUUID(); const capsuleId = randomUUID(); const officialConductor = order[0] ?? 'codex'; const policyRevision = this.context.globalState.get<number>(CONDUCTOR_POLICY_REVISION_KEY, 1);
        if(imported){
          const existing=await this.store.getTask(taskId);
          if(existing){
            if(existing.projectId!==this.projectId)throw new Error('Destino de tarefa incompatível.');
            this.feedback={kind:'success',message:'Esta tarefa já foi copiada para o projeto.'};return;
          }
        }
        await this.contextStore.saveCapsule({schemaVersion: '1.0.1', capsuleId, taskId, projectId: this.projectId, sequence: 1, objective, acceptanceCriteria: [], activeConstraints: ['Sem gasto pago sem autorização', 'Sem alteração fora do escopo aprovado'], decisions: [], completedSteps: [], pendingSteps: ['Revisar escopo, orçamento e sucessão antes do ciclo delegado'], nextAction: 'Revisar o contrato de execução no Painel Gamb Maestro.', files: [], validations: [], blockers: [], errorKnowledgeRefs: [], providerLineage: [officialConductor], estimatedTokens: 0, invalidationKeys: [], createdAt: now});
        await this.store.saveTask({schemaVersion: '1.0.1', id: taskId, projectId: this.projectId, objective, conductor: officialConductor, officialConductor, activeConductor: officialConductor, conductorEpoch: 0, conductorPolicyRevision: policyRevision, continuityRequired: true, contextCapsuleId: capsuleId, conductorOrder: order, approvedConductors: [...order], authorizedProviders: provider === 'none' ? [] : [provider], allowPaidProviders: false, provider: provider === 'none' ? undefined : provider, status: 'ready', startedAt: now, updatedAt: now, completedSteps: [], pendingSteps: ['Revisar escopo, orçamento e sucessão antes do ciclo delegado'], filesModified: [], metadata: imported ? {todoSourceId:imported.id,todoSourceRevision:imported.rev,todoDetail:imported.detail,todoPriority:imported.priority,todoPending:imported.pending,todoDue:imported.due??''} : undefined, resumeInstruction: 'Revisar a tarefa no Painel Gamb Maestro.'});
        await this.taskSync.reconcile();
        this.feedback = {kind: 'success', message: imported ? 'Tarefa copiada para o projeto. Original preservado no Dashboard; nenhum provedor foi executado.' : 'Ponto de continuidade criado. Nenhum provedor foi executado.'};
  }
  private async handle(message: unknown,sourceView?:vscode.Webview): Promise<void> {
    if (typeof message !== 'object' || message === null || !('type' in message)) return;
    const payload = message as Record<string, unknown>;
    const type = safeString(payload.type, 60);
    if(type?.startsWith('room-')||type==='detach-room')return;
    if(type==='manual-github'){void vscode.env.openExternal(vscode.Uri.parse('https://github.com/gamberine/gamb-maestro/blob/main/apps/vscode-extension/GUIA.md'));return;}
    if(type==='manual-back'){if(sourceView&&this.manualWindow&&sourceView===this.manualWindow.webview)this.manualWindow.dispose();await this.openDashboard();return;}
    if(type==='manual-detach'){await this.openDashboard();await this.detachManual();return;}
    const todoView=sourceView??this.panel?.webview;
    if(type==='open-tasks-view'){await this.openTasksView();return;}
    if(type==='back-dashboard'){if(sourceView&&this.todoWindow&&sourceView===this.todoWindow.webview)this.todoWindow.dispose();await this.openDashboard();return;}
    if(type==='todo-ready'&&todoView){this.todo.snapshot(todoView);return;}
    if(type==='todo-popout'&&todoView){if(this.panel&&todoView===this.panel.webview&&this.viewMode==='tasks')this.viewMode='dashboard';await this.openTodoWindow();return;}
    if(type==='todo-copy-to-project'&&todoView){
      if(this.copyingTodo)return;
      const task=this.todo.taskForCopy(payload.id,payload.rev);
      const workspace=vscode.workspace.workspaceFolders;
      if(!task||workspace?.length!==1){void vscode.window.showWarningMessage('Atualize a lista e abra um workspace de projeto com uma pasta.');return;}
      this.copyingTodo=true;
      try{
        const confirm=await vscode.window.showInformationMessage('Copiar para o projeto '+workspace[0]!.name+'?',{modal:true,detail:'Tarefa: '+task.title+'\nA tarefa original permanece no Dashboard. O título pode ser sincronizado pelo editor; os detalhes ficam no checkpoint local. Nenhum provedor será executado.'},'Copiar para projeto');
        if(confirm!=='Copiar para projeto')return;
        if(!this.todo.taskForCopy(task.id,task.rev)||vscode.workspace.workspaceFolders?.[0]?.uri.toString()!==workspace[0]!.uri.toString()){void vscode.window.showWarningMessage('Tarefa ou workspace mudou. Atualize e tente novamente.');return;}
        await this.createCheckpoint(task.title,'none',task);
        await this.render(true);
      }catch{void vscode.window.showErrorMessage('Não foi possível confirmar a cópia. A tarefa original permanece no Dashboard.');}
      finally{this.copyingTodo=false;}
      return;
    }
    if(type?.startsWith('todo-')&&todoView){await this.todo.handle(type,payload,todoView);return;}
    this.feedback = undefined;
    try {
      if (type === 'refresh'){this.actionMessage='Painel recarregado.';try{await this.render();}finally{this.actionMessage=undefined;}return;}
      if (type === 'check-update'){const message=await vscode.commands.executeCommand<string>('gambMaestro.updateSkills');if(sourceView)void sourceView.postMessage({type:'dashboard-action-state',message:message??'Verificação concluída.',busy:false});return;}
      if (type === 'open-model-room') return void await vscode.commands.executeCommand('gambMaestro.openModelRoom');
      if (type === 'use-skills') {
        const names = Array.isArray(payload.skills) ? payload.skills.filter((name): name is string => typeof name === 'string' && /^gamb-[a-z0-9-]+$/.test(name)) : [];
        if (!names.length) throw new Error('Selecione ao menos uma skill.');
        return void await vscode.commands.executeCommand('gambMaestro.useSkills', names);
      }
      if (type === 'delegate-cursor') return void await vscode.commands.executeCommand('gambMaestro.delegateCursor');
      if (type === 'open-docs') return void await this.openManual();
      if (type === 'open-releases') return void await vscode.env.openExternal(vscode.Uri.parse(vscode.workspace.getConfiguration('gambMaestro').get('releaseUrl', 'https://github.com/gamberine/gamb-maestro/releases')));
      if (type === 'open-settings') return void await vscode.commands.executeCommand('workbench.action.openSettings', '@ext:gamberine.gamb-maestro-vscode');
      if (type === 'open-command-palette') return void await vscode.commands.executeCommand('workbench.action.showCommands');
      if (type === 'open-ssh-config') return void await this.remote.openConfig();
      if (type === 'configure-stitch') {
        await this.stitch.configure();
      } else if (type === 'check-stitch') {
        await this.stitch.check();
      } else if (type === 'disconnect-stitch') {
        await this.stitch.disconnect();
      } else if (type === 'invoke-stitch') {
        await this.stitch.invoke();
      } else if (type === 'toggle-provider') {
        const providerId = safeString(payload.providerId, 40);
        if (!providerId || !INITIAL_PROVIDER_CATALOG.some((p) => p.id === providerId)) throw new Error('Provider inválido.');
        const values = enabledMap(this.context); values[providerId] = !values[providerId];
        await this.context.globalState.update(ENABLED_KEY, values);
        this.feedback = {kind: 'success', message: `${providerId} ${values[providerId] ? 'habilitado para elegibilidade' : 'desativado'}. Nenhuma execução foi autorizada.`};
      } else if (type === 'configure-provider') {
        const providerId = safeString(payload.providerId, 40);
        const provider = INITIAL_PROVIDER_CATALOG.find((p) => p.id === providerId);
        if (!provider) throw new Error('Provider inválido.');
        const value = await vscode.window.showInputBox({title: `Configurar ${provider.label}`, prompt: 'A chave será guardada somente no SecretStorage deste perfil.', password: true, ignoreFocusOut: true, validateInput: (input) => input.trim().length >= 12 ? undefined : 'Informe uma chave válida.'});
        if (value) await this.context.secrets.store(secretKey(provider.id), value.trim());
      } else if (type === 'move-conductor-up' || type === 'move-conductor-down') {
        const id = safeString(payload.providerId, 40); const order = this.context.globalState.get<string[]>(CONDUCTOR_ORDER_KEY, [...DEFAULT_CONDUCTOR_ORDER]); const index = id ? order.indexOf(id) : -1;
        const target = type === 'move-conductor-up' ? index - 1 : index + 1;
        if (index >= 0 && target >= 0 && target < order.length) { const current = order[index]!; const replacement = order[target]!; order[index] = replacement; order[target] = current; await this.context.globalState.update(CONDUCTOR_ORDER_KEY, order); const revision = this.context.globalState.get<number>(CONDUCTOR_POLICY_REVISION_KEY, 1); await this.context.globalState.update(CONDUCTOR_POLICY_REVISION_KEY, revision + 1); }
      } else if (type === 'createTask') {
        const objective = safeString(payload.objective, 400); const provider = safeString(payload.provider, 40);
        if (!objective || !provider || (provider !== 'none' && !INITIAL_PROVIDER_CATALOG.some((p) => p.id === provider))) throw new Error('Objetivo ou provedor inválido.');
        await this.createCheckpoint(objective, provider);
      } else if (type === 'pause-task' || type === 'resume-task') {
        const id = safeString(payload.taskId, 100); if (!id) throw new Error('Tarefa inválida.'); const task = await this.store.getTask(id); if (!task) throw new Error('Tarefa não encontrada.');
        const next: TaskOperationalStatus = type === 'pause-task' ? 'paused' : 'ready'; await this.store.saveTask({...task, status: next, updatedAt: new Date().toISOString()});
        await this.taskSync.reconcile();
      } else if (type === 'add-remote') {
        return void await this.remote.open();
      } else if (type === 'open-remote') {
        const id = safeString(payload.profileId, 130); if (!id) throw new Error('Perfil remoto inválido.');
        return void await this.remote.openRemote(id);
      }
      await this.render();
    } catch (error) { this.feedback = {kind: 'error', message: error instanceof Error ? error.message : 'Falha ao processar ação.'}; await this.render(); }
  }
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  let updating = false;
  const updateStatus=vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Right,50);
  updateStatus.name='Gamb Maestro: atualizar';
  updateStatus.command='gambMaestro.updateSkills';
  updateStatus.text='$(cloud-download) Maestro';
  updateStatus.tooltip='Verificar atualização no canal estável do Gamb Maestro';
  updateStatus.show();
  let checking=false;
  const checkQuietly=async()=>{
    if(checking||updating)return;
    checking=true;
    try{
      const next=await checkStable(String(context.extension.packageJSON.version));
      updateStatus.text=next?'$(cloud-download) Maestro '+next:'$(check) Maestro';
      updateStatus.tooltip=next?'Gamb Maestro '+next+' disponível. Clique para revisar e instalar.':'Gamb Maestro atualizado. Clique para verificar.';
    }catch{updateStatus.text='$(cloud-download) Maestro';updateStatus.tooltip='Canal estável indisponível. Clique para tentar novamente.';}
    finally{checking=false;}
  };
  const updateTimer=setInterval(()=>void checkQuietly(),3600000);
  context.subscriptions.push(updateStatus,{dispose:()=>clearInterval(updateTimer)});
  void checkQuietly();
  context.subscriptions.push(vscode.commands.registerCommand('gambMaestro.updateSkills', async () => {
    if (updating) return 'Ja existe uma atualizacao em andamento.';
    updating = true;
    try {
      const installed = String(context.extension.packageJSON.version);
      updateStatus.text='$(sync~spin) Maestro';
      const next = await checkStable(installed);
      if (!next) {updateStatus.text='$(check) Maestro';updateStatus.tooltip='Gamb Maestro '+installed+' atualizado.';return 'Nenhuma versao nova disponivel.';}
      updateStatus.text='$(cloud-download) Maestro '+next;
      const choice = await vscode.window.showInformationMessage('Gamb Maestro ' + next + ' está disponível.', {modal: true, detail: 'Versão instalada: ' + installed + '. A atualização verifica o SHA-256 do VSIX.'}, 'Instalar', 'Ver release');
      if (choice === 'Ver release') {await vscode.env.openExternal(vscode.Uri.parse(releaseBase + '/tag/v' + next)); return 'Release '+next+' disponivel.';}
      if (choice !== 'Instalar') return 'Versao '+next+' disponivel; instalacao nao iniciada.';
      await vscode.window.withProgress({location: vscode.ProgressLocation.Notification, title: 'Gamb Maestro: verificando e instalando ' + next}, async () => {
        const {name, bytes} = await downloadVerifiedVsix(next);
        const directory = await mkdtemp(path.join(tmpdir(), 'gamb-maestro-vsix-'));
        try {
          const file = path.join(directory, name);
          await writeFile(file, bytes);
          await vscode.commands.executeCommand('workbench.extensions.installExtension', vscode.Uri.file(file));
        } finally {await rm(directory, {recursive: true, force: true});}
      });
      if (await vscode.window.showInformationMessage('Gamb Maestro atualizado. Recarregue para sincronizar as skills.', 'Recarregar') === 'Recarregar') await vscode.commands.executeCommand('workbench.action.reloadWindow');
      return 'Atualizacao instalada; recarregue o editor.';
    } catch (error) {
      updateStatus.text='$(warning) Maestro';updateStatus.tooltip='Nao foi possivel verificar ou instalar. Clique para tentar novamente.';return 'Falha ao verificar ou instalar. Tente novamente.';
    } finally {updating = false;}
  }));
  void registerSkills(context).catch(error => vscode.window.showErrorMessage('Catálogo Gamb: ' + String(error)));
  if (!context.globalState.get<boolean>('gambMaestro.cursor.orderMigrated', false)) {
    const order = context.globalState.get<string[]>(CONDUCTOR_ORDER_KEY, [...DEFAULT_CONDUCTOR_ORDER]);
    await context.globalState.update(CONDUCTOR_ORDER_KEY, includeCursorInConductorOrder(order));
    await context.globalState.update('gambMaestro.cursor.orderMigrated', true);
  }
  context.subscriptions.push(vscode.commands.registerCommand('gambMaestro.delegateCursor', async (task?: {prompt: string}) => {
    if (!enabledMap(context).cursor) throw new Error('Cursor desativado no painel.');
    const workspace = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
    if (!workspace) throw new Error('Abra o workspace da tarefa.');
    const prompt = task?.prompt ?? await vscode.window.showInputBox({title: 'Cursor: tarefa de análise ou planejamento', prompt: 'O resultado será revisado pelo condutor; este comando usa modo plan.'});
    if (!prompt) return;
    const freeUsageVerified = true; // Adapter checks the actual account tier before each request.
    const result = await new CursorAdapter().execute({prompt, workspace, freeUsageVerified});
    await vscode.window.showTextDocument(await vscode.workspace.openTextDocument({content: result.text, language: 'markdown'}));
  }));
  registerEditorInspection(context);
  const store = new FileCheckpointStore(path.join(context.globalStorageUri.fsPath, 'checkpoints'));
  const contextStore = new FileContextStateStore(path.join(context.globalStorageUri.fsPath, 'context-state'));
  const projectId = vscode.workspace.getConfiguration('gambMaestro').get<string>('projectId')?.trim()
    || vscode.workspace.workspaceFolders?.[0]?.name
    || 'sem-workspace';
  const taskSync = new TaskSyncService(context.globalState, store, projectId);
  const syncAvailable = taskSync.register([SSH_SYNC_KEY]);
  const controller = new MaestroDashboardController(context, store, contextStore, taskSync, projectId, syncAvailable);
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 10); status.text = '$(server-process) ' + context.extension.packageJSON.displayName + ' ' + context.extension.packageJSON.version; status.tooltip = 'Abrir ' + context.extension.packageJSON.displayName + ' ' + context.extension.packageJSON.version; status.command = 'gambMaestro.openDashboard'; status.show();
  context.subscriptions.push(status, vscode.window.registerWebviewViewProvider('gambMaestro.dashboardView', controller), vscode.window.onDidChangeWindowState(({focused}) => { if (focused) void taskSync.reconcile(); }), vscode.commands.registerCommand('gambMaestro.openDashboard', () => controller.openDashboard()), vscode.commands.registerCommand('gambMaestro.openModelRoom', () => controller.openRoom()), vscode.commands.registerCommand('gambMaestro.openTodoWindow', () => controller.openTodoWindow()), vscode.commands.registerCommand('gambMaestro.openTasksView', () => controller.openTasksView()), vscode.commands.registerCommand('gambMaestro.openManual', () => controller.openManual()), vscode.commands.registerCommand('gambMaestro.configureProvider', async () => { const selected = await vscode.window.showQuickPick(INITIAL_PROVIDER_CATALOG.filter((p) => p.requirements?.some((r) => /chave/i.test(r))).map((p) => ({label: p.label, id: p.id}))); if (!selected) return; const value = await vscode.window.showInputBox({title: `Configurar ${selected.label}`, password: true, ignoreFocusOut: true}); if (value) await context.secrets.store(secretKey(selected.id), value.trim()); }));
}
export function deactivate(): void {}
