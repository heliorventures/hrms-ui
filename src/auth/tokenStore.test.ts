import { beforeEach, describe, expect, it, vi } from 'vitest';

import { refreshTokenTenantId, sessionMatchesTenant } from './tenantSession';
import {
  clearAllTokens,
  clearClientSession,
  clearLegacyClientRefreshToken,
  clearOperatorSession,
  getClientAccessToken,
  getClientRefreshToken,
  getClientSessionExpiresAtMs,
  getOperatorAccessToken,
  getOperatorRefreshToken,
  setClientAccessToken,
  setClientRefreshToken,
  setOperatorAccessToken,
  setOperatorRefreshToken,
} from './tokenStore';

const TENANT_A = 'e6d4fc13-feb8-52a0-93bd-f66c795969b1';
const TENANT_B = '342205fc-98b1-5421-8a11-b30821c86aa0';

function createMemoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key) => entries.get(key) ?? null,
    key: (index) => Array.from(entries.keys())[index] ?? null,
    removeItem: (key) => {
      entries.delete(key);
    },
    setItem: (key, value) => {
      entries.set(key, value);
    },
  };
}

describe('tenant-keyed client refresh token storage', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: storage });
    setClientAccessToken(null);
    setOperatorAccessToken(null);
  });

  it('stores client refresh tokens independently per tenant', () => {
    setClientRefreshToken(TENANT_A, 'tenant-a-token');
    setClientRefreshToken(TENANT_B, 'tenant-b-token');

    expect(getClientRefreshToken(TENANT_A)).toBe('tenant-a-token');
    expect(getClientRefreshToken(TENANT_B)).toBe('tenant-b-token');
  });

  it('requires a new login for a legacy envelope without altering the old tab', () => {
    const oldKey = `kabipay.client.refresh.${TENANT_A}`;
    const oldValue = JSON.stringify({
      version: 1,
      refresh: `${TENANT_A}.old`,
      sessionExpiresAt: 1_800_000_000,
    });
    storage.setItem(oldKey, oldValue);
    expect(getClientRefreshToken(TENANT_A)).toBeNull();
    expect(storage.getItem(oldKey)).toBe(oldValue);
  });

  it('restores a v2 persisted refresh envelope after restart', () => {
    setClientRefreshToken(TENANT_A, `${TENANT_A}.stored-refresh`, 1_800_000_000);
    expect(getClientRefreshToken(TENANT_A)).toBe(`${TENANT_A}.stored-refresh`);
    expect(getClientSessionExpiresAtMs(TENANT_A)).toBe(1_800_000_000_000);
  });

  it('requires a new login for a legacy raw token without altering the old tab', () => {
    storage.setItem(`kabipay.client.refresh.${TENANT_A}`, `${TENANT_A}.previous`);
    expect(getClientRefreshToken(TENANT_A)).toBeNull();
    expect(storage.getItem(`kabipay.client.refresh.${TENANT_A}`)).toBe(`${TENANT_A}.previous`);
  });

  it('keeps a new session when an older tab reads and clears its legacy key', () => {
    const refresh = `${TENANT_A}.new-session`;
    const oldKey = `kabipay.client.refresh.${TENANT_A}`;
    storage.setItem(oldKey, `${TENANT_A}.old-session`);
    setClientRefreshToken(TENANT_A, refresh, 1_800_000_000);
    // The previous version reads and clears this exact tenant-keyed raw value.
    const oldReaderValue = storage.getItem(oldKey);
    if (oldReaderValue && !sessionMatchesTenant(refreshTokenTenantId(oldReaderValue), TENANT_A)) {
      storage.removeItem(oldKey);
    }
    storage.removeItem(oldKey); // Explicit logout in an older tab.
    expect(getClientRefreshToken(TENANT_A)).toBe(refresh);
  });

  it('keeps independent new and old sessions when an older tab writes later', () => {
    const oldKey = `kabipay.client.refresh.${TENANT_A}`;
    storage.setItem(oldKey, `${TENANT_A}.previous`);
    expect(getClientRefreshToken(TENANT_A)).toBeNull();
    expect(storage.getItem(oldKey)).toBe(`${TENANT_A}.previous`);
    setClientRefreshToken(TENANT_A, `${TENANT_A}.rotated`, 1_800_000_000);
    expect(storage.getItem(oldKey)).toBe(`${TENANT_A}.previous`);
    storage.setItem(oldKey, `${TENANT_A}.late-old-write`);
    expect(getClientRefreshToken(TENANT_A)).toBe(`${TENANT_A}.rotated`);
    expect(getClientSessionExpiresAtMs(TENANT_A)).toBe(1_800_000_000_000);
  });

  it('does not restore a stale old-tab token after client logout', () => {
    const oldKey = `kabipay.client.refresh.${TENANT_A}`;
    storage.setItem(oldKey, `${TENANT_A}.old-session`);
    setClientRefreshToken(TENANT_A, `${TENANT_A}.active`);
    clearClientSession(TENANT_A);
    expect(storage.getItem(oldKey)).toBe(`${TENANT_A}.old-session`);
    storage.setItem(oldKey, `${TENANT_A}.stale`);
    expect(getClientRefreshToken(TENANT_A)).toBeNull();
    expect(getClientSessionExpiresAtMs(TENANT_A)).toBeNull();
  });

  it('clears both generations without allowing stale legacy credentials to return', () => {
    setClientRefreshToken(TENANT_A, `${TENANT_A}.active`);
    storage.setItem(`kabipay.client.refresh.${TENANT_B}`, `${TENANT_B}.legacy`);
    clearAllTokens();
    storage.setItem(`kabipay.client.refresh.${TENANT_A}`, `${TENANT_A}.late`);
    storage.setItem(`kabipay.client.refresh.${TENANT_B}`, `${TENANT_B}.late`);
    expect(getClientRefreshToken(TENANT_A)).toBeNull();
    expect(getClientRefreshToken(TENANT_B)).toBeNull();
  });

  it('removes the legacy global client refresh token', () => {
    storage.setItem('kabipay.client.refresh', 'legacy-token');
    clearLegacyClientRefreshToken();

    expect(storage.getItem('kabipay.client.refresh')).toBeNull();
  });

  it('clears the operator session without changing tenant tokens', () => {
    setClientAccessToken('tenant-access');
    setClientRefreshToken(TENANT_A, 'tenant-refresh');
    setOperatorAccessToken('operator-access');
    setOperatorRefreshToken('operator-refresh');

    clearOperatorSession();

    expect(getOperatorAccessToken()).toBeNull();
    expect(getOperatorRefreshToken()).toBeNull();
    expect(getClientAccessToken()).toBe('tenant-access');
    expect(getClientRefreshToken(TENANT_A)).toBe('tenant-refresh');
  });
});
