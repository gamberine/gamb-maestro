const fs = require('node:fs');
const path = require('node:path');
const {runTests, downloadAndUnzipVSCode} = require('@vscode/test-electron');
const os = require('node:os');
const {execFileSync} = require('node:child_process');

async function main() {
  const executable = process.env.GAMB_TEST_DOWNLOAD_VSCODE ? await downloadAndUnzipVSCode('stable') : process.env.GAMB_TEST_EDITOR_PATH || path.join(
    process.env.LOCALAPPDATA,
    'Programs',
    'Microsoft VS Code',
    'Code.exe',
  );
  if (!fs.existsSync(executable)) {
    throw new Error(`VS Code executable not found: ${executable}`);
  }

  let extensionDevelopmentPath = path.resolve(__dirname, '..');
  const extensionTestsPath = path.resolve(__dirname, 'integration', 'index.cjs');

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gamb-maestro-test-'));
  const testWorkspaceDir = path.join(userDataDir, 'empty-workspace');
  fs.mkdirSync(testWorkspaceDir, { recursive: true });
  delete process.env.ELECTRON_RUN_AS_NODE;
  if (process.env.GAMB_TEST_VSIX) {
    const cli = process.env.GAMB_TEST_EDITOR_CLI;
    if (!cli) throw new Error('GAMB_TEST_EDITOR_CLI must point to the official resources/app/out/cli.js');
    execFileSync(executable, [cli, '--user-data-dir', userDataDir, '--extensions-dir', path.join(userDataDir, 'extensions'), '--install-extension', process.env.GAMB_TEST_VSIX, '--force'], {windowsHide: true, stdio: 'inherit', timeout: 60000, env: {...process.env, ELECTRON_RUN_AS_NODE: '1'}});
    const installed = fs.readdirSync(path.join(userDataDir, 'extensions')).find((name) => name.startsWith('gamberine.gamb-maestro-vscode-'));
    if (!installed) throw new Error('VSIX was not installed in the isolated profile');
    extensionDevelopmentPath = path.join(userDataDir, 'extensions', installed);
  }
  await runTests({
    vscodeExecutablePath: executable,
    extensionDevelopmentPath,
    extensionTestsPath,
    launchArgs: [testWorkspaceDir, '--user-data-dir', userDataDir, '--extensions-dir', path.join(userDataDir, 'extensions'), '--disable-extensions', '--skip-welcome', '--skip-release-notes'],
  });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
