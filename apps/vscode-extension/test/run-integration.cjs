const fs = require('node:fs');
const path = require('node:path');
const {runTests} = require('@vscode/test-electron');
const os = require('node:os');

async function main() {
  const executable = path.join(
    process.env.LOCALAPPDATA,
    'Programs',
    'Microsoft VS Code',
    'Code.exe',
  );
  if (!fs.existsSync(executable)) {
    throw new Error(`VS Code executable not found: ${executable}`);
  }

  const extensionDevelopmentPath = path.resolve(__dirname, '..');
  const extensionTestsPath = path.resolve(__dirname, 'integration', 'index.cjs');
  const workspacePath = path.resolve(extensionDevelopmentPath, '..', '..');

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gamb-maestro-test-'));
  const testWorkspaceDir = path.join(userDataDir, 'empty-workspace');
  fs.mkdirSync(testWorkspaceDir, { recursive: true });
  delete process.env.ELECTRON_RUN_AS_NODE;
  await runTests({
    vscodeExecutablePath: executable,
    extensionDevelopmentPath,
    extensionTestsPath,
    launchArgs: [workspacePath, '--user-data-dir', userDataDir, '--disable-extensions', '--skip-welcome', '--skip-release-notes'],
    launchArgs: [testWorkspaceDir, '--user-data-dir', userDataDir, '--disable-extensions', '--skip-welcome', '--skip-release-notes'],
  });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
