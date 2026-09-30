import {describe, expect, it} from 'vitest';
import {DEFAULT_CONDUCTOR_ORDER, INITIAL_PROVIDER_CATALOG, selectConductor} from '../src/index.js';

const runtime = DEFAULT_CONDUCTOR_ORDER.map((providerId) => ({providerId, registered: true, configured: true, available: true, enabled: true, authorized: true, healthy: true, evidence: 'measured' as const}));

describe('conductor policy', () => {
  it('promove apenas dentro da sucessão aprovada', () => {
    const unavailableCodex = runtime.map((state) => state.providerId === 'codex' ? {...state, available: false} : state);
    expect(selectConductor({orderedProviderIds: [...DEFAULT_CONDUCTOR_ORDER], approvedProviderIds: ['codex', 'google-antigravity'], allowAutomaticPromotion: true}, INITIAL_PROVIDER_CATALOG, unavailableCodex)).toEqual({status: 'selected', providerId: 'google-antigravity'});
  });

  it('pausa diante de candidato não aprovado', () => {
    const unavailableCodex = runtime.map((state) => state.providerId === 'codex' ? {...state, available: false} : state);
    expect(selectConductor({orderedProviderIds: [...DEFAULT_CONDUCTOR_ORDER], approvedProviderIds: ['codex'], allowAutomaticPromotion: true}, INITIAL_PROVIDER_CATALOG, unavailableCodex)).toEqual({status: 'paused', reason: 'approval_required'});
  });
});
