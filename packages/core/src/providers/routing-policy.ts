import type {
  ProviderCapability,
  ProviderDescriptor,
  ProviderRole,
} from './catalog.js';

export interface ProviderRuntimeState {
  providerId: string;
  available: boolean;
  quotaRemainingRatio?: number;
  cooldownUntil?: string;
}

export interface RoutingRequest {
  capability: ProviderCapability;
  role: ProviderRole;
  allowPaid: boolean;
  now: string;
}

export type RoutingDecision =
  | {status: 'selected'; provider: ProviderDescriptor}
  | {status: 'paused'; reason: 'no_eligible_provider' | 'paid_consent_required'};

function isCoolingDown(state: ProviderRuntimeState, now: string): boolean {
  return state.cooldownUntil != null && state.cooldownUntil > now;
}

export function selectProvider(
  request: RoutingRequest,
  providers: readonly ProviderDescriptor[],
  runtime: readonly ProviderRuntimeState[],
): RoutingDecision {
  const stateByProvider = new Map(runtime.map((state) => [state.providerId, state]));
  const candidates = providers
    .filter((provider) => provider.enabled)
    .filter((provider) => provider.roles.includes(request.role))
    .filter((provider) => provider.capabilities.includes(request.capability))
    .filter((provider) => provider.trust !== 'experimental')
    .filter((provider) => {
      const state = stateByProvider.get(provider.id);
      return state?.available === true && !isCoolingDown(state, request.now);
    });

  const allowed = candidates.filter(
    (provider) => provider.costClass !== 'paid_api' || request.allowPaid,
  );

  if (allowed.length === 0) {
    const paidWasOnlyOption = candidates.some(
      (provider) => provider.costClass === 'paid_api',
    );
    return {
      status: 'paused',
      reason: paidWasOnlyOption ? 'paid_consent_required' : 'no_eligible_provider',
    };
  }

  const provider = [...allowed].sort((left, right) => {
    const costRank = {
      local: 0,
      free_tier: 1,
      included: 1,
      paid_api: 2,
    } as const;
    const costDelta = costRank[left.costClass] - costRank[right.costClass];
    if (costDelta !== 0) return costDelta;
    const leftState = stateByProvider.get(left.id);
    const rightState = stateByProvider.get(right.id);
    const quotaDelta =
      (rightState?.quotaRemainingRatio ?? -1) -
      (leftState?.quotaRemainingRatio ?? -1);
    return quotaDelta || right.priority - left.priority;
  })[0];

  return provider
    ? {status: 'selected', provider}
    : {status: 'paused', reason: 'no_eligible_provider'};
}
