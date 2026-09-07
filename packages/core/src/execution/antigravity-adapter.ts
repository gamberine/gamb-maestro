import * as cp from 'node:child_process';
import * as fs from 'node:fs';
import {
  ProviderAdapter,
  ProviderFailureKind,
  RetryHint,
} from './types.js';

export interface AntigravityInput {
  prompt: string;
  model?: string;
  conversationId?: string;
  timeoutMs?: number;
  sandbox?: boolean;
}

export interface AntigravityOutput {
  text: string;
  model: string;
  conversationId?: string;
  durationMs: number;
  exitCode: number;
}

export interface AntigravityAdapterConfig {
  id?: string;
  executablePath?: string;
  defaultModel?: string;
  defaultTimeoutMs?: number;
  enabled?: boolean;
  spawnFn?: typeof cp.spawn;
}

export class AntigravityExecutionError extends Error {
  constructor(
    message: string,
    public readonly exitCode: number | null,
    public readonly stdout: string,
    public readonly stderr: string,
  ) {
    super(message);
    this.name = 'AntigravityExecutionError';
  }
}

export class AntigravityAdapter
  implements ProviderAdapter<AntigravityInput, AntigravityOutput>
{
  readonly id: string;
  readonly enabled: boolean;
  private readonly executablePath: string;
  private readonly defaultModel: string;
  private readonly defaultTimeoutMs: number;
  private readonly spawnFn: typeof cp.spawn;

  constructor(config: AntigravityAdapterConfig = {}) {
    this.id = config.id ?? 'google-antigravity';
    this.enabled = config.enabled ?? true;
    this.defaultModel = config.defaultModel ?? 'gemini-3.8-flash-low';
    this.defaultTimeoutMs = config.defaultTimeoutMs ?? 30000;
    this.spawnFn = config.spawnFn ?? cp.spawn;

    const standardPath = 'C:\\Users\\gambe\\.gemini\\bin\\agy.exe';
    if (config.executablePath) {
      this.executablePath = config.executablePath;
    } else if (process.platform === 'win32' && fs.existsSync(standardPath)) {
      this.executablePath = standardPath;
    } else {
      this.executablePath = 'agy';
    }
  }

  async execute(input: AntigravityInput): Promise<AntigravityOutput> {
    const model = input.model ?? this.defaultModel;
    const timeoutMs = input.timeoutMs ?? this.defaultTimeoutMs;

    const args: string[] = ['--print', input.prompt, '--model', model];

    if (input.conversationId) {
      args.push('--conversation', input.conversationId);
    }
    if (input.sandbox) {
      args.push('--sandbox');
    }

    const env = { ...process.env };
    delete env.ELECTRON_RUN_AS_NODE;

    const startTime = Date.now();

    return new Promise((resolve, reject) => {
      const child = this.spawnFn(this.executablePath, args, {
        env,
        shell: false,
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      let stdout = '';
      let stderr = '';
      let timedOut = false;

      const timer = setTimeout(() => {
        timedOut = true;
        child.kill('SIGINT');
        setTimeout(() => {
          if (!child.killed) {
            child.kill('SIGKILL');
          }
        }, 2000);
      }, timeoutMs);

      child.stdout?.on('data', (data) => {
        stdout += data.toString('utf8');
      });

      child.stderr?.on('data', (data) => {
        stderr += data.toString('utf8');
      });

      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        const durationMs = Date.now() - startTime;

        if (timedOut) {
          reject(
            new AntigravityExecutionError(
              `Execution timed out after ${timeoutMs}ms`,
              code,
              stdout,
              stderr,
            ),
          );
          return;
        }

        if (code !== 0) {
          const combinedMsg = (stderr || stdout || `Process exited with code ${code}`).trim();
          reject(
            new AntigravityExecutionError(
              `Antigravity CLI failed: ${combinedMsg}`,
              code,
              stdout,
              stderr,
            ),
          );
          return;
        }

        resolve({
          text: stdout.trim(),
          model,
          conversationId: input.conversationId,
          durationMs,
          exitCode: 0,
        });
      });
    });
  }

  classifyError(error: unknown): {
    kind: ProviderFailureKind;
    retry?: RetryHint;
    message: string;
  } {
    const message = error instanceof Error ? error.message : String(error);
    const lower = message.toLowerCase();

    if (
      lower.includes('rate limit') ||
      lower.includes('429') ||
      lower.includes('too many requests')
    ) {
      return {
        kind: 'rate_limited',
        retry: { retryAfterMs: 60000, reason: 'rate_limited' },
        message,
      };
    }

    if (
      lower.includes('quota') ||
      lower.includes('resource exhausted') ||
      lower.includes('limit reached')
    ) {
      return {
        kind: 'quota_exhausted',
        retry: { retryAfterMs: 300000, reason: 'quota_exhausted' },
        message,
      };
    }

    if (lower.includes('timed out') || lower.includes('timeout')) {
      return {
        kind: 'transient',
        retry: { retryAfterMs: 5000, reason: 'timeout' },
        message,
      };
    }

    if (
      lower.includes('enoent') ||
      lower.includes('not found') ||
      lower.includes('spawn')
    ) {
      return {
        kind: 'fatal',
        message: `Executable unavailable: ${message}`,
      };
    }

    return {
      kind: 'fatal',
      message,
    };
  }
}
