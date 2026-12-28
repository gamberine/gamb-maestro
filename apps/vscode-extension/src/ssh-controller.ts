import {execFile} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import * as path from 'node:path';
import {promisify} from 'node:util';
import * as vscode from 'vscode';
import {combineProfiles, installLocalHost, LEGACY_REMOTE_KEY, parseLocalHosts, readSshConfig, renderHostBlock,
  safeAlias, sanitizeRemoteMetadata, SSH_SYNC_KEY, sshConfigPath, syncedMetadata, type RemoteMetadata, type RemoteProfile} from './ssh-profiles.js';
import {renderSshForm} from './webview/ssh-form.js';

const run = promisify(execFile);
const sshCommand = process.platform === 'win32' ? 'ssh.exe' : 'ssh';

export class RemoteProfileController implements vscode.Disposable {
  private panel?: vscode.WebviewPanel;
  private busy = false;
  private readWarning?: string;
  constructor(private readonly context: vscode.ExtensionContext, private readonly changed: () => void, private readonly syncAvailable: boolean) {}

  async profiles(): Promise<RemoteProfile[]> {
    let hosts: ReturnType<typeof parseLocalHosts> = [];
    this.readWarning = undefined;
    try {const config = await readSshConfig(); hosts = parseLocalHosts(config.expanded); if (config.unresolvedIncludes) this.readWarning = 'Alguns Includes externos ou não resolvidos não foram lidos; novos aliases não são criados automaticamente.';}
    catch {this.readWarning = 'Não foi possível ler integralmente a configuração SSH local. Nenhum arquivo foi alterado.';}
    return combineProfiles(hosts, this.context.globalState.get<unknown>(SSH_SYNC_KEY, []), this.context.globalState.get<unknown>(LEGACY_REMOTE_KEY, []));
  }

  async open(): Promise<void> {
    if (this.panel) {this.panel.reveal(this.panel.viewColumn ?? vscode.ViewColumn.One); await this.render(); return;}
    const panel = vscode.window.createWebviewPanel('gambMaestro.sshProfiles', 'Maestro | Servidores SSH/SFTP', vscode.ViewColumn.One, {enableScripts: true, retainContextWhenHidden: true});
    this.panel = panel;
    panel.iconPath = vscode.Uri.joinPath(this.context.extensionUri, 'resources', 'maestro-color.png');
    const listener = panel.webview.onDidReceiveMessage(message => void this.handle(message));
    panel.onDidDispose(() => {listener.dispose(); if (this.panel === panel) this.panel = undefined;});
    await this.render();
  }

  private async render(selectedId?: string, feedback?: {kind: 'success' | 'error'; text: string}): Promise<void> {
    const profiles = await this.profiles();
    if (this.panel) this.panel.webview.html = renderSshForm(profiles, randomBytes(24).toString('base64url'), selectedId, feedback ?? (this.readWarning ? {kind: 'error', text: this.readWarning} : undefined), this.syncAvailable);
  }

  async openConfig(): Promise<void> {
    const file = sshConfigPath();
    try {await vscode.window.showTextDocument(vscode.Uri.file(file));}
    catch {throw new Error('Arquivo ~/.ssh/config ainda não existe. Cadastre primeiro um perfil na tela de Servidores SSH/SFTP.');}
  }

  async openRemote(id: string): Promise<void> {
    const profile = (await this.profiles()).find(p => p.id === id);
    if (!profile?.local) throw new Error('Este perfil ainda não está configurado neste computador. Abra Gerenciar perfis e salve o perfil localmente.');
    // URI.from handles spaces, #, Unicode etc. without interpreting the folder as URL syntax.
    await vscode.commands.executeCommand('vscode.openFolder', vscode.Uri.from({scheme: 'vscode-remote', authority: 'ssh-remote+' + profile.hostAlias, path: profile.remotePath}), true);
  }

  private async handle(message: unknown): Promise<void> {
    if (this.busy || !message || typeof message !== 'object') return;
    const data = message as Record<string, unknown>;
    this.busy = true;
    try {
      if (data.type === 'select') {await this.render(safeAlias(data.id) ? data.id.toLowerCase() : undefined); return;}
      if (data.type === 'refresh') {this.changed(); await this.render(); return;}
      if (data.type === 'back') {this.changed(); await vscode.commands.executeCommand('gambMaestro.openDashboard'); return;}
      if (data.type === 'config') {await this.openConfig(); this.feedback('success', 'Arquivo SSH aberto. Recarregue após editar.'); return;}
      if (!['save', 'validate', 'test', 'open'].includes(String(data.type))) return;
      const profile = sanitizeRemoteMetadata(data.profile);
      if (!profile) throw new Error('Revise alias, servidor, usuário, porta e pasta remota. Use somente os formatos indicados.');
      if (data.type === 'open') {await this.openRemote(profile.id); return;}
      if (data.type === 'save') {
        const existing = (await this.profiles()).find(p => p.id === profile.id);
        if (this.readWarning && !existing?.local) throw new Error(this.readWarning);
        const syncRequested = this.syncAvailable && (data.profile as Record<string, unknown>).sync === true;
        if (existing?.local) {
          if (existing.hostName.toLowerCase() !== profile.hostName.toLowerCase()
            || existing.user !== profile.user || existing.port !== profile.port) throw new Error('O Host já existe localmente. O Maestro não sobrescreve a configuração SSH; escolha outro alias.');
          if (existing.conflict && syncRequested) {
            const replace = await vscode.window.showWarningMessage('O perfil local diverge do sincronizado. Substituir apenas os metadados sincronizados pelos valores locais?', {modal: true}, 'Usar configuração local');
            if (replace !== 'Usar configuração local') {this.feedback('error', 'Operação cancelada; nenhuma alteração realizada.'); return;}
          }
        } else {
          await installLocalHost(sshConfigPath(), profile);
        }
        // Separate local preference from metadata that can leave the device.
        const local = this.context.globalState.get<unknown>(LEGACY_REMOTE_KEY, []);
        const others = Array.isArray(local) ? local.filter(value => !(value && typeof value === 'object' && safeAlias(value.hostAlias) && value.hostAlias.toLowerCase() === profile.id)) : [];
        await this.context.globalState.update(LEGACY_REMOTE_KEY, [...others, {id: profile.id, hostAlias: profile.hostAlias, remotePath: profile.remotePath}]);
        if (this.syncAvailable && (syncRequested || existing?.synced)) {
          const synced = syncedMetadata(this.context.globalState.get<unknown>(SSH_SYNC_KEY, []));
          await this.context.globalState.update(SSH_SYNC_KEY, [...synced.filter(v => v.id !== profile.id), ...(syncRequested ? [profile] : [])]);
        }
        this.changed();
        await this.render(profile.id, {kind: 'success', text: 'Perfil salvo. Nenhuma credencial sincronizada. Para testar acesso, use o botão correspondente.'});
        return;
      }
      if (data.type === 'test') {
        const confirmation = await vscode.window.showInformationMessage('Conectar a ' + profile.hostName + ':' + profile.port + ' para testar autenticação SSH?', {modal: true, detail: 'Teste direto e não interativo, sem encaminhamentos, sem aceitar nova chave e sem alterar arquivos do servidor.'}, 'Testar acesso');
        if (confirmation !== 'Testar acesso') {this.feedback('error', 'Teste cancelado.'); return;}
      }
      await this.validate(profile, data.type === 'test');
      this.feedback('success', data.type === 'test' ? 'Conexão e autenticação SSH direta confirmadas.' : 'Configuração direta validada pelo OpenSSH. Nenhuma conexão foi aberta.');
    } catch (error) {
      this.feedback('error', error instanceof Error ? error.message : 'Não foi possível concluir a operação.');
    } finally {this.busy = false;}
  }

  private feedback(kind: 'success' | 'error', text: string): void {
    void this.panel?.webview.postMessage({type: 'feedback', kind, text});
  }

  private async validate(profile: RemoteMetadata, connect: boolean): Promise<void> {
    // Deliberately isolate verification: user's unmanaged Match exec, Include,
    // ProxyCommand, forwarding and arbitrary remote command cannot execute.
    const directory = await mkdtemp(path.join(tmpdir(), 'maestro-ssh-check-'));
    const config = path.join(directory, 'config');
    try {
      await writeFile(config, renderHostBlock(profile) + '\n', {mode: 0o600, flag: 'wx'});
      try {
        await run(sshCommand, ['-G', '-F', config, profile.hostAlias], {windowsHide: true, timeout: 6000, maxBuffer: 256 * 1024});
      } catch {throw new Error('OpenSSH não confirmou a configuração direta. Verifique a instalação do cliente SSH e os campos.');}
      if (!connect) return;
      try {
        await run(sshCommand, ['-F', config, '-oBatchMode=yes', '-oStrictHostKeyChecking=yes', '-oUpdateHostKeys=no',
          '-oClearAllForwardings=yes', '-oPermitLocalCommand=no', '-oConnectTimeout=8', '-oConnectionAttempts=1',
          '-oForwardAgent=no', '-oForwardX11=no', '-T', profile.hostAlias, 'exit'], {windowsHide: true, timeout: 12000, maxBuffer: 256 * 1024});
      } catch {throw new Error('A autenticação direta não foi confirmada. Verifique rede, chave do host, credencial local e eventuais requisitos de túnel, identidade específica ou SFTP. Nenhuma chave foi aceita automaticamente.');}
    } finally {await rm(directory, {recursive: true, force: true});}
  }

  dispose(): void {this.panel?.dispose();}
}
