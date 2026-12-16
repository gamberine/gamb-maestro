import {createHash} from 'node:crypto';
import {mkdir,open,readFile,unlink} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {writeJsonAtomic} from '../state/atomic-json-file.js';
import {cachedPack,type Domain} from './portable.js';

interface Pin {current: Domain; previous?: Domain}
function pinFile(state: string, project: string, domain: Domain) {
  const id = createHash('sha256').update(JSON.stringify([project,domain.id])).digest('hex');
  return join(state,'domain-pins',id + '.json');
}
async function loadPin(file: string, domain: Domain): Promise<Pin | undefined> {
  try {
    const pin: Pin = JSON.parse(await readFile(file,'utf8'));
    for (const item of [pin.current,pin.previous].filter(item => item !== undefined)) {
      if (item.id !== domain.id || item.master !== domain.master || !/^[0-9a-f]{64}$/.test(item.sha256)) throw new Error('Revisão fixada inválida.');
    }
    if (!pin.current) throw new Error('Revisão do projeto ausente.');
    return pin;
  } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
}
export async function projectDomain(state: string, project: string, domain: Domain) {
  return (await loadPin(pinFile(state,project,domain),domain))?.current ?? domain;
}
export async function pinDomain(state: string, project: string, domain: Domain, action: 'activate'|'adopt'|'rollback') {
  const file = pinFile(state,project,domain);
  await mkdir(dirname(file),{recursive:true});
  const lock = await open(file + '.lock','wx');
  try {
    const existing = await loadPin(file,domain);
    const selected = action === 'rollback' ? existing?.previous : action === 'activate' && existing ? existing.current : domain;
    if (!selected) throw new Error('Nenhuma revisão anterior neste projeto.');
    await cachedPack(join(state,'domains'),selected);
    if (existing?.current.sha256 !== selected.sha256) {
      await writeJsonAtomic(file,{current:selected,previous:existing?.current});
    }
    return selected.sha256;
  } finally {
    await lock.close();
    await unlink(file + '.lock');
  }
}
