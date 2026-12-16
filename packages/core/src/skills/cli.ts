import {readFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {projectDomain,pinDomain} from './project-domain.js';
import {parseArgs} from 'node:util';
import {activate,cachedPack,createPilot,readSkill,route,type Catalog} from './portable.js';
import {StageJournal,type StageOutcome} from './learning.js';
import {FileContextStateStore} from '../context/context-state-store.js';
import {buildContextEnvelope} from '../context/context-envelope.js';

const help = `route "objetivo" | read SKILL [ETAPA] [--caps text,quarto] [--project ID --task ID]
activate DOMÍNIO [PACOTE.json] [--project ID] [--adopt] | rollback DOMÍNIO --project ID | pilot DOMÍNIO DESTINO
record RESULTADO.json
Campos do resultado: project, task, execution, skill, stage, revision, status
(completed, interrupted, failed), evidence, next e technique opcional após validação.
Use IDs estáveis. A revisão é fornecida pelo comando read. Registre somente
evidência resumida. --state DIRETÓRIO aponta para o estado compartilhado do projeto.`;

async function main() {
  const {positionals:[command,name,arg], values} = parseArgs({allowPositionals:true,options:{
    adopt:{type:'boolean'}, caps:{type:'string',default:'text'}, project:{type:'string'}, task:{type:'string'},
    state:{type:'string',default:join(homedir(),'.gamb-maestro')}
  }});
  if (!command || command === 'help') return help;
  const master = dirname(fileURLToPath(import.meta.url));
  const catalog: Catalog = JSON.parse(await readFile(join(master,'catalog.json'),'utf8'));
  const state = resolve(values.state!);
  const cache = join(state,'domains');
  const journal = new StageJournal(state);
  if (!name) throw new Error(help);
  if (command === 'route') return route(catalog,name);
  if (command === 'record') {
    const outcome: StageOutcome = JSON.parse(await readFile(name,'utf8'));
    const skill = catalog.skills.find(entry => entry.name === outcome.skill);
    const original = catalog.domains.find(entry => entry.master === outcome.skill);
    const domain = original && await projectDomain(state,outcome.project,original);
    const revision = outcome.stage === 'master' ? skill?.version : domain?.stages.includes(outcome.stage) ? domain.sha256 : undefined;
    if (!revision || outcome.revision !== revision) throw new Error('Etapa ou revisão divergente do catálogo instalado.');
    return journal.record(outcome);
  }
  if (command === 'read') {
    const selected = catalog.domains.find(entry => entry.master === name);
    if (arg && values.project && selected) catalog.domains = [await projectDomain(state,values.project,selected)];
    const envelope = await readSkill(dirname(master),catalog,name,arg,values.caps!.split(','),cache);
    if (!values.project) return envelope;
    const techniques = await journal.recall(values.project,name,envelope.stage,envelope.revision);
    const store = new FileContextStateStore(state);
    const capsule = values.task && await store.latestCapsule(values.task);
    let context;
    if (capsule && capsule.projectId === values.project) {
      const errors = await Promise.all(capsule.errorKnowledgeRefs.map(ref => store.getError(ref)));
      context = buildContextEnvelope({capsule,executionId:values.task!,currentStep:envelope.stage,expectedOutput:envelope.output,
        errorKnowledge:errors.filter(e => e !== null).filter(e => e.projectId === values.project)});
    }
    const checkpoint = values.task ? await journal.latest(values.project,name,envelope.stage,values.task) : undefined;
    return {...envelope,techniques,context,checkpoint};
  }
  const domain = catalog.domains.find(entry => entry.id === name);
  if (!domain) throw new Error('Domínio desconhecido.');
  if (command === 'rollback' && values.project) return pinDomain(state,values.project,domain,'rollback');
  const selected = values.project && !values.adopt ? await projectDomain(state,values.project,domain) : domain;
  if (command === 'activate') {
    const file = await activate(cache,selected,async () => {
    if (arg) return readFile(arg);
    const url = 'https://github.com/gamberine/gamb-maestro/releases/download/v' + catalog.version + '/' + selected.artifact;
    const result = await fetch(url,{signal:AbortSignal.timeout(30_000)});
    if (!result.ok) throw new Error('Pacote indisponível: HTTP ' + result.status + '. Use um pacote local desta revisão.');
    return Buffer.from(await result.arrayBuffer());
    });
    if (values.project) await pinDomain(state,values.project,domain,values.adopt ? 'adopt' : 'activate');
    return file;
  }
  if (command === 'pilot' && arg) {
    await createPilot(await cachedPack(cache,selected),resolve(arg));
    return resolve(arg);
  }
  throw new Error(help);
}
main().then(result => console.log(typeof result === 'string' ? result : JSON.stringify(result,null,2)))
  .catch(error => {console.error(error.message); process.exitCode = 1;});
