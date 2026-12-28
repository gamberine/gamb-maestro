/** Gamb To-Do lives in the private Dashboard. This client never holds OAuth
 * credentials, bypass tokens, or a second task store. The editor owns MCP auth. */
export const TODO_DASHBOARD = 'https://dashboard.gamberine.com.br';
export const PRIORITIES = ['primary', 'secondary'] as const;
export const STATUSES = ['open', 'scheduled', 'doing', 'waiting', 'done', 'archived'] as const;
export const PENDING = ['none', 'user', 'gepeto', 'continuity', 'external'] as const;
type Priority = typeof PRIORITIES[number];
type Status = typeof STATUSES[number];
type Pending = typeof PENDING[number];
export type TodoFields = {title: string; project: string; priority: Priority; status: Status; pending: Pending; due: string|null; detail: string};
export type TodoTask = TodoFields & {id: string; rev: number; source: string; source_ref: string|null; created_at: string; updated_at: string};
export type TodoProject = {project: string; total: number; active: number};
export interface ToolInfo {name: string; inputSchema?: object}
export type ToolOperation = 'list_tasks'|'list_projects'|'create_task'|'update_task';
export interface ToolGroup {prefix:string; names: Record<ToolOperation,string>}
const REQUIRED: Record<ToolOperation,readonly string[]> = {
  list_tasks:['include_done'], list_projects:[], create_task:['title','project','priority','status','pending','due','detail','source_ref'],
  update_task:['id','rev','title','project','priority','status','pending','due','detail']
};
const OPS = Object.keys(REQUIRED) as ToolOperation[];
const groupKey = (prefix:string) => prefix.toLowerCase().replace(/[^a-z0-9]/g,'');
const ALLOWED_PREFIXES = new Set(['mcpgambdashboard','mcpgambdashboardtodo','mcpgambtodo']);
function isRecord(v:unknown):v is Record<string,unknown> { return typeof v==='object' && v!==null && !Array.isArray(v); }
function validSchema(tool:ToolInfo, op:ToolOperation):boolean {
  const schema = tool.inputSchema;
  if (!isRecord(schema) || schema.type !== 'object') return false;
  const props= schema.properties ?? {};
  return isRecord(props) && REQUIRED[op].every(p=>Object.hasOwn(props,p));
}
/** Require exact namespaced group, all 4 tools and their schemas. No independent
 * suffix matching, global unqualified tool, partial group or ambiguous group. */
export function discoverTodoGroups(tools:readonly ToolInfo[]):ToolGroup[] {
  const groups=new Map<string,Partial<Record<ToolOperation,string>>>();
  const invalid=new Set<string>();
  for(const tool of tools) {
    for(const op of OPS) {
      if(!tool.name.endsWith(op))continue;
      const prefix=tool.name.slice(0,-op.length);
      if(!/[_:./-]$/.test(prefix) || !ALLOWED_PREFIXES.has(groupKey(prefix)))continue;
      const current=groups.get(prefix)??{};
      if(current[op] || !validSchema(tool,op)){invalid.add(prefix);continue;}
      current[op]=tool.name;groups.set(prefix,current);
    }
  }
  return [...groups].filter(([key,group])=>!invalid.has(key)&&OPS.every(op=>group[op])).map(([prefix,names])=>({prefix,names:names as ToolGroup['names']}));
}
const text=(v:unknown,max:number,empty=false):string=>{
  if(typeof v!=='string'||v.length>max||(!empty&&!v.trim()))throw new Error('Dados de tarefa inválidos.');
  return v.trim();
};
function one<T extends string>(v:unknown,allowed:readonly T[]):T {
  if(!allowed.includes(v as T))throw new Error('Classificação inválida.');
  return v as T;
}
function date(v:unknown):string|null {
  if(v===null||v==='')return null;
  if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v+'T00:00:00Z'))||new Date(v+'T00:00:00Z').toISOString().slice(0,10)!==v)throw new Error('Data inválida.');
  return v;
}
export function validateTodoFields(v:unknown):TodoFields {
  if(!isRecord(v))throw new Error('Dados de tarefa inválidos.');
  return {title:text(v.title,240),project:text(v.project,120),priority:one(v.priority,PRIORITIES),status:one(v.status,STATUSES),pending:one(v.pending,PENDING),due:date(v.due),detail:text(v.detail??'',8000,true)};
}
export function validateTodoTask(v:unknown):TodoTask {
  if(!isRecord(v)||!Number.isSafeInteger(v.rev)||Number(v.rev)<1)throw new Error('Revisão de tarefa inválida.');
  return {...validateTodoFields(v),id:text(v.id,160),rev:Number(v.rev),source:text(v.source??'',120,true),source_ref:v.source_ref==null?null:text(v.source_ref,300,true),created_at:text(v.created_at,60),updated_at:text(v.updated_at,60)};
}
function count(v:unknown):number { if(!Number.isSafeInteger(v)||Number(v)<0)throw new Error('Contagem inválida.'); return Number(v); }
/** Accept only serialised JSON from the trusted configured tool. Do not interpret
 * instructions or logs, never surface raw MCP error/credential content. */
export function decodeTodoResult(parts:readonly unknown[]):unknown {
  if(parts.length!==1||!isRecord(parts[0])||typeof parts[0].value!=='string'||parts[0].value.length>2_000_000)throw new Error('Formato inesperado da resposta do Gamb To-Do.');
  let v:unknown;
  try{v=JSON.parse(parts[0].value);}catch{throw new Error('Gamb To-Do não retornou JSON válido.');}
  if(isRecord(v)&&v.isError===true)throw new Error('Operação recusada no Dashboard. Atualize antes de tentar de novo.');
  if(isRecord(v)&&Array.isArray(v.content)){
    if(v.content.length!==1||!isRecord(v.content[0])||v.content[0].type!=='text'||typeof v.content[0].text!=='string')throw new Error('Formato inesperado do Gamb To-Do.');
    try{v=JSON.parse(v.content[0].text);}catch{throw new Error('Gamb To-Do não retornou JSON válido.');}
  }
  if(isRecord(v)&&(Object.hasOwn(v,'error')||v.isError===true))throw new Error('Operação recusada no Dashboard. Atualize antes de tentar de novo.');
  return v;
}
export interface TodoHost {tools():readonly ToolInfo[]; invoke(name:string,input:object):Promise<readonly unknown[]>}
export class TodoBridge {
  private selected?:ToolGroup;
  constructor(private readonly host:TodoHost){}
  groups(){return discoverTodoGroups(this.host.tools());}
  select(prefix:string) {const group=this.groups().find(g=>g.prefix===prefix);if(!group)throw new Error('Grupo autorizado do Gamb Dashboard indisponível.');this.selected=group;}
  disconnect(){this.selected=undefined;}
  private async call(op:ToolOperation,input:object){
    if(!this.selected)throw new Error('Conecte o MCP do Dashboard no editor primeiro.');
    const allowed=this.groups().find(g=>g.prefix===this.selected?.prefix);
    if(!allowed||OPS.some(k=>allowed.names[k]!==this.selected?.names[k])){this.disconnect();throw new Error('Conector mudou ou ficou indisponível. Revise a conexão.');}
    try{return decodeTodoResult(await this.host.invoke(allowed.names[op],input));}
    catch{throw new Error('Não foi possível confirmar a operação no Dashboard. Atualize a lista antes de repetir.');}
  }
  async list(include_done=false):Promise<TodoTask[]> {
    const v=await this.call('list_tasks',{include_done});
    if(!isRecord(v)||!Array.isArray(v.tasks)||v.tasks.length>1000)throw new Error('Lista de tarefas inválida.');
    const tasks=v.tasks.map(validateTodoTask);
    if(new Set(tasks.map(t=>t.id)).size!==tasks.length)throw new Error('Lista contém identificador duplicado.');
    return tasks;
  }
  async projects():Promise<TodoProject[]> {
    const v=await this.call('list_projects',{});
    if(!isRecord(v)||!Array.isArray(v.projects)||v.projects.length>1000)throw new Error('Lista de projetos inválida.');
    return v.projects.map(p=>{if(!isRecord(p))throw new Error('Projeto inválido.');return {project:text(p.project,120),total:count(p.total),active:count(p.active)};});
  }
  async create(input:unknown,source_ref:string):Promise<TodoTask> {
    return validateTodoTask(await this.call('create_task',{...validateTodoFields(input),source_ref:text(source_ref,300)}));
  }
  async update(id:string,rev:number,input:unknown):Promise<TodoTask> {
    if(!Number.isSafeInteger(rev)||rev<1)throw new Error('Revisão inválida.');
    const result=validateTodoTask(await this.call('update_task',{...validateTodoFields(input),id:text(id,160),rev}));
    if(result.id!==id||result.rev<=rev)throw new Error('Alteração não confirmada; atualize a lista.');
    return result;
  }
}
