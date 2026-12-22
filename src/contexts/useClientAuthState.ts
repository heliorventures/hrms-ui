import { useCallback, useEffect, useRef, useState } from 'react';

import type { TokenPair } from '../auth/authClient';
import {
  parseClientAccessToken,
  personaToLegacyUserRole,
  type ParsedClientSession,
} from '../auth/clientSession';
import { sessionMatchesTenant } from '../auth/tenantSession';
import {
  clearClientSession,
  setClientAccessToken,
  setClientRefreshToken,
} from '../auth/tokenStore';
import type { User, UserRole } from '../types';

import { useClientAuthActions } from './useClientAuthActions';
import { useClientSessionRefresh } from './useClientSessionRefresh';

interface ClientState {
  user: User | null;
  role: UserRole;
  clientSession: ParsedClientSession | null;
  tenantId: string | null;
  loading: boolean;
  error: string | null;
}
const initialState: ClientState = {
  user: null,
  role: 'employee',
  clientSession: null,
  tenantId: null,
  loading: false,
  error: null,
};
const emptySession = (): ParsedClientSession => ({
  jwtRoles: [],
  permissions: new Set(),
  permissionScopes: {},
  resourceScopes: {},
  employeeId: undefined,
  persona: 'EMPLOYEE',
  mustChangePassword: false,
});

function pairUser(pair: TokenPair, role: UserRole, employeeId?: string): User {
  return {
    id: pair.userId,
    tenantId: pair.tenantId ?? '',
    name: (pair.username ?? pair.email).split('@')[0],
    email: pair.email,
    role,
    employeeId: employeeId ?? '',
    department: '',
    designation: '',
    joiningDate: '',
  };
}

export function useClientAuthState(currentTenantId: string, resolutionStatus: string) {
  const [state, setState] = useState<ClientState>(initialState);
  const generation = useRef(0);
  const setError = useCallback(
    (error: string | null) => setState((prev) => ({ ...prev, error })),
    []
  );
  const setLoading = useCallback(
    (loading: boolean) => setState((prev) => ({ ...prev, loading })),
    []
  );
  const applyTokens = useCallback((pair: TokenPair, tenant: string) => {
    if (!sessionMatchesTenant(pair.tenantId, tenant)) {
      clearClientSession(tenant);
      throw new Error('tenant session mismatch');
    }
    setClientAccessToken(pair.access);
    setClientRefreshToken(tenant, pair.refresh, pair.sessionExpiresAt);
    const session = parseClientAccessToken(pair.access) ?? emptySession();
    const role = personaToLegacyUserRole(session.persona);
    setState((prev) => ({
      ...prev,
      clientSession: session,
      role,
      user: pairUser(pair, role, session.employeeId),
      tenantId: pair.tenantId ?? null,
      error: null,
    }));
  }, []);
  const clearState = useCallback((tenant: string) => {
    generation.current += 1;
    clearClientSession(tenant);
    setState((prev) => ({
      ...prev,
      user: null,
      role: 'employee',
      clientSession: null,
      tenantId: null,
    }));
  }, []);
  const { bootstrapPending, refreshSession } = useClientSessionRefresh({
    resolvedTenantId: resolutionStatus === 'resolved' ? currentTenantId : null,
    resolving: resolutionStatus === 'resolving',
    accessExpiresAtMs: state.clientSession?.expiresAtMs,
    generation,
    applyTokens,
    clearState,
    reportError: setError,
  });
  useEffect(() => {
    if (!state.tenantId || sessionMatchesTenant(state.tenantId, currentTenantId)) return;
    setClientAccessToken(null);
    setState((prev) => ({
      ...prev,
      user: null,
      role: 'employee',
      clientSession: null,
      tenantId: null,
    }));
  }, [currentTenantId, state.tenantId]);
  const actions = useClientAuthActions({
    currentTenantId,
    authenticatedTenantId: state.tenantId,
    applyTokens,
    clearState,
    setError,
    setLoading,
    recoverSession: refreshSession,
  });
  const switchRole = useCallback((role: UserRole) => {
    if (import.meta.env.DEV !== true || import.meta.env.VITE_ENABLE_DEV_ROLE_SWITCH !== 'true')
      return;
    setState((prev) => ({ ...prev, role, user: prev.user ? { ...prev.user, role } : null }));
  }, []);
  const can = useCallback(
    (permission: string) => state.clientSession?.permissions.has(permission) ?? false,
    [state.clientSession]
  );
  const canAny = useCallback((permissions: readonly string[]) => permissions.some(can), [can]);
  return {
    ...state,
    ...actions,
    switchRole,
    can,
    canAny,
    persona: state.clientSession?.persona ?? 'EMPLOYEE',
    isAuthenticated: state.user !== null && sessionMatchesTenant(state.tenantId, currentTenantId),
    loading: state.loading || bootstrapPending,
  };
}
