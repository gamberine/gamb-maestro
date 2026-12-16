import {createHash} from 'node:crypto';
import {mkdir,cp,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';

export async function bundleSkills(root, target, output) {
  const source = path.join(root,'gamb-skills');
  const catalog = JSON.parse(await readFile(path.join(source,'registry.json'),'utf8'));
  await mkdir(target,{recursive:true});
  await mkdir(output,{recursive:true});
  for (const skill of catalog.skills) {
    await cp(path.join(source,skill.path ?? skill.name),path.join(target,skill.name),{
      recursive:true,filter:file => !file.endsWith('CONTINUIDADE-REV.06.md')
    });
    delete skill.path;
  }
  for (const domain of catalog.domains) {
    const folder = path.join(root,'domains',domain.id);
    const manifest = JSON.parse(await readFile(path.join(folder,'manifest.json'),'utf8'));
    if (manifest.id !== domain.id || Object.keys(manifest.stages).join() !== domain.stages.join()) throw new Error('Etapas divergentes do catálogo.');
    const files = {};
    const selected = new Set([...manifest.resources,...Object.values(manifest.stages).flatMap(stage => stage.files)]);
    for (const file of [...selected].sort()) {
      if (!file.split('/').every(part => /^[\w-][\w.-]*$/.test(part))) throw new Error('Recurso inválido: ' + file);
      files[file] = (await readFile(path.join(folder,file))).toString('base64');
    }
    const bytes = Buffer.from(JSON.stringify({id:domain.id,version:manifest.version,stages:manifest.stages,files}));
    domain.sha256 = createHash('sha256').update(bytes).digest('hex');
    domain.artifact = 'gamb-domain-' + domain.id + '-' + catalog.version + '.json';
    await writeFile(path.join(output,domain.artifact),bytes);
  }
  const master = path.join(target,'gamb-maestro');
  await cp(path.join(root,'distribution/previous-skill-hashes.json'),path.join(target,'previous-skill-hashes.json'));
  await build({entryPoints:[path.join(root,'packages/core/src/skills/cli.ts')],bundle:true,
    platform:'node',target:'node22',format:'esm',outfile:path.join(master,'portable.mjs')});
  await writeFile(path.join(master,'catalog.json'),JSON.stringify(catalog));
  await writeFile(path.join(target,'registry.json'),JSON.stringify(catalog,null,2));
  return catalog;
}
