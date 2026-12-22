// @vitest-environment jsdom

import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthError, type TokenPair } from '../auth/authClient';
import {
  clientRefreshKey,
  getClientAccessToken,
  getClientRefreshToken,
  getOperatorAccessToken,
  getOperatorRefreshToken,
  setClientAccessToken,
  setClientRefreshToken,
  setOperatorAccessToken,
} from '../auth/tokenStore';

import { AuthProvider, useAuth } from './AuthContext';

const authClient = vi.hoisted(() => ({
  loginClient: vi.fn<[string, string, string], Promise<TokenPair>>(),
  loginOps: vi.fn<[string, string], Promise<TokenPair>>(),
  logoutClient: vi.fn<[string], Promise<void>>(),
  logoutOps: vi.fn<[string], Promise<void>>(),
  refreshClient: vi.fn<[string], Promise<TokenPair>>(),
  refreshOps: vi.fn<[string], Promise<TokenPair>>(),
}));
const tenantResolution = vi.hoisted(() => ({ id: '11111111-1111-4111-8111-111111111111' }));

interface OriginalAuthClient {
  AuthError: new (status: number, code: string, message: string) => Error;
}

vi.mock('../auth/authClient', async (importOriginal) => {
  const original = await importOriginal<OriginalAuthClient>();
  return { ...original, ...authClient };
});

vi.mock('./TenantContext', () => ({
  useTenant: () => ({
    currentTenant: {
      id: tenantResolution.id,
      name: 'Acme Health',
      companyCode: 'ACME',
    },
    resolutionStatus: 'resolved',
  }),
}));

const TENANT_ID = '11111111-1111-4111-8111-111111111111';
const TENANT_ERROR = 'We could not sign you in. Try again.';

function accessToken(payload: Record<string, unknown>): string {
  return `header.${btoa(JSON.stringify(payload))}.signature`;
}

function tokenPair(overrides: Partial<TokenPair>): TokenPair {
  return {
    access: 'access-token',
    refresh: 'refresh-token',
    tokenType: 'Bearer',
    expiresIn: 3_600,
    email: 'person@example.test',
    userId: 'user-1',
    mustChangePassword: false,
    ...overrides,
  };
}

const tenantPair = tokenPair({
  access: accessToken({
    roles: ['HR_ADMIN', 'PAYROLL_VIEWER'],
    permissions: ['dashboard:view', 'payroll:view'],
    resource_scopes: { department: 'finance', region: 'west' },
    employee_id: 'employee-42',
    must_change_password: true,
  }),
  refresh: 'tenant-refresh',
  tenantId: TENANT_ID,
  username: 'employee-1',
  userId: 'tenant-user',
});

const operatorPair = tokenPair({
  access: 'operator-access',
  refresh: 'operator-refresh',
  email: 'operator@example.test',
  userId: 'operator-user',
});

type AuthState = ReturnType<typeof useAuth>;

let latestAuth: AuthState | null = null;

const AuthProbe = () => {
  const auth = useAuth();
  latestAuth = auth;
  return (
    <>
      <output data-testid="tenant-user">{auth.user?.id ?? ''}</output>
      <output data-testid="operator-user">{auth.opsUser?.id ?? ''}</output>
      <output data-testid="tenant-id">{auth.tenantId ?? ''}</output>
      <output data-testid="tenant-error">{auth.error ?? ''}</output>
      <output data-testid="operator-error">{auth.opsError ?? ''}</output>
      <button type="button" onClick={auth.expireOpsSession}>
        Expire operator
      </button>
    </>
  );
};

function renderAuthProvider() {
  return render(
    <AuthProvider>
      <AuthProbe />
    </AuthProvider>
  );
}

function currentAuth(): AuthState {
  if (!latestAuth) throw new Error('AuthProvider has not rendered');
  return latestAuth;
}

function tenantStateSnapshot() {
  const auth = currentAuth();
  const session = auth.clientSession;
  return {
    user: auth.user,
    clientSession: session
      ? {
          ...session,
          permissions: [...session.permissions].sort(),
          permissionScopes: { ...session.permissionScopes },
          resourceScopes: { ...session.resourceScopes },
        }
      : null,
    tenantId: auth.tenantId,
    accessToken: getClientAccessToken(),
    refreshToken: getClientRefreshToken(TENANT_ID),
    error: auth.error,
  };
}

async function seedBothSessionsAndTenantError(): Promise<void> {
  authClient.loginClient.mockResolvedValueOnce(tenantPair);
  authClient.loginClient.mockRejectedValueOnce(new Error('raw tenant failure'));
  authClient.loginOps.mockResolvedValueOnce(operatorPair);

  await act(async () => currentAuth().login(' employee-1 ', 'password'));
  await expect(currentAuth().login('employee-1', 'wrong-password')).rejects.toThrow(
    'raw tenant failure'
  );
  await act(async () => currentAuth().loginOps(' operator@example.test ', 'password'));
}

beforeEach(() => {
  tenantResolution.id = TENANT_ID;
  localStorage.clear();
  setClientAccessToken(null);
  setOperatorAccessToken(null);
  latestAuth = null;
  Object.values(authClient).forEach((mock) => mock.mockReset());
  authClient.logoutClient.mockResolvedValue(undefined);
  authClient.logoutOps.mockResolvedValue(undefined);
});

afterEach(cleanup);

describe('persisted client session lifecycle', () => {
  it('restores the tenant session from the tenant-keyed refresh token after browser refresh', async () => {
    setClientRefreshToken(TENANT_ID, `${TENANT_ID}.stored-refresh`);
    authClient.refreshClient.mockResolvedValueOnce({
      ...tenantPair,
      refresh: `${TENANT_ID}.rotated-refresh`,
    });

    renderAuthProvider();

    await waitFor(() => expect(screen.getByTestId('tenant-user').textContent).toBe('tenant-user'));
    expect(authClient.refreshClient).toHaveBeenCalledWith(`${TENANT_ID}.stored-refresh`);
    expect(getClientRefreshToken(TENANT_ID)).toBe(`${TENANT_ID}.rotated-refresh`);
    await waitFor(() => expect(currentAuth().loading).toBe(false));
  });

  it('retains a failed bootstrap login and restores it when the browser resumes', async () => {
    const refresh = `${TENANT_ID}.resume-refresh`;
    setClientRefreshToken(TENANT_ID, refresh);
    authClient.refreshClient.mockRejectedValueOnce(new TypeError('network unavailable'));
    renderAuthProvider();
    await waitFor(() => expect(currentAuth().loading).toBe(false));
    expect(getClientRefreshToken(TENANT_ID)).toBe(refresh);
    expect(currentAuth().error).toBeNull();

    authClient.refreshClient.mockResolvedValueOnce({
      ...tenantPair,
      refresh: `${TENANT_ID}.resumed`,
    });
    fireEvent.focus(window);
    await waitFor(() => expect(currentAuth().isAuthenticated).toBe(true));
    expect(getClientRefreshToken(TENANT_ID)).toBe(`${TENANT_ID}.resumed`);
  });

  it('clears an expired persisted family without a refresh request', async () => {
    setClientRefreshToken(TENANT_ID, `${TENANT_ID}.expired`, Math.floor(Date.now() / 1000) - 1);
    renderAuthProvider();
    await waitFor(() => expect(currentAuth().loading).toBe(false));
    expect(authClient.refreshClient).not.toHaveBeenCalled();
    expect(getClientRefreshToken(TENANT_ID)).toBeNull();
    expect(currentAuth().error).toBe('Your session expired. Sign in again.');
  });

  it('does not restore a delayed bootstrap response after logout', async () => {
    const refresh = `${TENANT_ID}.pending`;
    setClientRefreshToken(TENANT_ID, refresh);
    let finish: ((pair: TokenPair) => void) | undefined;
    authClient.refreshClient.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    renderAuthProvider();
    await waitFor(() => expect(authClient.refreshClient).toHaveBeenCalledTimes(1));
    await act(async () => currentAuth().logout());
    await act(async () => {
      finish?.({ ...tenantPair, refresh: `${TENANT_ID}.late` });
      await Promise.resolve();
    });
    expect(currentAuth().isAuthenticated).toBe(false);
    expect(getClientRefreshToken(TENANT_ID)).toBeNull();
    expect(getClientAccessToken()).toBeNull();
    expect(authClient.logoutClient).toHaveBeenCalledWith(refresh);
  });

  it('ends the in-memory tenant session when another tab logs out', async () => {
    renderAuthProvider();
    authClient.loginClient.mockResolvedValueOnce(tenantPair);
    await act(async () => currentAuth().login('employee-1', 'password'));
    expect(currentAuth().isAuthenticated).toBe(true);

    setClientRefreshToken(TENANT_ID, null);
    act(() => {
      window.dispatchEvent(
        new StorageEvent('storage', {
          key: clientRefreshKey(TENANT_ID),
          newValue: localStorage.getItem(clientRefreshKey(TENANT_ID)),
        })
      );
    });

    expect(currentAuth().isAuthenticated).toBe(false);
    expect(getClientAccessToken()).toBeNull();
  });
});

describe('client access recovery', () => {
  it('preserves the persisted login when an expired access token meets a transient refresh failure', async () => {
    renderAuthProvider();
    const refresh = `${TENANT_ID}.access-recovery`;
    authClient.loginClient.mockResolvedValueOnce({ ...tenantPair, refresh });
    await act(async () => currentAuth().login('employee-1', 'password'));
    authClient.refreshClient.mockRejectedValueOnce(new AuthError(503, 'UNAVAILABLE', 'Try later'));
    act(() => currentAuth().expireClientSession());
    await waitFor(() => expect(authClient.refreshClient).toHaveBeenCalledTimes(1));
    expect(getClientRefreshToken(TENANT_ID)).toBe(refresh);
    expect(currentAuth().error).toBeNull();
  });

  it('finishes restoration during StrictMode effect replay', async () => {
    setClientRefreshToken(TENANT_ID, `${TENANT_ID}.strict-refresh`);
    authClient.refreshClient.mockResolvedValueOnce({
      ...tenantPair,
      refresh: `${TENANT_ID}.strict-rotated`,
    });
    render(
      <StrictMode>
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      </StrictMode>
    );
    await waitFor(() => expect(currentAuth().isAuthenticated).toBe(true));
    expect(currentAuth().loading).toBe(false);
    expect(authClient.refreshClient).toHaveBeenCalledTimes(1);
  });

  it('ignores a delayed family response after switching to a different tenant', async () => {
    const otherTenant = '22222222-2222-4222-8222-222222222222';
    setClientRefreshToken(TENANT_ID, `${TENANT_ID}.old-workspace`);
    let finish: ((pair: TokenPair) => void) | undefined;
    authClient.refreshClient.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        })
    );
    const view = renderAuthProvider();
    await waitFor(() => expect(authClient.refreshClient).toHaveBeenCalledTimes(1));
    tenantResolution.id = otherTenant;
    setClientRefreshToken(otherTenant, `${otherTenant}.stored`);
    authClient.refreshClient.mockResolvedValueOnce({
      ...tenantPair,
      tenantId: otherTenant,
      refresh: `${otherTenant}.current`,
      userId: 'other-tenant-user',
    });
    view.rerender(
      <AuthProvider>
        <AuthProbe />
      </AuthProvider>
    );
    await waitFor(() => expect(currentAuth().tenantId).toBe(otherTenant));
    await act(async () => {
      finish?.({ ...tenantPair, refresh: `${TENANT_ID}.late` });
      await Promise.resolve();
    });
    expect(currentAuth().user?.id).toBe('other-tenant-user');
    expect(getClientRefreshToken(otherTenant)).toBe(`${otherTenant}.current`);
    expect(getClientRefreshToken(TENANT_ID)).toBe(`${TENANT_ID}.old-workspace`);
  });
});

describe('operator session expiry isolation', () => {
  it('expires only operator state and remains safe when responses repeat', async () => {
    renderAuthProvider();
    await seedBothSessionsAndTenantError();
    const clientSessionBefore = currentAuth().clientSession;
    const tenantUserBefore = currentAuth().user;
    const tenantStateBefore = tenantStateSnapshot();

    expect(tenantStateBefore.clientSession).toStrictEqual({
      jwtRoles: ['HR_ADMIN', 'PAYROLL_VIEWER'],
      permissions: ['dashboard:view', 'payroll:view'],
      permissionScopes: {},
      resourceScopes: { department: 'finance', region: 'west' },
      employeeId: 'employee-42',
      persona: 'HR',
      mustChangePassword: true,
      expiresAtMs: undefined,
    });
    expect(tenantStateBefore.error).toBe(TENANT_ERROR);

    expect(typeof currentAuth().expireOpsSession).toBe('function');
    fireEvent.click(screen.getByRole('button', { name: 'Expire operator' }));
    fireEvent.click(screen.getByRole('button', { name: 'Expire operator' }));

    expect(screen.getByTestId('operator-user').textContent).toBe('');
    expect(screen.getByTestId('operator-error').textContent).toBe(
      'Your operator session expired. Sign in again.'
    );
    expect(getOperatorAccessToken()).toBeNull();
    expect(getOperatorRefreshToken()).toBeNull();
    expect(authClient.logoutOps).not.toHaveBeenCalled();

    expect(currentAuth().clientSession).toBe(clientSessionBefore);
    expect(currentAuth().user).toBe(tenantUserBefore);
    expect(tenantStateSnapshot()).toStrictEqual(tenantStateBefore);
  });

  it('clears an expiry error after successful operator login', async () => {
    renderAuthProvider();
    authClient.loginOps.mockResolvedValue(operatorPair);

    expect(typeof currentAuth().expireOpsSession).toBe('function');
    act(() => currentAuth().expireOpsSession());
    expect(screen.getByTestId('operator-error').textContent).not.toBe('');

    await act(async () => currentAuth().loginOps('operator@example.test', 'password'));

    expect(screen.getByTestId('operator-user').textContent).toBe('operator-user');
    expect(screen.getByTestId('operator-error').textContent).toBe('');
  });

  it('keeps explicit operator logout revocation and error clearing semantics', async () => {
    renderAuthProvider();
    authClient.loginOps.mockResolvedValueOnce(operatorPair);
    await act(async () => currentAuth().loginOps('operator@example.test', 'password'));

    act(() => currentAuth().expireOpsSession());
    expect(screen.getByTestId('operator-error').textContent).toBe(
      'Your operator session expired. Sign in again.'
    );
    setOperatorAccessToken(operatorPair.access);
    localStorage.setItem('kabipay.ops.refresh', operatorPair.refresh);

    await act(async () => currentAuth().logoutOps());

    expect(authClient.logoutOps).toHaveBeenCalledOnce();
    expect(authClient.logoutOps).toHaveBeenCalledWith('operator-refresh');
    await waitFor(() => expect(screen.getByTestId('operator-user').textContent).toBe(''));
    expect(screen.getByTestId('operator-error').textContent).toBe('');
    expect(getOperatorAccessToken()).toBeNull();
    expect(getOperatorRefreshToken()).toBeNull();
  });
});
