import {describe, expect, it} from 'vitest';
import {renderRoomHtml} from '../src/webview/room.js';

describe('Sala de Conversa', () => {
  it('mantém navegação fora da área de rolagem e não perde controles', () => {
    const html = renderRoomHtml([
      {id: 'codex', label: 'Codex',detail: 'Líder técnico'},
      {id: 'claude', label: 'Claude', detail: 'Colaborador'},
    ], 'room-test', 400, true);
    expect(html.indexOf('id="back-dashboard"')).toBeLessThan(html.indexOf('<div class="room-scroll">'));
    expect(html).toContain('Voltar ao painel');
    expect(html).toContain('Destacar visão');
    expect(html).toContain("type:'detach-room'");
    expect(html).toContain("type:'room-back-dashboard'");
    expect(html).toContain('overflow: auto');
    expect(html).toContain("type:'room-ready'");
    expect(html).toContain("type:'room-draft'");
    expect(html).toContain("data.type === 'restore'");
    expect(html).toContain('for (const turn of data.turns) renderMessage(turn)');
    for (const id of ['room-form','start','stop','configure','report','turns','model-codex','model-claude']) {
      expect(html).toContain(`id="${id}"`);
    }
    expect(html).toContain("script-src 'nonce-room-test'");
  });
});
