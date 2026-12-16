import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';

export interface Contract {
  input: string; output: string; requires: string[]; dependencies: string[]; permissions: string[];
}
export interface Skill extends Partial<Contract> {
  name: string; version: string; domain?: string; path?: string; capabilities: string[];
}
export interface Domain {
  id: string; agent: string; master: string; terms: string[]; stages: string[];
  artifact: string; sha256: string;
}
export interface Catalog {
  version: string; contractVersion: number; contractDefaults: Contract; skills: Skill[]; domains: Domain[];
}
export interface Pack {
  id: string; version: string;
  stages: Record<string,{files: string[]; requires: string[]; output: string}>;
  files: Record<string,string>;
}
export function route(catalog: Catalog, objective: string) {
  const words = (text: string) => ' ' + text.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim() + ' ';
  const task = words(objective);
  return catalog.domains.find(d => [d.agent,d.master,...d.terms].some(term => task.includes(words(term))))?.master ?? 'gamb-maestro';
}
export function verifyPack(bytes: Buffer, domain: Domain): Pack {
  if (createHash('sha256').update(bytes).digest('hex') !== domain.sha256) throw new Error('Hash divergente do catálogo.');
  const pack: Pack = JSON.parse(bytes.toString('utf8'));
  if (pack.id !== domain.id) throw new Error('Domínio divergente.');
  return pack;
}
export async function cachedPack(cache: string, domain: Domain) {
  try { return verifyPack(await readFile(join(cache,domain.sha256 + '.json')),domain); }
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') throw new Error('Ative o domínio ' + domain.id + ' antes de usar esta etapa.');
    throw error;
  }
}
export async function activate(cache: string, domain: Domain, acquire: () => Promise<Buffer>) {
  const file = join(cache,domain.sha256 + '.json');
  try { verifyPack(await readFile(file),domain); return file; }
  catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  const bytes = await acquire();
  verifyPack(bytes,domain);
  await mkdir(cache,{recursive:true});
  const stage = await mkdtemp(join(cache,'.install-'));
  try {
    await writeFile(join(stage,'pack'),bytes);
    await rename(join(stage,'pack'),file);
  } finally { await rm(stage,{recursive:true,force:true}); }
  return file;
}

export async function readSkill(root: string, catalog: Catalog, name: string, stage: string | undefined, available: string[], cache: string) {
  const skill = catalog.skills.find(item => item.name === name);
  if (!skill) throw new Error('Skill desconhecida: ' + name);
  const contract = {...catalog.contractDefaults,...skill};
  const directory = join(root,skill.path ?? skill.name);
  let instruction = await readFile(join(directory,'SKILL.md'),'utf8');
  let requires = contract.requires;
  let output = contract.output;
  let revision = skill.version;
  if (stage) {
    const domain = catalog.domains.find(item => item.master === name);
    if (!domain?.stages.includes(stage)) throw new Error('Etapa desconhecida: ' + stage);
    const pack = await cachedPack(cache,domain);
    const selected = pack.stages[stage]!;
    instruction += '\n' + selected.files.map(file => Buffer.from(pack.files[file]!, 'base64').toString('utf8')).join('\n');
    requires = selected.requires;
    output = selected.output;
    revision = domain.sha256;
  }
  const missing = requires.filter(capability => !available.includes(capability));
  return {contractVersion:catalog.contractVersion,skill:name,stage:stage ?? 'master',revision,
    input:contract.input,output,dependencies:contract.dependencies,permissions:contract.permissions,
    requires,missing,status:missing.length ? 'pending' : 'ready',instruction};
}

export async function createPilot(pack: Pack, target: string) {
  // Reserve the destination exclusively. A retry never replaces an edited manuscript.
  await mkdir(target);
  try {
    for (const [name,content] of Object.entries(pack.files)) {
      if (!name.startsWith('pilot/')) continue;
      const parts = name.slice(6).split('/');
      if (!parts.every(p => /^[\w-][\w.-]*$/.test(p))) throw new Error('Caminho de recurso inválido.');
      const file = join(target,...parts);
      await mkdir(dirname(file),{recursive:true});
      await writeFile(file,Buffer.from(content,'base64'),{flag:'wx'});
    }
  } catch (error) { await rm(target,{recursive:true,force:true}); throw error; }
}
