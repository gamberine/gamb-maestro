import {registerModelRoom} from './model-room.js';
import {registerSkills} from './skill-catalog.js';
import {registerEditorInspection} from './editor-inspection.js';
import {randomBytes, randomUUID} from 'node:crypto';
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
import {renderDashboardHtml, type DashboardSnapshot, type ProviderRuntimeState, type RemoteProfileView} from './webview/dashboard.js';

const execFileAsync = promisify(execFile);
const ENABLED_KEY = 'gambMaestro.providers.enabled';
const CONDUCTOR_ORDER_KEY = 'gambMaestro.conductor.order';
const CONDUCTOR_POLICY_REVISION_KEY = 'gambMaestro.conductor.policyRevision';
const REMOTE_PROFILES_KEY = 'gambMaestro.remote.profiles';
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

  private feedback?: DashboardSnapshot['feedback'];
  constructor(private readonly context: vscode.ExtensionContext, private readonly store: FileCheckpointStore, private readonly contextStore: FileContextStateStore, private readonly taskSync: TaskSyncService, private readonly projectId: string) {}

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
    const messages = panel.webview.onDidReceiveMessage(message => this.handle(message));
    panel.onDidDispose(() => {messages.dispose(); if (this.panel === panel) this.panel = undefined;});
    void this.render().catch(error => {void vscode.window.showErrorMessage('Painel Gamb Maestro: ' + String(error));});
  }
  private async render(): Promise<void> {
    const snapshot: DashboardSnapshot = {
      version: String(this.context.extension.packageJSON.version),
      name: String(this.context.extension.packageJSON.displayName),
      providers: INITIAL_PROVIDER_CATALOG,
      runtime: await collectRuntime(this.context),
      connectors: CAPABILITY_REGISTRY,
      conductorOrder: this.context.globalState.get<string[]>(CONDUCTOR_ORDER_KEY, [...DEFAULT_CONDUCTOR_ORDER]),
      tasks: await this.taskSync.reconcile(),
      remoteProfiles: this.context.globalState.get<RemoteProfileView[]>(REMOTE_PROFILES_KEY, []),
      workspaceName: vscode.workspace.workspaceFolders?.[0]?.name ?? 'sem workspace', feedback: this.feedback,
    };
    const html = renderDashboardHtml(snapshot, nonce());
    if (this.panel) this.panel.webview.html = html;
  }
  private async handle(message: unknown): Promise<void> {
    if (typeof message !== 'object' || message === null || !('type' in message)) return;
    const payload = message as Record<string, unknown>;
    const type = safeString(payload.type, 60);
    this.feedback = undefined;
    try {
      if (type === 'refresh') return void await this.render();
      if (type === 'check-update') return void await vscode.commands.executeCommand('gambMaestro.updateSkills');
      if (type === 'open-model-room') return void await vscode.commands.executeCommand('gambMaestro.openModelRoom');
      if (type === 'delegate-cursor') return void await vscode.commands.executeCommand('gambMaestro.delegateCursor');
      if (type === 'open-docs') return void await vscode.commands.executeCommand('vscode.open', vscode.Uri.joinPath(this.context.extensionUri, 'GUIA.md'));
      if (type === 'open-releases') return void await vscode.env.openExternal(vscode.Uri.parse(vscode.workspace.getConfiguration('gambMaestro').get('releaseUrl', 'https://github.com/gamberine/gamb-maestro/releases')));
      if (type === 'open-settings') return void await vscode.commands.executeCommand('workbench.action.openSettings', '@ext:gamberine.gamb-maestro-vscode');
      if (type === 'open-command-palette') return void await vscode.commands.executeCommand('workbench.action.showCommands');
      if (type === 'open-ssh-config') {
        const config = path.join(process.env.USERPROFILE ?? '', '.ssh', 'config');
        if (!fs.existsSync(config)) throw new Error('Arquivo ~/.ssh/config não existe. Crie-o manualmente antes de cadastrar hosts.');
        return void await vscode.commands.executeCommand('vscode.open', vscode.Uri.file(config));
      }
      if (type === 'toggle-provider') {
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
        const order = this.context.globalState.get<string[]>(CONDUCTOR_ORDER_KEY, [...DEFAULT_CONDUCTOR_ORDER]); const now = new Date().toISOString(); const taskId = randomUUID(); const capsuleId = randomUUID(); const officialConductor = order[0] ?? 'codex'; const policyRevision = this.context.globalState.get<number>(CONDUCTOR_POLICY_REVISION_KEY, 1);
        await this.contextStore.saveCapsule({schemaVersion: '1.0.1', capsuleId, taskId, projectId: this.projectId, sequence: 1, objective, acceptanceCriteria: [], activeConstraints: ['Sem gasto pago sem autorização', 'Sem alteração fora do escopo aprovado'], decisions: [], completedSteps: [], pendingSteps: ['Revisar escopo, orçamento e sucessão antes do ciclo delegado'], nextAction: 'Revisar o contrato de execução no Painel Gamb Maestro.', files: [], validations: [], blockers: [], errorKnowledgeRefs: [], providerLineage: [officialConductor], estimatedTokens: 0, invalidationKeys: [], createdAt: now});
        await this.store.saveTask({schemaVersion: '1.0.1', id: taskId, projectId: this.projectId, objective, conductor: officialConductor, officialConductor, activeConductor: officialConductor, conductorEpoch: 0, conductorPolicyRevision: policyRevision, continuityRequired: true, contextCapsuleId: capsuleId, conductorOrder: order, approvedConductors: [...order], authorizedProviders: provider === 'none' ? [] : [provider], allowPaidProviders: false, provider: provider === 'none' ? undefined : provider, status: 'ready', startedAt: now, updatedAt: now, completedSteps: [], pendingSteps: ['Revisar escopo, orçamento e sucessão antes do ciclo delegado'], filesModified: [], resumeInstruction: 'Revisar a tarefa no Painel Gamb Maestro.'});
        await this.taskSync.reconcile();
        this.feedback = {kind: 'success', message: 'Ponto de continuidade criado. Nenhum provedor foi executado.'};
      } else if (type === 'pause-task' || type === 'resume-task') {
        const id = safeString(payload.taskId, 100); if (!id) throw new Error('Tarefa inválida.'); const task = await this.store.getTask(id); if (!task) throw new Error('Tarefa não encontrada.');
        const next: TaskOperationalStatus = type === 'pause-task' ? 'paused' : 'ready'; await this.store.saveTask({...task, status: next, updatedAt: new Date().toISOString()});
        await this.taskSync.reconcile();
      } else if (type === 'add-remote') {
        const hostAlias = await vscode.window.showInputBox({title: 'Adicionar perfil SSH/SFTP', prompt: 'Alias já existente em ~/.ssh/config', validateInput: (input) => /^[A-Za-z0-9._-]+$/.test(input) ? undefined : 'Use apenas letras, números, ponto, hífen e sublinhado.'});
        if (hostAlias) { const remotePath = await vscode.window.showInputBox({title: 'Pasta remota', value: '/', validateInput: (input) => input.startsWith('/') ? undefined : 'Use caminho absoluto.'}); if (remotePath) { const profiles = this.context.globalState.get<RemoteProfileView[]>(REMOTE_PROFILES_KEY, []); profiles.push({id: randomUUID(), hostAlias, remotePath}); await this.context.globalState.update(REMOTE_PROFILES_KEY, profiles); } }
      } else if (type === 'open-remote') {
        const id = safeString(payload.profileId, 100); const profile = this.context.globalState.get<RemoteProfileView[]>(REMOTE_PROFILES_KEY, []).find((p) => p.id === id); if (!profile) throw new Error('Perfil remoto não encontrado.');
        await vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.parse(`vscode-remote://ssh-remote+${encodeURIComponent(profile.hostAlias)}${profile.remotePath}`), true);
      }
      await this.render();
    } catch (error) { this.feedback = {kind: 'error', message: error instanceof Error ? error.message : 'Falha ao processar ação.'}; await this.render(); }
  }
}

export async function activate(context: vscode.ExtensionContext): Promise<void> {
  let updating = false;
  context.subscriptions.push(vscode.commands.registerCommand('gambMaestro.updateSkills', async () => {
    if (updating) return;
    updating = true;
    try {
      const installed = String(context.extension.packageJSON.version);
      const next = await vscode.window.withProgress({location: vscode.ProgressLocation.Notification, title: 'Gamb Maestro: buscando atualização no GitHub'}, () => checkStable(installed));
      if (!next) {await vscode.window.showInformationMessage('Gamb Maestro ' + installed + ': nenhuma atualização mais recente no canal estável.'); return;}
      const choice = await vscode.window.showInformationMessage('Gamb Maestro ' + next + ' está disponível.', {modal: true, detail: 'Versão instalada: ' + installed + '. A atualização verifica o SHA-256 do VSIX.'}, 'Instalar', 'Ver release');
      if (choice === 'Ver release') {await vscode.env.openExternal(vscode.Uri.parse(releaseBase + '/tag/v' + next)); return;}
      if (choice !== 'Instalar') return;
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
    } catch (error) {
      await vscode.window.showErrorMessage('Não foi possível atualizar o Gamb Maestro: ' + (error instanceof Error ? error.message : String(error)));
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
  registerModelRoom(context, () => enabledMap(context), secretKey);
  const store = new FileCheckpointStore(path.join(context.globalStorageUri.fsPath, 'checkpoints'));
  const contextStore = new FileContextStateStore(path.join(context.globalStorageUri.fsPath, 'context-state'));
  const projectId = vscode.workspace.getConfiguration('gambMaestro').get<string>('projectId')?.trim()
    || vscode.workspace.workspaceFolders?.[0]?.name
    || 'sem-workspace';
  const taskSync = new TaskSyncService(context.globalState, store, projectId);
  taskSync.register();
  const controller = new MaestroDashboardController(context, store, contextStore, taskSync, projectId);
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 10); status.text = '$(server-process) ' + context.extension.packageJSON.displayName + ' ' + context.extension.packageJSON.version; status.tooltip = 'Abrir ' + context.extension.packageJSON.displayName + ' ' + context.extension.packageJSON.version; status.command = 'gambMaestro.openDashboard'; status.show();
  context.subscriptions.push(status, vscode.window.registerWebviewViewProvider('gambMaestro.dashboardView', controller), vscode.window.onDidChangeWindowState(({focused}) => { if (focused) void taskSync.reconcile(); }), vscode.commands.registerCommand('gambMaestro.openDashboard', () => controller.openPanel()), vscode.commands.registerCommand('gambMaestro.configureProvider', async () => { const selected = await vscode.window.showQuickPick(INITIAL_PROVIDER_CATALOG.filter((p) => p.requirements?.some((r) => /chave/i.test(r))).map((p) => ({label: p.label, id: p.id}))); if (!selected) return; const value = await vscode.window.showInputBox({title: `Configurar ${selected.label}`, password: true, ignoreFocusOut: true}); if (value) await context.secrets.store(secretKey(selected.id), value.trim()); }));
}
export function deactivate(): void {}
