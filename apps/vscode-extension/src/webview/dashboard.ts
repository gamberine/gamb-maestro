import type {ProviderDescriptor} from '@gamb-maestro/core';

function providerState(providerId: string): string {
  if (providerId === 'codex') return 'Condutor ativo';
  if (providerId === 'google-antigravity') return 'Prioridade definida · conexão pendente';
  return 'Candidato · não verificado';
}

export function renderDashboardHtml(
  providers: readonly ProviderDescriptor[],
  styleNonce: string,
): string {
  const cards = providers.map((provider) => `
    <article class="card ${provider.id === 'google-antigravity' ? 'priority' : ''}">
      <header><strong>${provider.label}</strong><span>${provider.costClass}</span></header>
      <p>${provider.note}</p>
      <footer>${providerState(provider.id)}</footer>
    </article>`).join('');

  return `<!doctype html>
  <html lang="pt-BR">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${styleNonce}';">
      <style nonce="${styleNonce}">
        :root { color-scheme: light dark; }
        body { padding: 20px; color: var(--vscode-foreground); background: var(--vscode-editor-background); font-family: var(--vscode-font-family); }
        h1 { margin: 0 0 6px; font-size: 22px; }
        .subtitle { margin: 0 0 20px; color: var(--vscode-descriptionForeground); }
        .notice { padding: 12px; margin-bottom: 18px; border-left: 3px solid var(--vscode-charts-yellow); background: var(--vscode-textBlockQuote-background); }
        .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; }
        .card { padding: 14px; border: 1px solid var(--vscode-panel-border); background: var(--vscode-sideBar-background); }
        .card.priority { border-color: var(--vscode-charts-green); }
        header { display: flex; justify-content: space-between; gap: 12px; }
        header span, footer { color: var(--vscode-descriptionForeground); font-size: 12px; }
        p { min-height: 44px; }
        footer { border-top: 1px solid var(--vscode-panel-border); padding-top: 9px; }
        .usage { margin-top: 22px; }
      </style>
    </head>
    <body>
      <h1>Gamb Maestro</h1>
      <p class="subtitle">Codex conduz · workers são escolhidos por capacidade, confiança, cota e consentimento.</p>
      <div class="notice">Antigravity está no topo da próxima integração. Nenhuma conta está conectada e nenhuma quota foi medida ainda.</div>
      <section class="grid">${cards}</section>
      <section class="usage">
        <h2>Consumo</h2>
        <p>Sem amostras. Quando um coletor for conectado, cada número exibirá origem oficial, medida, estimada ou manual.</p>
      </section>
    </body>
  </html>`;
}
