import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';

const {version} = JSON.parse(await readFile('package.json', 'utf8'));
const tag = `v${version}`;
const dryRun = process.argv.includes('--dry-run');
if (!dryRun && (process.env.CI_COMMIT_TAG !== tag || process.env.CI_COMMIT_REF_PROTECTED !== 'true')) throw new Error('Publicação exige tag correspondente e protegida.');
const {CI_API_V4_URL: api = 'https://gitlab.com/api/v4', CI_PROJECT_ID: project = '87031464', CI_JOB_TOKEN: token} = process.env;
if (!dryRun && !token) throw new Error('CI_JOB_TOKEN ausente.');
const packageBase = `${api}/projects/${encodeURIComponent(project)}/packages/generic/gamb-maestro/${version}`;
const releaseBase = `${api}/projects/${encodeURIComponent(project)}/releases`;
const channel = JSON.parse(await readFile('distribution/channel-stable.json', 'utf8'));
channel.publication_status = 'published';
channel.manifest.url = `${packageBase}/MANIFEST-SHA256.txt`;
for (const component of Object.values(channel.components)) component.url = `${packageBase}/${component.artifact}`;
channel.installation = {
  default_method: 'standalone-windows',
  primary: {artifact: `Instalar-Gamb-Maestro-${version}.cmd`, url: `${packageBase}/Instalar-Gamb-Maestro-${version}.cmd`},
  alternative: {artifact: `gamb-maestro-${version}-instalacao-unica.zip`, url: `${packageBase}/gamb-maestro-${version}-instalacao-unica.zip`},
  manifest: {artifact: 'MANIFEST-INSTALADOR-SHA256.txt', url: `${packageBase}/MANIFEST-INSTALADOR-SHA256.txt`},
};
await writeFile('outputs/channel-stable.json', JSON.stringify(channel, null, 2));
const manifest = await readFile('outputs/MANIFEST-SHA256.txt', 'utf8');
const files = manifest.trim().split(/\r?\n/).map((line) => {
  const match = /^([a-f0-9]{64})  ([a-zA-Z0-9.-]+)$/.exec(line);
  if (!match) throw new Error('Manifesto inválido.');
  return {hash: match[1], name: match[2]};
});
if (files.length !== 3) throw new Error('Distribuição deve ter três componentes.');
const expected = [`gamb-maestro-${version}-windows.zip`, `gamb-maestro-skills-${version}.zip`, `gamb-maestro-vscode-${version}.vsix`];
if (new Set(files.map((file) => file.name)).size !== 3 || !expected.every((name) => files.some((file) => file.name === name))) throw new Error('Manifesto não corresponde aos componentes da versão.');
const setupManifest = await readFile('outputs/MANIFEST-INSTALADOR-SHA256.txt', 'utf8');
const setupFiles = setupManifest.trim().split(/\r?\n/).map((line) => {
  const match = /^([a-f0-9]{64})  ([a-zA-Z0-9.-]+)$/.exec(line);
  if (!match) throw new Error('Manifesto do instalador inválido.');
  return {hash: match[1], name: match[2]};
});
const expectedSetup = [channel.installation.primary.artifact, channel.installation.alternative.artifact];
if (setupFiles.length !== 2 || !expectedSetup.every((name) => setupFiles.some((file) => file.name === name))) throw new Error('Instalador completo obrigatório ausente.');
files.push(...setupFiles, {name: 'MANIFEST-INSTALADOR-SHA256.txt'});
files.push({name: 'channel-stable.json'}, {name: 'MANIFEST-SHA256.txt'});
const headers = {'JOB-TOKEN': token ?? ''};
for (const file of files) {
  const bytes = await readFile(`outputs/${file.name}`);
  const hash = createHash('sha256').update(bytes).digest('hex');
  if (file.hash && hash !== file.hash) throw new Error(`Integridade inválida: ${file.name}`);
  if (!dryRun) {
    const url = `${packageBase}/${file.name}`;
    const existing = await fetch(url, {headers});
    if (existing.ok) {
      if (createHash('sha256').update(Buffer.from(await existing.arrayBuffer())).digest('hex') !== hash) throw new Error(`Versão já publicada com conteúdo diferente: ${file.name}`);
    } else {
      if (existing.status !== 404) throw new Error(`Consulta do pacote falhou: ${existing.status}`);
      const upload = await fetch(url, {method: 'PUT', headers, body: bytes});
      if (!upload.ok) throw new Error(`Upload falhou: ${file.name}, HTTP ${upload.status}`);
    }
    const verify = await fetch(url, {headers});
    if (!verify.ok || createHash('sha256').update(Buffer.from(await verify.arrayBuffer())).digest('hex') !== hash) throw new Error(`Verificação remota falhou: ${file.name}`);
  }
}
const body = {tag_name: tag, name: `Gamb Maestro ${version}`, description: await readFile(`docs/RELEASE-${version}.md`, 'utf8'), assets: {links: files.map(({name}) => ({name, url: `${packageBase}/${name}`, direct_asset_path: `/${name}`, link_type: name.endsWith('.json') || name.endsWith('.txt') ? 'other' : 'package'}))}};
if (dryRun) {
  // The published channel exists only in outputs; source remains pending until remote proof.
  channel.publication_status = 'pending-validation';
  await writeFile('outputs/channel-stable.json', JSON.stringify(channel, null, 2));
  console.log(JSON.stringify({mode: 'dry-run', tag, files: files.map((file) => file.name), releaseCreated: false}));
} else {
  const response = await fetch(releaseBase, {method: 'POST', headers: {...headers, 'Content-Type': 'application/json'}, body: JSON.stringify(body)});
  if (!response.ok && response.status !== 409) throw new Error(`Release falhou: HTTP ${response.status}`);
  const verify = await fetch(`${releaseBase}/${tag}`, {headers});
  if (!verify.ok) throw new Error('Release não foi confirmada.');
  const release = await verify.json();
  for (const file of files) if (!release.assets.links.some((link) => link.name === file.name && link.url === `${packageBase}/${file.name}`)) throw new Error('Links da release divergentes.');
  console.log(`Release ${tag} publicada e arquivos remotos conferidos.`);
}
