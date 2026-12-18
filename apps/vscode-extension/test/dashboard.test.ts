import {INITIAL_PROVIDER_CATALOG} from '@gamb-maestro/core';
import {describe, expect, it} from 'vitest';
import {renderDashboardHtml, type DashboardSnapshot} from '../src/webview/dashboard.js';

const snapshot: DashboardSnapshot = {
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
  version: '1.2.0-test',
};

describe('renderDashboardHtml', () => {
  it('renderiza controles com CSP estrita e fronteira operacional', () => {
    const html = renderDashboardHtml(snapshot, 'fixed-nonce');

    expect(html).toContain('Painel Gamb Maestro <small>1.2.0-test</small>');
    expect(html).toContain('Runtime detectado.');
    expect(html).toContain('Criar checkpoint');
    expect(html).toContain('Cabresto operacional');
    expect(html).toContain("script-src 'nonce-fixed-nonce'");
    expect(html).toContain('<script nonce="fixed-nonce">');
  });

  it('starts collapsed and preserves each dashboard action', () => {
    const html = renderDashboardHtml(snapshot, 'nonce');
    const sections = html.match(/<details name="maestro"[^>]*>/g) ?? [];
    const providers = html.match(/<details class="card provider-card" name="maestro-provider"[^>]*>/g) ?? [];
    expect(sections).toHaveLength(6);
    expect(providers).toHaveLength(snapshot.providers.length);
    expect([...sections, ...providers].every(tag => !/\sopen(?:=|\s|>)/.test(tag))).toBe(true);
    expect(html).toContain('Disponível</span></summary>');
    expect(html).toContain('Desativado</span></summary>');
    for (const action of ['open-model-room', 'refresh', 'check-update', 'open-docs', 'open-settings', 'open-releases', 'toggle-provider', 'add-remote']) {
      expect(html).toContain(`data-action="${action}"`);
    }
    expect(html).toContain('Transformar em tarefa');
    expect(html.indexOf('Sala de Conversa')).toBeLessThan(html.indexOf('>Manual<'));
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
