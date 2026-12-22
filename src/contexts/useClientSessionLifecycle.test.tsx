// @vitest-environment jsdom
import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { useClientSessionLifecycle } from './useClientSessionLifecycle';

vi.mock('../auth/tokenStore', () => ({
  clientRefreshKey: (tenant: string) => `kabipay.session-v2.${tenant}`,
  getClientRefreshToken: () => null,
  getClientSessionExpiresAtMs: () => null,
}));
beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('configured short access lifetime', () => {
  it('refreshes at the one-second boundary without a five-second gap', async () => {
    const refresh = vi.fn<(tenant: string) => Promise<boolean>>().mockResolvedValue(true);
    renderHook(() =>
      useClientSessionLifecycle({
        tenantId: 'company',
        accessExpiresAtMs: Date.now() + 1000,
        retryAt: null,
        setRetryAt: vi.fn(),
        refresh,
        clearState: vi.fn(),
        reportError: vi.fn(),
      })
    );
    await vi.advanceTimersByTimeAsync(1000);
    expect(refresh).toHaveBeenCalledOnce();
    expect(refresh).toHaveBeenCalledWith('company');
  });

  it('propagates new-version logout but ignores an old-tab storage removal', () => {
    const clearState = vi.fn();
    renderHook(() =>
      useClientSessionLifecycle({
        tenantId: 'company',
        accessExpiresAtMs: Date.now() + 60_000,
        retryAt: null,
        setRetryAt: vi.fn(),
        refresh: vi.fn().mockResolvedValue(true),
        clearState,
        reportError: vi.fn(),
      })
    );
    window.dispatchEvent(new StorageEvent('storage', { key: 'kabipay.client.refresh.company' }));
    expect(clearState).not.toHaveBeenCalled();
    window.dispatchEvent(new StorageEvent('storage', { key: 'kabipay.session-v2.company' }));
    expect(clearState).toHaveBeenCalledWith('company');
  });
});
