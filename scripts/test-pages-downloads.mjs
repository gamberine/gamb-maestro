import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {tmpdir} from 'node:os';
import path from 'node:path';
const controllerSource = await readFile(new URL('../public/app.js', import.meta.url), 'utf8');
const {stableDownloads} = await import('data:text/javascript;base64,' + Buffer.from(controllerSource).toString('base64'));
const execute = promisify(execFile);

test('Pages snapshots link to the published stable release, not a build of main', async () => {
  const fixture = await mkdtemp(path.join(tmpdir(), 'gamb-pages-downloads-'));
  try {
    for (const file of ['scripts/build-pages-data.mjs', 'distribution/downloads.json', 'distribution/channel-stable.json', 'distribution/timeline.json', 'gamb-skills/registry.json', 'package.json', 'apps/vscode-extension/package.json']) {
      await mkdir(path.dirname(path.join(fixture, file)), {recursive: true});
      await cp(file, path.join(fixture, file));
    }
    const generate = (...args) => execute(process.execPath, ['scripts/build-pages-data.mjs', ...args], {cwd: fixture, env: {...process.env, CI_COMMIT_SHA: 'fixture-only'}, windowsHide: true});
    await generate();
    const current = JSON.parse(await readFile(path.join(fixture, 'public/data/project.json'), 'utf8'));
    assert.equal(current.downloads.primary.url, 'https://github.com/gamberine/gamb-maestro/releases/latest');
    const manifest = JSON.parse(await readFile(path.join(fixture, 'package.json'), 'utf8'));
    manifest.version = '9.9.9'; await writeFile(path.join(fixture, 'package.json'), JSON.stringify(manifest));
    await generate();
    const next = JSON.parse(await readFile(path.join(fixture, 'public/data/project.json'), 'utf8'));
    assert.equal(next.downloads.default_method, 'standalone-windows');
    assert.equal(next.downloads.primary.artifact, 'Instalar-Gamb-Maestro-9.9.9.cmd');
    assert.equal(next.downloads.primary.url, current.downloads.primary.url);
    assert.equal(next.downloads.version, '9.9.9');
    await assert.rejects(generate('--with-downloads'));
    await mkdir(path.join(fixture, 'outputs'));
    for (const name of ['Instalar-Gamb-Maestro-9.9.9.cmd', 'gamb-maestro-9.9.9-instalacao-unica.zip', 'MANIFEST-INSTALADOR-SHA256.txt']) {
      await writeFile(path.join(fixture, 'outputs', name), 'fixture');
    }
    await generate('--with-downloads');
    assert.equal(await readFile(path.join(fixture, 'public/downloads/Instalar-Gamb-Maestro-9.9.9.cmd'), 'utf8'), 'fixture');
    assert.equal(await readFile(path.join(fixture, 'public/downloads/Instalar-Gamb-Maestro.cmd'), 'utf8'), 'fixture');
    await writeFile(path.join(fixture, 'outputs/Instalar-Gamb-Maestro-9.9.9.cmd'), 'updated-current-build');
    await generate('--with-downloads');
    assert.equal(await readFile(path.join(fixture, 'public/downloads/Instalar-Gamb-Maestro.cmd'), 'utf8'), 'updated-current-build');
  } finally {
    assert.ok(path.basename(fixture).startsWith('gamb-pages-downloads-'));
    await rm(fixture, {recursive: true, force: true});
  }
});

test('stable downloads resolve only published, canonical assets with a verification manifest', () => {
  const base = 'https://github.com/gamberine/gamb-maestro/releases';
  const tag = 'v9.8.7';
  const asset = name => ({name, state: 'uploaded', size: 123, browser_download_url: base + '/download/' + tag + '/' + name});
  const installer = asset('Instalar-Gamb-Maestro-9.8.7.cmd');
  const manifest = asset('MANIFEST-INSTALADOR-SHA256.txt');
  const release = {tag_name: tag, draft: false, prerelease: false, assets: [installer, manifest]};
  assert.equal(stableDownloads(release).version, '9.8.7');
  assert.equal(stableDownloads(release).files.primary, installer.browser_download_url);
  assert.equal(stableDownloads(release).files.alternative, base + '/latest');
  assert.equal(stableDownloads({...release, assets: [installer]}).files.primary, base + '/latest');
  assert.equal(stableDownloads({...release, assets: [{...installer, browser_download_url: 'https://example.com/a.cmd'}, manifest]}).files.primary, base + '/latest');
  assert.equal(stableDownloads({...release, draft: true}), null);
  assert.equal(stableDownloads({...release, prerelease: true}), null);
  assert.equal(stableDownloads({...release, tag_name: 'v9.8.7-rc.1'}), null);
});
