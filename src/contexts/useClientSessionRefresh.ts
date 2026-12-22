import { useCallback, useEffect, useRef, useState, type MutableRefObject } from 'react';

import { AuthError, refreshClient, type TokenPair } from '../auth/authClient';
import { coordinateClientRefresh } from '../auth/clientRefreshCoordinator';
import { CLIENT_SESSION_EXPIRED_MESSAGE } from '../auth/sessionExpiry';
import {
  claimClientSessionBootstrap,
  refreshTokenTenantId,
  sessionMatchesTenant,
} from '../auth/tenantSession';
import {
  clearLegacyClientRefreshToken,
  getClientRefreshToken,
  getClientSessionExpiresAtMs,
} from '../auth/tokenStore';

import { useClientSessionLifecycle } from './useClientSessionLifecycle';

function authenticationRejected(error: unknown): boolean {
  return error instanceof AuthError && (error.status === 401 || error.status === 403);
}

function canApplyRefresh(
  stored: string | null,
  attempted: string | null,
  replacement: string
): boolean {
  return stored !== null && (stored === attempted || stored === replacement);
}

function invalidStoredSession(token: string, tenant: string): boolean {
  const expiry = getClientSessionExpiresAtMs(tenant);
  return (
    !sessionMatchesTenant(refreshTokenTenantId(token), tenant) ||
    (expiry !== null && Date.now() >= expiry)
  );
}

interface RefreshOptions {
  resolvedTenantId: string | null;
  resolving: boolean;
  accessExpiresAtMs?: number;
  generation: MutableRefObject<number>;
  applyTokens: (pair: TokenPair, expectedTenantId: string) => void;
  clearState: (tenantId: string) => void;
  reportError: (message: string) => void;
}

export function useClientSessionRefresh(options: RefreshOptions) {
  const {
    resolvedTenantId,
    resolving,
    accessExpiresAtMs,
    generation,
    applyTokens,
    clearState,
    reportError,
  } = options;
  const [bootstrapPending, setBootstrapPending] = useState(true);
  const [retryAt, setRetryAt] = useState<number | null>(null);
  const claimedTenant = useRef<string | null>(null);
  const liveTenant = useRef(resolvedTenantId);
  liveTenant.current = resolvedTenantId;

  const refreshSession = useCallback(
    async (expectedTenantId: string): Promise<boolean> => {
      const attemptGeneration = generation.current;
      const isCurrent = () =>
        generation.current === attemptGeneration && liveTenant.current === expectedTenantId;
      let attemptedToken: string | null = null;
      try {
        const pair = await coordinateClientRefresh(expectedTenantId, () => {
          if (!isCurrent()) {
            return Promise.resolve(null);
          }
          attemptedToken = getClientRefreshToken(expectedTenantId);
          if (!attemptedToken) return Promise.resolve(null);
          if (invalidStoredSession(attemptedToken, expectedTenantId)) {
            throw new AuthError(401, 'SESSION_EXPIRED', CLIENT_SESSION_EXPIRED_MESSAGE);
          }
          return refreshClient(attemptedToken);
        });
        if (!pair || !isCurrent()) return false;
        const stored = getClientRefreshToken(expectedTenantId);
        if (canApplyRefresh(stored, attemptedToken, pair.refresh)) {
          applyTokens(pair, expectedTenantId);
          setRetryAt(null);
          return true;
        }
        if (stored) setRetryAt(Date.now() + 100);
      } catch (error) {
        if (!isCurrent()) return false;
        const stored = getClientRefreshToken(expectedTenantId);
        if (stored === attemptedToken && authenticationRejected(error)) {
          clearState(expectedTenantId);
          reportError(CLIENT_SESSION_EXPIRED_MESSAGE);
        } else if (stored) {
          // Network/5xx failures preserve the persisted login and retry, including failed bootstrap.
          setRetryAt(Date.now() + 5_000);
        }
      }
      return false;
    },
    [applyTokens, clearState, generation, reportError]
  );

  useEffect(() => {
    if (!resolvedTenantId) {
      setBootstrapPending(resolving);
      return;
    }
    if (!claimClientSessionBootstrap(claimedTenant, resolvedTenantId)) {
      setBootstrapPending(false);
      return;
    }
    clearLegacyClientRefreshToken();
    let cancelled = false;
    setBootstrapPending(true);
    void refreshSession(resolvedTenantId).finally(() => {
      if (!cancelled) setBootstrapPending(false);
    });
    return () => {
      cancelled = true;
    };
  }, [refreshSession, resolvedTenantId, resolving]);

  useClientSessionLifecycle({
    tenantId: resolvedTenantId,
    accessExpiresAtMs,
    retryAt,
    setRetryAt,
    refresh: refreshSession,
    clearState,
    reportError,
  });
  return { bootstrapPending, refreshSession };
}
