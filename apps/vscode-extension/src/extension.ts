import {INITIAL_PROVIDER_CATALOG} from '@gamb-maestro/core';
import * as vscode from 'vscode';
import {renderDashboardHtml} from './webview/dashboard.js';

function nonce(): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from(
    {length: 32},
    () => alphabet[Math.floor(Math.random() * alphabet.length)],
  ).join('');
}

export function activate(context: vscode.ExtensionContext): void {
  const status = vscode.window.createStatusBarItem(vscode.StatusBarAlignment.Left, 10);
  status.text = '$(server-process) Maestro: Antigravity prioritário';
  status.tooltip = 'Uso ainda não coletado. Clique para abrir o painel.';
  status.command = 'gambMaestro.openDashboard';
  status.show();

  const openDashboard = vscode.commands.registerCommand('gambMaestro.openDashboard', () => {
    const panel = vscode.window.createWebviewPanel(
      'gambMaestro.dashboard',
      'Gamb Maestro',
      vscode.ViewColumn.One,
      {enableScripts: false},
    );
    panel.webview.html = renderDashboardHtml(INITIAL_PROVIDER_CATALOG, nonce());
  });

  context.subscriptions.push(status, openDashboard);
}

export function deactivate(): void {}
