import {createHash, randomUUID} from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {readJsonWithRecovery, sanitizeStorageId, writeJsonAtomic} from '../state/atomic-json-file.js';
import type {ContextCapsule, ErrorKnowledgeEntry} from './types.js';

function asObject(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null) throw new Error('context_state_invalid');
  return value as Record<string, unknown>;
}

export function validateContextCapsule(value: unknown): ContextCapsule {
  const item = asObject(value);
  if (item.schemaVersion !== '1.0.1') throw new Error('context_capsule_schema_invalid');
  for (const key of ['capsuleId', 'taskId', 'projectId', 'objective', 'nextAction', 'createdAt']) {
    if (typeof item[key] !== 'string' || !(item[key] as string).trim()) throw new Error(`context_capsule_${key}_invalid`);
  }
  if (!Number.isInteger(item.sequence) || Number(item.sequence) < 0) throw new Error('context_capsule_sequence_invalid');
  if (!Number.isFinite(item.estimatedTokens) || Number(item.estimatedTokens) < 0) throw new Error('context_capsule_tokens_invalid');
  return item as unknown as ContextCapsule;
}

export function normalizeErrorFingerprint(input: {
  operation: string;
  environment: string;
  failureClass: string;
  symptom: string;
  failedStrategyHash: string;
}): string {
  const normalized = [input.operation, input.environment, input.failureClass, input.symptom, input.failedStrategyHash]
    .map((part) => part.trim().toLowerCase().replace(/\s+/g, ' '))
    .join('|');
  return createHash('sha256').update(normalized).digest('hex');
}

export function validateErrorKnowledge(value: unknown): ErrorKnowledgeEntry {
  const item = asObject(value);
  if (item.schemaVersion !== '1.0.1') throw new Error('error_knowledge_schema_invalid');
  for (const key of ['errorId', 'fingerprint', 'projectId', 'operation', 'failureClass', 'failedStrategyHash']) {
    if (typeof item[key] !== 'string' || !(item[key] as string).trim()) throw new Error(`error_knowledge_${key}_invalid`);
  }
  if (typeof item.causeConfidence !== 'number' || item.causeConfidence < 0 || item.causeConfidence > 1) {
    throw new Error('error_knowledge_confidence_invalid');
  }
  return item as unknown as ErrorKnowledgeEntry;
}

export class FileContextStateStore {
  constructor(private readonly baseDir: string) {}

  private capsulePath(taskId: string, capsuleId: string): string {
    return path.join(this.baseDir, 'contexts', sanitizeStorageId(taskId), `${sanitizeStorageId(capsuleId)}.json`);
  }

  private errorPath(fingerprint: string): string {
    return path.join(this.baseDir, 'errors', `${sanitizeStorageId(fingerprint)}.json`);
  }

  async saveCapsule(capsule: ContextCapsule): Promise<void> {
    const validated = validateContextCapsule(capsule);
    await writeJsonAtomic(this.capsulePath(validated.taskId, validated.capsuleId), validated);
  }

  async getCapsule(taskId: string, capsuleId: string): Promise<ContextCapsule | null> {
    return readJsonWithRecovery(this.capsulePath(taskId, capsuleId), validateContextCapsule);
  }

  async latestCapsule(taskId: string): Promise<ContextCapsule | null> {
    const directory = path.join(this.baseDir, 'contexts', sanitizeStorageId(taskId));
    if (!fs.existsSync(directory)) return null;
    const files = (await fs.promises.readdir(directory)).filter((file) => file.endsWith('.json'));
    const capsules = (await Promise.all(files.map((file) => readJsonWithRecovery(path.join(directory, file), validateContextCapsule))))
      .filter((item): item is ContextCapsule => item !== null);
    return capsules.sort((left, right) => right.sequence - left.sequence)[0] ?? null;
  }

  async saveError(entry: ErrorKnowledgeEntry): Promise<void> {
    const validated = validateErrorKnowledge(entry);
    const existing = await this.getError(validated.fingerprint);
    await writeJsonAtomic(this.errorPath(validated.fingerprint), existing ? {
      ...validated,
      errorId: existing.errorId,
      firstSeenAt: existing.firstSeenAt,
    } : validated);
  }

  async getError(fingerprint: string): Promise<ErrorKnowledgeEntry | null> {
    return readJsonWithRecovery(this.errorPath(fingerprint), validateErrorKnowledge);
  }

  createError(input: Omit<ErrorKnowledgeEntry, 'schemaVersion' | 'errorId' | 'fingerprint'>): ErrorKnowledgeEntry {
    return {
      ...input,
      schemaVersion: '1.0.1',
      errorId: randomUUID(),
      fingerprint: normalizeErrorFingerprint(input),
    };
  }
}
