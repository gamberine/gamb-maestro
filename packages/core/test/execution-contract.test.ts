import {describe, expect, it} from 'vitest';
import {evaluateExecutionAuthorization, type ExecutionAuthorizationContract} from '../src/index.js';

const contract: ExecutionAuthorizationContract = {
  schemaVersion: '1.0.1',
  contractId: 'contract-1',
  taskId: 'task-1',
  approvedAt: '2026-10-04T12:00:00.000Z',
  approvedPaths: ['packages/core/**', 'gamb-skills/**'],
  approvedProviderIds: ['codex', 'google-antigravity'],
  approvedCriticalActions: [],
  allowPaidProviders: false,
};

describe('execution authorization contract', () => {
  it('nao pede aprovacao adicional dentro do contrato', () => {
    expect(evaluateExecutionAuthorization(contract, {actionId: 'edit', targetPath: 'packages/core/src/index.ts', providerId: 'google-antigravity'})).toEqual({
      status: 'authorized',
      contractId: 'contract-1',
      reason: 'covered_by_contract',
    });
  });

  it('exige nova autorizacao apenas ao romper barreira critica', () => {
    expect(evaluateExecutionAuthorization(contract, {actionId: 'publish', criticalKind: 'external_publication'})).toEqual({status: 'approval_required', reason: 'critical_action_not_authorized'});
    expect(evaluateExecutionAuthorization(contract, {actionId: 'paid', providerId: 'codex', paid: true})).toEqual({status: 'approval_required', reason: 'paid_spend_not_authorized'});
    expect(evaluateExecutionAuthorization(contract, {actionId: 'outside', targetPath: 'production/database.sql'})).toEqual({status: 'approval_required', reason: 'path_outside_contract'});
  });
});
