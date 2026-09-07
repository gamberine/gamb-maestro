import {INITIAL_PROVIDER_CATALOG} from '@gamb-maestro/core';
import {describe, expect, it} from 'vitest';
import {renderDashboardHtml} from '../src/webview/dashboard.js';

describe('renderDashboardHtml', () => {
  it('mostra prioridade Antigravity sem inventar consumo', () => {
    const html = renderDashboardHtml(INITIAL_PROVIDER_CATALOG, 'fixed-nonce');

    expect(html).toContain('Google Antigravity');
    expect(html).toContain('Prioridade definida · conexão pendente');
    expect(html).toContain('Nenhuma conta está conectada');
    expect(html).toContain('Sem amostras');
    expect(html).toContain("style-src 'nonce-fixed-nonce'");
    expect(html).not.toContain('<script');
  });
});
