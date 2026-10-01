import {readFileSync} from 'node:fs';
import {join} from 'node:path';

const root = process.cwd();
const read = (file) => readFileSync(join(root, file), 'utf8');
const json = (file) => JSON.parse(read(file));
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

const html = read('public/index.html');
const css = read('public/styles.css');
const app = read('public/app.js');
const channel = json('distribution/channel-stable.json');
const registry = json('gamb-skills/registry.json');
const timeline = json('distribution/timeline.json');
const panel = json('apps/vscode-extension/package.json');

for (const id of ['porque', 'fluxo', 'universo-painel', 'arquitetura', 'capacidades', 'controle', 'aplicacoes', 'cronologia', 'comecar']) {
  assert(html.includes(`id="${id}"`), `Missing presentation chapter: ${id}`);
}

assert(html.includes('Painel Gamb Maestro'), 'The panel identity is missing from the presentation.');
assert(html.includes('Universo Gamb Maestro'), 'The universe identity is missing from the presentation.');
assert(!html.includes('Gamb Painel Maestro'), 'Deprecated panel name found.');
assert(html.includes('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js'), 'Pinned GSAP dependency is missing.');
assert(css.includes('grid-template-columns: 1.2fr .8fr'), 'Requested hero grid is missing.');
assert(css.includes('max-width: 1080px'), 'Requested main width is missing.');
assert(app.includes('setInterval(loadLiveState, 60000)'), 'Live refresh interval is missing.');
assert(channel.version === registry.version, 'Channel and registry ecosystem versions differ.');
assert(channel.version === panel.version, 'Channel and Painel Gamb Maestro versions differ.');
assert(timeline.entries.some((entry) => entry.status === 'current'), 'Timeline has no current entry.');
assert(timeline.entries.every((entry) => Array.isArray(entry.added) && Array.isArray(entry.removed)), 'Timeline entries must declare added and removed lists.');

console.log(`Pages checks passed for Gamb Maestro ${channel.version}.`);
