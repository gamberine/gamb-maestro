import {describe, expect, it} from 'vitest';
import type {ProviderDescriptor} from '../src/providers/catalog.js';
import {selectProvider} from '../src/providers/routing-policy.js';

const base: Omit<ProviderDescriptor, 'id' | 'label' | 'costClass'> = {
  roles: ['worker'],
  capabilities: ['coding'],
  trust: 'official',
  priority: 1,
  enabled: true,
  note: 'test',
};

describe('selectProvider', () => {
  it('prefere a cota gratuita disponível', () => {
    const providers: ProviderDescriptor[] = [
      {...base, id: 'paid', label: 'Paid', costClass: 'paid_api', priority: 99},
      {...base, id: 'free', label: 'Free', costClass: 'free_tier', priority: 10},
    ];
    const result = selectProvider(
      {capability: 'coding', role: 'worker', allowPaid: false, now: '2026-09-04T12:00:00.000Z'},
      providers,
      [
        {providerId: 'paid', available: true},
        {providerId: 'free', available: true},
      ],
    );
    expect(result.status).toBe('selected');
    if (result.status === 'selected') expect(result.provider.id).toBe('free');
  });

  it('pausa em vez de migrar silenciosamente para API paga', () => {
    const result = selectProvider(
      {capability: 'coding', role: 'worker', allowPaid: false, now: '2026-09-04T12:00:00.000Z'},
      [{...base, id: 'paid', label: 'Paid', costClass: 'paid_api'}],
      [{providerId: 'paid', available: true}],
    );
    expect(result).toEqual({status: 'paused', reason: 'paid_consent_required'});
  });

  it('não seleciona integração experimental como rota automática', () => {
    const result = selectProvider(
      {capability: 'coding', role: 'worker', allowPaid: false, now: '2026-09-04T12:00:00.000Z'},
      [{...base, id: 'internal', label: 'Internal', costClass: 'free_tier', trust: 'experimental'}],
      [{providerId: 'internal', available: true}],
    );
    expect(result).toEqual({status: 'paused', reason: 'no_eligible_provider'});
  });

  it('mantém o gratuito à frente do pago mesmo com gasto autorizado', () => {
    const providers: ProviderDescriptor[] = [
      {...base, id: 'paid', label: 'Paid', costClass: 'paid_api', priority: 100},
      {...base, id: 'free', label: 'Free', costClass: 'free_tier', priority: 1},
    ];
    const result = selectProvider(
      {capability: 'coding', role: 'worker', allowPaid: true, now: '2026-09-04T12:00:00.000Z'},
      providers,
      [
        {providerId: 'paid', available: true, quotaRemainingRatio: 1},
        {providerId: 'free', available: true, quotaRemainingRatio: 0.1},
      ],
    );
    expect(result.status).toBe('selected');
    if (result.status === 'selected') expect(result.provider.id).toBe('free');
  });
});
