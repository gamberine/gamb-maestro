import * as vscode from 'vscode';
import {discoverStitchTools, parseStitchArgs, runStitchTool, toolIsReadOnly, type StitchTool} from './stitch-client.js';
import type {CapabilityManifest} from '@gamb-maestro/core';

const KEY='gambMaestro.connector.stitch.apiKey';
const VALIDATED='gambMaestro.connector.stitch.lastVerified';
const COUNT='gambMaestro.connector.stitch.toolCount';
export class StitchController {
  constructor(private readonly context:vscode.ExtensionContext) {}
  async state(): Promise<{configured:boolean; verified:boolean; count:number}> {
    const configured=Boolean(await this.context.secrets.get(KEY));
    const verified=configured && Boolean(this.context.globalState.get<string>(VALIDATED));
    return {configured,verified,count:verified ? this.context.globalState.get<number>(COUNT,0) : 0};
  }
  async manifests(registry:readonly CapabilityManifest[]):Promise<CapabilityManifest[]> {
    const {verified}=await this.state();
    return registry.map(item => item.id==='stitch' ? {...item,status:verified?'active':'disabled'} : item);
  }
  private async validate(key:string):Promise<StitchTool[]> {
    const tools=await vscode.window.withProgress({location:vscode.ProgressLocation.Notification,title:'Google Stitch: consultando ferramentas MCP'},()=>discoverStitchTools(key));
    if (!tools.length) throw new Error('Nenhuma ferramenta Stitch reconhecida.');
    return tools;
  }
  async configure():Promise<void> {
    const value=await vscode.window.showInputBox({title:'Conectar Google Stitch',prompt:'Cole a chave do Stitch. Será usada somente no endpoint oficial do Google e guardada no SecretStorage deste perfil.', password:true,ignoreFocusOut:true,validateInput:s=>s.trim().length>=12?undefined:'Informe uma chave válida.'});
    if (!value) return;
    try {const tools=await this.validate(value.trim()); await this.context.secrets.store(KEY,value.trim()); await this.context.globalState.update(COUNT,tools.length); await this.context.globalState.update(VALIDATED,new Date().toISOString()); await vscode.window.showInformationMessage(`Google Stitch conectado: ${tools.length} ferramentas reconhecidas.`);}
    catch {await vscode.window.showErrorMessage('Não foi possível validar a credencial no Stitch. Confira a chave, a conexão e as permissões. A credencial anterior não foi alterada.');}
  }
  async check():Promise<void> {
    const key=await this.context.secrets.get(KEY); if (!key) {await this.configure();return;}
    try {const tools=await this.validate(key); await this.context.globalState.update(COUNT,tools.length); await this.context.globalState.update(VALIDATED,new Date().toISOString()); await vscode.window.showInformationMessage(`Google Stitch respondeu: ${tools.length} ferramentas reconhecidas.`);}
    catch {await this.context.globalState.update(VALIDATED,undefined); await this.context.globalState.update(COUNT,undefined); await vscode.window.showErrorMessage('Falha na validação do Stitch. Confira a conexão e a chave.');}
  }
  async disconnect():Promise<void> {
    const response=await vscode.window.showWarningMessage('Desconectar o Stitch do Maestro?',{modal:true,detail:'Remove apenas a credencial armazenada pelo Maestro neste perfil. Não revoga sua chave Google e não altera o MCP configurado no editor.'},'Desconectar');
    if(response!=='Desconectar')return;
    await this.context.secrets.delete(KEY); await this.context.globalState.update(VALIDATED,undefined); await this.context.globalState.update(COUNT,undefined);
  }
  async invoke():Promise<void> {
    const key=await this.context.secrets.get(KEY); if (!key || !(await this.state()).verified) {await vscode.window.showWarningMessage('Conecte e valide o Google Stitch no painel antes de usar.');return;}
    try {
      const tools=await this.validate(key);
      const selected=await vscode.window.showQuickPick(tools.map(t=>({label:t.name,description:toolIsReadOnly(t.name)?'Consulta':'Alteração externa / geração',tool:t})),{title:'Google Stitch: selecionar ferramenta'});
      if (!selected)return;
      const schema=JSON.stringify(selected.tool.inputSchema ?? {},null,2);
      const schemaDoc=await vscode.workspace.openTextDocument({content:schema,language:'json'}); await vscode.window.showTextDocument(schemaDoc,{preview:true});
      const raw=await vscode.window.showInputBox({title:`Parâmetros de ${selected.tool.name}`,prompt:'Informe o objeto JSON seguindo o esquema aberto. Não inclua senhas nem dados de terceiros.',value:'{}',ignoreFocusOut:true,validateInput:value=>{try{parseStitchArgs(value);return undefined;}catch{return 'Objeto JSON inválido.';}}});
      if(raw===undefined)return;
      const args=parseStitchArgs(raw);
      const approval=await vscode.window.showWarningMessage(`Executar ${selected.tool.name} no Google Stitch?`,{modal:true,detail:(toolIsReadOnly(selected.tool.name)?'Consulta externa. ':'Geração ou alteração externa; pode consumir sua cota e alterar projetos. ')+ 'Os parâmetros serão transmitidos a stitch.googleapis.com.'},'Executar');
      if(approval!=='Executar')return;
      const result=await vscode.window.withProgress({location:vscode.ProgressLocation.Notification,title:`Google Stitch: ${selected.tool.name}`},()=>runStitchTool(key,selected.tool.name,args,true));
      await vscode.window.showTextDocument(await vscode.workspace.openTextDocument({content:JSON.stringify(result,null,2)??'null',language:'json'}));
    } catch {await vscode.window.showErrorMessage('Falha na operação Stitch. Confira a conexão, parâmetros, permissões e cota. Nenhuma repetição automática foi realizada.');}
  }
}
