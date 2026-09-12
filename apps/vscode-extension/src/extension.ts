import {randomBytes, randomUUID} from 'node:crypto';
import {execFile} from 'node:child_process';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {promisify} from 'node:util';
import {
  FileCheckpointStore,
  INITIAL_PROVIDER_CATALOG,
  type TaskOperationalStatus,
  type TaskRecord,
} from '@gamb-maestro/core';
import * as vscode from 'vscode';
import {
  renderDashboardHtml,
  type DashboardSnapshot,
  type ProviderRuntimeState,
} from './webview/dashboard.js';

const execFileAsync = promisify(execFile);
const GLM_SECRET_KEY = 'gambMaestro.glm.apiKey';

function nonce(): string {
  return randomBytes(24).toString('base64url');
}

async function commandExists(command: string): Promise<boolean> {
  try {
    await execFileAsync('where.exe', [command], {windowsHide: true, timeout: 3000});
    return true;
  } catch {
    return false;
  }
}

async function collectRuntime(context: vscode.ExtensionContext): Promise<ProviderRuntimeState[]> {
  const userProfile = process.env.USERPROFILE ?? '';
  const antigravityCli = path.join(userProfile, '.gemini', 'bin', 'agy.exe');
  const antigravityAvailable = fs.existsSync(antigravityCli) ||
    Boolean(vscode.extensions.getExtension('google.google-antigravity'));
  const glmConfigured = Boolean(await context.secrets.get(GLM_SECRET_KEY));
  const hermesAvailable = await commandExists('hermes');

  return [
    {id: 'codex', state: 'active', detail: 'Condutor ativo neste ambiente.', evidence: 'measured'},
    {
      id: 'google-antigravity',
      state: antigravityAvailable ? 'available' : 'unavailable',
      detail: antigravityAvailable
        ? 'Runtime oficial detectado; execução permanece sob revisão do condutor.'
        : 'Runtime oficial não detectado neste perfil.',
      evidence: 'measured',
    },
    {
      id: 'glm',
      state: glmConfigured ? 'configured' : 'disabled',
      detail: glmConfigured
        ? 'Chave protegida no SecretStorage; provider continua desativado.'
        : 'GLM-4.7-Flash gratuito é candidato; chave ainda não configurada.',
      evidence: glmConfigured ? 'measured' : 'official',
    },
    {
      id: 'hermes',
      state: hermesAvailable ? 'available' : 'disabled',
      detail: hermesAvailable
        ? 'CLI Hermes detectado; adapter do Maestro ainda não está habilitado.'
        : 'CLI Hermes não detectado; integração ACP/CLI permanece opcional.',
      evidence: hermesAvailable ? 'measured' : 'official',
    },
  ];
}

async function loadTasks(store: FileCheckpointStore): Promise<TaskRecord[]> {
  const ids = await store.listTasks();
  const records = await Promise.all(ids.map((id) => store.getTask(id)));
  return records
    .filter((record): record is TaskRecord => record !== null)
    .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
}

function safeString(value: unknown, maxLength: number): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed && trimmed.length <= maxLength ? trimmed : null;
}

export function activate(context: vscode.ExtensionContext): void {
  const taskStore = new FileCheckpointStore(path.join(context.globalStorageUri.fsPath, 'checkpoints'));
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 10);
  status.text = '$(server-process) Maestro 0.7';
  status.tooltip = 'Abrir painel operacional do Gamb Maestro.';
  status.command = 'gambMaestro.openDashboard';
  status.show();

  const configureGlm = vscode.commands.registerCommand('gambMaestro.configureGlmApiKey', async () => {
    const value = await vscode.window.showInputBox({
      title: 'Gamb Maestro: configurar chave GLM',
      prompt: 'A chave será armazenada somente no SecretStorage deste perfil.',
      password: true,
      ignoreFocusOut: true,
      validateInput: (input) => input.trim().length >= 12 ? undefined : 'Informe uma chave válida.',
    });
    if (value) {
      await context.secrets.store(GLM_SECRET_KEY, value.trim());
      void vscode.window.showInformationMessage('Chave GLM armazenada. O provider permanece desativado até configuração explícita.');
    }
  });

  const clearGlm = vscode.commands.registerCommand('gambMaestro.clearGlmApiKey', async () => {
    await context.secrets.delete(GLM_SECRET_KEY);
    void vscode.window.showInformationMessage('Chave GLM removida deste perfil.');
  });

  const openDashboard = vscode.commands.registerCommand('gambMaestro.openDashboard', () => {
    const panel = vscode.window.createWebviewPanel(
      'gambMaestro.dashboard',
      'Gamb Maestro',
      vscode.ViewColumn.One,
      {enableScripts: true, retainContextWhenHidden: true},
    );

    let feedback: DashboardSnapshot['feedback'];
    const render = async (): Promise<void> => {
      const workspaceName = vscode.workspace.workspaceFolders?.[0]?.name ?? 'sem workspace';
      panel.webview.html = renderDashboardHtml({
        providers: INITIAL_PROVIDER_CATALOG,
        runtime: await collectRuntime(context),
        tasks: await loadTasks(taskStore),
        workspaceName,
        feedback,
      }, nonce());
    };

    panel.webview.onDidReceiveMessage(async (message: unknown) => {
      if (typeof message !== 'object' || message === null || !('type' in message)) return;
      const payload = message as Record<string, unknown>;
      feedback = undefined;

      try {
        if (payload.type === 'refresh') {
          await render();
          return;
        }
        if (payload.type === 'openDocs') {
          const doc = vscode.Uri.joinPath(context.extensionUri, 'GUIA-REV.07.md');
          await vscode.commands.executeCommand('vscode.open', doc);
          return;
        }
        if (payload.type === 'configureGlm') {
          await vscode.commands.executeCommand('gambMaestro.configureGlmApiKey');
          await render();
          return;
        }
        if (payload.type === 'createTask') {
          const objective = safeString(payload.objective, 400);
          const provider = safeString(payload.provider, 40);
          const allowedProviders = new Set(['google-antigravity', 'glm', 'hermes', 'none']);
          if (!objective || !provider || !allowedProviders.has(provider)) {
            throw new Error('Objetivo ou provider inválido.');
          }
          const now = new Date().toISOString();
          await taskStore.saveTask({
            id: randomUUID(),
            projectId: vscode.workspace.workspaceFolders?.[0]?.name ?? 'sem-workspace',
            objective,
            conductor: 'codex',
            provider: provider === 'none' ? undefined : provider,
            status: 'ready',
            startedAt: now,
            updatedAt: now,
            completedSteps: [],
            pendingSteps: ['Revisar escopo e autorizar ciclo delegado'],
            filesModified: [],
            resumeInstruction: 'Abrir o painel do Maestro e revisar o próximo passo com o Codex.',
          });
          feedback = {kind: 'success', message: 'Checkpoint criado. Nenhum worker foi executado.'};
          await render();
          return;
        }
        if (payload.type === 'setTaskStatus') {
          const taskId = safeString(payload.taskId, 100);
          const action = payload.action;
          if (!taskId || (action !== 'pause' && action !== 'resume')) throw new Error('Transição inválida.');
          const task = await taskStore.getTask(taskId);
          if (!task) throw new Error('Tarefa não encontrada.');
          const allowed = action === 'pause'
            ? task.status === 'ready' || task.status === 'running'
            : task.status === 'paused' || task.status === 'blocked' || task.status === 'failed';
          if (!allowed) throw new Error(`A tarefa em estado ${task.status} não aceita essa transição.`);
          const nextStatus: TaskOperationalStatus = action === 'pause' ? 'paused' : 'ready';
          await taskStore.saveTask({...task, status: nextStatus, updatedAt: new Date().toISOString()});
          feedback = {kind: 'success', message: action === 'pause' ? 'Tarefa pausada.' : 'Tarefa pronta para revisão.'};
          await render();
        }
      } catch (error) {
        feedback = {kind: 'error', message: error instanceof Error ? error.message : 'Falha ao processar a ação.'};
        await render();
      }
    });

    void render();
  });

  context.subscriptions.push(status, configureGlm, clearGlm, openDashboard);
}

export function deactivate(): void {}
