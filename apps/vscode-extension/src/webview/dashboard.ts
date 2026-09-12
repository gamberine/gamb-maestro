import type {ProviderDescriptor, TaskRecord} from '@gamb-maestro/core';

export interface ProviderRuntimeState {
  id: string;
  state: 'active' | 'available' | 'configured' | 'disabled' | 'unavailable';
  detail: string;
  evidence: 'official' | 'measured' | 'manual';
}

export interface DashboardSnapshot {
  providers: readonly ProviderDescriptor[];
  runtime: readonly ProviderRuntimeState[];
  tasks: readonly TaskRecord[];
  workspaceName: string;
  feedback?: {kind: 'success' | 'error'; message: string};
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function providerState(snapshot: DashboardSnapshot, providerId: string): ProviderRuntimeState {
  return snapshot.runtime.find((item) => item.id === providerId) ?? {
    id: providerId,
    state: 'unavailable',
    detail: 'Sem evidência local disponível.',
    evidence: 'manual',
  };
}

function renderProvider(snapshot: DashboardSnapshot, provider: ProviderDescriptor): string {
  const runtime = providerState(snapshot, provider.id);
  const priority = provider.id === 'google-antigravity' ? ' priority' : '';
  const configure = provider.id === 'glm'
    ? '<button class="secondary" type="button" data-action="configure-glm">Configurar chave</button>'
    : '';

  return `<article class="card${priority}">
    <header><strong>${escapeHtml(provider.label)}</strong><span>${escapeHtml(provider.costClass)}</span></header>
    <p>${escapeHtml(provider.note)}</p>
    <div class="provider-state"><span class="dot ${runtime.state}"></span>${escapeHtml(runtime.detail)}</div>
    <footer>Origem: ${runtime.evidence}${configure}</footer>
  </article>`;
}

function renderTask(task: TaskRecord): string {
  const updated = new Date(task.updatedAt).toLocaleString('pt-BR');
  const canPause = task.status === 'ready' || task.status === 'running';
  const canResume = task.status === 'paused' || task.status === 'blocked' || task.status === 'failed';
  const control = canPause
    ? `<button class="secondary compact" type="button" data-action="pause-task" data-task-id="${escapeHtml(task.id)}">Pausar</button>`
    : canResume
      ? `<button class="secondary compact" type="button" data-action="resume-task" data-task-id="${escapeHtml(task.id)}">Retomar</button>`
      : '';

  return `<article class="task-row">
    <div><strong>${escapeHtml(task.objective)}</strong><small>${escapeHtml(task.projectId)} · ${escapeHtml(updated)}</small></div>
    <div class="task-actions"><span class="status ${escapeHtml(task.status)}">${escapeHtml(task.status)}</span>${control}</div>
  </article>`;
}

export function renderDashboardHtml(snapshot: DashboardSnapshot, nonce: string): string {
  const providers = snapshot.providers.map((provider) => renderProvider(snapshot, provider)).join('');
  const tasks = snapshot.tasks.length > 0
    ? snapshot.tasks.map(renderTask).join('')
    : '<p class="empty">Nenhuma tarefa registrada neste perfil. Crie uma unidade curta e verificável.</p>';
  const feedback = snapshot.feedback
    ? `<div class="feedback ${snapshot.feedback.kind}" role="status">${escapeHtml(snapshot.feedback.message)}</div>`
    : '';

  return `<!doctype html>
  <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
      <style nonce="${nonce}">
        :root { color-scheme: light dark; }
        * { box-sizing: border-box; }
        body { max-width: 1180px; margin: 0 auto; padding: 24px; color: var(--vscode-foreground); background: var(--vscode-editor-background); font-family: var(--vscode-font-family); }
        h1, h2 { margin: 0; letter-spacing: -0.02em; }
        h1 { font-size: 24px; }
        h2 { font-size: 16px; }
        p { line-height: 1.5; }
        .topbar, .section-heading, header, footer, .task-row, .task-actions { display: flex; align-items: center; }
        .topbar, .section-heading, header, footer, .task-row { justify-content: space-between; gap: 16px; }
        .subtitle, small, footer, .empty { color: var(--vscode-descriptionForeground); }
        .subtitle { margin: 6px 0 0; }
        .actions, .task-actions { display: flex; gap: 8px; }
        button, input, select { font: inherit; color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border, var(--vscode-panel-border)); border-radius: 3px; }
        button { min-height: 32px; padding: 5px 12px; cursor: pointer; background: var(--vscode-button-background); color: var(--vscode-button-foreground); border-color: transparent; }
        button:hover { background: var(--vscode-button-hoverBackground); }
        button.secondary { background: transparent; color: var(--vscode-foreground); border-color: var(--vscode-panel-border); }
        button.secondary:hover { background: var(--vscode-toolbar-hoverBackground); }
        button.compact { min-height: 26px; padding: 2px 8px; font-size: 12px; }
        section { margin-top: 28px; }
        .section-heading { margin-bottom: 12px; }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 10px; }
        .card { min-height: 178px; padding: 14px; border: 1px solid var(--vscode-panel-border); background: var(--vscode-sideBar-background); }
        .card.priority { border-top: 3px solid var(--vscode-charts-green); padding-top: 12px; }
        .card header span, .status { padding: 2px 7px; border-radius: 10px; font-size: 11px; background: var(--vscode-badge-background); color: var(--vscode-badge-foreground); }
        .card p { min-height: 58px; margin: 12px 0; font-size: 13px; }
        .provider-state { min-height: 34px; font-size: 12px; }
        .dot { display: inline-block; width: 8px; height: 8px; margin-right: 7px; border-radius: 50%; background: var(--vscode-disabledForeground); }
        .dot.active, .dot.available, .dot.configured { background: var(--vscode-charts-green); }
        .dot.disabled { background: var(--vscode-charts-yellow); }
        footer { min-height: 34px; margin-top: 8px; padding-top: 9px; border-top: 1px solid var(--vscode-panel-border); font-size: 11px; }
        form { display: grid; grid-template-columns: 1fr 180px auto; gap: 8px; }
        input, select { width: 100%; min-height: 34px; padding: 6px 8px; background: var(--vscode-input-background); }
        .task-list { margin-top: 12px; border: 1px solid var(--vscode-panel-border); }
        .task-row { min-height: 58px; padding: 10px 12px; border-bottom: 1px solid var(--vscode-panel-border); }
        .task-row:last-child { border-bottom: 0; }
        .task-row strong, .task-row small { display: block; }
        .task-row small { margin-top: 4px; }
        .status.completed { background: var(--vscode-testing-iconPassed); }
        .status.failed, .feedback.error { color: var(--vscode-errorForeground); }
        .feedback { margin-top: 16px; padding: 10px 12px; border-left: 3px solid var(--vscode-charts-green); background: var(--vscode-textBlockQuote-background); }
        .feedback.error { border-left-color: var(--vscode-errorForeground); }
        .empty { margin: 0; padding: 18px; }
        .boundary { padding: 10px 12px; border-left: 3px solid var(--vscode-charts-yellow); background: var(--vscode-textBlockQuote-background); font-size: 12px; }
        @media (max-width: 700px) { .topbar, .section-heading, .task-row { align-items: flex-start; flex-direction: column; } form { grid-template-columns: 1fr; } }
      </style>
    </head>
    <body>
      <div class="topbar">
        <div><h1>Gamb Maestro <small>0.7.0</small></h1><p class="subtitle">Codex conduz. Workers seguem capacidade, confiança, cota e consentimento.</p></div>
        <div class="actions"><button class="secondary" type="button" data-action="open-docs">Como usar</button><button type="button" data-action="refresh">Atualizar</button></div>
      </div>
      ${feedback}
      <section>
        <div class="section-heading"><h2>Providers</h2><small>Estado local e origem da evidência</small></div>
        <div class="grid">${providers}</div>
      </section>
      <section>
        <div class="section-heading"><h2>Tarefas</h2><small>Workspace: ${escapeHtml(snapshot.workspaceName)}</small></div>
        <form id="task-form">
          <input id="objective" name="objective" maxlength="400" required autocomplete="off" placeholder="Objetivo curto, sem prompts, respostas ou segredos">
          <select id="provider" name="provider" aria-label="Worker preferido"><option value="google-antigravity">Antigravity</option><option value="glm">GLM desativado</option><option value="hermes">Hermes desativado</option><option value="none">Sem worker</option></select>
          <button type="submit">Criar checkpoint</button>
        </form>
        <div class="task-list">${tasks}</div>
      </section>
      <section class="boundary"><strong>Limite operacional:</strong> estes controles registram, pausam e retomam checkpoints. A execução de código por worker e a integração de diff exigem ciclo delegado revisado pelo Codex.</section>
      <script nonce="${nonce}">
        const vscode = acquireVsCodeApi();
        document.querySelector('#task-form').addEventListener('submit', (event) => {
          event.preventDefault();
          const objective = document.querySelector('#objective').value;
          const provider = document.querySelector('#provider').value;
          vscode.postMessage({type: 'createTask', objective, provider});
        });
        document.addEventListener('click', (event) => {
          const button = event.target.closest('button[data-action]');
          if (!button) return;
          const actions = {
            'refresh': () => vscode.postMessage({type: 'refresh'}),
            'open-docs': () => vscode.postMessage({type: 'openDocs'}),
            'configure-glm': () => vscode.postMessage({type: 'configureGlm'}),
            'pause-task': () => vscode.postMessage({type: 'setTaskStatus', taskId: button.dataset.taskId, action: 'pause'}),
            'resume-task': () => vscode.postMessage({type: 'setTaskStatus', taskId: button.dataset.taskId, action: 'resume'}),
          };
          actions[button.dataset.action]?.();
        });
      </script>
    </body>
  </html>`;
}
