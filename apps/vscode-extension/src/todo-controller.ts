import * as vscode from 'vscode';
import {randomUUID} from 'node:crypto';
import {TodoBridge, TODO_DASHBOARD, type TodoTask, type TodoProject} from './todo-bridge.js';

/** No local auth workaround: editor must expose the native owner-authorized MCP. */
export class TodoController {
  private bridge=new TodoBridge({
    tools:()=>vscode.lm.tools,
    invoke:async(name,input)=>{
      const response=await vscode.lm.invokeTool(name,{input,toolInvocationToken:undefined});
      return response.content;
    }
  });
  private readonly views=new Set<vscode.Webview>();
  private readonly timer=setInterval(()=>{const view=this.views.values().next().value;if(view&&this.connected&&!this.busy)void this.handle('todo-refresh',{includeDone:this.includeDone},view);},3600000);
  private busy=false;
  private connected=false;
  private tasks:TodoTask[]=[];
  private projects:TodoProject[]=[];
  private includeDone=false;
  private revision=0;
  private epoch=0;
  private pendingCreateRef?:string;
  private pendingCreateSignature?:string;
  private push(webview:vscode.Webview,message:string){
    this.views.add(webview);
    const snapshot={type:'todo-state',connected:this.connected,busy:this.busy,tasks:this.tasks,projects:this.projects,includeDone:this.includeDone,message,revision:++this.revision};
    for(const view of this.views){try{void Promise.resolve(view.postMessage(snapshot)).catch(()=>{});}catch{this.views.delete(view);}}
  }
  private async refresh(epoch:number){
    const [tasks,projects]=await Promise.all([this.bridge.list(this.includeDone),this.bridge.projects()]);
    if(epoch!==this.epoch)throw new Error('Painel desconectado.');
    this.tasks=tasks;this.projects=projects;
  }
  async handle(action:string,payload:Record<string,unknown>,webview:vscode.Webview):Promise<boolean>{
    if(!['todo-open','todo-connect','todo-disconnect','todo-refresh','todo-create','todo-update'].includes(action))return false;
    if(action==='todo-open'){void vscode.env.openExternal(vscode.Uri.parse(TODO_DASHBOARD));return true;}
    if(this.busy)return true;
    const epoch=this.epoch;
    this.busy=true;this.push(webview,'');
    let message='';
    try{
      if(action==='todo-connect'){
        const candidates=this.bridge.groups();
        if(!candidates.length){this.connected=false;this.tasks=[];this.projects=[];throw new Error('MCP do Gamb Dashboard não está disponível neste editor. Abra o Dashboard no navegador ou conecte e autorize o plugin pelo cliente compatível.');}
        if(candidates.length!==1)throw new Error('Há mais de um grupo MCP compatível. Revise os servidores no editor antes de conectar.');
        const group=candidates[0]!;
        const choice=await vscode.window.showInformationMessage('Conectar ao Gamb Dashboard?',{modal:true,detail:'Confirme que o servidor '+group.prefix+' foi configurado e autorizado por você para o Dashboard privado '+TODO_DASHBOARD+'. O Maestro não lê credenciais.'},'Conectar');
        if(choice!=='Conectar'||epoch!==this.epoch)return true;
        this.bridge.select(group.prefix);
        try{await this.refresh(epoch);this.connected=true;message='Lista compartilhada atualizada.';}catch(error){this.bridge.disconnect();this.connected=false;this.tasks=[];this.projects=[];throw error;}
      }else if(action==='todo-disconnect'){
        this.bridge.disconnect();this.connected=false;this.tasks=[];this.projects=[];this.pendingCreateRef=undefined;this.pendingCreateSignature=undefined;message='Desconectado deste painel. A autorização do servidor continua gerida pelo editor.';
      }else{
        if(!this.connected)throw new Error('Conecte ao Gamb Dashboard primeiro.');
        if(action==='todo-refresh'){
          this.includeDone=payload.includeDone===true;await this.refresh(epoch);message='Atualizado.';
        } else{
          const fields=payload.fields;
          const task=action==='todo-update'?this.tasks.find(t=>t.id===payload.id&&t.rev===payload.rev):undefined;
          if(action==='todo-update'&&!task)throw new Error('A tarefa mudou. Atualize antes de editar.');
          if(action==='todo-create'){
            // Keep a create idempotency reference in memory across ambiguous outcomes.
            const signature=JSON.stringify(fields);
            if(signature!==this.pendingCreateSignature||!this.pendingCreateRef){this.pendingCreateRef='maestro:'+randomUUID();this.pendingCreateSignature=signature;}
            await this.bridge.create(fields,this.pendingCreateRef);
            this.pendingCreateRef=undefined;this.pendingCreateSignature=undefined;
          }else{await this.bridge.update(task!.id,task!.rev,fields);}
          if(epoch!==this.epoch)return true;
          message='Alteração confirmada no Dashboard.';
          try{await this.refresh(epoch);}catch{message+=' Não foi possível recarregar a lista; atualize.';}
        }
      }
    }catch(error){message=error instanceof Error?error.message:'Não foi possível confirmar a operação no Dashboard.';}
    finally{this.busy=false;if(epoch===this.epoch)this.push(webview,message);}
    return true;
  }
  taskForCopy(id:unknown,rev:unknown):TodoTask|undefined {return this.connected&&!this.busy?this.tasks.find(t=>t.id===id&&t.rev===rev):undefined;}
  snapshot(webview:vscode.Webview){this.push(webview,'');if(this.connected&&!this.busy)void this.handle('todo-refresh',{includeDone:this.includeDone},webview);}
  suspend(webview:vscode.Webview){this.views.delete(webview);}
  detach(webview:vscode.Webview){this.views.delete(webview);if(!this.views.size)this.disconnect();}
  dispose(){clearInterval(this.timer);this.disconnect();this.views.clear();}
  disconnect(){this.epoch++;this.bridge.disconnect();this.connected=false;this.tasks=[];this.projects=[];this.pendingCreateRef=undefined;this.pendingCreateSignature=undefined;}
}
