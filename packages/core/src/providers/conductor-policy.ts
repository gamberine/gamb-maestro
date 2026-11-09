import type {ProviderDescriptor, ProviderRuntimeConfig} from './catalog.js';

export interface ConductorPolicy {
  orderedProviderIds: string[];
  approvedProviderIds: string[];
  allowAutomaticPromotion: boolean;
  policyRevision?: number;
  officialConductorId?: string;
  allowAutomaticFailback?: boolean;
  failbackMode?: 'safe_checkpoint';
  allowPaidConductors?: boolean;
  recoveryProbeCount?: number;
}

export type ConductorDecision =
  | {status: 'selected'; providerId: string}
  | {status: 'paused'; reason: 'approval_required' | 'no_eligible_conductor'};

export const DEFAULT_CONDUCTOR_ORDER = ['codex', 'google-antigravity', 'cursor', 'claude'] as const;

export function includeCursorInConductorOrder(order: readonly string[]): string[] {
  const result = order.filter((id) => id !== 'cursor');
  const index = result.indexOf('google-antigravity');
  result.splice(index < 0 ? result.length : index + 1, 0, 'cursor');
  return result;
}

export function selectConductor(
  policy: ConductorPolicy,
  providers: readonly ProviderDescriptor[],
  runtime: readonly ProviderRuntimeConfig[],
  now: Date = new Date(),
): ConductorDecision {
  const byId = new Map(providers.map((provider) => [provider.id, provider]));
  const stateById = new Map(runtime.map((state) => [state.providerId, state]));
  const approved = new Set(policy.approvedProviderIds);

  for (const providerId of policy.orderedProviderIds) {
    const provider = byId.get(providerId);
    const state = stateById.get(providerId);
    if (!provider?.roles.includes('conductor')) continue;
    if (!state?.registered || !state.configured || !state.enabled || !state.available || !state.healthy || !state.authorized) continue;
    if (state.cooldownUntil && Date.parse(state.cooldownUntil) > now.getTime()) continue;
    if (state.quotaRemainingRatio != null && state.quotaRemainingRatio <= 0.02) continue;
    if (provider.costClass === 'paid_api' && policy.allowPaidConductors !== true) continue;
    if (!approved.has(providerId)) continue;
    if (!policy.allowAutomaticPromotion && providerId !== policy.orderedProviderIds[0]) {
      return {status: 'paused', reason: 'approval_required'};
    }
    return {status: 'selected', providerId};
  }

  const hasUnapprovedCandidate = policy.orderedProviderIds.some((providerId) => {
    const provider = byId.get(providerId);
    const state = stateById.get(providerId);
    return provider?.roles.includes('conductor') && state?.registered && state.configured && state.enabled && state.available && state.healthy;
  });
  return {status: 'paused', reason: hasUnapprovedCandidate ? 'approval_required' : 'no_eligible_conductor'};
}
