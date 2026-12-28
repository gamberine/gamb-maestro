import {describe,expect,it,vi} from 'vitest';
import {TodoBridge,discoverTodoGroups,validateTodoFields,decodeTodoResult,TODO_DASHBOARD,type ToolInfo} from '../src/todo-bridge.js';
import {todoHtml,todoScript,todoStyles,renderTodoWindowHtml} from '../src/webview/todo.js';
const ops={list_tasks:['include_done'],list_projects:[],create_task:['title','project','priority','status','pending','due','detail','source_ref'],update_task:['id','rev','title','project','priority','status','pending','due','detail']};
const catalog=(prefix='mcp_gamb_dashboard_'):ToolInfo[]=>Object.entries(ops).map(([op,fields])=>({name:prefix+op,inputSchema:{type:'object',properties:Object.fromEntries(fields.map(f=>[f,{}]))}}));
const fields={title:'Task',project:'Project',priority:'primary',status:'scheduled',pending:'user',due:'2026-12-28',detail:'example'};
const task={...fields,id:'abc',rev:1,source:'maestro',source_ref:null,created_at:'2026-12-27T00:00:00Z',updated_at:'2026-12-27T00:00:00Z'};
const json=(value:unknown)=>[{value:JSON.stringify(value)}];
describe('Gamb To-Do MCP group',()=>{
 it('accepts only a complete recognised namespaced group',()=>{
   expect(discoverTodoGroups(catalog())).toHaveLength(1);
   expect(discoverTodoGroups(catalog('mcp__gamb_dashboard__'))).toHaveLength(1);
   expect(discoverTodoGroups(catalog(''))).toHaveLength(0);
   expect(discoverTodoGroups(catalog('mcp_spoof_gamb_dashboard_'))).toHaveLength(0);
   expect(discoverTodoGroups(catalog().slice(0,3))).toHaveLength(0);
   expect(discoverTodoGroups([...catalog(),catalog()[0]!])).toHaveLength(0);
   const broken=catalog();broken[2]!.inputSchema={type:'object',properties:{title:{}}};
   expect(discoverTodoGroups(broken)).toHaveLength(0);
 });
 it('never invokes unselected or unavailable tools',async()=>{
   let tools=catalog();const invoke=vi.fn(async()=>json({tasks:[]}));
   const api=new TodoBridge({tools:()=>tools,invoke});
   await expect(api.list()).rejects.toThrow(/Conecte/);expect(invoke).not.toHaveBeenCalled();
   api.select('mcp_gamb_dashboard_');tools=catalog('mcp_gamb_todo_');
   await expect(api.list()).rejects.toThrow(/Conector mudou/);expect(invoke).not.toHaveBeenCalled();
 });
 it('lists tasks and projects from one authenticated host',async()=>{
   const invoke=vi.fn(async(name:string)=>name.endsWith('list_tasks')?json({tasks:[task]}):json({projects:[{project:'Project',total:1,active:1}]}));
   const api=new TodoBridge({tools:()=>catalog(),invoke});api.select('mcp_gamb_dashboard_');
   expect(await api.list(true)).toEqual([task]);expect(await api.projects()).toEqual([{project:'Project',total:1,active:1}]);
   expect(invoke).toHaveBeenCalledWith('mcp_gamb_dashboard_list_tasks',{include_done:true});
   expect(invoke).toHaveBeenCalledWith('mcp_gamb_dashboard_list_projects',{});
 });
 it('creates with idempotency reference and updates by exact revision',async()=>{
   const invoke=vi.fn(async(name:string,input:object)=>json(name.endsWith('create_task')?task:{...task,...input,rev:2}));
   const api=new TodoBridge({tools:()=>catalog(),invoke});api.select('mcp_gamb_dashboard_');
   await api.create(fields,'maestro:random');
   const updated=await api.update(task.id,1,{...fields,priority:'secondary'});
   expect(updated.priority).toBe('secondary');expect(updated.rev).toBe(2);
   expect(invoke).toHaveBeenNthCalledWith(1,'mcp_gamb_dashboard_create_task',{...fields,source_ref:'maestro:random'});
   expect(invoke).toHaveBeenNthCalledWith(2,'mcp_gamb_dashboard_update_task',{...fields,priority:'secondary',id:'abc',rev:1});
 });
 it('fails closed on same revision, conflict, and malformed result',async()=>{
   const api=new TodoBridge({tools:()=>catalog(),invoke:async()=>json(task)});
   api.select('mcp_gamb_dashboard_');await expect(api.update('abc',1,fields)).rejects.toThrow(/não confirmada/);
   const denied=new TodoBridge({tools:()=>catalog(),invoke:async()=>json({isError:true,content:[{type:'text',text:'SECRET'}]})});
   denied.select('mcp_gamb_dashboard_');await expect(denied.update('abc',1,fields)).rejects.toThrow(/Atualize/);
   expect(()=>decodeTodoResult([{value:'not-json'}])).toThrow(/JSON/);
   expect(()=>decodeTodoResult(json({error:'private detail'}))).toThrow(/recusada/);
   expect(decodeTodoResult(json({content:[{type:'text',text:JSON.stringify({tasks:[]})}]}))).toEqual({tasks:[]});
 });
 it('rejects invalid due dates, statuses and pending owner',()=>{
   expect(()=>validateTodoFields({...fields,due:'2026-02-30'})).toThrow(/Data/);
   expect(()=>validateTodoFields({...fields,pending:'someone'})).toThrow(/Classificação/);
   expect(()=>validateTodoFields({...fields,status:'anything'})).toThrow(/Classificação/);
 });
 it('renders a separate editor panel using textContent, with no direct network or credentials',()=>{
   expect(todoHtml).toContain('Minhas tarefas (Dashboard)');expect(todoHtml).toContain('Checkpoints de execução');
   expect(todoHtml).toContain('Continuidade');expect(todoStyles).toContain('grid-template-columns');expect(todoHtml).toContain('todo-primary-count');expect(todoHtml).toContain('todo-secondary-count');expect(todoScript).toContain('selected.length');expect(todoHtml).toContain('todo-pending-filter');expect(todoHtml).toContain('todo-search');
   expect(todoScript).toContain('Copiar para projeto');expect(todoScript).toContain('copy-to-project');expect(todoScript).toContain('textContent');expect(todoScript).not.toContain('innerHTML');expect(todoScript).not.toContain('fetch(');
   expect(todoScript).not.toContain('setInterval');expect(todoScript).toContain("el('form').hidden");expect(todoScript).toContain('ondrop');expect(todoScript).toContain('moveTask(t,kind)');expect(()=>new Function(todoScript)).not.toThrow();
   expect(TODO_DASHBOARD).toBe('https://dashboard.gamberine.com.br');
 });
});

it('opens a standalone task-only view with strict CSP and the same shared script',()=>{const html=renderTodoWindowHtml('test');expect(html).toContain('id="shared-todo" open');expect(html).not.toContain('id="providers"');expect(html).not.toContain('id="todo-popout"');expect(html).toContain('script-src \'nonce-test\'');expect(html).toContain('todo-state');});
