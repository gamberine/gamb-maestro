import {expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp,readFile,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {activate,readSkill,route,type Catalog} from '../src/skills/portable.js';
import {StageJournal,type StageOutcome} from '../src/skills/learning.js';
import {pinDomain,projectDomain} from '../src/skills/project-domain.js';

it('routes by domain without fetching a pack, checks tools and rolls back a project pin',async () => {
  const root = await mkdtemp(join(tmpdir(),'gamb-portable-'));
  const cache = join(root,'domains');
  const bytes = Buffer.from(JSON.stringify({id:'editorial',version:'1',stages:{build:{files:['build.md'],requires:['quarto'],output:'EPUB'}},files:{'build.md':Buffer.from('compile').toString('base64')}}));
  const domain = {id:'editorial',agent:'gamb-agent-editorial',master:'gamb-editorial',terms:['e-book','material didático'],stages:['build'],artifact:'pack',sha256:createHash('sha256').update(bytes).digest('hex')};
  const catalog: Catalog = {version:'1',contractVersion:1,contractDefaults:{requires:['text'],permissions:[],dependencies:[],input:'objetivo',output:'resultado'},domains:[domain],skills:[{name:domain.master,capabilities:[],version:'1'}]};
  expect(route(catalog,'Preparar material didatico')).toBe(domain.master);
  expect(route(catalog,'corrigir o CSS')).toBe('gamb-maestro');
  await mkdir(join(root,domain.master));
  await writeFile(join(root,domain.master,'SKILL.md'),'master');
  await expect(readSkill(root,catalog,domain.master,'build',[],cache)).rejects.toThrow(/Ative/);
  await expect(activate(cache,domain,async () => Buffer.from('bad'))).rejects.toThrow(/Hash/);
  await activate(cache,domain,async () => bytes);
  await activate(cache,domain,async () => {throw new Error('unexpected fetch');});
  const result = await readSkill(root,catalog,domain.master,'build',['text'],cache);
  expect(result.missing).toEqual(['quarto']);
  expect(result.instruction).toBe('master\ncompile');
  expect((await readSkill(root,catalog,domain.master,'build',['quarto'],cache)).status).toBe('ready');
  await pinDomain(root,'course',domain,'activate');
  const updated = Buffer.concat([bytes,Buffer.from('\n')]);
  const next = {...domain,sha256:createHash('sha256').update(updated).digest('hex')};
  await activate(cache,next,async () => updated);
  expect((await projectDomain(root,'course',next)).sha256).toBe(domain.sha256);
  await pinDomain(root,'course',next,'adopt');
  expect(await pinDomain(root,'course',next,'rollback')).toBe(domain.sha256);
  expect(await readFile(join(cache,next.sha256+'.json'))).toEqual(updated);
});

it('keeps one project outcome per retry and shares verified lessons only within the revision',async () => {
  const journal = new StageJournal(await mkdtemp(join(tmpdir(),'gamb-lesson-')));
  const event:StageOutcome = {project:'a',task:'book',execution:'1',skill:'gamb-editorial',stage:'autoria',revision:'1',status:'completed',evidence:'token=redact-me',next:'revisar',technique:'Explicar o cálculo'};
  const ids = await Promise.all([journal.record(event),journal.record(event)]);
  expect(ids[0]).toBe(ids[1]);
  expect((await journal.latest('a',event.skill,event.stage,event.task))?.evidence).not.toContain('redact-me');
  expect(await journal.recall('a',event.skill,event.stage,'1')).toEqual([event.technique]);
  expect(await journal.recall('b',event.skill,event.stage,'1')).toEqual([]);
  expect(await journal.recall('a',event.skill,event.stage,'2')).toEqual([]);
  await expect(journal.record({...event,next:'outro'})).rejects.toThrow(/outro resultado/);
  await expect(journal.record({...event,status:'failed'})).rejects.toThrow(/validada/);
});
