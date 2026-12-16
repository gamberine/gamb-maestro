import {INITIAL_PROVIDER_CATALOG} from '@gamb-maestro/core';
import {describe, expect, it} from 'vitest';
import {renderDashboardHtml, type DashboardSnapshot} from '../src/webview/dashboard.js';

const snapshot: DashboardSnapshot = {
  version: '1.2.0',
  providers: INITIAL_PROVIDER_CATALOG,
  runtime: [
    {id: 'codex', registered: true, configured: true, available: true, enabled: true, authorized: false, healthy: true, detail: 'Condutor ativo.', evidence: 'measured'},
    {id: 'google-antigravity', registered: true, configured: true, available: true, enabled: true, authorized: false, healthy: true, detail: 'Runtime detectado.', evidence: 'measured'},
  ],
  connectors: [],
  conductorOrder: ['codex', 'google-antigravity', 'claude'],
  tasks: [],
  remoteProfiles: [],
  workspaceName: 'gamb_maestro',
};

describe('renderDashboardHtml', () => {
  it('renderiza controles com CSP estrita e fronteira operacional', () => {
    const html = renderDashboardHtml(snapshot, 'fixed-nonce');

    expect(html).toContain('Painel Gamb Maestro <small>1.2.0</small>');
    expect(html).toContain('Runtime detectado.');
    expect(html).toContain('Criar checkpoint');
    expect(html.match(/<details name="maestro"/g)).toHaveLength(3);
    expect(html).toContain('Eleger assistente responsável');
    expect(html).toContain('Atualizar Maestro');
    expect(html).toContain('Transformar em tarefa');
    expect(html).toContain('Cabresto operacional');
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
