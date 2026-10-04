import { EventEmitter } from 'node:events';
import * as fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AntigravityAdapter,
  AntigravityInput,
  AntigravityOutput,
} from '../src/execution/antigravity-adapter.js';
import { ExecutionGuard } from '../src/execution/execution-guard.js';
import type { CheckpointStore, ExecutionCheckpoint } from '../src/execution/checkpoint.js';

class MockCheckpointStore implements CheckpointStore {
  last: ExecutionCheckpoint | null = null;
  async save<T>(checkpoint: ExecutionCheckpoint<T>): Promise<void> {
    this.last = checkpoint as ExecutionCheckpoint;
  }
  async get<T>(): Promise<ExecutionCheckpoint<T> | null> {
    return this.last as ExecutionCheckpoint<T> | null;
  }
}

function createMockSpawn(options: {
  stdoutText?: string;
  stderrText?: string;
  exitCode?: number;
  emitError?: Error;
}) {
  return ((_cmd: string, args: string[]) => {
    const child = new EventEmitter() as any;
    child.stdout = new EventEmitter();
    child.stderr = new EventEmitter();
    child.kill = () => {
      child.killed = true;
    };
    child.args = args;

    process.nextTick(() => {
      if (options.emitError) {
        child.emit('error', options.emitError);
        return;
      }
      if (options.stdoutText) {
        child.stdout.emit('data', Buffer.from(options.stdoutText, 'utf8'));
      }
      if (options.stderrText) {
        child.stderr.emit('data', Buffer.from(options.stderrText, 'utf8'));
      }
      child.emit('close', options.exitCode ?? 0);
    });

    return child;
  }) as any;
}

describe('AntigravityAdapter (P3)', () => {
  it('executa chamada e retorna envelope sanitizado via CLI simulado', async () => {
    let capturedArgs: string[] = [];
    const mockSpawn = ((cmd: string, args: string[]) => {
      capturedArgs = args;
      const child = createMockSpawn({ stdoutText: 'Resposta Antigravity teste\n' })(cmd, args);
      return child;
    }) as any;

    const adapter = new AntigravityAdapter({
      executablePath: 'mock-agy.exe',
      defaultModel: 'gemini-3.8-flash-low',
      spawnFn: mockSpawn,
    });

    const result = await adapter.execute({
      prompt: 'Explique o projeto Gamb Maestro',
      model: 'gemini-3.8-flash-low',
      conversationId: 'conv-123',
    });

    expect(result.exitCode).toBe(0);
    expect(result.text).toBe('Resposta Antigravity teste');
    expect(result.model).toBe('gemini-3.8-flash-low');
    expect(result.conversationId).toBe('conv-123');
    expect(capturedArgs).toContain('--print');
    expect(capturedArgs).toContain('Explique o projeto Gamb Maestro');
    expect(capturedArgs).toContain('--model');
    expect(capturedArgs).toContain('gemini-3.8-flash-low');
    expect(capturedArgs).toContain('--conversation');
    expect(capturedArgs).toContain('conv-123');
  });

  it('classifica erros de rate limit (429) corretamente', () => {
    const adapter = new AntigravityAdapter({ executablePath: 'agy' });
    const classification = adapter.classifyError(new Error('Rate limit exceeded: 429 Too Many Requests'));

    expect(classification.kind).toBe('rate_limited');
    expect(classification.retry?.retryAfterMs).toBe(60000);
  });

  it('classifica erros de esgotamento de quota corretamente', () => {
    const adapter = new AntigravityAdapter({ executablePath: 'agy' });
    const classification = adapter.classifyError(new Error('Resource exhausted: quota limit reached for model'));

    expect(classification.kind).toBe('quota_exhausted');
    expect(classification.retry?.retryAfterMs).toBe(300000);
  });

  it('classifica timeout como falha transiente', () => {
    const adapter = new AntigravityAdapter({ executablePath: 'agy' });
    const classification = adapter.classifyError(new Error('Execution timed out after 30000ms'));

    expect(classification.kind).toBe('transient');
    expect(classification.retry?.retryAfterMs).toBe(5000);
  });

  it('encerra uma execução travada dentro do limite configurado', async () => {
    const spawnWithoutClose = (() => {
      const child = new EventEmitter() as any;
      child.stdout = new EventEmitter();
      child.stderr = new EventEmitter();
      child.kill = () => true;
      return child;
    }) as any;
    const adapter = new AntigravityAdapter({
      executablePath: 'mock-agy.exe',
      defaultTimeoutMs: 10,
      spawnFn: spawnWithoutClose,
    });

    await expect(adapter.execute({prompt: 'teste'})).rejects.toThrow('Execution timed out after 10ms');
  }, 3000);

  it('integra com ExecutionGuard realizando failover e pausa controlada', async () => {
    const store = new MockCheckpointStore();
    const guard = new ExecutionGuard<AntigravityInput, AntigravityOutput>(store);

    const mockFailingSpawn = createMockSpawn({
      stderrText: 'quota limit reached for the current period',
      exitCode: 1,
    });

    const failingAdapter = new AntigravityAdapter({
      id: 'google-antigravity',
      executablePath: 'mock-agy.exe',
      spawnFn: mockFailingSpawn,
    });

    const result = await guard.run('task-p3-failover', { prompt: 'teste' }, [failingAdapter]);

    expect(result.status).toBe('paused');
    expect(result.providerId).toBe('google-antigravity');
    expect(store.last?.state).toBe('paused');
    expect(store.last?.retryAt).toBeTruthy();
  });

  const liveTest = process.env.GAMB_RUN_LIVE_ANTIGRAVITY_TEST === '1' ? it : it.skip;
  liveTest('executa teste real opt-in com o binario agy.exe se disponivel no sistema', async () => {
    const realAgyPath = 'C:\\Users\\gambe\\.gemini\\bin\\agy.exe';
    if (!fs.existsSync(realAgyPath)) {
      return;
    }

    const adapter = new AntigravityAdapter({
      executablePath: realAgyPath,
      defaultModel: 'gemini-3.8-flash-low',
    });

    const output = await adapter.execute({
      prompt: 'Identifique-se em uma unica frase curta. Nao altere arquivos.',
      model: 'gemini-3.8-flash-low',
      timeoutMs: 15000,
    });

    expect(output.exitCode).toBe(0);
    expect(output.text.length).toBeGreaterThan(0);
    expect(output.text.toLowerCase()).toContain('antigravity');
  }, 20000);
});
