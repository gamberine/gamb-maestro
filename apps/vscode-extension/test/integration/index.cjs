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
  assert.equal(countDashboard(),1,'Sala remains in the only Maestro panel');
  assert.equal(vscode.window.tabGroups.all.flatMap(g=>g.tabs).filter(t=>t.input instanceof vscode.TabInputWebview&&t.input.viewType.endsWith('gambMaestro.modelRoom')).length,0);
  await vscode.commands.executeCommand('gambMaestro.openDashboard');
  assert.ok(commands.includes('gambMaestro.openTasksView'));
  await vscode.commands.executeCommand('gambMaestro.openTasksView');
  assert.equal(countDashboard(),1,'Gamb To-Do stays inside the Maestro tab');
  await vscode.commands.executeCommand('gambMaestro.openManual');
  assert.equal(countDashboard(),1,'Manual stays inside the Maestro tab');
  await vscode.commands.executeCommand('gambMaestro.openDashboard');
  assert.ok(commands.includes('gambMaestro.openTodoWindow'));
  await vscode.commands.executeCommand('gambMaestro.openTodoWindow');
  const todoDeadline=Date.now()+5000;
  let todoTab;
  while(!todoTab&&Date.now()<todoDeadline){
    todoTab=vscode.window.tabGroups.all.flatMap(g=>g.tabs).find(t=>t.input instanceof vscode.TabInputWebview&&t.input.viewType.endsWith('gambMaestro.tasks'));
    if(!todoTab)await new Promise(r=>setTimeout(r,150));
  }
  assert.ok(todoTab,'Dedicated task webview absent');
  assert.ok(todoTab.label.includes('Minhas tarefas'));
  await vscode.commands.executeCommand('gambMaestro.openTodoWindow');
  assert.equal(vscode.window.tabGroups.all.flatMap(g=>g.tabs).filter(t=>t.input instanceof vscode.TabInputWebview&&t.input.viewType.endsWith('gambMaestro.tasks')).length,1);
  await vscode.window.tabGroups.close(todoTab);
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
