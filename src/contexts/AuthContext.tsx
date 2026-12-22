import { createContext, useContext, useMemo, type ReactNode } from 'react';

import type { ClientPersona, ParsedClientSession } from '../auth/clientSession';
import type { User, UserRole } from '../types';

import { useTenant } from './TenantContext';
import { useClientAuthState } from './useClientAuthState';
import { useOperatorAuthState, type OpsUser } from './useOperatorAuthState';

export type { OpsUser } from './useOperatorAuthState';
interface LoginOptions {
  tenantId?: string;
}
interface AuthContextType {
  user: User | null;
  opsUser: OpsUser | null;
  /** Legacy UI role: `admin` when JWT maps to tenant admin **or** HR persona. */
  role: UserRole;
  /** JWT-derived persona (from role names on token) — display / dev switch only; gates use `can()`. */
  persona: ClientPersona;
  /** Permission from current client access token (`resource:action`). */
  can: (permission: string) => boolean;
  canAny: (permissions: readonly string[]) => boolean;
  /** Parsed client session from JWT; empty when logged out. */
  clientSession: ParsedClientSession | null;
  /** Tenant (employee) app session. */
  isAuthenticated: boolean;
  /** Operator console session (platform / kabipay-ops JWT). */
  isOpsAuthenticated: boolean;
  /** Informational — set once the client JWT comes back, cleared on client logout. */
  tenantId: string | null;
  /** Non-null while a network request is in flight (login or silent refresh). */
  loading: boolean;
  /** Latest client login/refresh error; cleared on a successful client attempt. */
  error: string | null;
  /** Latest operator login/refresh error; cleared on a successful operator attempt. */
  opsError: string | null;
  /**
   * Insecure dev-only UI toggle; does not change the JWT.
   * Enable with `VITE_ENABLE_DEV_ROLE_SWITCH=true` in dev.
   */
  switchRole: (role: UserRole) => void;
  login: (username: string, password: string, opts?: LoginOptions) => Promise<void>;
  loginOps: (email: string, password: string) => Promise<void>;
  expireClientSession: () => void;
  expireOpsSession: () => void;
  logout: () => Promise<void>;
  logoutOps: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const { currentTenant, resolutionStatus } = useTenant();
  const client = useClientAuthState(currentTenant.id, resolutionStatus);
  const operator = useOperatorAuthState();
  const value = useMemo<AuthContextType>(
    () => ({
      ...client,
      ...operator,
      loading: client.loading || operator.loading,
    }),
    [client, operator]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
