import { useCallback, useEffect, useState } from 'react';

import {
  loginOps as authenticate,
  logoutOps as revoke,
  refreshOps,
  type TokenPair,
} from '../auth/authClient';
import { authUserMessage } from '../auth/authUserMessage';
import { OPERATOR_SESSION_EXPIRED_MESSAGE } from '../auth/sessionExpiry';
import {
  clearOperatorSession,
  getOperatorRefreshToken,
  setOperatorAccessToken,
  setOperatorRefreshToken,
} from '../auth/tokenStore';

export interface OpsUser {
  id: string;
  email: string;
  name: string;
}

export function useOperatorAuthState() {
  const [opsUser, setOpsUser] = useState<OpsUser | null>(null);
  const [loading, setLoading] = useState(false);
  const [opsError, setOpsError] = useState<string | null>(null);
  const apply = useCallback((pair: TokenPair) => {
    setOperatorAccessToken(pair.access);
    setOperatorRefreshToken(pair.refresh);
    setOpsUser({ id: pair.userId, email: pair.email, name: pair.email.split('@')[0] });
    setOpsError(null);
  }, []);
  useEffect(() => {
    const refresh = getOperatorRefreshToken();
    if (!refresh) return;
    const controller = new AbortController();
    setLoading(true);
    void refreshOps(refresh)
      .then((pair) => {
        if (!controller.signal.aborted) apply(pair);
      })
      .catch(() => {
        if (!controller.signal.aborted) clearOperatorSession();
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [apply]);
  const loginOps = useCallback(
    async (email: string, password: string) => {
      setOpsError(null);
      setLoading(true);
      try {
        apply(await authenticate(email.trim(), password));
      } catch (error) {
        setOpsError(authUserMessage(error, 'operator-login'));
        throw error;
      } finally {
        setLoading(false);
      }
    },
    [apply]
  );
  const logoutOps = useCallback(async () => {
    const refresh = getOperatorRefreshToken();
    if (refresh) {
      try {
        await revoke(refresh);
      } catch {
        /* Best-effort server revocation. */
      }
    }
    clearOperatorSession();
    setOpsUser(null);
    setOpsError(null);
  }, []);
  const expireOpsSession = useCallback(() => {
    clearOperatorSession();
    setOpsUser(null);
    setOpsError(OPERATOR_SESSION_EXPIRED_MESSAGE);
  }, []);
  return {
    opsUser,
    loading,
    opsError,
    loginOps,
    logoutOps,
    expireOpsSession,
    isOpsAuthenticated: opsUser !== null,
  };
}
