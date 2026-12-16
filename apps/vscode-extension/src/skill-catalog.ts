import {readSkill} from '@gamb-maestro/core';
import * as vscode from 'vscode';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

type Skill = {name: string; descriptionPtBr: string; status: string; domain?: string};
type Category = {id: string; label: string; master: string};
const roots = [
  ['Codex', join(homedir(), '.agents', 'skills')],
  ['Antigravity', join(homedir(), '.gemini', 'config', 'skills')],
  ['Gemini CLI', join(homedir(), '.gemini', 'skills')]
] as const;

async function digest(folder: string): Promise<string> {
  const hash = createHash('sha256');
  for (const entry of (await readdir(folder, {withFileTypes:true})).sort((a,b) => a.name < b.name ? -1 : 1)) {
    const child = join(folder, entry.name);
    if (!entry.isDirectory() && !entry.isFile()) throw new Error('Entrada incompatível: ' + child);
    const value = entry.isDirectory() ? await digest(child) : createHash('sha256').update(await readFile(child)).digest('hex');
    hash.update(JSON.stringify([entry.name,entry.isDirectory(),value]));
  }
  return hash.digest('hex');
}

async function installSkill(source: string, root: string, name: string, previous?: string) {
  const target = join(root,name);
  const desired = await digest(source);
  let current: string | undefined;
  try { current = await digest(target); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
  if (current === desired) return desired;
  if (current && current !== previous) throw new Error('Alteração local preservada');
  await mkdir(root,{recursive:true});
  const stage = await mkdtemp(join(root,'.maestro-'));
  const backup = join(stage,'previous');
  let saved = false;
  try {
    await cp(source,join(stage,'new'),{recursive:true});
    if (current) { await rename(target,backup); saved = true; }
    await rename(join(stage,'new'),target);
    saved = false;
  } catch (error) {
    if (saved) { await rename(backup,target); saved = false; }
    throw error;
  } finally { if (!saved) await rm(stage,{recursive:true,force:true}); }
  return desired;
}

async function updateExtension(context: vscode.ExtensionContext) {
  const base = 'https://github.com/gamberine/gamb-maestro';
  async function get(url: string) {
    const response = await fetch(url,{signal:AbortSignal.timeout(60000)});
    if (!response.ok) throw new Error('GitHub HTTP ' + response.status);
    return response;
  }
  const latest = await fetch(base + '/releases/latest/download/channel-stable.json',{signal:AbortSignal.timeout(30000)});
  const channelResponse = latest.status === 404
    ? await get('https://raw.githubusercontent.com/gamberine/gamb-maestro/main/distribution/github-stable.json') : latest;
  if (!channelResponse.ok) throw new Error('GitHub HTTP ' + channelResponse.status);
  const channel = await channelResponse.json() as {version:string;publication_status:string;manifest:{url:string};components:{vsix:{url:string}}};
  if (!/^\d+\.\d+\.\d+$/.test(channel.version)) throw new Error('Versão inválida no canal estável.');
  const installed = String(context.extension.packageJSON.version).split('.').map(Number);
  const delta = channel.version.split('.').map((part,i) => Number(part) - (installed[i] ?? 0)).find(n => n !== 0);
  if (!delta || delta < 0) { await vscode.window.showInformationMessage('O editor já está na versão disponível.'); return; }
  if (channel.publication_status !== 'published') throw new Error('A versão ainda aguarda validação.');
  const name = 'gamb-maestro-vscode-' + channel.version + '.vsix';
  const manifest = await (await get(channel.manifest.url)).text();
  const line = manifest.split(/\r?\n/).map(s => s.trim().split(/\s+\*?/)).find(parts => parts[1] === name);
  if (!line || !/^[a-f0-9]{64}$/i.test(line[0] ?? '')) throw new Error('Checksum do VSIX ausente.');
  const bytes = Buffer.from(await (await get(channel.components.vsix.url)).arrayBuffer());
  if (createHash('sha256').update(bytes).digest('hex') !== line[0]!.toLowerCase()) throw new Error('Checksum do VSIX divergente.');
  const dir = await mkdtemp(join(tmpdir(),'gamb-vsix-'));
  try {
    const file = join(dir,name);
    await writeFile(file,bytes);
    await vscode.commands.executeCommand('workbench.extensions.installExtension',vscode.Uri.file(file));
    if (await vscode.window.showInformationMessage('Extensão atualizada. Recarregue para sincronizar as skills.', 'Recarregar')) await vscode.commands.executeCommand('workbench.action.reloadWindow');
  } finally { await rm(dir,{recursive:true,force:true}); }
}

export async function registerSkills(context: vscode.ExtensionContext) {
  const source = context.asAbsolutePath('bundle/skills');
  const {skills,domains} = JSON.parse(await readFile(join(source,'registry.json'),'utf8')) as {skills:Skill[]; domains:Category[]};
  const status = new Map<string,string>();
  const changes = new vscode.EventEmitter<void>();
  const view = vscode.window.createTreeView<Skill | Category>('gambMaestro.skills',{canSelectMany:true,treeDataProvider:{
    onDidChangeTreeData:changes.event,
    getChildren(element) {
      if (!element) return [...skills.filter(skill => !skill.domain),...domains];
      return 'id' in element ? skills.filter(skill => skill.domain === element.id) : [];
    },
    getTreeItem(skill) {
      if ('id' in skill) return new vscode.TreeItem(skill.label,vscode.TreeItemCollapsibleState.Collapsed);
      const item = new vscode.TreeItem(skill.name);
      item.description = skill.descriptionPtBr;
      item.tooltip = [skill.descriptionPtBr, skill.status,status.get(skill.name) ?? 'Verificando instalação'].join('\n');
      return item;
    }
  }});
  context.subscriptions.push(view,changes,vscode.commands.registerCommand('gambMaestro.useSkills',async () => {
    const picked = view.selection.length ? view.selection.map(entry => 'master' in entry ? skills.find(s => s.name === entry.master)! : entry) : (await vscode.window.showQuickPick(skills.map(s => ({label:s.name,description:s.descriptionPtBr,skill:s})),{canPickMany:true}))?.map(i => i.skill);
    if (!picked?.length) return;
    const prompt = '@gamb-maestro coordene as skills ' + picked.map(s => s.name).join(', ') + ' para a seguinte tarefa: ';
    const target = await vscode.window.showQuickPick(['Chat do editor (copiar e abrir)','Terminal ativo (inserir)','Envelope portátil (copiar)']);
    if (target?.startsWith('Envelope')) {
      const catalog = JSON.parse(await readFile(join(source,'registry.json'),'utf8'));
      const envelopes = await Promise.all(picked.map(skill => readSkill(source,catalog,skill.name,undefined,['text'],join(homedir(),'.gamb-maestro','domains'))));
      await vscode.env.clipboard.writeText(JSON.stringify(envelopes,null,2));
      await vscode.window.showInformationMessage('Envelope copiado para o modelo selecionado.');
      return;
    }
    if (target?.startsWith('Chat')) {
      await vscode.env.clipboard.writeText(prompt);
      const commands = await vscode.commands.getCommands(true);
      const id = ['chatgpt.openSidebar','workbench.action.chat.open'].find(c => commands.includes(c));
      if (id) await vscode.commands.executeCommand(id);
      await vscode.window.showInformationMessage('Chamada copiada. Cole no chat desejado.');
    } else if (target) {
      const terminal = vscode.window.activeTerminal;
      if (!terminal) { await vscode.window.showWarningMessage('Abra o terminal do seu agente.'); return; }
      terminal.show(); terminal.sendText(prompt,false);
    }
  }),vscode.commands.registerCommand('gambMaestro.updateSkills',() => updateExtension(context).catch(e => vscode.window.showErrorMessage(String(e)))));
  for (const skill of skills) {
    if (!/^gamb-[a-z0-9-]+$/.test(skill.name)) throw new Error('Nome inválido no catálogo.');
    const sourceDir = join(source,skill.name);
    await readFile(join(sourceDir,'SKILL.md'));
    const states: string[] = [];
    for (const [host,root] of roots) {
      const key = 'bundleDigest:' + join(root,skill.name);
      try {
        const value = await installSkill(sourceDir,root,skill.name,context.globalState.get<string>(key));
        await context.globalState.update(key,value); states.push(host + ' · instalado');
      } catch (error) { states.push(host + ' · ' + String(error)); }
    }
    status.set(skill.name,states.join('\n')); changes.fire();
  }
}
