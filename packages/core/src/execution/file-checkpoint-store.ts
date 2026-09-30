import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  CheckpointStore,
  ExecutionCheckpoint,
} from './checkpoint.js';
import {
  TaskRecord,
  validateTaskRecord,
} from './task-record.js';

export class FileCheckpointStore implements CheckpointStore {
  constructor(private readonly baseDir: string) {}

  private sanitizeId(id: string): string {
    const cleaned = id.replace(/[^a-zA-Z0-9_-]/g, '_');
    if (!cleaned) {
      throw new Error('Invalid identifier for checkpoint storage');
    }
    return cleaned;
  }

  private getCheckpointPath(taskId: string): string {
    return path.join(this.baseDir, `${this.sanitizeId(taskId)}.checkpoint.json`);
  }

  private getTaskPath(taskId: string): string {
    return path.join(this.baseDir, `${this.sanitizeId(taskId)}.task.json`);
  }

  private async ensureDir(): Promise<void> {
    await fs.promises.mkdir(this.baseDir, { recursive: true });
  }

  private async writeAtomic(filePath: string, content: string): Promise<void> {
    await this.ensureDir();
    const tmpPath = `${filePath}.tmp.${Date.now()}.${Math.random().toString(36).slice(2)}`;
    const bakPath = `${filePath}.bak`;

    await fs.promises.writeFile(tmpPath, content, 'utf8');

    if (fs.existsSync(filePath)) {
      try {
        await fs.promises.copyFile(filePath, bakPath);
      } catch {
        // Ignora erro de backup para nao impedir escrita atomica
      }
    }

    await fs.promises.rename(tmpPath, filePath);
  }

  private async readWithRecovery(filePath: string): Promise<string | null> {
    const bakPath = `${filePath}.bak`;

    if (fs.existsSync(filePath)) {
      try {
        const raw = await fs.promises.readFile(filePath, 'utf8');
        if (raw.trim().length > 0) {
          JSON.parse(raw);
          return raw;
        }
      } catch {
        // Arquivo corrompido ou truncado; tenta recuperar do backup
      }
    }

    if (fs.existsSync(bakPath)) {
      try {
        const bakRaw = await fs.promises.readFile(bakPath, 'utf8');
        if (bakRaw.trim().length > 0) {
          JSON.parse(bakRaw);
          // Restaura arquivo principal a partir do backup valido
          await fs.promises.copyFile(bakPath, filePath);
          return bakRaw;
        }
      } catch {
        // Backup tambem corrompido
      }
    }

    return null;
  }

  async save<T>(checkpoint: ExecutionCheckpoint<T>): Promise<void> {
    const filePath = this.getCheckpointPath(checkpoint.taskId);
    const serialized = JSON.stringify(checkpoint, null, 2);
    await this.writeAtomic(filePath, serialized);
  }

  async get<T>(taskId: string): Promise<ExecutionCheckpoint<T> | null> {
    const filePath = this.getCheckpointPath(taskId);
    const raw = await this.readWithRecovery(filePath);
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as ExecutionCheckpoint<T>;
  }

  async saveTask(task: TaskRecord): Promise<void> {
    const validated = validateTaskRecord(task);
    const filePath = this.getTaskPath(validated.id);
    const serialized = JSON.stringify(validated, null, 2);
    await this.writeAtomic(filePath, serialized);
  }

  async getTask(taskId: string): Promise<TaskRecord | null> {
    const filePath = this.getTaskPath(taskId);
    const raw = await this.readWithRecovery(filePath);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as unknown;
    return validateTaskRecord(parsed);
  }

  async listTasks(): Promise<string[]> {
    await this.ensureDir();
    const entries = await fs.promises.readdir(this.baseDir);
    const taskFiles = entries.filter((file) => file.endsWith('.task.json'));
    return taskFiles.map((file) => file.replace(/\.task\.json$/, ''));
  }
}
