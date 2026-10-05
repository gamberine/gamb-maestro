export type CriticalActionKind =
  | 'paid_spend'
  | 'credential_access'
  | 'irreversible_delete'
  | 'critical_database_change'
  | 'authentication_change'
  | 'production_change'
  | 'external_publication'
  | 'unknown_user_change'
  | 'security_bypass'
  | 'scope_expansion';

export interface ExecutionAuthorizationContract {
  schemaVersion: '1.0.1';
  contractId: string;
  taskId: string;
  approvedAt: string;
  approvedPaths: string[];
  approvedProviderIds: string[];
  approvedCriticalActions: CriticalActionKind[];
  allowPaidProviders: boolean;
}

export interface ExecutionActionRequest {
  actionId: string;
  targetPath?: string;
  providerId?: string;
  criticalKind?: CriticalActionKind;
  paid?: boolean;
}

export type AuthorizationDecision =
  | {status: 'authorized'; contractId: string; reason: 'covered_by_contract'}
  | {status: 'approval_required'; reason: 'path_outside_contract' | 'provider_outside_contract' | 'paid_spend_not_authorized' | 'critical_action_not_authorized'};

function normalizePath(value: string): string {
  return value.replace(/\\/g, '/').replace(/^\.\//, '').toLowerCase();
}

function pathCovered(target: string, approved: string): boolean {
  const normalizedTarget = normalizePath(target);
  const normalizedApproved = normalizePath(approved).replace(/\/$/, '');
  if (normalizedApproved.endsWith('/**')) {
    const prefix = normalizedApproved.slice(0, -3);
    return normalizedTarget === prefix || normalizedTarget.startsWith(`${prefix}/`);
  }
  return normalizedTarget === normalizedApproved || normalizedTarget.startsWith(`${normalizedApproved}/`);
}

export function evaluateExecutionAuthorization(
  contract: ExecutionAuthorizationContract,
  request: ExecutionActionRequest,
): AuthorizationDecision {
  if (request.targetPath && !contract.approvedPaths.some((approved) => pathCovered(request.targetPath!, approved))) {
    return {status: 'approval_required', reason: 'path_outside_contract'};
  }
  if (request.providerId && !contract.approvedProviderIds.includes(request.providerId)) {
    return {status: 'approval_required', reason: 'provider_outside_contract'};
  }
  if (request.paid === true && contract.allowPaidProviders !== true) {
    return {status: 'approval_required', reason: 'paid_spend_not_authorized'};
  }
  if (request.criticalKind && !contract.approvedCriticalActions.includes(request.criticalKind)) {
    return {status: 'approval_required', reason: 'critical_action_not_authorized'};
  }
  return {status: 'authorized', contractId: contract.contractId, reason: 'covered_by_contract'};
}
