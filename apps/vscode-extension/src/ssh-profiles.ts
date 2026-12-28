import {randomUUID} from 'node:crypto';
import {lstat, mkdir, readFile, readdir, realpath, rename, rm, writeFile} from 'node:fs/promises';
import {homedir} from 'node:os';
import {isIP} from 'node:net';
import * as path from 'node:path';

export const SSH_SYNC_KEY = 'gambMaestro.remote.profiles.v2';
export const LEGACY_REMOTE_KEY = 'gambMaestro.remote.profiles';
export const sshConfigPath = (): string => path.join(homedir(), '.ssh', 'config');
const START = '# BEGIN GAMB MAESTRO SSH';
const END = '# END GAMB MAESTRO SSH';
const MAX_CONFIG = 1_000_000;
const aliasPattern = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const hostPattern = /^[A-Za-z0-9][A-Za-z0-9.:_-]{0,252}$/;
const isHostName = (value: string): boolean => hostPattern.test(value) || isIP(value) === 6;
const userPattern = /^[A-Za-z0-9_][A-Za-z0-9._@-]{0,127}$/;

export interface RemoteMetadata {
  id: string;
  hostAlias: string;
  hostName: string;
  user?: string;
  port: number;
  remotePath: string;
}
export interface LocalHost {
  hostAlias: string;
  hostName: string;
  user?: string;
  port: number;
}
export interface RemoteProfile extends RemoteMetadata {
  local: boolean;
  synced: boolean;
  conflict: boolean;
}
type UnknownMap = Record<string, unknown>;

export function safeAlias(value: unknown): value is string {
  return typeof value === 'string' && aliasPattern.test(value);
}
function safeRemotePath(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 512 && /^\/[A-Za-z0-9_ .~\/+-]*$/.test(value) && !value.split('/').includes('..');
}
export function sanitizeRemoteMetadata(value: unknown): RemoteMetadata | null {
  if (typeof value !== 'object' || value === null) return null;
  const input = value as UnknownMap;
  const hostAlias = input.hostAlias;
  const hostName = input.hostName;
  const user = input.user;
  const port = typeof input.port === 'string' && /^\d{1,5}$/.test(input.port) ? Number(input.port) : input.port;
  if (!safeAlias(hostAlias) || typeof hostName !== 'string' || !isHostName(hostName)
    || (user !== undefined && user !== '' && (typeof user !== 'string' || !userPattern.test(user)))
    || typeof port !== 'number' || !Number.isInteger(port) || port < 1 || port > 65535 || !safeRemotePath(input.remotePath)) return null;
  return {id: hostAlias.toLowerCase(), hostAlias, hostName, ...(user ? {user: user as string} : {}), port, remotePath: input.remotePath};
}

/** Read SSH configuration as data, never through a shell or Match exec. */
function tokenize(source: string): string[] {
  const words: string[] = [];
  let value = ''; let quote = ''; let started = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i]!;
    if (!quote && c === '#') break;
    if (c === '"' || c === "'") { if (!quote) {quote = c; started = true; continue;} if (quote === c) {quote = ''; continue;} }
    if (!quote && /\s/.test(c)) { if (started) words.push(value); value = ''; started = false; continue; }
    value += c; started = true;
  }
  if (quote) return [];
  if (started) words.push(value);
  return words;
}
function parseLine(line: string): [string, string[]] | null {
  const match = /^\s*([A-Za-z][A-Za-z0-9]*)\s*(?:=\s*)?(.*)$/.exec(line);
  if (!match) return null;
  return [match[1]!.toLowerCase(), tokenize(match[2]!)];
}
function regexForPattern(pattern: string): RegExp {
  return new RegExp('^' + pattern.replace(/[.+^$\{\}()|\[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
}
function matchesHost(alias: string, patterns: string[]): boolean {
  if (patterns.some(p => p.startsWith('!') && regexForPattern(p.slice(1)).test(alias))) return false;
  return patterns.some(p => !p.startsWith('!') && regexForPattern(p).test(alias));
}
export function parseLocalHosts(source: string): LocalHost[] {
  const statements = source.split(/\r?\n/).map(parseLine).filter((x): x is [string, string[]] => x !== null);
  const aliases = new Map<string, string>();
  for (const [key, words] of statements) if (key === 'host') for (const candidate of words) {
    if (safeAlias(candidate) && !aliases.has(candidate.toLowerCase())) aliases.set(candidate.toLowerCase(), candidate);
  }
  const result: LocalHost[] = [];
  for (const alias of aliases.values()) {
    let active = true;
    let hostName: string | undefined; let user: string | undefined; let port: number | undefined;
    for (const [key, words] of statements) {
      if (key === 'host') {active = matchesHost(alias, words); continue;}
      if (key === 'match') {active = false; continue;} // NEVER execute Match conditions
      const v = words.length === 1 ? words[0] : undefined;
      if (!active || !v) continue;
      if (key === 'hostname' && hostName === undefined && isHostName(v)) hostName = v;
      if (key === 'user' && user === undefined && userPattern.test(v)) user = v;
      if (key === 'port' && port === undefined && /^\d{1,5}$/.test(v) && Number(v) >= 1 && Number(v) <= 65535) port = Number(v);
    }
    result.push({hostAlias: alias, hostName: hostName ?? alias, ...(user ? {user} : {}), port: port ?? 22});
  }
  return result;
}

async function boundedRead(file: string): Promise<string> {
  const info = await lstat(file);
  if (!info.isFile() || info.size > MAX_CONFIG) throw new Error('Configuração SSH não é um arquivo regular de tamanho suportado.');
  const source = await readFile(file, 'utf8');
  if (source.includes('\0') || source.includes('\uFFFD') || source.startsWith('\uFEFF')) throw new Error('Codificação da configuração SSH não suportada.');
  return source;
}
async function readInitial(file: string): Promise<string | null> {
  try {return await boundedRead(file);} catch (error) {if ((error as NodeJS.ErrnoException).code === 'ENOENT') return null; throw error;}
}
/** Refuse unknown Include filenames before reading any bytes. Even explicit and
 * globbed Includes must use a recognized configuration filename and must not
 * pass through conventional credential/key paths. */
export function allowedConfigInclude(relative: string): boolean {
  const parts = relative.split(/[\\/]+/).map(part => part.toLowerCase());
  const name = parts.at(-1);
  if (!name || !/^(?:config|ssh_config|[a-z0-9._-]+\.(?:conf|config))$/.test(name)) return false;
  return !parts.some(part =>
    /^(?:id_|known_hosts|authorized_keys|ssh_host_)/.test(part)
    || /(?:^|[._-])(?:key|keys|token|tokens|secret|secrets|password|passwords|credential|credentials|identity|private|cert|certs)(?:$|[._-])/.test(part)
    || /\.(?:pub|pem|key|ppk|pfx|p12|crt|cer)$/.test(part));
}
/** Includes inside ~/.ssh only, bounded and read-only; unsafe paths are left untouched. */
export async function readSshConfig(file: string = sshConfigPath()): Promise<{source: string; expanded: string; unresolvedIncludes: boolean}> {
  const base = path.dirname(file);
  const visited = new Set<string>();
  let bytes = 0; let unresolvedIncludes = false;
  const realBase = await realpath(base).catch(() => base);
  async function expand(config: string, depth: number): Promise<string> {
    if (visited.has(config)) return '';
    if (depth > 6 || visited.size >= 64) {unresolvedIncludes = true; return '';}
    visited.add(config);
    const source = await readInitial(config);
    if (source === null) return '';
    bytes += source.length;
    if (bytes > MAX_CONFIG) throw new Error('Configuração SSH e Includes excedem o limite de leitura.');
    let globalScope = true;
    const output: string[] = [];
    for (const line of source.split(/\r?\n/)) {
      const parsed = parseLine(line);
      if (parsed?.[0] === 'host') globalScope = parsed[1].length === 1 && parsed[1][0] === '*';
      if (parsed?.[0] === 'match') globalScope = false;
      if (parsed?.[0] !== 'include') {output.push(line); continue;}
      if (!globalScope || !parsed[1].length) {unresolvedIncludes = true; continue;}
      for (const value of parsed[1]) {
        const resolved = path.resolve(base, value.startsWith('~/.ssh/') ? value.slice(7) : value);
        const relative = path.relative(base, resolved);
        if (!relative || relative.startsWith('..') || path.isAbsolute(relative)) {unresolvedIncludes = true; continue;}
        const directory = path.dirname(resolved); const pattern = path.basename(resolved);
        if (/[*?]/.test(directory)) {unresolvedIncludes = true; continue;}
        // Avoid directories and symlinks that could escape the authorized SSH root.
        const dirInfo = await lstat(directory).catch(() => undefined);
        if (!dirInfo) continue;
        const realDirectory = await realpath(directory);
        const relativeReal = path.relative(realBase, realDirectory);
        if (!dirInfo.isDirectory() || dirInfo.isSymbolicLink() || relativeReal.startsWith('..') || path.isAbsolute(relativeReal)) {unresolvedIncludes = true; continue;}
        const paths = /[*?]/.test(pattern)
          ? (await readdir(directory)).filter(name => regexForPattern(pattern).test(name)).sort().map(name => path.join(directory, name))
          : [resolved];
        for (const f of paths) {
          // Check names before even opening the candidate. Refuse hardlinks too.
          if (!allowedConfigInclude(path.relative(base, f))) {unresolvedIncludes = true; continue;}
          const info = await lstat(f).catch(() => undefined);
          if (info?.isFile() && !info.isSymbolicLink() && info.nlink === 1) output.push(await expand(f, depth + 1));
          else if (info) unresolvedIncludes = true;
        }
      }
    }
    return output.join('\n');
  }
  const source = await readInitial(file) ?? '';
  const expanded = await expand(file, 0);
  return {source, expanded, unresolvedIncludes};
}

export function renderHostBlock(profile: RemoteMetadata, eol = '\n'): string {
  const clean = sanitizeRemoteMetadata(profile);
  if (!clean) throw new Error('Perfil SSH inválido.');
  return ['Host ' + clean.hostAlias, '    HostName ' + clean.hostName,
    ...(clean.user ? ['    User ' + clean.user] : []), '    Port ' + clean.port].join(eol);
}
/** New aliases only: prepended managed block leaves unmanaged bytes unchanged. */
export function prependManagedHost(source: string, profile: RemoteMetadata, expandedSource = source): string {
  if (parseLocalHosts(expandedSource).some(host => host.hostAlias.toLowerCase() === profile.hostAlias.toLowerCase())) {
    throw new Error('Alias já existente na configuração local. Nenhum bloco foi sobrescrito.');
  }
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  // Restore the global Host scope before the original source; otherwise its
  // leading defaults would apply only to the newly prepended alias.
  return [START, renderHostBlock(profile, eol), 'Host *', END, '', source].join(eol);
}

export async function installLocalHost(file: string, profile: RemoteMetadata): Promise<void> {
  const directory = path.dirname(file);
  await mkdir(directory, {recursive: true, mode: 0o700});
  const info = await lstat(directory);
  if (!info.isDirectory() || info.isSymbolicLink()) throw new Error('Diretório SSH não é regular.');
  // Serialize writes from separate windows of this extension. Other SSH editors
  // remain independent; the before/after content check catches observed changes.
  const lock = path.join(directory, '.gamb-maestro-ssh.lock');
  try {await writeFile(lock, '', {flag: 'wx', mode: 0o600});}
  catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'EEXIST') throw new Error('Outra gravação SSH do Maestro está ativa. Atualize e tente novamente.');
    throw error;
  }
  const temporary = path.join(directory, '.gamb-ssh-' + randomUUID());
  try {
    const {source, expanded, unresolvedIncludes} = await readSshConfig(file);
    if (unresolvedIncludes) throw new Error('Há Includes externos ou não resolvidos. Não foi possível garantir que o novo alias seja exclusivo. Cadastre-o no arquivo SSH manualmente.');
    const next = prependManagedHost(source, profile, expanded);
    await writeFile(temporary, next, {flag: 'wx', mode: 0o600});
    const current = await readSshConfig(file);
    if (current.unresolvedIncludes || current.source !== source || current.expanded !== expanded) throw new Error('Configuração alterada externamente. Atualize e tente novamente.');
    await rename(temporary, file);
  } finally {
    try {await rm(temporary, {force: true});} finally {await rm(lock, {force: true});}
  }
}

function profilesByAlias(values: unknown): Map<string, RemoteMetadata> {
  const result = new Map<string, RemoteMetadata>();
  if (Array.isArray(values)) for (const v of values.slice(0, 500)) {
    const safe = sanitizeRemoteMetadata(v); if (safe) result.set(safe.id, safe);
  }
  return result;
}
export function syncedMetadata(values: unknown): RemoteMetadata[] {
  return [...profilesByAlias(values).values()];
}
function legacyPaths(values: unknown): Map<string, string> {
  const result = new Map<string, string>();
  if (Array.isArray(values)) for (const v of values.slice(0, 500)) {
    if (typeof v === 'object' && v !== null && safeAlias(v.hostAlias) && safeRemotePath(v.remotePath)) result.set(v.hostAlias.toLowerCase(), v.remotePath);
  }
  return result;
}
export function combineProfiles(localHosts: LocalHost[], synced: unknown, legacy: unknown): RemoteProfile[] {
  const remote = profilesByAlias(synced);
  const paths = legacyPaths(legacy);
  const combined: RemoteProfile[] = [];
  for (const local of localHosts) {
    const id = local.hostAlias.toLowerCase();
    const stored = remote.get(id);
    const conflict = !!stored && (stored.hostName.toLowerCase() !== local.hostName.toLowerCase() || stored.user !== local.user || stored.port !== local.port);
    combined.push({id, ...local, remotePath: (!conflict ? stored?.remotePath : undefined) ?? paths.get(id) ?? '/', local: true, synced: !!stored, conflict});
    remote.delete(id); paths.delete(id);
  }
  for (const stored of remote.values()) {
    combined.push({...stored, local: false, synced: true, conflict: false}); paths.delete(stored.id);
  }
  for (const [id, remotePath] of paths) combined.push({id, hostAlias: id, hostName: id, port: 22, remotePath, local: false, synced: false, conflict: false});
  return combined.sort((a, b) => a.hostAlias.localeCompare(b.hostAlias));
}
