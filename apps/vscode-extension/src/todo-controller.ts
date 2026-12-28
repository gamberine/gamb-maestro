import * as vscode from 'vscode';
import {randomUUID} from 'node:crypto';
import {TodoBridge, TODO_DASHBOARD, type TodoTask, type TodoProject} from './todo-bridge.js';
import {TodoServiceHost, TODO_SERVICE_SECRET, validServiceCredential} from './todo-service.js';

/** Either editor-authorized MCP or owner-authorized private Sites service. */
export class TodoController {
  private nativeBridge=new TodoBridge({
    tools:()=>vscode.lm.tools,
    invoke:async(name,input)=>{
      const response=await vscode.lm.invokeTool(name,{input,toolInvocationToken:undefined});
      return response.content;
    }
  });
  private readonly service:TodoServiceHost;
  private readonly serviceBridge:TodoBridge;
  private bridge:TodoBridge=this.nativeBridge;
  constructor(private readonly secrets:vscode.SecretStorage){this.service=new TodoServiceHost(async()=>secrets.get(TODO_SERVICE_SECRET));this.serviceBridge=new TodoBridge(this.service);}
  async configureService():Promise<boolean>{
    const token=await vscode.window.showInputBox({title:'Credencial privada do Gamb Dashboard',password:true,ignoreFocusOut:true,prompt:'A credencial fica somente no cofre deste perfil do VS Code.',validateInput:v=>validServiceCredential(v.trim())?undefined:'Credencial inválida.'});
    if(!token)return false;
    await this.service.prepare(token.trim());
    if(this.serviceBridge.groups().length!==1){this.service.clear();throw new Error('Catálogo privado inválido.');}
    await this.secrets.store(TODO_SERVICE_SECRET,token.trim());return true;
  }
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
    if(!['todo-open','todo-connect','todo-disconnect','todo-forget','todo-refresh','todo-create','todo-update'].includes(action))return false;
    if(action==='todo-open'){void vscode.env.openExternal(vscode.Uri.parse(TODO_DASHBOARD));return true;}
    if(this.busy)return true;
    const epoch=this.epoch;
    this.busy=true;this.push(webview,'');
    let message='';
    try{
      if(action==='todo-connect'){
        const stored=await this.secrets.get(TODO_SERVICE_SECRET);
        const native=this.nativeBridge.groups();
        if(stored){this.bridge=this.serviceBridge;await this.service.prepare();}
        else if(native.length===1){
          const choice=await vscode.window.showInformationMessage('Conectar ao Gamb Dashboard?',{modal:true,detail:'Confirme o MCP '+native[0]!.prefix+' autorizado para '+TODO_DASHBOARD+'.'},'Conectar','Usar credencial privada');
          if(choice==='Usar credencial privada'){if(!await this.configureService())return true;this.bridge=this.serviceBridge;}
          else if(choice==='Conectar'){this.bridge=this.nativeBridge;}
          else return true;
        }else{if(!await this.configureService())return true;this.bridge=this.serviceBridge;}
        if(epoch!==this.epoch)return true;
        const candidates=this.bridge.groups();
        if(candidates.length!==1)throw new Error('Conector do Gamb Dashboard indisponível ou ambíguo.');
        this.bridge.select(candidates[0]!.prefix);
        try{await this.refresh(epoch);this.connected=true;message='Lista compartilhada atualizada.';}catch(error){this.bridge.disconnect();this.connected=false;this.tasks=[];this.projects=[];throw error;}
      }else if(action==='todo-forget'){
        const choice=await vscode.window.showWarningMessage('Remover a credencial privada deste perfil?',{modal:true},'Remover');
        if(choice!=='Remover')return true;
        await this.secrets.delete(TODO_SERVICE_SECRET);this.nativeBridge.disconnect();this.serviceBridge.disconnect();this.service.clear();this.connected=false;this.tasks=[];this.projects=[];this.pendingCreateRef=undefined;this.pendingCreateSignature=undefined;message='Credencial removida deste perfil.';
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
  disconnect(){this.epoch++;this.nativeBridge.disconnect();this.serviceBridge.disconnect();this.service.clear();this.connected=false;this.tasks=[];this.projects=[];this.pendingCreateRef=undefined;this.pendingCreateSignature=undefined;}
}
