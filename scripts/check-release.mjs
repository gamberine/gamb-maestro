import {readFile, stat} from 'node:fs/promises';
import path from 'node:path';

const json = async (file) => JSON.parse(await readFile(file, 'utf8'));
const root = await json('package.json');
const registry = await json('gamb-skills/registry.json');
const extension = await json('apps/vscode-extension/package.json');
const core = await json('packages/core/package.json');
const channel = await json('distribution/channel-stable.json');
const version = root.version;
if (![registry, extension, core, channel].every((item) => item.version === version)) throw new Error('Versões divergentes.');
if (process.env.GITHUB_REF_TYPE === "tag" && process.env.GITHUB_REF_NAME !== `v${version}`) throw new Error('Tag diverge do manifest.');
const names = new Set();
for (const skill of registry.skills) {
  if (names.has(skill.name)) throw new Error(`Skill duplicada: ${skill.name}`);
  names.add(skill.name);
  const folder = skill.path ?? skill.name;
  if (!/^[.a-z0-9-]+$/.test(folder)) throw new Error('Origem de skill inválida.');
  const content = await readFile(path.join('gamb-skills', folder, 'SKILL.md'), 'utf8');
  if (!content.includes(`name: ${skill.name}`)) throw new Error(`Nome divergente: ${skill.name}`);
}
if (process.argv.includes('--artifacts')) {
  for (const name of [`gamb-maestro-${version}-windows.zip`, `gamb-maestro-skills-${version}.zip`, `gamb-maestro-vscode-${version}.vsix`, 'MANIFEST-SHA256.txt', `Instalar-Gamb-Maestro-${version}.cmd`, `gamb-maestro-${version}-instalacao-unica.zip`, 'MANIFEST-INSTALADOR-SHA256.txt']) {
    if (!(await stat(path.join('outputs', name))).size) throw new Error(`Artefato vazio: ${name}`);
  }
}
console.log(`Release ${version}: ${names.size} skills, versões e origens válidas.`);
