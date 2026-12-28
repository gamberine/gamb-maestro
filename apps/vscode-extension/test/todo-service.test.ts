import {describe,it,expect,vi} from 'vitest';
import {TodoServiceHost,deriveTodoProof,TODO_SERVICE_ENDPOINT} from '../src/todo-service.js';
import {TodoBridge} from '../src/todo-bridge.js';
const token='a'.repeat(43);
const schema=(keys:string[])=>({type:'object',properties:Object.fromEntries(keys.map(k=>[k,{}]))});
const fields=['title','project','priority','status','pending','due','detail'];
const tools=[{name:'list_tasks',inputSchema:schema(['include_done'])},{name:'list_projects',inputSchema:schema([])},{name:'create_task',inputSchema:schema([...fields,'source_ref'])},{name:'update_task',inputSchema:schema(['id','rev',...fields])}];
const response=(id:number,result:object)=>new Response(JSON.stringify({jsonrpc:'2.0',id,result}),{headers:{'content-type':'application/json'}});
describe('private Sites service',()=>{
 it('uses fixed HTTPS origin and no redirects, then validates complete catalog and result',async()=>{
  const request=vi.fn(async(url:unknown,options:RequestInit)=>{expect(url).toBe(TODO_SERVICE_ENDPOINT);expect(options.redirect).toBe('error');expect((options.headers as Record<string,string>)['OAI-Sites-Authorization']).toBe('Bearer '+token);expect((options.headers as Record<string,string>)['X-Gamb-Maestro-Proof']).toBe(deriveTodoProof(token));const p=JSON.parse(String(options.body));return p.method==='tools/list'?response(p.id,{tools}):response(p.id,{content:[{type:'text',text:'{"tasks":[]}'}]});});
  const host=new TodoServiceHost(async()=>token,request as unknown as typeof fetch);await host.prepare();const bridge=new TodoBridge(host);expect(bridge.groups()).toHaveLength(1);bridge.select('mcp_gamb_dashboard_');expect(await bridge.list(true)).toEqual([]);await expect(host.invoke('mcp_gamb_dashboard_list_notes',{})).rejects.toThrow(/não autorizada/);expect(request).toHaveBeenCalledTimes(2);
 });
 it('fails closed on missing credential or rejected response without exposing it',async()=>{const request=vi.fn(async()=>new Response(token,{status:401}));const host=new TodoServiceHost(async()=>undefined,request as unknown as typeof fetch);await expect(host.prepare()).rejects.toThrow(/credencial/);expect(request).not.toHaveBeenCalled();await expect(host.prepare(token)).rejects.toThrow(/não confirmado/);expect(host.tools()).toEqual([]);});
 it('rejects a forged or extra catalog and mismatched response identifier',async()=>{const request=vi.fn(async()=>response(1,{tools:[...tools,{name:'list_notes'}]}));const host=new TodoServiceHost(async()=>token,request as unknown as typeof fetch);await expect(host.prepare()).rejects.toThrow(/inválido/);expect(host.tools()).toEqual([]);await expect(host.prepare()).rejects.toThrow(/não confirmado/);});
});
