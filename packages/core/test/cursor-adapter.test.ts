import {describe, expect, it, vi} from 'vitest';
import {CursorAdapter, DEFAULT_CONDUCTOR_ORDER, includeCursorInConductorOrder, INITIAL_PROVIDER_CATALOG, selectConductor} from '../src/index.js';

describe('Cursor integration', () => {
  it('inserts Cursor after Antigravity without duplicating it', () => {
    expect(includeCursorInConductorOrder(['codex', 'google-antigravity', 'claude'])).toEqual([...DEFAULT_CONDUCTOR_ORDER]);
    expect(includeCursorInConductorOrder([...DEFAULT_CONDUCTOR_ORDER])).toEqual([...DEFAULT_CONDUCTOR_ORDER]);
  });
  it('selects Cursor when its predecessors are unavailable and task authorizes it', () => {
    const runtime = DEFAULT_CONDUCTOR_ORDER.map((providerId) => ({providerId, registered: true, configured: true, available: providerId === 'cursor', enabled: true, authorized: true, healthy: true, evidence: 'measured' as const}));
    expect(selectConductor({orderedProviderIds: [...DEFAULT_CONDUCTOR_ORDER], approvedProviderIds: ['cursor'], allowAutomaticPromotion: true}, INITIAL_PROVIDER_CATALOG, runtime)).toEqual({status: 'selected', providerId: 'cursor'});
  });
  it('requires free usage proof before spawning and sends prompt as an argument without shell', async () => {
    const spawn = vi.fn().mockResolvedValueOnce({stdout: '{"subscriptionTier":"Free"}'}).mockResolvedValue({stdout: 'Plano revisável'});
    const adapter = new CursorAdapter({executable: 'cursor-node.exe', entry: 'cursor-index.js'}, spawn as never);
    await expect(adapter.execute({prompt: 'x', workspace: process.cwd(), freeUsageVerified: false})).rejects.toThrow('free_usage');
    expect(spawn).not.toHaveBeenCalled();
    await expect(adapter.execute({prompt: 'Review "x" & echo test', workspace: process.cwd(), freeUsageVerified: true})).resolves.toEqual({text: 'Plano revisável'});
    expect(spawn.mock.calls[1]?.[1]).toContain('Review "x" & echo test');
    expect(spawn.mock.calls[1]?.[1]).toContain('plan');
    expect(spawn.mock.calls[1]?.[1]).not.toContain('--force');
    expect(spawn.mock.calls[0]?.[2].env.CURSOR_API_KEY).toBeUndefined();
  });
  it('rejects paid or unknown account tiers before sending the task', async () => {
    const spawn = vi.fn().mockResolvedValue({stdout: '{"subscriptionTier":"Pro"}'});
    const adapter = new CursorAdapter({executable: 'cursor-node.exe', entry: 'cursor-index.js'}, spawn as never);
    await expect(adapter.execute({prompt: 'x', workspace: process.cwd(), freeUsageVerified: true})).rejects.toThrow('free_usage');
    expect(spawn).toHaveBeenCalledTimes(1);
  });
  it('pauses on exhausted quota without paid fallback', () => {
    expect(new CursorAdapter().classifyError(new Error('Upgrade: usage limit reached')).kind).toBe('quota_exhausted');
  });
});
