import {execFileSync} from 'node:child_process';
import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relativePath) => JSON.parse(readFileSync(join(root, relativePath), 'utf8'));

const channel = readJson('distribution/channel-stable.json');
const registry = readJson('gamb-skills/registry.json');
const timeline = readJson('distribution/timeline.json');
const packageManifest = readJson('package.json');
const panelManifest = readJson('apps/vscode-extension/package.json');
const version = packageManifest.version;
const stable = readJson('distribution/github-stable.json');
const downloads = {
  default_method: 'standalone-windows',
  version: stable.version,
  ...stable.installation,
  skills: stable.components.skills,
  vsix: stable.components.vsix,
};
if (process.argv.includes('--with-downloads')) {
  mkdirSync(join(root, 'public/downloads'), {recursive: true});
  for (const artifact of [`Instalar-Gamb-Maestro-${version}.cmd`, `gamb-maestro-${version}-instalacao-unica.zip`, 'MANIFEST-INSTALADOR-SHA256.txt']) {
    copyFileSync(join(root, 'outputs', artifact), join(root, 'public/downloads', artifact));
  }
  copyFileSync(join(root, 'outputs', `Instalar-Gamb-Maestro-${version}.cmd`), join(root, 'public/downloads/Instalar-Gamb-Maestro.cmd'));
}

let commit = process.env.GITHUB_SHA ?? '';
if (!commit) {
  try {
    commit = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim();
  } catch {
    commit = 'local-preview';
  }
}

const skillsByStatus = registry.skills.reduce((summary, skill) => {
  summary[skill.status] = (summary[skill.status] ?? 0) + 1;
  return summary;
}, {});

const data = {
  schemaVersion: '1.0.0',
  generatedAt: new Date().toISOString(),
  commit,
  project: {
    id: 1359967111,
    path: 'gamberine/gamb-maestro',
    name: 'Universo Gamb Maestro',
    repository: 'https://github.com/gamberine/gamb-maestro',
    api: 'https://api.github.com/repos/gamberine/gamb-maestro',
    pages: 'https://gamberine.github.io/gamb-maestro/'
  },
  definitions: {
    universe: {
      name: 'Universo Gamb Maestro',
      version: packageManifest.version,
      description: 'Ecossistema completo de orquestração, skills, runtime, providers, guards, automações, qualidade, distribuição e evolução.'
    },
    panel: {
      name: 'Painel Gamb Maestro',
      version: panelManifest.version,
      description: 'Instalação dashboard de controle e configuração do Universo Gamb Maestro no VS Code.'
    }
  },
  channel: {...channel, release_page: stable.release_page},
  downloads,
  registry: {
    version: registry.version,
    revision: registry.revision,
    updated: registry.updated,
    total: registry.skills.length,
    byStatus: skillsByStatus,
    skills: registry.skills
  },
  timeline: timeline.entries
};

const destination = join(root, 'public/data/project.json');
mkdirSync(dirname(destination), {recursive: true});
writeFileSync(destination, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
console.log(`Pages data generated at ${destination}`);
