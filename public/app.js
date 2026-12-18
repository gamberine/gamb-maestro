const REPOSITORY = 'https://github.com/gamberine/gamb-maestro';
const API = 'https://api.github.com/repos/gamberine/gamb-maestro';
const RELEASES = REPOSITORY + '/releases/latest';
const formatter = new Intl.DateTimeFormat('pt-BR', {dateStyle: 'short', timeStyle: 'short'});

export function stableDownloads(release) {
  const tag = release?.tag_name;
  if (typeof tag !== 'string' || !/^v\d+\.\d+\.\d+$/.test(tag) || release.draft !== false || release.prerelease !== false) return null;
  const version = tag.slice(1);
  const names = {
    primary: 'Instalar-Gamb-Maestro-' + version + '.cmd',
    alternative: 'gamb-maestro-' + version + '-instalacao-unica.zip',
    manifest: 'MANIFEST-INSTALADOR-SHA256.txt',
    skills: 'gamb-maestro-skills-' + version + '.zip',
    vsix: 'gamb-maestro-vscode-' + version + '.vsix',
  };
  const files = Object.fromEntries(Object.entries(names).map(([key, name]) => {
    const expected = REPOSITORY + '/releases/download/' + tag + '/' + name;
    const asset = release.assets?.find(item => item.name === name && item.state === 'uploaded' &&
      item.size > 0 && item.browser_download_url === expected);
    return [key, asset ? expected : RELEASES];
  }));
  // Installer links must not advertise a package whose companion manifest is missing.
  if (files.manifest === RELEASES) files.primary = files.alternative = RELEASES;
  return {version, tag, files, names};
}

async function getJson(url) {
  const response = await fetch(url, {headers: {Accept: 'application/json'}});
  if (!response.ok) throw new Error('Consulta indisponível: ' + response.status);
  return response.json();
}

function setText(selector, value) {
  document.querySelectorAll(selector).forEach(element => { element.textContent = value; });
}

function setLink(selector, url) {
  document.querySelectorAll(selector).forEach(element => { element.href = url; });
}

function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? 'data indisponível' : formatter.format(date);
}

function renderCommits(commits) {
  const list = document.querySelector('#commit-list');
  if (!list || !Array.isArray(commits) || commits.length === 0) return;
  list.replaceChildren(...commits.slice(0, 5).map(entry => {
    const item = document.createElement('div');
    item.className = 'p-3.5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs';
    const title = document.createElement('span');
    title.className = 'font-mono text-slate-200';
    title.textContent = (entry.sha ?? '').slice(0, 8) + ' · ' + (entry.commit?.message ?? '').split('\n')[0];
    const date = document.createElement('time');
    date.className = 'font-mono text-slate-400';
    date.textContent = dateLabel(entry.commit?.committer?.date);
    item.append(title, date);
    return item;
  }));
  setText('#live-commit', (commits[0].sha ?? '').slice(0, 8));
}

async function loadRelease() {
  const release = stableDownloads(await getJson(API + '/releases/latest'));
  if (!release) return;
  setText('#live-release', release.tag);
  const indicator = document.querySelector('#release-status-dot');
  if (release.files.primary !== RELEASES) indicator?.classList.replace('bg-slate-500', 'bg-emerald-500');
  setText('[data-bind="ecosystem-version"]', release.version);
  setText('[data-bind="installer-file"]', release.names.primary);
  setLink('[data-download="primary"]', release.files.primary);
  for (const [id, key] of [['setup-zip-link', 'alternative'], ['setup-manifest-link', 'manifest'],
    ['skills-download-link', 'skills'], ['vsix-download-link', 'vsix']]) setLink('#' + id, release.files[key]);

  const releaseSource = 'https://raw.githubusercontent.com/gamberine/gamb-maestro/' + release.tag;
  await Promise.allSettled([
    getJson(releaseSource + '/apps/vscode-extension/package.json').then(panel => {
      if (typeof panel.version === 'string' && /^\d+\.\d+\.\d+$/.test(panel.version)) {
        setText('[data-bind="panel-version"]', 'v' + panel.version);
      }
    }),
    getJson(releaseSource + '/gamb-skills/registry.json').then(registry => {
      if (Array.isArray(registry.skills)) setText('[data-bind="skills-total"]', String(registry.skills.length));
      if (typeof registry.revision === 'string') setText('[data-bind="registry-revision"]', registry.revision);
    }),
  ]);
}

async function loadRepository() {
  const repo = await getJson(API);
  const branch = repo.default_branch;
  if (typeof branch !== 'string' || !branch) return;
  const escaped = encodeURIComponent(branch);
  setText('#live-branch', branch);
  await Promise.allSettled([
    getJson(API + '/commits?sha=' + escaped + '&per_page=5').then(renderCommits),
    getJson(API + '/actions/runs?branch=' + escaped + '&per_page=1').then(result => {
      const run = result.workflow_runs?.[0];
      const label = {success: 'aprovada', failure: 'falhou', cancelled: 'cancelada', in_progress: 'em execução', queued: 'na fila'};
      const status = run?.conclusion || run?.status;
      setText('#live-pipeline', label[status] || (status ? 'consulte GitHub Actions' : 'sem execução publicada'));
      const color = {success: 'bg-emerald-400', failure: 'bg-brand-red', in_progress: 'bg-yellow-400'}[status];
      if (color) document.querySelector('#pipeline-status-dot')?.classList.replace('bg-slate-500', color);
    }),
  ]);
}

async function loadLiveState() {
  const results = await Promise.allSettled([loadRelease(), loadRepository()]);
  setText('#live-updated', results.some(result => result.status === 'fulfilled')
    ? dateLabel(new Date()) : 'consulta indisponível');
}

if (typeof document !== 'undefined') loadLiveState();
