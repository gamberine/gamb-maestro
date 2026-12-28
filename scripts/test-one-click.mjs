import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile, writeFile, mkdtemp, mkdir, rm} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import path from 'node:path';
const run = promisify(execFile);

test('standalone shortcut extracts verified payload and rejects tampering without installing globally', async () => {
  const fixture = await mkdtemp(path.join(tmpdir(), 'gamb-shortcut-test-'));
  try {
    const folder = path.join(fixture, '# Pacote com espacos'); await mkdir(folder);
    const {version} = JSON.parse(await readFile('package.json', 'utf8'));
    const {skills} = JSON.parse(await readFile('gamb-skills/registry.json', 'utf8'));
    const powerShell = process.env.GAMB_TEST_POWERSHELL || 'powershell.exe';
    const command = await readFile('outputs/Instalar-Gamb-Maestro-' + version + '.cmd', 'ascii');
    const file = path.join(folder, 'Instalar.cmd'); await writeFile(file, command, 'ascii');
    const line = command.split(/\r?\n/).find((item) => item.startsWith('powershell.exe '));
    let bootstrap = line.slice(line.indexOf('-Command "') + 10, -1);
    const invocation = "& (Join-Path $expanded 'scripts/install-global.ps1') -PackageRoot $expanded;";
    assert.equal(bootstrap.split(invocation).length, 2);
    bootstrap = bootstrap.replace(invocation, "$r=Get-Content -LiteralPath (Join-Path $expanded 'gamb-skills/registry.json') -Raw -Encoding UTF8 | ConvertFrom-Json; if($r.skills.Count -ne " + skills.length + "){throw 'Skills incompletas.'}; if(!(Test-Path -LiteralPath (Join-Path $expanded 'scripts/GambMaestro.Editors.psm1'))){throw 'Detector ausente.'}; Write-Output 'SHORTCUT_EXTRACT_OK';");
    const result = await run(powerShell, ['-NoLogo', '-NoProfile', '-Command', bootstrap], {env: {...process.env, GAMB_SETUP_SELF: file}, windowsHide: true});
    assert.match(result.stdout, /SHORTCUT_EXTRACT_OK/);
    const marker = ':GAMB_PAYLOAD\r\n';
    const index = command.lastIndexOf(marker) + marker.length;
    assert.ok(index > marker.length);
    await writeFile(file, command.slice(0, index) + (command[index] === 'A' ? 'B' : 'A') + command.slice(index + 1), 'ascii');
    await assert.rejects(run(powerShell, ['-NoLogo', '-NoProfile', '-Command', bootstrap], {env: {...process.env, GAMB_SETUP_SELF: file}, windowsHide: true}));
  } finally {
    assert.ok(path.basename(fixture).startsWith('gamb-shortcut-test-'));
    await rm(fixture, {recursive: true, force: true});
  }
});
