document.documentElement.classList.add('js');

const API_BASE = 'https://api.github.com/repos/gamberine/gamb-maestro';
const FALLBACK_REPOSITORY = 'https://github.com/gamberine/gamb-maestro';
const formatter = new Intl.DateTimeFormat('pt-BR', {dateStyle: 'short', timeStyle: 'short'});
const shortDate = new Intl.DateTimeFormat('pt-BR', {dateStyle: 'medium'});
const $ = (selector, context = document) => context.querySelector(selector);
const $$ = (selector, context = document) => [...context.querySelectorAll(selector)];

function safeText(value, fallback = 'indisponível') {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function setText(selector, value) {
  $$(selector).forEach((element) => { element.textContent = value; });
}

function setLink(id, url) {
  const element = document.getElementById(id);
  if (element && typeof url === 'string' && /^https:\/\//.test(url)) element.href = url;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? 'data indisponível' : formatter.format(date);
}

function renderSkills(registry) {
  const grid = $('#skill-grid');
  if (!grid || !Array.isArray(registry?.skills)) return;
  grid.replaceChildren(...registry.skills.map((skill) => {
    const article = document.createElement('article');
    article.className = 'skill-card';
    const header = document.createElement('header');
    const dot = document.createElement('i');
    dot.className = `skill-status ${skill.status === 'active' ? 'active' : ''}`;
    const name = document.createElement('strong');
    name.textContent = safeText(skill.displayNamePtBr, skill.name);
    name.title = skill.name;
    const status = document.createElement('span');
    const statusLabels = {active: 'Ativa', experimental: 'Experimental', disabled: 'Desativada', deprecated: 'Obsoleta'};
    status.textContent = `${statusLabels[skill.status] ?? safeText(skill.status)} · ${skill.version}`;
    const capabilities = document.createElement('p');
    capabilities.textContent = safeText(skill.descriptionPtBr, Array.isArray(skill.capabilities) ? skill.capabilities.join(' · ') : '');
    header.append(dot, name, status);
    article.append(header, capabilities);
    return article;
  }));
}

function renderTimeline(entries) {
  const container = $('#timeline');
  if (!container || !Array.isArray(entries)) return;
  container.replaceChildren(...entries.slice().reverse().map((entry) => {
    const article = document.createElement('article');
    article.className = `timeline-item ${entry.status === 'current' ? 'current' : ''}`;
    const meta = document.createElement('div');
    meta.className = 'timeline-meta';
    const version = document.createElement('span');
    version.textContent = entry.version;
    const date = document.createElement('time');
    date.dateTime = entry.date;
    date.textContent = shortDate.format(new Date(`${entry.date}T12:00:00`));
    meta.append(version, date);
    const title = document.createElement('h4');
    title.textContent = entry.title;
    const summary = document.createElement('p');
    summary.textContent = entry.summary;
    const changes = document.createElement('div');
    changes.className = 'change-grid';
    for (const [key, label] of [['added', 'Adicionado'], ['removed', 'Removido ou substituído']]) {
      const group = document.createElement('div');
      group.className = key;
      const heading = document.createElement('b');
      heading.textContent = label;
      const list = document.createElement('ul');
      const items = Array.isArray(entry[key]) && entry[key].length ? entry[key] : ['Nenhuma remoção registrada'];
      list.append(...items.map((item) => { const li = document.createElement('li'); li.textContent = item; return li; }));
      group.append(heading, list);
      changes.append(group);
    }
    article.append(meta, title, summary, changes);
    return article;
  }));
}

function applySnapshot(data) {
  if (!data) return;
  const version = data.channel?.version ?? data.definitions?.universe?.version ?? '1.0.1';
  const panelVersion = data.definitions?.panel?.version ?? version;
  setText('[data-bind="ecosystem-version"]', version);
  setText('[data-bind="panel-version"]', panelVersion);
  setText('[data-bind="skills-total"]', String(data.registry?.total ?? 0));
  setText('[data-bind="registry-revision"]', safeText(data.registry?.revision));
  $('#skills-active').textContent = String(data.registry?.byStatus?.active ?? 0);
  $('#skills-experimental').textContent = String(data.registry?.byStatus?.experimental ?? 0);
  setLink('repository-link', data.project?.repository ?? FALLBACK_REPOSITORY);
  setLink('release-link', data.channel?.release_page);
  const primaryDownload = data.downloads?.primary?.url;
  for (const element of $$('[data-download="primary"]')) {
    if (typeof primaryDownload === 'string' && /^https:\/\//.test(primaryDownload)) element.href = primaryDownload;
  }
  setLink('setup-zip-link', data.downloads?.alternative?.url);
  setLink('setup-manifest-link', data.downloads?.manifest?.url);
  setLink('skills-download-link', data.downloads?.skills?.url ?? data.channel?.components?.skills?.url);
  setLink('vsix-download-link', data.downloads?.vsix?.url ?? data.channel?.components?.vsix?.url);
  setLink('manual-link', `${data.project?.repository ?? FALLBACK_REPOSITORY}/blob/main/INSTALL.md`);
  renderSkills(data.registry);
  renderTimeline(data.timeline);
  if (data.generatedAt) $('#live-updated').textContent = formatDate(data.generatedAt);
}

function renderCommits(commits) {
  const list = $('#commit-list');
  if (!list || !Array.isArray(commits)) return;
  list.replaceChildren(...commits.slice(0, 5).map((commit) => {
    const item = document.createElement('li');
    const hash = document.createElement('code');
    hash.textContent = safeText(commit.sha?.slice(0,8));
    const title = document.createElement('strong');
    title.textContent = safeText(commit.commit?.message?.split('\n')[0]);
    const time = document.createElement('span');
    time.textContent = formatDate(commit.commit?.committer?.date);
    item.append(hash, title, time);
    return item;
  }));
}

async function getJson(url) {
  const response = await fetch(url, {cache: 'no-store', headers: {'Accept': 'application/json'}});
  if (!response.ok) throw new Error(`${response.status} ao consultar ${url}`);
  return response.json();
}

let packagedData;
async function loadLiveState() {
  const label = $('#sync-label');
  try {
    packagedData = await getJson(`./data/project.json?t=${Date.now()}`);
    applySnapshot(packagedData);
  } catch (error) {
    console.warn('Snapshot do Pages indisponível.', error);
  }

  const results = await Promise.allSettled([
    getJson(API_BASE),
    getJson(`${API_BASE}/releases/latest`),
    getJson(`${API_BASE}/actions/runs?branch=main&per_page=1`),
    getJson(`${API_BASE}/commits?sha=main&per_page=5`)
  ]);

  const [projectResult, releaseResult, pipelineResult, commitResult] = results;
  let liveCount = 0;
  if (projectResult.status === 'fulfilled') {
    $('#live-branch').textContent = safeText(projectResult.value.default_branch, 'main');
    setLink('repository-link', projectResult.value.html_url);
    liveCount += 1;
  }
  if (releaseResult.status === 'fulfilled') {
    const release = releaseResult.value;
    $('#live-release').textContent = safeText(release.tag_name);
    setLink('release-link', release.html_url);
    liveCount += 1;
  }
  if (pipelineResult.status === 'fulfilled' && pipelineResult.value.workflow_runs?.[0]) {
    const pipeline = pipelineResult.value.workflow_runs?.[0];
    const status = safeText(pipeline.conclusion ?? pipeline.status);
    $('#live-pipeline').textContent = status;
    $('#hero-pipeline').textContent = status;
    liveCount += 1;
  }
  if (commitResult.status === 'fulfilled' && commitResult.value[0]) {
    $('#live-commit').textContent = safeText(commitResult.value[0].sha?.slice(0,8));
    renderCommits(commitResult.value);
    liveCount += 1;
  }

  const now = new Date();
  $('#live-updated').textContent = formatter.format(now);
  $('#live-updated').dateTime = now.toISOString();
  label.textContent = liveCount === 4 ? 'GitHub ao vivo' : 'Snapshot da pipeline';
}

function setupProgress() {
  const progress = $('#page-progress');
  const update = () => {
    const documentHeight = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = `${documentHeight > 0 ? (scrollY / documentHeight) * 100 : 0}%`;
  };
  addEventListener('scroll', update, {passive: true});
  update();
}

function setupPresentation() {
  const track = $('#story-track');
  const deck = $('#story-deck');
  const chapters = $$('.chapter', track);
  const links = $$('[data-chapter]');
  const previous = $('#chapter-prev');
  const next = $('#chapter-next');
  const position = $('#chapter-position');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let lockedUntil = 0;

  const updateState = () => {
    links.forEach((link, index) => link.setAttribute('aria-current', String(index === current)));
    previous.disabled = current === 0;
    next.disabled = current === chapters.length - 1;
    position.textContent = `${String(current + 1).padStart(2, '0')} / ${String(chapters.length).padStart(2, '0')}`;
  };

  const navigate = (index, focus = false) => {
    const target = Math.max(0, Math.min(chapters.length - 1, index));
    if (target === current && !focus) return;
    current = target;
    const desktop = matchMedia('(min-width: 901px)').matches;
    if (desktop && window.gsap && !reducedMotion.matches) {
      window.gsap.to(track, {x: -(deck.clientWidth * current), duration: .9, ease: 'power3.inOut', overwrite: true});
    } else if (desktop) {
      track.style.transform = `translateX(${-deck.clientWidth * current}px)`;
    } else {
      chapters[current].scrollIntoView({behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'start'});
    }
    updateState();
    if (focus) deck.focus({preventScroll: true});
  };

  links.forEach((link, index) => link.addEventListener('click', (event) => {
    if (matchMedia('(min-width: 901px)').matches) event.preventDefault();
    navigate(index, true);
  }));
  previous.addEventListener('click', () => navigate(current - 1, true));
  next.addEventListener('click', () => navigate(current + 1, true));
  deck.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); navigate(current + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); navigate(current - 1); }
    if (event.key === 'Home') { event.preventDefault(); navigate(0); }
    if (event.key === 'End') { event.preventDefault(); navigate(chapters.length - 1); }
  });
  deck.addEventListener('wheel', (event) => {
    if (!matchMedia('(min-width: 901px)').matches || reducedMotion.matches || Math.abs(event.deltaY) < 18) return;
    const direction = Math.sign(event.deltaY);
    const target = current + direction;
    if (target < 0 || target >= chapters.length || performance.now() < lockedUntil) return;
    event.preventDefault();
    lockedUntil = performance.now() + 720;
    navigate(target);
  }, {passive: false});
  addEventListener('resize', () => {
    if (matchMedia('(min-width: 901px)').matches) {
      if (window.gsap) window.gsap.set(track, {x: -(deck.clientWidth * current)});
      else track.style.transform = `translateX(${-deck.clientWidth * current}px)`;
    } else {
      track.style.transform = '';
    }
  });
  updateState();
}

setupProgress();
setupPresentation();
loadLiveState();
setInterval(loadLiveState, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) loadLiveState(); });
