import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {checkComputerUse} from './check-computer-use.mjs';

async function fixture(run) {
  const root = await mkdtemp(path.join(tmpdir(), 'gamb-computer-use-'));
  try {
    await mkdir(path.join(root, 'gamb-skills'));
    await cp('gamb-skills/gamb-computer-use', path.join(root, 'gamb-skills/gamb-computer-use'), {recursive: true});
    await cp('gamb-skills/registry.json', path.join(root, 'gamb-skills/registry.json'));
    await run(root);
  } finally {
    assert.ok(path.basename(root).startsWith('gamb-computer-use-'));
    await rm(root, {recursive: true, force: true});
  }
}
async function change(root, file, update) {
  const full = path.join(root, file);
  const data = JSON.parse(await readFile(full, 'utf8'));
  update(data);
  await writeFile(full, JSON.stringify(data));
}
test('portable package validates without installing or claiming an operational runtime', () => fixture(async (root) => {
  const result = await checkComputerUse(root);
  assert.equal(result.upstreamFilesValidated, false);
  assert.equal(result.runtimeOperational, 'not-verified');
}));
test('modified adapter is rejected', () => fixture(async (root) => {
  await writeFile(path.join(root, 'gamb-skills/gamb-computer-use/SKILL.md'), 'changed');
  await assert.rejects(checkComputerUse(root), /Adapter hash differs/);
}));
test('registry drift and absent runtime dependency are rejected', () => fixture(async (root) => {
  await change(root, 'gamb-skills/registry.json', (data) => data.skills.find((s) => s.name === 'gamb-computer-use').version = '0.0.0');
  await assert.rejects(checkComputerUse(root), /versions differ/);
  await cp('gamb-skills/registry.json', path.join(root, 'gamb-skills/registry.json'));
  await change(root, 'gamb-skills/gamb-computer-use/capability.json', (data) => data.dependencies = data.dependencies.filter((d) => d.id !== 'node_repl'));
  await assert.rejects(checkComputerUse(root), /Missing runtime requirement/);
}));
test('optional local verification detects missing, changed and unreviewed upstream', () => fixture(async (root) => {
  const plugin = path.join(root, 'plugin');
  await assert.rejects(checkComputerUse(root, plugin), {code: 'ENOENT'});
  const file = 'gamb-skills/gamb-computer-use/capability.json';
  const data = JSON.parse(await readFile(path.join(root, file), 'utf8'));
  const dependency = data.dependencies[0];
  for (const name of Object.keys(dependency.file_hashes)) {
    const bytes = name === '.codex-plugin/plugin.json' ? JSON.stringify({name: 'computer-use', version: dependency.version, author: {name: 'OpenAI'}, license: 'Proprietary'}) : `fixture ${name}`;
    await mkdir(path.dirname(path.join(plugin, name)), {recursive: true});
    await writeFile(path.join(plugin, name), bytes);
    dependency.file_hashes[name] = createHash('sha256').update(bytes).digest('hex');
  }
  await writeFile(path.join(root, file), JSON.stringify(data));
  assert.equal((await checkComputerUse(root, plugin)).upstreamFilesValidated, true);
  await writeFile(path.join(plugin, 'docs/guidance.md'), 'changed upstream');
  await assert.rejects(checkComputerUse(root, plugin), /Upstream hash differs/);
  await change(plugin, '.codex-plugin/plugin.json', (metadata) => metadata.version = '0.0.0');
  await assert.rejects(checkComputerUse(root, plugin), /Unreviewed plugin version/);
}));
