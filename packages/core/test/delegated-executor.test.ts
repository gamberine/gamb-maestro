import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import * as fs from 'node:fs';
import * as path from 'node:path';
import * as os from 'node:os';
import {
  FileCheckpointStore,
  WorkspaceLeaseManager,
  StagingSandbox,
  DelegatedCycleRunner,
  DelegatedWorkUnit,
  DelegatedStep,
  OutOfScopeError,
  LeaseConflictError,
  AntigravityAdapter,
} from '../src/index.js';

describe('DelegatedCycleRunner & P4 Requirements', () => {
  let tempBaseDir: string;
  let workspaceDir: string;
  let checkpointDir: string;
  let checkpointStore: FileCheckpointStore;
  let leaseManager: WorkspaceLeaseManager;
  let runner: DelegatedCycleRunner;

  beforeEach(async () => {
    tempBaseDir = path.join(os.tmpdir(), `maestro_test_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    workspaceDir = path.join(tempBaseDir, 'workspace');
    checkpointDir = path.join(tempBaseDir, 'checkpoints');

    await fs.promises.mkdir(workspaceDir, { recursive: true });
    await fs.promises.mkdir(checkpointDir, { recursive: true });

    checkpointStore = new FileCheckpointStore(checkpointDir);
    leaseManager = new WorkspaceLeaseManager();
    runner = new DelegatedCycleRunner({ checkpointStore, leaseManager });
  });

  afterEach(async () => {
    try {
      await fs.promises.rm(tempBaseDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup error
    }
  });

  it('1. rejeita tarefa fora do escopo autorizado antes de qualquer execucao', async () => {
    // Attempting to touch forbidden .env file
    const unitWithForbidden: DelegatedWorkUnit = {
      taskId: 'task-scope-forbidden',
      projectId: 'proj-test',
      objective: 'Tenta ler segredos',
      conductor: 'codex',
      providerId: 'google-antigravity',
      authorizedProviderIds: ['google-antigravity'],
      transport: 'cli',
      allowedTransports: ['cli'],
      workspacePath: workspaceDir,
      scope: {
        allowedPaths: ['src/**'],
        forbiddenPatterns: ['.env*', '.git/**'],
      },
      budget: { maxAttempts: 2, timeoutMs: 5000 },
      steps: [
        {
          id: 'step-1',
          description: 'Acessa .env.local',
          targetFiles: ['.env.local'],
          action: 'modify',
        },
      ],
    };

    let workerCalled = false;
    const result = await runner.runCycle(unitWithForbidden, {
      workerExecutor: async () => {
        workerCalled = true;
      },
      conductorReview: async () => ({approved: true}),
    });

    expect(result.status).toBe('rejected');
    expect(result.reason).toContain('out_of_scope');
    expect(result.conductorAccepted).toBe(false);
    expect(workerCalled).toBe(false);
  });

  it('2. rejeita caminho fora de allowedPaths no sandbox', async () => {
    const sandbox = new StagingSandbox(
      workspaceDir,
      'task-sandbox-scope',
      { allowedPaths: ['src/allowed.ts'] },
      path.join(tempBaseDir, 'stage'),
    );

    await expect(
      sandbox.writeStagedFile('outside/forbidden.ts', 'console.log(1)'),
    ).rejects.toThrow(OutOfScopeError);
  });

  it('3. rejeita concorrencia duplicada por workspace ou provider ativo', async () => {
    const unitA: DelegatedWorkUnit = {
      taskId: 'task-concurrent-a',
      projectId: 'proj-test',
      objective: 'Tarefa A longa',
      conductor: 'codex',
      providerId: 'google-antigravity',
      authorizedProviderIds: ['google-antigravity'], transport: 'cli', allowedTransports: ['cli'],
      workspacePath: workspaceDir,
      scope: { allowedPaths: ['src/**'] },
      budget: { maxAttempts: 2, timeoutMs: 10000 },
      steps: [{ id: 's1', description: 'Step 1', targetFiles: ['src/a.ts'], action: 'create' }],
    };

    const unitB: DelegatedWorkUnit = {
      taskId: 'task-concurrent-b',
      projectId: 'proj-test',
      objective: 'Tarefa B conflitante no mesmo workspace',
      conductor: 'codex',
      providerId: 'google-antigravity',
      authorizedProviderIds: ['google-antigravity'], transport: 'cli', allowedTransports: ['cli'],
      workspacePath: workspaceDir,
      scope: { allowedPaths: ['src/**'] },
      budget: { maxAttempts: 2, timeoutMs: 10000 },
      steps: [{ id: 's1', description: 'Step 1', targetFiles: ['src/b.ts'], action: 'create' }],
    };

    // Acquire lease for task A manually to simulate running task
    const leaseA = await leaseManager.acquire('task-concurrent-a', workspaceDir, 'google-antigravity', 5000);

    // Runner should reject task B due to active lease
    const resultB = await runner.runCycle(unitB, {
      workerExecutor: async () => {},
      conductorReview: async () => ({approved: true}),
    });

    expect(resultB.status).toBe('rejected');
    expect(resultB.reason).toContain('concurrency_conflict');

    await leaseManager.release(leaseA);
  });

  it('4. rejeita execucao quando limite de tentativas do orcamento for atingido', async () => {
    const taskId = 'task-budget-limit';

    // Seed task with 2 prior attempts
    await checkpointStore.saveTask({
      id: taskId,
      projectId: 'proj-test',
      objective: 'Tarefa repetida',
      conductor: 'codex',
      status: 'failed',
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedSteps: [],
      pendingSteps: ['s1'],
      filesModified: [],
      metadata: { attemptCount: 2 },
    });

    const unit: DelegatedWorkUnit = {
      taskId,
      projectId: 'proj-test',
      objective: 'Tarefa repetida',
      conductor: 'codex',
      providerId: 'google-antigravity',
      authorizedProviderIds: ['google-antigravity'], transport: 'cli', allowedTransports: ['cli'],
      workspacePath: workspaceDir,
      scope: { allowedPaths: ['src/**'] },
      budget: { maxAttempts: 2 }, // Limit is 2; 3rd attempt should be blocked
      steps: [{ id: 's1', description: 'Step 1', targetFiles: ['src/task.ts'], action: 'create' }],
    };

    const result = await runner.runCycle(unit, {
      workerExecutor: async () => {},
      conductorReview: async () => ({approved: true}),
    });

    expect(result.status).toBe('rejected');
    expect(result.reason).toContain('budget_limit_exceeded');

    const updated = await checkpointStore.getTask(taskId);
    expect(updated?.status).toBe('blocked');
  });

  it('5. retoma apos interrupcao sem repetir efeitos de etapas ja concluidas', async () => {
    const taskId = 'task-resume-idempotent';

    // Seed task where step 1 was already completed
    await checkpointStore.saveTask({
      id: taskId,
      projectId: 'proj-test',
      objective: 'Tarefa com duas etapas',
      conductor: 'codex',
      status: 'paused',
      startedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      completedSteps: ['step-1'],
      pendingSteps: ['step-2'],
      filesModified: ['src/step1.ts'],
      metadata: { attemptCount: 1 },
    });

    const unit: DelegatedWorkUnit = {
      taskId,
      projectId: 'proj-test',
      objective: 'Tarefa com duas etapas',
      conductor: 'codex',
      providerId: 'google-antigravity',
      authorizedProviderIds: ['google-antigravity'], transport: 'cli', allowedTransports: ['cli'],
      workspacePath: workspaceDir,
      scope: { allowedPaths: ['src/**'] },
      budget: { maxAttempts: 5 },
      steps: [
        { id: 'step-1', description: 'Primeira etapa', targetFiles: ['src/step-1.ts'], action: 'create' },
        { id: 'step-2', description: 'Segunda etapa', targetFiles: ['src/step-2.ts'], action: 'create' },
      ],
    };

    const executedSteps: string[] = [];

    const result = await runner.runCycle(unit, {
      workerExecutor: async (step, sandbox) => {
        executedSteps.push(step.id);
        await sandbox.writeStagedFile(step.targetFiles[0] ?? `src/${step.id}.ts`, `// Content for ${step.id}`);
      },
      conductorReview: async () => ({approved: true}),
    });

    expect(result.status).toBe('completed');
    expect(result.conductorAccepted).toBe(true);

    // Step 1 MUST NOT be re-executed!
    expect(executedSteps).toEqual(['step-2']);
    expect(result.completedSteps).toEqual(['step-1', 'step-2']);

    // Check target workspace contains step-2.ts
    const step2Path = path.join(workspaceDir, 'src/step-2.ts');
    expect(fs.existsSync(step2Path)).toBe(true);
  });

  it('6. isolamento em staging, revisao de diff e aprovacao pelo condutor Codex', async () => {
    const taskId = 'task-diff-approval';

    // Setup initial file in workspace
    const origFile = path.join(workspaceDir, 'src/calc.ts');
    await fs.promises.mkdir(path.dirname(origFile), { recursive: true });
    await fs.promises.writeFile(origFile, 'export function add(a: number, b: number) {\n  return 0;\n}\n', 'utf8');

    const unit: DelegatedWorkUnit = {
      taskId,
      projectId: 'proj-test',
      objective: 'Corrigir funcao add',
      conductor: 'codex',
      providerId: 'google-antigravity',
      authorizedProviderIds: ['google-antigravity'], transport: 'cli', allowedTransports: ['cli'],
      workspacePath: workspaceDir,
      scope: { allowedPaths: ['src/calc.ts'] },
      budget: { maxAttempts: 3 },
      steps: [
        {
          id: 'step-fix',
          description: 'Corrige implementacao de add',
          targetFiles: ['src/calc.ts'],
          action: 'modify',
        },
      ],
    };

    let conductorReviewed = false;

    const result = await runner.runCycle(unit, {
      workerExecutor: async (step, sandbox) => {
        // Staged modification
        await sandbox.writeStagedFile('src/calc.ts', 'export function add(a: number, b: number) {\n  return a + b;\n}\n');
      },
      conductorReview: async (diffSummary, workUnit) => {
        conductorReviewed = true;
        expect(diffSummary.totalFilesChanged).toBe(1);
        expect(diffSummary.files[0]?.relativePath).toBe('src/calc.ts');
        expect(diffSummary.files[0]?.kind).toBe('modified');
        expect(diffSummary.files[0]?.proposedContent).toContain('return a + b');
        return { approved: true };
      },
    });

    expect(conductorReviewed).toBe(true);
    expect(result.status).toBe('completed');
    expect(result.conductorAccepted).toBe(true);

    // Verify change was applied to target workspace
    const updatedContent = await fs.promises.readFile(origFile, 'utf8');
    expect(updatedContent).toContain('return a + b');

    // Verify task record in checkpoint store
    const storedTask = await checkpointStore.getTask(taskId);
    expect(storedTask?.status).toBe('completed');
    expect(storedTask?.conductor).toBe('codex');
    expect(storedTask?.filesModified).toContain('src/calc.ts');
  });

  it('7. rejeicao de diff pelo condutor mantem workspace original intacto', async () => {
    const taskId = 'task-diff-rejected';

    const origFile = path.join(workspaceDir, 'src/important.ts');
    await fs.promises.mkdir(path.dirname(origFile), { recursive: true });
    await fs.promises.writeFile(origFile, 'export const STABLE = true;\n', 'utf8');

    const unit: DelegatedWorkUnit = {
      taskId,
      projectId: 'proj-test',
      objective: 'Mudanca duvidosa',
      conductor: 'codex',
      providerId: 'google-antigravity',
      authorizedProviderIds: ['google-antigravity'], transport: 'cli', allowedTransports: ['cli'],
      workspacePath: workspaceDir,
      scope: { allowedPaths: ['src/important.ts'] },
      budget: { maxAttempts: 2 },
      steps: [
        {
          id: 'step-breaking',
          description: 'Muda STABLE para false',
          targetFiles: ['src/important.ts'],
          action: 'modify',
        },
      ],
    };

    const result = await runner.runCycle(unit, {
      workerExecutor: async (step, sandbox) => {
        await sandbox.writeStagedFile('src/important.ts', 'export const STABLE = false;\n');
      },
      conductorReview: async (diffSummary) => {
        // Conductor rejects this change!
        return {
          approved: false,
          reason: 'Mudanca rejeitada pelo condutor: quebra contrato de estabilidade',
        };
      },
    });

    expect(result.status).toBe('rejected');
    expect(result.conductorAccepted).toBe(false);
    expect(result.reason).toContain('Mudanca rejeitada pelo condutor');

    // Original workspace MUST remain 100% unchanged!
    const unchanged = await fs.promises.readFile(origFile, 'utf8');
    expect(unchanged).toBe('export const STABLE = true;\n');

    const storedTask = await checkpointStore.getTask(taskId);
    expect(storedTask?.status).toBe('paused');
    expect(storedTask?.blockers?.[0]).toContain('Mudanca rejeitada pelo condutor');
  });

  it('8. integracao com AntigravityAdapter para delegacao controlada', async () => {
    const adapter = new AntigravityAdapter();
    const taskId = 'task-antigravity-delegated';

    const unit: DelegatedWorkUnit = {
      taskId,
      projectId: 'proj-test',
      objective: 'Gerar modulo utilitario atraves do worker Antigravity',
      conductor: 'codex',
      providerId: adapter.id,
      authorizedProviderIds: [adapter.id], transport: 'cli', allowedTransports: ['cli'],
      workspacePath: workspaceDir,
      scope: { allowedPaths: ['src/helper.ts'] },
      budget: { maxAttempts: 2, timeoutMs: 15000 },
      steps: [
        {
          id: 'step-gen',
          description: 'Cria helper utilitario',
          targetFiles: ['src/helper.ts'],
          action: 'create',
        },
      ],
    };

    const result = await runner.runCycle(unit, {
      workerExecutor: async (step, sandbox) => {
        // Worker outputs sanitized code into staging
        const generatedCode = 'export function helper(): string { return "ok"; }\n';
        await sandbox.writeStagedFile('src/helper.ts', generatedCode);
      },
      conductorReview: async (diffSummary) => {
        expect(diffSummary.files[0]?.relativePath).toBe('src/helper.ts');
        return { approved: true };
      },
    });

    expect(result.status).toBe('completed');
    expect(result.conductorAccepted).toBe(true);

    const helperContent = await fs.promises.readFile(path.join(workspaceDir, 'src/helper.ts'), 'utf8');
    expect(helperContent).toContain('export function helper');

    // Persistence inspection: no sensitive leaked fields
    const taskRecord = await checkpointStore.getTask(taskId);
    expect(taskRecord?.conductor).toBe('codex');
    expect(taskRecord?.worker).toBe('google-antigravity');
    expect(taskRecord?.status).toBe('completed');
    const recordObj = taskRecord as unknown as Record<string, unknown>;
    expect(recordObj.prompt).toBeUndefined();
    expect(recordObj.response).toBeUndefined();
    expect(recordObj.token).toBeUndefined();
  });
});
