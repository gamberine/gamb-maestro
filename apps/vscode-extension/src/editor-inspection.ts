import * as vscode from 'vscode';

/** Read-only host evidence. External writers must still recheck before writing. */
export function registerEditorInspection(context: vscode.ExtensionContext): void {
  context.subscriptions.push(vscode.commands.registerCommand('gambMaestro.inspectEditor', async (uriText?: string) => {
    const uri = uriText ? vscode.Uri.parse(uriText, true) : vscode.window.activeTextEditor?.document.uri;
    if (!uri) throw new Error('Informe a URI exata ou selecione o arquivo no editor.');
    const document = vscode.workspace.textDocuments.find((item) => item.uri.toString() === uri.toString());
    if (!document) return {uri: uri.toString(), state: 'unknown', reason: 'Documento não aberto neste host.'};
    const result = {uri: document.uri.toString(), version: document.version, isDirty: document.isDirty, observedAt: new Date().toISOString(), state: document.isDirty ? 'blocked' : 'observed'};
    if (!uriText) await vscode.window.showInformationMessage(JSON.stringify(result));
    return result;
  }));
}
