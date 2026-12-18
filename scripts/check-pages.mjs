import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {Script} from 'node:vm';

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
const downloads = json('distribution/downloads.json');
for (const [index, match] of [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].entries()) {
  if (match[1].trim()) new Script(match[1], {filename: `presentation-inline-${index}.js`});
}

for (const id of ['porque', 'fluxo', 'universo-painel', 'arquitetura', 'capacidades', 'controle', 'aplicacoes', 'cronologia', 'comecar']) {
  assert(html.includes(`id="${id}"`), `Missing presentation chapter: ${id}`);
}

assert(html.includes('Painel Gamb Maestro'), 'The panel identity is missing from the presentation.');
assert(html.includes('Universo Gamb Maestro'), 'The universe identity is missing from the presentation.');
assert(!html.includes('Gamb Painel Maestro'), 'Deprecated panel name found.');
assert(html.includes('https://cdn.jsdelivr.net/npm/gsap@3.13.0/dist/gsap.min.js'), 'Pinned GSAP dependency is missing.');
assert(css.includes('grid-template-columns: 1.2fr .8fr'), 'Requested hero grid is missing.');
assert(css.includes('max-width: 1080px'), 'Requested main width is missing.');
assert(app.includes('api.github.com/repos/gamberine/gamb-maestro'), 'GitHub release API is missing.');
assert(channel.version === registry.version, 'Channel and registry ecosystem versions differ.');
assert(channel.version === panel.version, 'Channel and Painel Gamb Maestro versions differ.');
assert(timeline.entries.some((entry) => entry.status === 'current'), 'Timeline has no current entry.');
assert(timeline.entries.every((entry) => Array.isArray(entry.added) && Array.isArray(entry.removed)), 'Timeline entries must declare added and removed lists.');
assert(downloads.default_method === 'standalone-windows', 'Default download must be the complete standalone installer.');
assert(downloads.primary.artifact.endsWith('.cmd'), 'Primary artifact must be the single-file installer.');
assert(html.match(/data-download="primary"/g)?.length >= 4, 'Primary installation links are missing.');
assert(html.includes('dois cliques'), 'Simplified installation instructions are missing.');
assert(/<script type="module" src="\.\/app\.js"><\/script>/.test(html), 'GitHub presentation controller is not loaded.');
assert(!/gitlab\.com|gitlab\.io|drive\.google\.com/.test(html + app), 'A noncanonical download link or live API remains.');
assert(html.match(/data-download="primary" href="https:\/\/github\.com\/gamberine\/gamb-maestro\/releases\/latest"/g)?.length >= 4, 'First-visit fallback must open the stable GitHub release.');
assert(read('index.html').includes('url=./public/') && read('index.html').includes('href="./public/"'), 'Pages root must open the public presentation.');
assert(read('apps/vscode-extension/GUIA.md').includes('github.com/gamberine/gamb-maestro/releases/latest'), 'The panel guide must point to the stable distribution.');
console.log(`Pages checks passed for Gamb Maestro ${channel.version}.`);
