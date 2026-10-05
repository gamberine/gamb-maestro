import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {afterEach, beforeEach, describe, expect, it} from 'vitest';
import {
  buildContextEnvelope,
  FileContextStateStore,
  decideContextBudget,
  normalizeErrorFingerprint,
  renderContextEnvelope,
  type ContextCapsule,
} from '../src/index.js';

describe('context continuity', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'maestro-context-'));
  });

  afterEach(async () => {
    await fs.promises.rm(tempDir, {recursive: true, force: true});
  });

  it('gera envelope incremental sanitizado sem reler conversa completa', () => {
    const capsule: ContextCapsule = {
      schemaVersion: '1.0.1', capsuleId: 'cap-envelope', taskId: 'task-envelope', projectId: 'maestro', sequence: 1,
      objective: 'Continuar implantação token=segredo', acceptanceCriteria: ['Build aprovado'], activeConstraints: ['Sem publicação'], decisions: [], completedSteps: [], pendingSteps: ['Executar teste'], nextAction: 'Executar teste', files: [{path: 'packages/core/src/index.ts', contentHash: 'abc', purpose: 'Exportações', validatedAt: '2026-10-04T00:00:00.000Z'}], validations: [], blockers: [], errorKnowledgeRefs: [], providerLineage: ['codex'], estimatedTokens: 100, invalidationKeys: [], createdAt: '2026-10-04T00:00:00.000Z',
    };
    const envelope = buildContextEnvelope({capsule, executionId: 'exec-1', expectedOutput: 'Diff e testes'});
    expect(envelope.objective).toContain('token=[REMOVIDO]');
    expect(envelope.selectedReferences).toHaveLength(1);
    expect(envelope.estimatedTokens).toBeGreaterThan(0);
    expect(renderContextEnvelope(envelope)).toContain('Não releia a conversa completa');
  });

  it('autoriza unidade limitada com reserva comprovada', () => {
    expect(decideContextBudget({
      contextWindowTokens: 32_000,
      envelopeTokens: 8_000,
      reservedOutputTokens: 4_000,
      reservedReasoningTokens: 4_000,
      reservedContinuityTokens: 2_000,
      quotaRemainingRatio: 0.75,
      evidenceSource: 'measured',
    })).toEqual({
      status: 'safe_to_start',
      confidence: 'bounded',
      reason: 'within_budget',
      availableInputTokens: 22_000,
      requiredTokens: 18_000,
    });
  });

  it('preserva reserva critica e nao inventa medicao', () => {
    expect(decideContextBudget({
      contextWindowTokens: 32_000,
      envelopeTokens: 4_000,
      reservedOutputTokens: 4_000,
      reservedReasoningTokens: 2_000,
      reservedContinuityTokens: 2_000,
      evidenceSource: 'manual',
    }).status).toBe('hold');

    expect(decideContextBudget({
      contextWindowTokens: 32_000,
      envelopeTokens: 4_000,
      reservedOutputTokens: 4_000,
      reservedReasoningTokens: 2_000,
      reservedContinuityTokens: 2_000,
      quotaRemainingRatio: 0.02,
      evidenceSource: 'official',
    }).reason).toBe('critical_quota');
  });

  it('salva capsulas versionadas e recupera a mais recente', async () => {
    const store = new FileContextStateStore(tempDir);
    const base: ContextCapsule = {
      schemaVersion: '1.0.1',
      capsuleId: 'capsule-1',
      taskId: 'task-1',
      projectId: 'gamb-maestro',
      sequence: 1,
      objective: 'Implementar continuidade',
      acceptanceCriteria: ['teste aprovado'],
      activeConstraints: ['sem segredos'],
      decisions: [],
      completedSteps: [],
      pendingSteps: ['implementar'],
      nextAction: 'implementar contratos',
      files: [],
      validations: [],
      blockers: [],
      errorKnowledgeRefs: [],
      providerLineage: ['codex'],
      estimatedTokens: 250,
      invalidationKeys: ['git:abc'],
      createdAt: new Date().toISOString(),
    };
    await store.saveCapsule(base);
    await store.saveCapsule({...base, capsuleId: 'capsule-2', sequence: 2, parentCapsuleId: 'capsule-1'});
    expect((await store.latestCapsule('task-1'))?.capsuleId).toBe('capsule-2');
  });

  it('deduplica aprendizado pela assinatura da estrategia', async () => {
    const store = new FileContextStateStore(tempDir);
    const now = new Date().toISOString();
    const entry = store.createError({
      projectId: 'gamb-maestro',
      operation: 'compilar',
      environment: 'windows',
      failureClass: 'typescript',
      symptom: 'tipo incompativel',
      sanitizedEvidence: ['TS2322'],
      failedStrategyHash: 'strategy-a',
      failedStrategySummary: 'alteracao direta',
      causeConfidence: 0.9,
      lesson: 'usar contrato versionado',
      prohibitedRetry: 'nao repetir alteracao direta',
      nextStrategyConstraints: ['validar tipos primeiro'],
      cleanupVerified: true,
      status: 'active',
      firstSeenAt: now,
      lastSeenAt: now,
    });
    expect(entry.fingerprint).toBe(normalizeErrorFingerprint(entry));
    await store.saveError(entry);
    await store.saveError({...entry, errorId: 'novo-id', lastSeenAt: new Date(Date.now() + 1000).toISOString()});
    expect((await store.getError(entry.fingerprint))?.errorId).toBe(entry.errorId);
  });
});
