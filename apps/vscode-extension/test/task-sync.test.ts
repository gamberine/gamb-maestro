import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {FileCheckpointStore, type TaskRecord} from '@gamb-maestro/core';
import {afterEach, describe, expect, it} from 'vitest';
import {sanitizeTaskForSync, TASKS_SYNC_KEY, TaskSyncService, type SyncMemento} from '../src/task-sync.js';

class FakeMemento implements SyncMemento {
  readonly values = new Map<string, unknown>();
  syncedKeys: readonly string[] = [];
  get<T>(key: string, defaultValue: T): T { return (this.values.get(key) as T | undefined) ?? defaultValue; }
  async update(key: string, value: unknown): Promise<void> { this.values.set(key, value); }
  setKeysForSync(keys: readonly string[]): void { this.syncedKeys = keys; }
}

const tempDirs: string[] = [];
async function createStore(): Promise<FileCheckpointStore> {
  const directory = await mkdtemp(join(tmpdir(), 'gamb-task-sync-'));
  tempDirs.push(directory);
  return new FileCheckpointStore(directory);
}
function task(id: string, updatedAt: string, objective = 'Objetivo seguro'): TaskRecord {
  return {schemaVersion: '1.0.0', id, projectId: 'maestro', objective, conductor: 'codex', status: 'ready', startedAt: '2026-09-28T10:00:00.000Z', updatedAt, completedSteps: [], pendingSteps: [], filesModified: ['C:\\Users\\pessoa\\segredo.txt'], tests: [{name: 'check', passed: false, error: 'token=segredo'}], metadata: {safe: true, apiToken: 'segredo'}};
}

afterEach(async () => { await Promise.all(tempDirs.splice(0).map((directory) => rm(directory, {recursive: true, force: true}))); });

describe('TaskSyncService', () => {
  it('não sincroniza tarefas sem escolha explícita do usuário', async () => {
    const state = new FakeMemento();
    state.values.set(TASKS_SYNC_KEY, [task('remote', '2026-09-28T11:00:00.000Z')]);
    const service = new TaskSyncService(state, await createStore(), 'maestro');
    service.register();
    expect(state.syncedKeys).toEqual([]);
    expect(await service.reconcile()).toEqual([]);
    expect((state.values.get(TASKS_SYNC_KEY) as TaskRecord[]).map(item => item.id)).toEqual(['remote']);
  });

  it('registra somente a chave de metadados no Settings Sync', async () => {
    const state = new FakeMemento();
    const service = new TaskSyncService(state, await createStore(), 'maestro', true);
    service.register();
    expect(state.syncedKeys).toEqual([TASKS_SYNC_KEY]);
  });

  it('mescla por id e updatedAt, persistindo a versão remota mais nova', async () => {
    const store = await createStore();
    await store.saveTask(task('shared', '2026-09-28T10:00:00.000Z', 'Local antigo'));
    await store.saveTask(task('local-only', '2026-09-28T10:00:00.000Z'));
    const state = new FakeMemento();
    state.values.set(TASKS_SYNC_KEY, [task('shared', '2026-09-28T11:00:00.000Z', 'Remoto novo'), task('remote-only', '2026-09-28T09:00:00.000Z')]);

    const merged = await new TaskSyncService(state, store, 'maestro', true).reconcile();

    expect(merged.map(({id}) => id).sort()).toEqual(['local-only', 'remote-only', 'shared']);
    expect((await store.getTask('shared'))?.objective).toBe('Remoto novo');
    expect((await store.getTask('remote-only'))?.id).toBe('remote-only');
  });

  it('mantém a versão local quando ela é mais nova ou empata', async () => {
    const store = await createStore();
    await store.saveTask(task('shared', '2026-09-28T12:00:00.000Z', 'Local vencedor'));
    const state = new FakeMemento();
    state.values.set(TASKS_SYNC_KEY, [task('shared', '2026-09-28T11:00:00.000Z', 'Remoto antigo')]);

    await new TaskSyncService(state, store, 'maestro', true).reconcile();

    const synchronized = state.values.get(TASKS_SYNC_KEY) as TaskRecord[];
    expect(synchronized[0]?.objective).toBe('Local vencedor');
  });

  it('remove caminhos, erros e metadados sensíveis antes da sincronização', () => {
    const sanitized = sanitizeTaskForSync(task('safe', '2026-09-28T12:00:00.000Z', 'token=abc123 executar'));
    expect(sanitized?.objective).toBe('token=[redacted] executar');
    expect(sanitized?.filesModified).toEqual([]);
    expect(sanitized?.tests?.[0]?.error).toBeUndefined();
    expect(sanitized?.metadata).toBeUndefined();
  });

  it('isola tarefas de outros projetos sem apagá-las da conta', async () => {
    const store = await createStore();
    await store.saveTask(task('local', '2026-09-28T12:00:00.000Z'));
    const other = {...task('other', '2026-09-28T12:00:00.000Z'), projectId: 'outro-projeto'};
    const state = new FakeMemento();
    state.values.set(TASKS_SYNC_KEY, [other]);

    const visible = await new TaskSyncService(state, store, 'maestro', true).reconcile();

    expect(visible.map(({id}) => id)).toEqual(['local']);
    expect((state.values.get(TASKS_SYNC_KEY) as TaskRecord[]).map(({id}) => id).sort()).toEqual(['local', 'other']);
  });
});
