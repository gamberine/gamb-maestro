const assert = require('node:assert/strict');
const vscode = require('vscode');

exports.run = async function run() {
  const extension = vscode.extensions.getExtension('gamberine.gamb-maestro-vscode');
  assert.ok(extension, 'Development extension was not discovered by VS Code');
  const deadline = Date.now() + 20000;
  while (!extension.isActive && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.ok(extension.isActive, 'Maestro did not activate automatically on startup');

  const commands = await vscode.commands.getCommands(true);
  assert.ok(
    commands.includes('gambMaestro.openDashboard'),
    'Dashboard command was not registered by the extension',
  );
  assert.ok(commands.includes('gambMaestro.configureProvider'));
  assert.equal(extension.packageJSON.version, require('../../package.json').version);
  assert.ok(commands.includes('gambMaestro.updateSkills'));
  assert.ok(commands.includes('gambMaestro.openModelRoom'));
  assert.ok(commands.includes('gambMaestro.inspectEditor'));
  assert.ok(commands.includes('gambMaestro.delegateCursor'));
  const document = await vscode.workspace.openTextDocument({content: 'conteudo preservado', language: 'plaintext'});
  const edit = new vscode.WorkspaceEdit();
  edit.insert(document.uri, new vscode.Position(0, 0), 'alteracao local ');
  await vscode.workspace.applyEdit(edit);
  const before = document.getText();
  const inspection = await vscode.commands.executeCommand('gambMaestro.inspectEditor', document.uri.toString());
  assert.equal(inspection.uri, document.uri.toString());
  assert.equal(inspection.version, document.version);
  assert.equal(inspection.isDirty, true);
  assert.equal(inspection.state, 'blocked');
  assert.equal(document.getText(), before);
  assert.equal(document.isDirty, true);
  const unknown = await vscode.commands.executeCommand('gambMaestro.inspectEditor', 'file:///not-open-in-this-host.txt');
  assert.equal(unknown.state, 'unknown');

  const config = vscode.workspace.getConfiguration('gambMaestro');
  assert.equal(config.get('antigravityPriority'), true);
  assert.equal(config.get('allowPaidFallback'), false);

  await vscode.commands.executeCommand('gambMaestro.openDashboard');
  await new Promise((resolve) => setTimeout(resolve, 500));

  const activeTab = vscode.window.tabGroups.activeTabGroup.activeTab;
  assert.ok(activeTab, 'No active editor tab after opening dashboard');
  assert.equal(activeTab.label, extension.packageJSON.displayName + ' ' + extension.packageJSON.version);
  assert.ok(activeTab.input instanceof vscode.TabInputWebview);
  assert.ok(
    activeTab.input.viewType.endsWith('gambMaestro.dashboard'),
    `Unexpected dashboard view type: ${activeTab.input.viewType}`,
  );

  const countDashboard = () => vscode.window.tabGroups.all.flatMap(group => group.tabs).filter(tab => tab.input instanceof vscode.TabInputWebview && tab.input.viewType.endsWith('gambMaestro.dashboard')).length;
  await vscode.commands.executeCommand('gambMaestro.openDashboard');
  await vscode.commands.executeCommand('gambMaestro.dashboardView.focus');
  await vscode.commands.executeCommand('gambMaestro.openDashboard');
  assert.equal(countDashboard(), 1, 'Both entry points must reuse a single dashboard tab');
  await vscode.commands.executeCommand('gambMaestro.openModelRoom');
  let roomTab;
  const roomDeadline = Date.now() + 5000;
  while (!roomTab && Date.now() < roomDeadline) {
    roomTab = vscode.window.tabGroups.all.flatMap(group => group.tabs).find(tab =>
      tab.input instanceof vscode.TabInputWebview && tab.input.viewType.endsWith('gambMaestro.modelRoom'));
    if (!roomTab) await new Promise(resolve => setTimeout(resolve, 150));
  }
  assert.ok(roomTab, 'Sala de Conversa did not open');
  assert.ok(roomTab.label.includes('Sala de Conversa'));
  assert.equal(countDashboard(), 1, 'Sala is a distinct view, not a second dashboard');
  await vscode.window.tabGroups.close(roomTab);
  await vscode.commands.executeCommand('gambMaestro.openDashboard');

  console.log('GAMB_MAESTRO_VSCODE_RUNTIME_OK', JSON.stringify({
    automaticActivation: extension.isActive,
    command: 'gambMaestro.openDashboard',
    version: extension.packageJSON.version,
    tab: activeTab.label,
    viewType: activeTab.input.viewType,
    antigravityPriority: config.get('antigravityPriority'),
    allowPaidFallback: config.get('allowPaidFallback'),
  }));

  await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
};
