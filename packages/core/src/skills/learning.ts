import { createHash, randomUUID } from 'node:crypto';
import { stat, link, mkdir, readFile, readdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { sanitizeContextText } from '../context/context-envelope.js';

export interface StageOutcome {
  project: string;
  task: string;
  execution: string;
  skill: string;
  stage: string;
  revision: string;
  status: 'completed' | 'failed' | 'interrupted';
  evidence: string;
  next: string;
  technique?: string;
}

// Use the same storage root as the context store. Immutable events can be replayed
// by another host without replacing a newer checkpoint or a concurrent writer.
export class StageJournal {
  constructor(private readonly root: string) {}

  private directory(project: string, skill: string, stage: string) {
    const key = createHash('sha256').update(JSON.stringify([project, skill, stage])).digest('hex');
    return join(this.root, 'stage-outcomes', key);
  }

  async record(input: StageOutcome) {
    const outcome = {} as StageOutcome;
    for (const key of ['project','task','execution','skill','stage','revision'] as const) {
      if (typeof input[key] !== 'string' || !/^[a-zA-Z0-9._-]{1,128}$/.test(input[key])) throw new Error('Identificador inválido: ' + key);
      outcome[key] = input[key];
    }
    if (!['completed','failed','interrupted'].includes(input.status)) throw new Error('Estado de execução inválido.');
    outcome.status = input.status;
    for (const key of ['evidence','next'] as const) {
      if (typeof input[key] !== 'string' || !input[key].trim()) throw new Error('Campo obrigatório: ' + key);
      outcome[key] = sanitizeContextText(input[key], 500);
    }
    if (input.technique) {
      if (input.status !== 'completed' || typeof input.technique !== 'string') throw new Error('A técnica exige uma execução validada.');
      outcome.technique = sanitizeContextText(input.technique, 500);
    }
    const dir = this.directory(outcome.project, outcome.skill, outcome.stage);
    await mkdir(dir, {recursive:true, mode:0o700});
    const id = createHash('sha256').update(JSON.stringify([outcome.task,outcome.execution])).digest('hex');
    const file = join(dir,id + '.json');
    const tmp = join(dir,randomUUID() + '.tmp');
    const content = JSON.stringify(outcome);
    await writeFile(tmp,content,{mode:0o600,flag:'wx'});
    try {
      await link(tmp,file);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error;
      if (await readFile(file,'utf8') !== content) throw new Error('Execução já registrada com outro resultado.');
    } finally {
      await unlink(tmp);
    }
    return id;
  }

  async latest(project: string, skill: string, stage: string, task: string) {
    const entries = await this.entries(project,skill,stage);
    return entries.filter(item => item.task === task).at(-1);
  }

  async recall(project: string, skill: string, stage: string, revision: string) {
    const techniques = new Set<string>();
    for (const item of await this.entries(project,skill,stage)) {
      if (item.project === project && item.skill === skill && item.stage === stage && item.revision === revision && item.status === 'completed' && item.technique) {
        techniques.add(sanitizeContextText(item.technique,500));
      }
    }
    return [...techniques].slice(-12);
  }

  private async entries(project: string, skill: string, stage: string): Promise<StageOutcome[]> {
    const dir = this.directory(project,skill,stage);
    let files: string[];
    try { files = await readdir(dir); }
    catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
    const entries = await Promise.all(files.filter(name => name.endsWith('.json')).map(async name => {
      const path = join(dir,name);
      const outcome: StageOutcome = JSON.parse(await readFile(path,'utf8'));
      return {time:(await stat(path)).mtimeMs,name,outcome};
    }));
    return entries.sort((a,b) => a.time - b.time || a.name.localeCompare(b.name)).map(entry => entry.outcome);
  }
}
