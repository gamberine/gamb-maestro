import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {DelegatedCycleRunner, FileCheckpointStore, type DelegatedWorkUnit} from '../src/index.js';

describe('DelegatedCycleRunner security policy', () => {
  let root: string;
  let runner: DelegatedCycleRunner;
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'maestro-runner-policy-'));
    runner = new DelegatedCycleRunner({checkpointStore: new FileCheckpointStore(join(root, 'checkpoints'))});
  });
  afterEach(async () => rm(root, {recursive: true, force: true}));

  function unit(overrides: Partial<DelegatedWorkUnit> = {}): DelegatedWorkUnit {
    return {
      taskId: 'secure-task', projectId: 'project', objective: 'teste', conductor: 'codex',
      providerId: 'ollama', authorizedProviderIds: ['ollama'], transport: 'ollama_http',
      allowedTransports: ['ollama_http'], allowPaidProviders: false,
      workspacePath: root, scope: {allowedPaths: ['src/**']}, budget: {},
      steps: [{id: 'one', description: 'one', targetFiles: ['src/a.ts'], action: 'create'}],
      ...overrides,
    };
  }
  const handlers = () => ({workerExecutor: vi.fn(async () => {}), conductorReview: vi.fn(async () => ({approved: true}))});

  const deniedCases: Array<[Partial<DelegatedWorkUnit>, string]> = [
    [{authorizedProviderIds: []}, 'provider_authorization_required'],
    [{allowedTransports: []}, 'transport_authorization_required'],
    [{transport: undefined}, 'transport_required'],
  ];
  it.each(deniedCases)('pausa antes do worker quando a autorização está ausente', async (override, reason) => {
    const controlled = handlers();
    const result = await runner.runCycle(unit(override), controlled);
    expect(result).toMatchObject({status: 'paused', conductorAccepted: false});
    expect(result.reason).toContain(reason);
    expect(controlled.workerExecutor).not.toHaveBeenCalled();
  });

  it('exige consentimento explícito para provider pago', async () => {
    const controlled = handlers();
    const result = await runner.runCycle(unit({providerId: 'deepseek', authorizedProviderIds: ['deepseek'], transport: 'openai_http', allowedTransports: ['openai_http']}), controlled);
    expect(result.reason).toContain('paid_consent_required');
    expect(controlled.workerExecutor).not.toHaveBeenCalled();
  });

  it('não classifica o transporte Ollama local do DeepSeek como API paga', async () => {
    const controlled = handlers();
    const result = await runner.runCycle(unit({providerId: 'deepseek', authorizedProviderIds: ['deepseek'], transport: 'ollama_http', allowedTransports: ['ollama_http']}), controlled);
    expect(result.status).toBe('completed');
    expect(controlled.workerExecutor).toHaveBeenCalledOnce();
  });

  it('exige callback de revisão antes mesmo de executar o worker', async () => {
    const workerExecutor = vi.fn(async () => {});
    const result = await runner.runCycle(unit(), {workerExecutor});
    expect(result.reason).toBe('conductor_review_required');
    expect(workerExecutor).not.toHaveBeenCalled();
  });
});
