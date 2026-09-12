import {INITIAL_PROVIDER_CATALOG} from '@gamb-maestro/core';
import {describe, expect, it} from 'vitest';
import {renderDashboardHtml, type DashboardSnapshot} from '../src/webview/dashboard.js';

const snapshot: DashboardSnapshot = {
  providers: INITIAL_PROVIDER_CATALOG,
  runtime: [
    {id: 'codex', state: 'active', detail: 'Condutor ativo.', evidence: 'measured'},
    {id: 'google-antigravity', state: 'available', detail: 'Runtime detectado.', evidence: 'measured'},
    {id: 'glm', state: 'disabled', detail: 'Chave não configurada.', evidence: 'official'},
    {id: 'hermes', state: 'disabled', detail: 'CLI não detectado.', evidence: 'official'},
  ],
  tasks: [],
  workspaceName: 'gamb_maestro',
};

describe('renderDashboardHtml', () => {
  it('renderiza controles com CSP estrita e fronteira operacional', () => {
    const html = renderDashboardHtml(snapshot, 'fixed-nonce');

    expect(html).toContain('Gamb Maestro <small>0.7.0</small>');
    expect(html).toContain('Runtime detectado.');
    expect(html).toContain('Criar checkpoint');
    expect(html).toContain('exigem ciclo delegado revisado pelo Codex');
    expect(html).toContain("script-src 'nonce-fixed-nonce'");
    expect(html).toContain('<script nonce="fixed-nonce">');
  });

  it('escapa conteúdo vindo de tarefa e workspace', () => {
    const html = renderDashboardHtml({
      ...snapshot,
      workspaceName: '<img src=x>',
      tasks: [{
        id: 'task-1',
        projectId: 'project',
        objective: '<script>alert(1)</script>',
        conductor: 'codex',
        status: 'ready',
        startedAt: '2026-09-12T00:00:00.000Z',
        updatedAt: '2026-09-12T00:00:00.000Z',
        completedSteps: [],
        pendingSteps: [],
        filesModified: [],
      }],
    }, 'nonce');

    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x&gt;');
    expect(html).not.toContain('<script>alert(1)</script>');
  });
});
