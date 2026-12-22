import { useCallback } from 'react';

import { loginClient, logoutClient, type TokenPair } from '../auth/authClient';
import { authUserMessage } from '../auth/authUserMessage';
import { CLIENT_SESSION_EXPIRED_MESSAGE } from '../auth/sessionExpiry';
import { getClientRefreshToken } from '../auth/tokenStore';
import { getAppConfig } from '../config';

interface ActionOptions {
  currentTenantId: string;
  authenticatedTenantId: string | null;
  applyTokens: (pair: TokenPair, tenant: string) => void;
  clearState: (tenant: string) => void;
  setError: (message: string | null) => void;
  setLoading: (loading: boolean) => void;
  recoverSession: (tenant: string) => Promise<boolean>;
}

export function useClientAuthActions(options: ActionOptions) {
  const {
    currentTenantId,
    authenticatedTenantId,
    applyTokens,
    clearState,
    setError,
    setLoading,
    recoverSession,
  } = options;
  const login = useCallback(
    async (username: string, password: string, opts: { tenantId?: string } = {}) => {
      setError(null);
      const tenant =
        opts.tenantId ??
        (currentTenantId ||
          (import.meta.env.DEV === true ? getAppConfig().devTenantId : undefined));
      if (!tenant) {
        setError('Open your organization sign-in link before logging in.');
        throw new Error('missing tenantId');
      }
      setLoading(true);
      try {
        applyTokens(await loginClient(username.trim(), password, tenant), tenant);
      } catch (error) {
        setError(authUserMessage(error, 'tenant-login'));
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [applyTokens, currentTenantId, setError, setLoading]
  );

  const logout = useCallback(async () => {
    const tenant = authenticatedTenantId ?? currentTenantId;
    const refresh = tenant ? getClientRefreshToken(tenant) : null;
    if (tenant) clearState(tenant);
    setError(null);
    if (refresh) {
      try {
        await logoutClient(refresh);
      } catch {
        /* Local logout still completes when the server is unreachable. */
      }
    }
  }, [authenticatedTenantId, clearState, currentTenantId, setError]);

  const expireClientSession = useCallback(() => {
    if (!authenticatedTenantId) return;
    if (getClientRefreshToken(authenticatedTenantId)) {
      void recoverSession(authenticatedTenantId);
      return;
    }
    clearState(authenticatedTenantId);
    setError(CLIENT_SESSION_EXPIRED_MESSAGE);
  }, [authenticatedTenantId, clearState, recoverSession, setError]);
  return { login, logout, expireClientSession };
}
