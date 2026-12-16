import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const repository = 'gamberine/gamb-maestro';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

export async function prepareRelease(dryRun) {
  const {version} = JSON.parse(await readFile('package.json','utf8'));
  const channel = JSON.parse(await readFile('distribution/channel-stable.json','utf8'));
  const tag = 'v' + version;
  const base = 'https://github.com/' + repository + '/releases/download/' + tag + '/';
  const expected = [channel.components.windows.artifact,channel.components.skills.artifact,channel.components.vsix.artifact,
    ...(channel.domains ?? []).map(id => 'gamb-domain-' + id + '-' + version + '.json')];
  const setup = ['Instalar-Gamb-Maestro-' + version + '.cmd','gamb-maestro-' + version + '-instalacao-unica.zip'];
  const assets = [];
  for (const [manifest,names] of [['MANIFEST-SHA256.txt',expected],['MANIFEST-INSTALADOR-SHA256.txt',setup]]) {
    const bytes = await readFile('outputs/' + manifest);
    const lines = bytes.toString().trim().split(/\r?\n/);
    const remaining = new Set(names);
    for (const line of lines) {
      const match = /^([a-f0-9]{64})  ([a-zA-Z0-9.-]+)$/.exec(line);
      if (!match || !remaining.delete(match[2])) throw new Error('Manifesto inválido: ' + manifest);
      if (sha(await readFile('outputs/' + match[2])) !== match[1]) throw new Error('Hash local divergente: ' + match[2]);
      assets.push({name:match[2],digest:'sha256:' + match[1]});
    }
    if (remaining.size) throw new Error('Componente ausente: ' + [...remaining].join(', '));
    assets.push({name:manifest,digest:'sha256:' + sha(bytes)});
  }
  channel.publication_status = dryRun ? 'pending-validation' : 'published';
  channel.installation = {default_method:'standalone-windows',primary:{artifact:setup[0],url:base + setup[0]},
    alternative:{artifact:setup[1],url:base + setup[1]},manifest:{artifact:'MANIFEST-INSTALADOR-SHA256.txt',url:base + 'MANIFEST-INSTALADOR-SHA256.txt'}};
  const content = JSON.stringify(channel,null,2);
  await writeFile('outputs/channel-stable.json',content);
  assets.push({name:'channel-stable.json',digest:'sha256:' + sha(content)});
  return {tag,assets};
}

export async function uploadRelease(plan,host) {
  const release = await host.getOrCreateDraft(plan.tag);
  for (const asset of plan.assets) {
    const found = release.assets.find(item => item.name === asset.name);
    if (found && found.digest !== asset.digest) throw new Error('Versão já contém arquivo divergente: ' + asset.name);
    if (!found && !release.draft) throw new Error('Release publicada está incompleta: ' + asset.name);
    if (!found) await host.upload(plan.tag,asset.name);
  }
  const verified = await host.byId(release.id);
  for (const asset of plan.assets) {
    if (!verified.assets.some(item => item.name === asset.name && item.digest === asset.digest)) throw new Error('Asset remoto não confirmado: ' + asset.name);
  }
  if (verified.draft) await host.publish(release.id);
}

function githubHost() {
  const api = (...args) => JSON.parse(execFileSync('gh',['api',...args],{encoding:'utf8'}));
  const releases = 'repos/' + repository + '/releases';
  return {
    async getOrCreateDraft(tag) {
      const listing = api('--paginate','--slurp',releases + '?per_page=100').flat();
      return listing.find(item => item.tag_name === tag) ?? api(releases,'-f','tag_name=' + tag,'-f','name=Gamb Maestro ' + tag,
        '-F','draft=true','-F','body=@docs/RELEASE-' + tag.slice(1) + '.md');
    },
    upload(tag,name) { execFileSync('gh',['release','upload',tag,'outputs/' + name,'--repo',repository],{stdio:'inherit'}); },
    byId(id) { return api(releases + '/' + id); },
    publish(id) { return api('-X','PATCH',releases + '/' + id,'-F','draft=false'); },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dryRun = process.argv.includes('--dry-run');
  const plan = await prepareRelease(dryRun);
  if (!dryRun) {
    if (process.env.GITHUB_REPOSITORY !== repository || process.env.GITHUB_REF !== 'refs/tags/' + plan.tag || process.env.GITHUB_REF_PROTECTED !== 'true') throw new Error('Publicação exige tag protegida correspondente no GitHub.');
    await uploadRelease(plan,githubHost());
  }
  console.log(JSON.stringify({mode:dryRun?'dry-run':'published',tag:plan.tag,assets:plan.assets.length}));
}
