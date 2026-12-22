import { useEffect } from 'react';

import { subscribeClientActivity } from '../auth/clientActivity';
import { CLIENT_SESSION_EXPIRED_MESSAGE } from '../auth/sessionExpiry';
import {
  clientRefreshKey,
  getClientRefreshToken,
  getClientSessionExpiresAtMs,
} from '../auth/tokenStore';

interface LifecycleOptions {
  tenantId: string | null;
  accessExpiresAtMs?: number;
  retryAt: number | null;
  setRetryAt: (value: number | null) => void;
  refresh: (tenant: string) => Promise<boolean>;
  clearState: (tenant: string) => void;
  reportError: (message: string) => void;
}

function accessRefreshDelay(expiresAtMs: number): number {
  const remaining = Math.max(0, expiresAtMs - Date.now());
  // JWT timestamps have second precision. At the shortest lifetime, refreshing
  // before this boundary can return the same expiry and fail to arm another timer.
  return remaining <= 1000 ? remaining : remaining - Math.min(60_000, remaining * 0.2);
}

export function useClientSessionLifecycle(options: LifecycleOptions) {
  const { tenantId, accessExpiresAtMs, retryAt, setRetryAt, refresh, clearState, reportError } =
    options;
  useEffect(() => {
    if (!tenantId || !accessExpiresAtMs) return;
    return subscribeClientActivity(tenantId);
  }, [tenantId, accessExpiresAtMs]);
  useEffect(() => {
    if (!tenantId || retryAt === null) return;
    const timer = window.setTimeout(
      () => {
        setRetryAt(null);
        void refresh(tenantId);
      },
      Math.max(0, retryAt - Date.now())
    );
    return () => window.clearTimeout(timer);
  }, [refresh, tenantId, retryAt, setRetryAt]);
  useEffect(() => {
    if (!tenantId || !accessExpiresAtMs) return;
    const timer = window.setTimeout(() => {
      void refresh(tenantId);
    }, accessRefreshDelay(accessExpiresAtMs));
    return () => window.clearTimeout(timer);
  }, [accessExpiresAtMs, refresh, tenantId]);
  const absoluteExpiry = tenantId ? getClientSessionExpiresAtMs(tenantId) : null;
  useEffect(() => {
    if (!tenantId || absoluteExpiry === null) return;
    const timer = window.setTimeout(
      () => {
        clearState(tenantId);
        reportError(CLIENT_SESSION_EXPIRED_MESSAGE);
      },
      Math.max(0, absoluteExpiry - Date.now())
    );
    return () => window.clearTimeout(timer);
  }, [absoluteExpiry, clearState, reportError, tenantId]);
  useEffect(() => {
    if (!tenantId) return;
    const resume = () => {
      if (!accessExpiresAtMs || accessExpiresAtMs - Date.now() <= 120_000) void refresh(tenantId);
    };
    const visible = () => {
      if (document.visibilityState === 'visible') resume();
    };
    const storage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== clientRefreshKey(tenantId)) return;
      if (!getClientRefreshToken(tenantId)) clearState(tenantId);
      else if (!accessExpiresAtMs || getClientSessionExpiresAtMs(tenantId) !== absoluteExpiry)
        setRetryAt(Date.now());
    };
    window.addEventListener('focus', resume);
    window.addEventListener('storage', storage);
    document.addEventListener('visibilitychange', visible);
    return () => {
      window.removeEventListener('focus', resume);
      window.removeEventListener('storage', storage);
      document.removeEventListener('visibilitychange', visible);
    };
  }, [absoluteExpiry, accessExpiresAtMs, clearState, refresh, setRetryAt, tenantId]);
}
