import {execFileSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const readJson = (relativePath) => JSON.parse(readFileSync(join(root, relativePath), 'utf8'));

const channel = readJson('distribution/channel-stable.json');
const registry = readJson('gamb-skills/registry.json');
const timeline = readJson('distribution/timeline.json');
const packageManifest = readJson('package.json');
const panelManifest = readJson('apps/vscode-extension/package.json');

let commit = process.env.CI_COMMIT_SHA ?? '';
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
    id: 87031464,
    path: 'gamberine/gamb-maestro-gitlab-1.0.0',
    name: 'Universo Gamb Maestro',
    repository: 'https://gitlab.com/gamberine/gamb-maestro-gitlab-1.0.0',
    api: 'https://gitlab.com/api/v4/projects/87031464',
    pages: 'https://gamb-maestro-gitlab-1-0-0-0371b8.gitlab.io/'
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
  channel,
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
