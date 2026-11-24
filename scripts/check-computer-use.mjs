import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const json = async (file) => JSON.parse(await readFile(file, 'utf8'));
const hash = async (file) => createHash('sha256').update(await readFile(file)).digest('hex');
const upstreamFiles = ['.codex-plugin/plugin.json', 'skills/computer-use/SKILL.md', 'docs/guidance.md', 'docs/confirmations.md', 'docs/api.md'];

export async function checkComputerUse(root, pluginRoot) {
  const folder = path.join(root, 'gamb-skills/gamb-computer-use');
  const manifest = await json(path.join(folder, 'capability.json'));
  const registry = await json(path.join(root, 'gamb-skills/registry.json'));
  const entries = registry.skills.filter((entry) => entry.name === manifest.name);
  assert.equal(manifest.name, 'gamb-computer-use');
  assert.equal(manifest.type, 'skill');
  assert.equal(manifest.status, 'experimental');
  assert.equal(entries.length, 1, 'Capability must have exactly one registry entry.');
  assert.equal(entries[0].version, manifest.version, 'Registry and capability versions differ.');
  assert.equal(entries[0].manifest, 'gamb-computer-use/capability.json');
  assert.equal(manifest.verification.runtime_operational, 'not-verified');
  assert.deepEqual(Object.keys(manifest.source.file_hashes).sort(), ['SKILL.md', 'agents/openai.yaml'].sort());
  for (const [file, expected] of Object.entries(manifest.source.file_hashes)) {
    assert.equal(await hash(path.join(folder, file)), expected, `Adapter hash differs: ${file}`);
  }
  const plugin = manifest.dependencies.find((dependency) => dependency.id === 'computer-use');
  assert.ok(plugin, 'Computer Use dependency is required.');
  assert.equal(plugin.publisher, 'OpenAI');
  assert.equal(plugin.license, 'Proprietary');
  assert.equal(plugin.redistributed, false);
  assert.match(plugin.version, /^\d+\.\d+\.\d+$/);
  assert.deepEqual(Object.keys(plugin.file_hashes).sort(), upstreamFiles.toSorted());
  for (const digest of Object.values(plugin.file_hashes)) assert.match(digest, /^[a-f0-9]{64}$/);
  for (const id of ['node_repl', '@oai/sky']) assert.ok(manifest.dependencies.some((dependency) => dependency.id === id && dependency.required === true), `Missing runtime requirement: ${id}`);
  if (pluginRoot) {
    const metadata = await json(path.join(pluginRoot, '.codex-plugin/plugin.json'));
    assert.equal(metadata.name, 'computer-use');
    assert.equal(metadata.version, plugin.version, 'Unreviewed plugin version.');
    assert.equal(metadata.author.name, plugin.publisher);
    assert.equal(metadata.license, plugin.license);
    for (const file of upstreamFiles) assert.equal(await hash(path.join(pluginRoot, file)), plugin.file_hashes[file], `Upstream hash differs: ${file}`);
  }
  return {capability: manifest.name, version: manifest.version, dependency: plugin.version, upstreamFilesValidated: Boolean(pluginRoot), runtimeOperational: 'not-verified'};
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const option = process.argv.indexOf('--plugin-root');
  if (option !== -1 && !process.argv[option + 1]) throw new Error('--plugin-root requires a directory.');
  console.log(JSON.stringify(await checkComputerUse(process.cwd(), option === -1 ? undefined : process.argv[option + 1])));
}
