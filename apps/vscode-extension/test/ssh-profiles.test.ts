import {afterEach, describe, expect, it} from 'vitest';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import * as path from 'node:path';
import {combineProfiles, installLocalHost, parseLocalHosts, prependManagedHost, readSshConfig, renderHostBlock, sanitizeRemoteMetadata, syncedMetadata, type RemoteMetadata} from '../src/ssh-profiles.js';
import {renderSshForm} from '../src/webview/ssh-form.js';

const profile: RemoteMetadata = {id: 'new', hostAlias: 'new', hostName: '192.0.2.4', user: 'deploy', port: 2222, remotePath: '/var/www'};
const dirs: string[] = [];
async function directory(): Promise<string> {const dir = await mkdtemp(path.join(tmpdir(), 'gamb-ssh-test-')); dirs.push(dir); return dir;}
afterEach(async () => {await Promise.all(dirs.splice(0).map(dir => rm(dir, {recursive: true, force: true})));});

describe('SSH local e sincronizado', () => {
  it('importa aliases literais e entende valores globais, padrões, aliases múltiplos e Match sem executar diretivas', () => {
    const source = '# comentário\nUser defaultuser\nHost host-a host-b\n HostName "example.test"\n Port=2200\n IdentityFile ~/.ssh/chave\nHost !host-a host-*\n Port 2300\nMatch exec "echo nao executar"\n HostName invisible.test\nHost *\n Port 22\nHost outro\n User ignored\n';
    expect(parseLocalHosts(source)).toEqual([
      {hostAlias: 'host-a', hostName: 'example.test', user: 'defaultuser', port: 2200},
      {hostAlias: 'host-b', hostName: 'example.test', user: 'defaultuser', port: 2200},
      {hostAlias: 'outro', hostName: 'outro', user: 'defaultuser', port: 22},
    ]);
  });
  it('adiciona novo Host sem alterar um único byte do conteúdo anterior nem capturar seus defaults', () => {
    const old = '# preservar\r\nUser defaultuser\r\nHost existente\r\n    HostName existing.test\r\n    ProxyCommand local-command\r\nMatch all\r\n    ServerAliveInterval 15\r\n';
    const next = prependManagedHost(old, profile);
    expect(next.endsWith(old)).toBe(true);
    expect(next).toContain('Host *\r\n# END GAMB MAESTRO SSH\r\n');
    expect(parseLocalHosts(next)).toContainEqual({hostAlias: 'existente', hostName: 'existing.test', user: 'defaultuser', port: 22});
    expect(parseLocalHosts(next)).toContainEqual({hostAlias: 'new', hostName: '192.0.2.4', user: 'deploy', port: 2222});
    expect(() => prependManagedHost(old, {...profile, hostAlias: 'EXISTENTE'})).toThrow(/Alias já existente/);
  });
  it('importa Includes permitidos e não substitui aliases encontrados neles', async () => {
    const dir = await directory();
    const config = path.join(dir, 'config');
    await mkdir(path.join(dir, 'conf.d'));
    await writeFile(path.join(dir, 'conf.d', 'test.conf'), 'Host imported\n HostName example.test\n');
    const source = '# comentário\nInclude conf.d/*.conf\n';
    await writeFile(config, source);
    const loaded = await readSshConfig(config);
    expect(loaded.source).toBe(source);
    expect(loaded.unresolvedIncludes).toBe(false);
    expect(parseLocalHosts(loaded.expanded)).toContainEqual({hostAlias: 'imported', hostName: 'example.test', port: 22});
    await expect(installLocalHost(config, {...profile, hostAlias: 'imported'})).rejects.toThrow(/Alias já existente/);
    expect(await readFile(config, 'utf8')).toBe(source);
    await installLocalHost(config, profile);
    expect((await readFile(config, 'utf8')).endsWith(source)).toBe(true);
  });
  it('recusa inserir aliases quando Includes externos tornam a exclusividade desconhecida', async () => {
    const dir = await directory();
    const config = path.join(dir, 'config');
    const outside = path.join(await directory(), 'config');
    await writeFile(outside, 'Host private-outside\n');
    const source = 'Include "' + outside + '"\nHost local\n';
    await writeFile(config, source);
    const read = await readSshConfig(config);
    expect(read.unresolvedIncludes).toBe(true);
    expect(read.expanded).not.toContain('private-outside');
    await expect(installLocalHost(config, profile)).rejects.toThrow(/Includes/);
    expect(await readFile(config, 'utf8')).toBe(source);
  });
  it('não lê arquivos de chaves, tokens ou nomes desconhecidos mesmo quando Include * ou Include explícito os alcança', async () => {
    const dir = await directory();
    const config = path.join(dir, 'config');
    const source = 'Include *\nInclude private-key.conf\nHost local\n';
    await writeFile(config, source);
    for (const name of ['id_rsa', 'known_hosts', 'authorized_keys', 'private-key.conf', 'tokens.conf', 'algum-arquivo']) {
      await writeFile(path.join(dir, name), 'Host must-not-read-' + name + '\n');
    }
    await writeFile(path.join(dir, 'permitido.conf'), 'Host allowed\n HostName example.test\n');
    const read = await readSshConfig(config);
    expect(read.unresolvedIncludes).toBe(true);
    expect(read.expanded).not.toContain('must-not-read');
    expect(parseLocalHosts(read.expanded)).toContainEqual({hostAlias: 'allowed', hostName: 'example.test', port: 22});
    await expect(installLocalHost(config, profile)).rejects.toThrow(/Includes/);
    expect(await readFile(config, 'utf8')).toBe(source);
  });
  it('serializa gravadores da extensão e nunca sobrescreve o resultado de uma gravação aprovada', async () => {
    const dir = await directory();
    const config = path.join(dir, 'config');
    await writeFile(config, '# preservar\n');
    const two = {...profile, id: 'two', hostAlias: 'two'};
    const results = await Promise.allSettled([installLocalHost(config, profile), installLocalHost(config, two)]);
    const written = parseLocalHosts(await readFile(config, 'utf8')).map(host => host.hostAlias);
    expect(results.some(result => result.status === 'fulfilled')).toBe(true);
    if (results[0]?.status === 'fulfilled') expect(written).toContain('new');
    if (results[1]?.status === 'fulfilled') expect(written).toContain('two');
    await expect(readFile(path.join(dir, '.gamb-maestro-ssh.lock'), 'utf8')).rejects.toThrow();
  });
  it('cria arquivo inicial quando não existe e mantém os perfis legados', async () => {
    const dir = await directory();
    const config = path.join(dir, '.ssh', 'config');
    await installLocalHost(config, profile);
    expect((await readFile(config, 'utf8'))).toContain('Host new');
    expect(combineProfiles(parseLocalHosts(await readFile(config, 'utf8')), [], [{id: 'legacy-old', hostAlias: 'new', remotePath: '/srv/legacy'}])[0]?.remotePath).toBe('/srv/legacy');
  });
  it('sincroniza exclusivamente metadados permitidos e rejeita injeções de configuração ou opção', () => {
    const unsafe = {...profile, identityFile: 'C:\\Users\\person\\.ssh\\id_rsa', password: 'segredo', proxyCommand: 'executar', localPath: '/home/local/id_rsa'};
    expect(sanitizeRemoteMetadata(unsafe)).toEqual(profile);
    expect(syncedMetadata([unsafe, {...profile, hostAlias: '-oProxyCommand=evil'}, {...profile, hostName: 'host\nProxyCommand evil'}, {...profile, remotePath: '/foo/../bar'}])).toEqual([profile]);
    expect(() => renderHostBlock({...profile, user: 'root\nProxyCommand bad'})).toThrow();
    expect(sanitizeRemoteMetadata({...profile, hostName: '::1'})).not.toBeNull();
  });
  it('distingue perfis locais, sincronizados e conflitos sem aplicar perfis remotos automaticamente', () => {
    const local = [{hostAlias: 'local', hostName: 'local.test', port: 22}, {hostAlias: 'conflict', hostName: 'local.test', port: 22}];
    const remote = [profile, {...profile, hostAlias: 'conflict', id: 'conflict'}, {...profile, hostAlias: 'local', id: 'local', hostName: 'local.test', port: 22, user: undefined}];
    const merged = combineProfiles(local, remote, []);
    expect(merged.find(p => p.id === 'new')).toMatchObject({local: false, synced: true});
    expect(merged.find(p => p.id === 'local')).toMatchObject({local: true, synced: true, conflict: false});
    expect(merged.find(p => p.id === 'conflict')).toMatchObject({local: true, synced: true, conflict: true, hostName: 'local.test', remotePath: '/'});
    expect(combineProfiles(local, [remote[2]], [{hostAlias: 'local', remotePath: '/old'}]).find(p => p.id === 'local')?.remotePath).toBe('/var/www');
  });
});

describe('Formulário dedicado SSH/SFTP', () => {
  it('mantém sync opt-in, controles acessíveis e informa indisponibilidade do Settings Sync', () => {
    const html = renderSshForm([], 'nonce', undefined, undefined, false);
    expect(html).toContain("script-src 'nonce-nonce'");
    expect(html).toContain('Voltar ao painel');
    expect(html).toContain('Validar configuração');
    expect(html).toContain('Testar acesso');
    expect(html).toContain('Este host não disponibilizou o recurso de Settings Sync');
    expect(html).toMatch(/id="sync"[^>]*disabled/);
    expect(html).not.toMatch(/id="sync"[^>]*checked/);
    expect(html).not.toContain('IdentityFile');
  });
  it('escapa metadados e sinaliza importação local e perfil sincronizado', () => {
    const html = renderSshForm([{...profile, hostName: '<img src=x>', local: true, synced: true, conflict: false}], 'nonce', 'new');
    expect(html).toContain('&lt;img src=x&gt;');
    expect(html).not.toContain('<img src=x>');
    expect(html).toContain('Configuração local');
    expect(html).toContain('Sync habilitado');
    expect(html).toContain('readonly');
  });
});
