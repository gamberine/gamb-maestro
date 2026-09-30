import {
  DelegatedCycleResult,
  DelegatedStep,
  DelegatedWorkUnit,
  ConductorReviewResult,
  StagedDiffSummary,
} from './delegated-types.js';
import { WorkspaceLeaseManager, LeaseConflictError } from './workspace-lease-manager.js';
import { StagingSandbox, OutOfScopeError } from './staging-sandbox.js';
import { FileCheckpointStore } from './file-checkpoint-store.js';
import { TaskRecord, TaskTestSummary } from './task-record.js';
import {INITIAL_PROVIDER_CATALOG, type ProviderDescriptor} from '../providers/catalog.js';

export interface DelegatedCycleHandlers {
  /**
   * Worker step execution function. Performs modifications only within the staging sandbox.
   */
  readonly workerExecutor: (step: DelegatedStep, sandbox: StagingSandbox) => Promise<void>;

  /**
   * Conductor (Codex) review callback. Must explicitly review diff before any integration.
   */
  readonly conductorReview?: (
    diff: StagedDiffSummary,
    unit: DelegatedWorkUnit,
  ) => Promise<ConductorReviewResult>;

  /**
   * Optional automated tests or checks to verify the staged changes before conductor acceptance.
   */
  readonly testRunner?: (
    unit: DelegatedWorkUnit,
    sandbox: StagingSandbox,
  ) => Promise<TaskTestSummary[]>;
}

export class DelegatedCycleRunner {
  private readonly leaseManager: WorkspaceLeaseManager;
  private readonly checkpointStore: FileCheckpointStore;
  private readonly providers: Map<string, ProviderDescriptor>;

  constructor(options: {
    checkpointStore: FileCheckpointStore;
    leaseManager?: WorkspaceLeaseManager;
    providers?: readonly ProviderDescriptor[];
  }) {
    this.checkpointStore = options.checkpointStore;
    this.leaseManager = options.leaseManager ?? new WorkspaceLeaseManager();
    this.providers = new Map((options.providers ?? INITIAL_PROVIDER_CATALOG).map((provider) => [provider.id, provider]));
  }

  get leases(): WorkspaceLeaseManager {
    return this.leaseManager;
  }

  async runCycle(
    unit: DelegatedWorkUnit,
    handlers: DelegatedCycleHandlers,
  ): Promise<DelegatedCycleResult> {
    const startTime = Date.now();

    const provider = this.providers.get(unit.providerId);
    const pause = (reason: string): DelegatedCycleResult => ({
      taskId: unit.taskId,
      status: 'paused',
      reason,
      conductorAccepted: false,
      completedSteps: [],
      pendingSteps: unit.steps.map((step) => step.id),
      filesModified: [],
      durationMs: Date.now() - startTime,
    });

    if (!provider) return pause(`provider_not_registered: ${unit.providerId}`);
    if (!unit.authorizedProviderIds?.includes(unit.providerId)) {
      return pause(`provider_authorization_required: ${unit.providerId}`);
    }
    const paidExecution = provider.costClass === 'paid_api' && unit.transport !== 'ollama_http';
    if (paidExecution && unit.allowPaidProviders !== true) {
      return pause(`paid_consent_required: ${unit.providerId}`);
    }
    if (!unit.transport) return pause(`transport_required: ${unit.providerId}`);
    if (!provider.transports?.includes(unit.transport)) {
      return pause(`provider_transport_not_supported: ${unit.providerId}:${unit.transport}`);
    }
    if (!unit.allowedTransports?.includes(unit.transport)) {
      return pause(`transport_authorization_required: ${unit.transport}`);
    }
    if (!handlers.conductorReview) {
      return pause('conductor_review_required');
    }

    // 1. Scope pre-validation
    const forbidden = unit.scope.forbiddenPatterns ?? [
      '.env*',
      '.git/**',
      '**/*.pem',
      '**/*.key',
      '**/secrets.*',
      '**/credentials.*',
    ];

    for (const step of unit.steps) {
      for (const target of step.targetFiles) {
        const norm = target.replace(/\\/g, '/').replace(/^\/+/, '');

        // Check forbidden patterns
        for (const pattern of forbidden) {
          if (this.matchPattern(norm, pattern)) {
            return {
              taskId: unit.taskId,
              status: 'rejected',
              reason: `out_of_scope: target '${target}' matches forbidden pattern '${pattern}'`,
              conductorAccepted: false,
              completedSteps: [],
              pendingSteps: unit.steps.map((s) => s.id),
              filesModified: [],
              durationMs: Date.now() - startTime,
            };
          }
        }

        // Check allowed paths
        if (unit.scope.allowedPaths && unit.scope.allowedPaths.length > 0) {
          const allowed = unit.scope.allowedPaths.some((p) =>
            this.matchPattern(norm, p.replace(/\\/g, '/').replace(/^\/+/, '')),
          );
          if (!allowed) {
            return {
              taskId: unit.taskId,
              status: 'rejected',
              reason: `out_of_scope: target '${target}' is not in allowedPaths`,
              conductorAccepted: false,
              completedSteps: [],
              pendingSteps: unit.steps.map((s) => s.id),
              filesModified: [],
              durationMs: Date.now() - startTime,
            };
          }
        }
      }
    }

    // 2. Lease acquisition (Concurrency lock on workspace and provider)
    let lease;
    try {
      lease = await this.leaseManager.acquire(
        unit.taskId,
        unit.workspacePath,
        unit.providerId,
        unit.budget.timeoutMs ?? 30000,
      );
    } catch (err) {
      if (err instanceof LeaseConflictError) {
        return {
          taskId: unit.taskId,
          status: 'rejected',
          reason: `concurrency_conflict: ${err.message}`,
          conductorAccepted: false,
          completedSteps: [],
          pendingSteps: unit.steps.map((s) => s.id),
          filesModified: [],
          durationMs: Date.now() - startTime,
        };
      }
      throw err;
    }

    const sandbox = new StagingSandbox(
      unit.workspacePath,
      unit.taskId,
      unit.scope,
    );

    try {
      // 3. Resume inspection & budget check
      const existingTask = await this.checkpointStore.getTask(unit.taskId);
      const priorAttempts = Number(existingTask?.metadata?.attemptCount ?? 0);
      const attemptCount = priorAttempts + 1;

      if (unit.budget.maxAttempts && attemptCount > unit.budget.maxAttempts) {
        if (existingTask) {
          await this.checkpointStore.saveTask({
            ...existingTask,
            status: 'blocked',
            updatedAt: new Date().toISOString(),
            blockers: [`Budget limit exceeded: ${attemptCount} attempts > ${unit.budget.maxAttempts}`],
          });
        }
        return {
          taskId: unit.taskId,
          status: 'rejected',
          reason: `budget_limit_exceeded: attempt ${attemptCount} exceeds maxAttempts ${unit.budget.maxAttempts}`,
          conductorAccepted: false,
          completedSteps: existingTask?.completedSteps ?? [],
          pendingSteps: existingTask?.pendingSteps ?? unit.steps.map((s) => s.id),
          filesModified: existingTask?.filesModified ?? [],
          durationMs: Date.now() - startTime,
        };
      }

      const completedStepIds = new Set<string>(existingTask?.completedSteps ?? []);
      const pendingSteps = unit.steps.filter((s) => !completedStepIds.has(s.id));

      // If all steps already completed, avoid repeating effects
      if (pendingSteps.length === 0 && unit.steps.length > 0) {
        return {
          taskId: unit.taskId,
          status: 'completed',
          reason: 'all_steps_already_completed',
          conductorAccepted: true,
          completedSteps: Array.from(completedStepIds),
          pendingSteps: [],
          filesModified: existingTask?.filesModified ?? [],
          durationMs: Date.now() - startTime,
        };
      }

      // Record running state with technical metadata
      const nowIso = new Date().toISOString();
      const currentRecord: TaskRecord = {
        id: unit.taskId,
        projectId: unit.projectId,
        objective: unit.objective,
        conductor: unit.conductor,
        worker: unit.providerId,
        provider: unit.providerId,
        status: 'running',
        startedAt: existingTask?.startedAt ?? nowIso,
        updatedAt: nowIso,
        completedSteps: Array.from(completedStepIds),
        pendingSteps: pendingSteps.map((s) => s.id),
        filesModified: existingTask?.filesModified ?? [],
        metadata: {
          attemptCount,
        },
      };
      await this.checkpointStore.saveTask(currentRecord);

      // 4. Execute pending steps in staging sandbox
      await sandbox.init();

      for (const step of pendingSteps) {
        await handlers.workerExecutor(step, sandbox);
        completedStepIds.add(step.id);
      }

      // 5. Automated tests if provided
      let testSummaries: TaskTestSummary[] | undefined;
      if (handlers.testRunner) {
        testSummaries = await handlers.testRunner(unit, sandbox);
        const hasFailedTests = testSummaries.some((t) => !t.passed);
        if (hasFailedTests) {
          await sandbox.cleanup();
          const failRecord: TaskRecord = {
            ...currentRecord,
            status: 'failed',
            updatedAt: new Date().toISOString(),
            completedSteps: Array.from(completedStepIds),
            pendingSteps: unit.steps.map((s) => s.id).filter((id) => !completedStepIds.has(id)),
            tests: testSummaries,
            blockers: ['Automated verification tests failed in staging'],
          };
          await this.checkpointStore.saveTask(failRecord);

          return {
            taskId: unit.taskId,
            status: 'failed',
            reason: 'tests_failed_in_staging',
            conductorAccepted: false,
            completedSteps: failRecord.completedSteps,
            pendingSteps: failRecord.pendingSteps,
            filesModified: [],
            tests: testSummaries,
            durationMs: Date.now() - startTime,
          };
        }
      }

      // 6. Compute diff between staging and workspace
      const diffSummary = await sandbox.computeDiff();

      // 7. Conductor review (Codex accepts or rejects)
      const reviewResult: ConductorReviewResult = await handlers.conductorReview(diffSummary, unit);

      if (!reviewResult.approved) {
        // Conductor rejected the proposed diff
        await sandbox.cleanup();
        const rejectedRecord: TaskRecord = {
          ...currentRecord,
          status: 'paused',
          updatedAt: new Date().toISOString(),
          completedSteps: Array.from(completedStepIds),
          pendingSteps: unit.steps.map((s) => s.id).filter((id) => !completedStepIds.has(id)),
          tests: testSummaries,
          blockers: [reviewResult.reason ?? 'Conductor rejected diff during review'],
        };
        await this.checkpointStore.saveTask(rejectedRecord);

        return {
          taskId: unit.taskId,
          status: 'rejected',
          reason: reviewResult.reason ?? 'conductor_rejected_diff',
          conductorAccepted: false,
          completedSteps: rejectedRecord.completedSteps,
          pendingSteps: rejectedRecord.pendingSteps,
          filesModified: [],
          diffSummary,
          tests: testSummaries,
          durationMs: Date.now() - startTime,
        };
      }

      // 8. Apply staged changes to target workspace
      const modifiedFiles = await sandbox.applyToWorkspace();
      await sandbox.cleanup();

      // 9. Conductor final acceptance and technical evidence record
      const finalRecord: TaskRecord = {
        ...currentRecord,
        status: 'completed',
        updatedAt: new Date().toISOString(),
        completedSteps: unit.steps.map((s) => s.id),
        pendingSteps: [],
        filesModified: modifiedFiles,
        tests: testSummaries,
      };
      await this.checkpointStore.saveTask(finalRecord);

      return {
        taskId: unit.taskId,
        status: 'completed',
        conductorAccepted: true,
        completedSteps: finalRecord.completedSteps,
        pendingSteps: [],
        filesModified: modifiedFiles,
        diffSummary,
        tests: testSummaries,
        durationMs: Date.now() - startTime,
      };
    } catch (err) {
      await sandbox.cleanup();

      const errMsg = err instanceof Error ? err.message : String(err);
      const isOutOfScope = err instanceof OutOfScopeError;

      const failRecord: TaskRecord = {
        id: unit.taskId,
        projectId: unit.projectId,
        objective: unit.objective,
        conductor: unit.conductor,
        worker: unit.providerId,
        provider: unit.providerId,
        status: isOutOfScope ? 'blocked' : 'failed',
        startedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        completedSteps: [],
        pendingSteps: unit.steps.map((s) => s.id),
        filesModified: [],
        blockers: [errMsg],
      };

      try {
        await this.checkpointStore.saveTask(failRecord);
      } catch {
        // Ignore secondary persistence error
      }

      return {
        taskId: unit.taskId,
        status: isOutOfScope ? 'rejected' : 'failed',
        reason: errMsg,
        conductorAccepted: false,
        completedSteps: [],
        pendingSteps: unit.steps.map((s) => s.id),
        filesModified: [],
        durationMs: Date.now() - startTime,
      };
    } finally {
      await this.leaseManager.release(lease);
    }
  }

  private matchPattern(target: string, pattern: string): boolean {
    const targetNorm = target.toLowerCase();
    const patternNorm = pattern.toLowerCase();

    if (patternNorm.endsWith('/**')) {
      const prefix = patternNorm.slice(0, -3);
      return targetNorm === prefix || targetNorm.startsWith(prefix + '/');
    }
    if (patternNorm.startsWith('**/')) {
      const suffix = patternNorm.slice(3);
      return targetNorm.endsWith(suffix) || targetNorm.includes('/' + suffix);
    }
    if (patternNorm.includes('*')) {
      const regexStr = '^' + patternNorm.replace(/\./g, '\\.').replace(/\*/g, '.*') + '$';
      return new RegExp(regexStr).test(targetNorm);
    }
    return targetNorm === patternNorm;
  }
}
