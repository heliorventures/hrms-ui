/**
 * Dual-plane tokens for the tenant app and operator portal.
 *
 * Access tokens stay in memory only.
 * Refresh tokens are tenant-keyed and persisted so the active tenant session can be restored
 * after a browser refresh without crossing into a different tenant workspace.
 *
 * A future hardening step is to replace localStorage with httpOnly cookies.
 */

const LEGACY_CLIENT_REFRESH_KEY = 'kabipay.client.refresh';
const LEGACY_CLIENT_REFRESH_PREFIX = 'kabipay.client.refresh.';
// Older clients remove every key under the legacy prefix on logout.
const CLIENT_REFRESH_PREFIX = 'kabipay.session-v2.';
const OPS_REFRESH_KEY = 'kabipay.ops.refresh';

let clientAccessToken: string | null = null;
let operatorAccessToken: string | null = null;

export function setClientAccessToken(token: string | null) {
  clientAccessToken = token;
}

export function getClientAccessToken() {
  return clientAccessToken;
}

export function setOperatorAccessToken(token: string | null) {
  operatorAccessToken = token;
}

export function getOperatorAccessToken() {
  return operatorAccessToken;
}

function tryStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function clientRefreshKey(tenantId: string): string {
  return `${CLIENT_REFRESH_PREFIX}${tenantId.toLowerCase()}`;
}

export function setClientRefreshToken(
  tenantId: string,
  token: string | null,
  sessionExpiresAt?: number
) {
  const s = tryStorage();
  if (!s) return;
  s.setItem(
    clientRefreshKey(tenantId),
    JSON.stringify({ version: 2, refresh: token, sessionExpiresAt })
  );
}

export function getClientRefreshToken(tenantId: string): string | null {
  const stored = readClientRefresh(tenantId);
  return stored?.refresh ?? null;
}

interface StoredClientRefresh {
  refresh: string;
  sessionExpiresAt?: number;
}

function parseClientRefresh(raw: string): StoredClientRefresh | null {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const item = parsed as Record<string, unknown>;
    if (item.version !== 2 || typeof item.refresh !== 'string' || !item.refresh) return null;
    return {
      refresh: item.refresh,
      sessionExpiresAt:
        typeof item.sessionExpiresAt === 'number' && Number.isFinite(item.sessionExpiresAt)
          ? item.sessionExpiresAt
          : undefined,
    };
  } catch {
    return null;
  }
}

function readClientRefresh(tenantId: string): StoredClientRefresh | null {
  const storage = tryStorage();
  if (!storage) return null;
  const current = storage.getItem(clientRefreshKey(tenantId));
  // Legacy-only sessions require a new login, which creates a separate server family.
  return current === null ? null : parseClientRefresh(current);
}

export function getClientSessionExpiresAtMs(tenantId: string): number | null {
  const expiry = readClientRefresh(tenantId)?.sessionExpiresAt;
  return expiry === undefined ? null : expiry * 1000;
}

export function clearLegacyClientRefreshToken(): void {
  tryStorage()?.removeItem(LEGACY_CLIENT_REFRESH_KEY);
}

export function setOperatorRefreshToken(token: string | null) {
  const s = tryStorage();
  if (!s) return;
  if (token) s.setItem(OPS_REFRESH_KEY, token);
  else s.removeItem(OPS_REFRESH_KEY);
}

export function getOperatorRefreshToken(): string | null {
  return tryStorage()?.getItem(OPS_REFRESH_KEY) ?? null;
}

export function clearAllTokens() {
  clientAccessToken = null;
  operatorAccessToken = null;
  const s = tryStorage();
  if (s) {
    s.removeItem(LEGACY_CLIENT_REFRESH_KEY);
    const keys: string[] = [];
    for (let i = 0; i < s.length; i += 1) {
      const key = s.key(i);
      if (key?.startsWith(CLIENT_REFRESH_PREFIX) || key?.startsWith(LEGACY_CLIENT_REFRESH_PREFIX))
        keys.push(key);
    }
    keys.forEach((key) => {
      const tenant = key.startsWith(CLIENT_REFRESH_PREFIX)
        ? key.slice(CLIENT_REFRESH_PREFIX.length)
        : key.slice(LEGACY_CLIENT_REFRESH_PREFIX.length);
      setClientRefreshToken(tenant, null);
      if (key.startsWith(LEGACY_CLIENT_REFRESH_PREFIX)) s.removeItem(key);
    });
  }
  setOperatorRefreshToken(null);
}

/** Clear only the tenant (employee) app session. */
export function clearClientSession(tenantId: string | null) {
  clientAccessToken = null;
  if (tenantId) setClientRefreshToken(tenantId, null);
}

/** Clear only the operator console session. */
export function clearOperatorSession() {
  operatorAccessToken = null;
  setOperatorRefreshToken(null);
}
