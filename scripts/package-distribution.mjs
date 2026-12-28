import {cp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {createWriteStream} from 'node:fs';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {pipeline} from 'node:stream/promises';
import yazl from 'yazl';

const root = process.cwd();
const {version} = JSON.parse(await readFile('package.json', 'utf8'));
if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Versão inválida.');
const output = path.join(root, 'outputs');
const stage = path.join(output, `gamb-maestro-${version}-windows`);
if (path.dirname(stage) !== output) throw new Error('Stage inválido.');
await rm(stage, {force: true, recursive: true});
await mkdir(stage, {recursive: true});
const vsixName = `gamb-maestro-vscode-${version}.vsix`;
await cp(path.join(output, vsixName), path.join(stage, vsixName));
for (const item of ['distribution', 'scripts', 'INSTALL.md', 'README.md', 'SECURITY.md', 'LICENSE.md', 'MAESTRO-CONSOLIDADO.md']) {
  await cp(item, path.join(stage, item), {recursive: true});
}
await mkdir(path.join(stage, 'docs'));
for (const item of [`RELEASE-${version}.md`, 'PUBLICACAO.md', 'MIGRACAO-DISTRIBUICAO-GITHUB.md', 'SALA-DE-CONVERSA.md', 'SSH-PERFIS.md', `VALIDACAO-${version}.md`, 'PILOT-PROVENIENCIA.md']) {
  await cp(path.join('docs', item), path.join(stage, 'docs', item));
}
const registry = JSON.parse(await readFile('gamb-skills/registry.json', 'utf8'));
const skills = path.join(stage, 'gamb-skills');
await mkdir(skills);
for (const skill of registry.skills) {
  await cp(path.join('gamb-skills', skill.path ?? skill.name), path.join(skills, skill.name), {recursive: true, filter: (source) => !source.endsWith('CONTINUIDADE-REV.06.md')});
  delete skill.path;
}
await writeFile(path.join(skills, 'registry.json'), JSON.stringify(registry, null, 2));
await writeFile(path.join(stage, 'install.ps1'), '& (Join-Path $PSScriptRoot "scripts/install-gamb-maestro.ps1") -PackageRoot $PSScriptRoot @args\n');
async function zipTree(source, destination) {
  const zip = new yazl.ZipFile();
  async function add(directory) {
    for (const entry of (await readdir(directory, {withFileTypes: true})).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(directory, entry.name);
      if (entry.isDirectory()) await add(full);
      else if (entry.isFile()) zip.addFile(full, path.relative(source, full).split(path.sep).join('/'), {mtime: new Date('2026-11-01T00:00:00Z')});
      else throw new Error('Links não são permitidos na distribuição.');
    }
  }
  await add(source);
  const pending = pipeline(zip.outputStream, createWriteStream(destination));
  zip.end();
  await pending;
}
const windowsName = `gamb-maestro-${version}-windows.zip`;
const skillsName = `gamb-maestro-skills-${version}.zip`;
await zipTree(stage, path.join(output, windowsName));
await zipTree(skills, path.join(output, skillsName));
const names = [windowsName, skillsName, vsixName].sort();
const manifest = await Promise.all(names.map(async (name) => `${createHash('sha256').update(await readFile(path.join(output, name))).digest('hex')}  ${name}`));
await writeFile(path.join(output, 'MANIFEST-SHA256.txt'), manifest.join('\n') + '\n');
console.log(`Distribuição ${version}: ${registry.skills.length} skills, VSIX e instalador.`);
