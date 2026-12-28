import * as vscode from 'vscode';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { cp, mkdir, mkdtemp, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

type Skill = {name: string; descriptionPtBr: string; status: string};
export type SkillCatalogItem = Skill & {installation: string};
const installationStatus = new Map<string, string>();
async function readRegistry(context: vscode.ExtensionContext): Promise<Skill[]> {
  const source = context.asAbsolutePath('bundle/skills');
  const {skills} = JSON.parse(await readFile(join(source, 'registry.json'), 'utf8')) as {skills: Skill[]};
  return skills;
}
export async function getSkillCatalog(context: vscode.ExtensionContext): Promise<SkillCatalogItem[]> {
  return (await readRegistry(context)).map(skill => ({
    ...skill, installation: installationStatus.get(skill.name) ?? 'Verificação de instalação pendente',
  }));
}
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

export async function registerSkills(context: vscode.ExtensionContext) {
  const source = context.asAbsolutePath('bundle/skills');
  const skills = await readRegistry(context);
  context.subscriptions.push(vscode.commands.registerCommand('gambMaestro.useSkills',async (names?: unknown) => {
    const picked = Array.isArray(names)
      ? skills.filter(skill => names.includes(skill.name))
      : (await vscode.window.showQuickPick(skills.map(s => ({label:s.name,description:s.descriptionPtBr,skill:s})),{canPickMany:true}))?.map(i => i.skill);
    if (!picked?.length) return;
    const prompt = '@gamb-maestro coordene as skills ' + picked.map(s => s.name).join(', ') + ' para a seguinte tarefa: ';
    const target = await vscode.window.showQuickPick(['Chat do editor (copiar e abrir)','Terminal ativo (inserir)']);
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
  }));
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
    installationStatus.set(skill.name,states.join(' · '));
  }
}
