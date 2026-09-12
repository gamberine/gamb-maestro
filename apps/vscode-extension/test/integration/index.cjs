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
  assert.ok(commands.includes('gambMaestro.configureGlmApiKey'));
  assert.ok(commands.includes('gambMaestro.clearGlmApiKey'));
  assert.equal(extension.packageJSON.version, '0.7.0');

  const config = vscode.workspace.getConfiguration('gambMaestro');
  assert.equal(config.get('antigravityPriority'), true);
  assert.equal(config.get('allowPaidFallback'), false);

  await vscode.commands.executeCommand('gambMaestro.openDashboard');
  await new Promise((resolve) => setTimeout(resolve, 500));

  const activeTab = vscode.window.tabGroups.activeTabGroup.activeTab;
  assert.ok(activeTab, 'No active editor tab after opening dashboard');
  assert.equal(activeTab.label, 'Gamb Maestro');
  assert.ok(activeTab.input instanceof vscode.TabInputWebview);
  assert.ok(
    activeTab.input.viewType.endsWith('gambMaestro.dashboard'),
    `Unexpected dashboard view type: ${activeTab.input.viewType}`,
  );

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
