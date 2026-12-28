import {createHash} from 'node:crypto';
import type {TodoHost,ToolInfo,ToolOperation} from './todo-bridge.js';
export const TODO_SERVICE_ENDPOINT='https://dashboard.gamberine.com.br/api/maestro/v1';
export const TODO_SERVICE_SECRET='gamb.dashboard.service.v1';
const PREFIX='mcp_gamb_dashboard_';
const OPERATIONS=new Set<ToolOperation>(['list_tasks','list_projects','create_task','update_task']);
const sha=(v:string)=>createHash('sha256').update(v,'utf8').digest('hex');
export const deriveTodoProof=(token:string)=>sha('gamb-maestro-todo:v1|'+token);
export function validServiceCredential(token:string){return /^[A-Za-z0-9_-]{43}$/.test(token);}
/** The only remote destination is the owner's fixed private Site. No redirects,
 * no credentials in webviews/configuration/logs, no other operation or origin. */
export class TodoServiceHost implements TodoHost {
  private catalog:ToolInfo[]=[];
  private requestId=0;
  constructor(private readonly secret:()=>Promise<string|undefined>,private readonly request:typeof fetch=fetch){}
  tools(){return this.catalog;}
  clear(){this.catalog=[];}
  private async rpc(method:'tools/list'|'tools/call',params:object,override?:string){
    const token=override??await this.secret();
    if(!token||!validServiceCredential(token))throw new Error('Configure a credencial privada do Dashboard.');
    const id=++this.requestId;
    try{
      const response=await this.request(TODO_SERVICE_ENDPOINT,{method:'POST',redirect:'error',cache:'no-store',headers:{'Content-Type':'application/json','Accept':'application/json','OAI-Sites-Authorization':'Bearer '+token,'X-Gamb-Maestro-Proof':deriveTodoProof(token)},body:JSON.stringify({jsonrpc:'2.0',id,method,params}),signal:AbortSignal.timeout(15000)});
      if(!response.ok)throw new Error();
      const length=Number(response.headers.get('content-length'));
      if(length>2_000_000||!response.body)throw new Error();
      const reader=response.body.getReader();let n=0,raw='';const dec=new TextDecoder();
      for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>2_000_000){await reader.cancel();throw new Error()}raw+=dec.decode(value,{stream:true});}
      const packet=JSON.parse(raw+dec.decode());
      if(packet?.jsonrpc!=='2.0'||packet.id!==id||!packet.result||packet.error||packet.result.isError===true)throw new Error();
      return packet.result;
    }catch{throw new Error('Acesso privado do Gamb Dashboard não confirmado. Confira a credencial e a conexão.');}
  }
  async prepare(override?:string){
    this.clear();const value=await this.rpc('tools/list',{},override);
    if(!Array.isArray(value.tools)||value.tools.length!==4)throw new Error('Catálogo privado do Dashboard inválido.');
    const seen=new Set<string>();const catalog:ToolInfo[]=[];
    for(const t of value.tools){if(!t||typeof t.name!=='string'||!OPERATIONS.has(t.name as ToolOperation)||seen.has(t.name))throw new Error('Catálogo privado do Dashboard inválido.');seen.add(t.name);catalog.push({name:PREFIX+t.name,inputSchema:t.inputSchema});}
    this.catalog=catalog;
  }
  async invoke(name:string,input:object){
    const op=name.startsWith(PREFIX)?name.slice(PREFIX.length):'';
    if(!OPERATIONS.has(op as ToolOperation)||!this.catalog.some(t=>t.name===name))throw new Error('Operação não autorizada.');
    const value=await this.rpc('tools/call',{name:op,arguments:input});
    return [{value:JSON.stringify(value)}];
  }
}
