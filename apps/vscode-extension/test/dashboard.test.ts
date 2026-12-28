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
  skills: [{name: 'gamb-design', descriptionPtBr: 'UX/UI', status: 'ativa', installation: 'Codex · instalado'}],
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
    expect(sections).toHaveLength(9);
    expect(html).toContain('id="shared-todo"');
    expect(providers).toHaveLength(snapshot.providers.length);
    expect([...sections, ...providers].every(tag => !/\sopen(?:=|\s|>)/.test(tag))).toBe(true);
    expect(html).toContain('Disponível</span></summary>');
    expect(html).toContain('Desativado</span></summary>');
    for (const action of ['open-model-room', 'refresh', 'check-update', 'open-docs', 'open-settings', 'open-releases', 'toggle-provider', 'add-remote', 'use-skills']) {
      expect(html).toContain(`data-action="${action}"`);
    }
    expect(html).not.toContain('id="quick-note"');
    expect(html).not.toContain('>Releases<');
    expect(html).toContain('aria-label="Manual"');
    expect(html).toContain('id="action-feedback"');
    expect(html).toContain('>Gamb To-Do<');
    expect(html).toContain('aria-label="Configurações"');
    expect(html.indexOf('Sala de Conversa')).toBeLessThan(html.indexOf('aria-label="Manual"'));
  });

  it('organiza personas, catálogo e ações acessíveis sem confundir templates e agentes', () => {
    const html = renderDashboardHtml(snapshot, 'nonce');
    expect(html.indexOf('id="conductors"')).toBeLessThan(html.indexOf('id="personas"'));
    expect(html.indexOf('id="personas"')).toBeLessThan(html.indexOf('id="skills"'));
    expect(html.indexOf('id="shared-todo"')).toBeLessThan(html.indexOf('id="tasks"'));
    expect(html.indexOf('id="tasks"')).toBeLessThan(html.indexOf('id="providers"'));
    expect(html).toContain('Ainda não habilitado');
    expect(html).toContain('data-skill value="gamb-design"');
    expect(html).toContain('Usar skills selecionadas');
    expect(html).toContain('aria-label="Recarregar painel"');
    expect(html).toContain('aria-label="Atualizar Maestro"');
    expect(html).toContain('severity ok');
    expect(html).toContain('severity off');
    expect(html).toContain("repeat(4,minmax(0,1fr))");
    expect(html).toContain('overflow:auto;overscroll-behavior:contain');
  });

  it('escapa conteúdo do catálogo e exibe status de servidor sincronizado', () => {
    const html = renderDashboardHtml({...snapshot,
      skills: [{name:'gamb-design',descriptionPtBr:'<script>alert(1)</script>',status:'ativa',installation:'<img src=x>'}],
      remoteProfiles: [{id:'r1',hostAlias:'servidor',remotePath:'/',local:true,synced:true}],
    }, 'nonce');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
    expect(html).toContain('&lt;img src=x&gt;');
    expect(html).toContain('Sincronizado');
    expect(html).toContain('data-action="open-remote"');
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

describe('Google Stitch card',()=>{
 const connector={id:'stitch',name:'Google Stitch',type:'connector' as const,version:'1.0.0',status:'disabled' as const,source:{origin:'official_sdk' as const,ref:'@google/stitch-sdk'},capabilities:['design-ideation','ui-generation','export'],dependencies:[],compatibleStacks:[],permissions:[],risk:'high' as const,rollback:''};
 it('shows connection setup but does not expose invocation until verified',()=>{const html=renderDashboardHtml({...snapshot,connectors:[connector],stitch:{configured:false,verified:false,count:0}},'nonce');expect(html).toContain('data-action="configure-stitch"');expect(html).not.toContain('data-action="invoke-stitch"');});
 it('shows checked tool count and explicit test, invocation and disconnect controls',()=>{const html=renderDashboardHtml({...snapshot,connectors:[{...connector,status:'active'}],stitch:{configured:true,verified:true,count:7}},'nonce');expect(html).toContain('7 ferramentas verificadas');for(const action of ['check-stitch','invoke-stitch','disconnect-stitch'])expect(html).toContain(`data-action="${action}"`);});
});

it('opens tasks in the same view and leaves provider overview hidden',()=>{const html=renderDashboardHtml(snapshot,'nonce','tasks');expect(html).toContain('data-view="tasks"');expect(html).toContain('id="shared-todo" open');expect(html).toContain('open id="tasks"');expect(html).toContain('Voltar ao painel');expect(html).not.toContain('id="quick-note"');});
