import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { FileCheckpointStore } from '../src/execution/file-checkpoint-store.js';
import { ExecutionGuard } from '../src/execution/execution-guard.js';
import { TaskRecord } from '../src/execution/task-record.js';
import type { ProviderAdapter } from '../src/execution/types.js';

describe('FileCheckpointStore (P2)', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'maestro-checkpoint-test-'));
  });

  afterEach(async () => {
    if (fs.existsSync(tempDir)) {
      await fs.promises.rm(tempDir, { recursive: true, force: true });
    }
  });

  it('salva e recupera TaskRecord persistente com schema fechado', async () => {
    const store = new FileCheckpointStore(tempDir);

    const task: TaskRecord = {
      id: 'task-p2-01',
      projectId: 'gamb-maestro',
      objective: 'Validar persistencia atomica',
      conductor: 'codex',
      worker: 'antigravity',
      provider: 'google-antigravity',
      status: 'running',
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedSteps: ['P0', 'P1'],
      pendingSteps: ['P2'],
      filesModified: ['packages/core/src/execution/file-checkpoint-store.ts'],
      tests: [{ name: 'unit', passed: true }],
      blockers: [],
      resumeInstruction: 'Retomar do checkpoint P2',
    };

    await store.saveTask(task);

    // Simula reinicio criando nova instancia do store apontando para o mesmo diretorio
    const restartedStore = new FileCheckpointStore(tempDir);
    const recovered = await restartedStore.getTask('task-p2-01');

    expect(recovered).not.toBeNull();
    expect(recovered?.id).toBe('task-p2-01');
    expect(recovered?.objective).toBe('Validar persistencia atomica');
    expect(recovered?.status).toBe('running');
    expect(recovered?.completedSteps).toEqual(['P0', 'P1']);
  });

  it('rejeita campos sensiveis proibidos (prompts, tokens, segredos)', async () => {
    const store = new FileCheckpointStore(tempDir);

    const taskWithSecret = {
      id: 'task-invalid',
      projectId: 'gamb-maestro',
      objective: 'Invalido',
      conductor: 'codex',
      status: 'running',
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedSteps: [],
      pendingSteps: [],
      filesModified: [],
      rawToken: 'xyz123',
    } as unknown as TaskRecord;

    await expect(store.saveTask(taskWithSecret)).rejects.toThrow(/prohibited sensitive field/);
  });

  it('recupera estado a partir de backup quando o arquivo principal esta corrompido', async () => {
    const store = new FileCheckpointStore(tempDir);

    const task: TaskRecord = {
      id: 'task-recover',
      projectId: 'gamb-maestro',
      objective: 'Testar recuperacao',
      conductor: 'codex',
      status: 'ready',
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedSteps: [],
      pendingSteps: ['step-1'],
      filesModified: [],
    };

    // Primeiro salvamento (cria versao 1)
    await store.saveTask(task);

    // Segundo salvamento (cria backup da versao 1 e atualiza versao 2)
    task.status = 'running';
    task.completedSteps = ['step-1'];
    await store.saveTask(task);

    const mainFile = path.join(tempDir, 'task-recover.task.json');
    const bakFile = path.join(tempDir, 'task-recover.task.json.bak');

    expect(fs.existsSync(bakFile)).toBe(true);

    // Corrompe o arquivo principal truncando-o para 0 bytes
    await fs.promises.writeFile(mainFile, '', 'utf8');

    // Leitura deve recuperar do backup valido
    const recovered = await store.getTask('task-recover');
    expect(recovered).not.toBeNull();
    expect(recovered?.id).toBe('task-recover');

    // Verifica que o arquivo principal foi restaurado
    const restoredContent = await fs.promises.readFile(mainFile, 'utf8');
    expect(restoredContent.length).toBeGreaterThan(0);
  });

  it('integra com ExecutionGuard salvando checkpoints reais no disco', async () => {
    const store = new FileCheckpointStore(tempDir);
    const guard = new ExecutionGuard<string, string>(store);

    const adapter: ProviderAdapter<string, string> = {
      id: 'antigravity',
      enabled: true,
      execute: async () => 'execucao_ok',
      classifyError: () => ({ kind: 'fatal', message: 'fatal' }),
    };

    const result = await guard.run('guard-task-01', 'dados', [adapter]);

    expect(result.status).toBe('ok');

    // Recupera checkpoint persistido no disco
    const saved = await store.get('guard-task-01');
    expect(saved).not.toBeNull();
    expect(saved?.state).toBe('completed');
    expect(saved?.providerId).toBe('antigravity');
  });

  it('lista tarefas armazenadas no diretorio', async () => {
    const store = new FileCheckpointStore(tempDir);

    const taskA: TaskRecord = {
      id: 'task-a',
      projectId: 'proj',
      objective: 'A',
      conductor: 'codex',
      status: 'ready',
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedSteps: [],
      pendingSteps: [],
      filesModified: [],
    };

    const taskB: TaskRecord = {
      id: 'task-b',
      projectId: 'proj',
      objective: 'B',
      conductor: 'codex',
      status: 'completed',
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedSteps: [],
      pendingSteps: [],
      filesModified: [],
    };

    await store.saveTask(taskA);
    await store.saveTask(taskB);

    const list = await store.listTasks();
    expect(list.sort()).toEqual(['task-a', 'task-b']);
  });
});
