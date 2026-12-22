// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthError } from '../../../auth/authClient';
import type { SessionPolicyView, SessionPolicyUpdate } from '../../../auth/sessionPolicyClient';

import SessionPolicyPanel from './SessionPolicyPanel';

const state = vi.hoisted(() => ({ scope: 'ALL' }));
const api = vi.hoisted(() => ({
  readSessionPolicy: vi.fn<() => Promise<SessionPolicyView>>(),
  updateSessionPolicy: vi.fn<(input: SessionPolicyUpdate) => Promise<SessionPolicyView>>(),
}));
vi.mock('../../../auth/sessionPolicyClient', () => api);
vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    tenantId: 'fixture-tenant',
    expireClientSession: vi.fn(),
    clientSession: {
      permissions: new Set(['session_policy:configure']),
      permissionScopes: { 'session_policy:configure': state.scope },
      resourceScopes: {},
      jwtRoles: [],
      persona: 'ADMIN',
      mustChangePassword: false,
    },
  }),
}));

const defaults: SessionPolicyView = {
  version: 1,
  absoluteTtlSeconds: 432000,
  idleTtlSeconds: null,
  accessTtlSeconds: 3600,
  source: 'DEFAULT',
  revisions: [],
};
beforeEach(() => {
  state.scope = 'ALL';
  api.readSessionPolicy.mockReset().mockResolvedValue(defaults);
  api.updateSessionPolicy
    .mockReset()
    .mockResolvedValue({ ...defaults, version: 2, source: 'TENANT' });
});
afterEach(cleanup);

describe('administrator session policy controls', () => {
  it('saves bounded values with expected version, reason and request ID', async () => {
    render(<SessionPolicyPanel />);
    const hours = await screen.findByLabelText('Absolute duration (hours)');
    fireEvent.change(hours, { target: { value: '24' } });
    fireEvent.change(screen.getByLabelText('Change reason'), {
      target: { value: 'Shorter company session policy' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save session policy' }));
    await waitFor(() => expect(api.updateSessionPolicy).toHaveBeenCalledOnce());
    expect(api.updateSessionPolicy.mock.calls[0]?.[0]).toMatchObject({
      expectedVersion: 1,
      reason: 'Shorter company session policy',
      absoluteTtlSeconds: 86400,
      idleTtlSeconds: null,
      accessTtlSeconds: 3600,
    });
    expect(typeof api.updateSessionPolicy.mock.calls[0]?.[0].requestId).toBe('string');
    expect(screen.getByText(/Existing sessions keep their saved policy/)).toBeTruthy();
  });

  it('reuses the same request ID when a lost-response save is retried', async () => {
    api.updateSessionPolicy.mockRejectedValueOnce(new TypeError('network unavailable'));
    render(<SessionPolicyPanel />);
    await screen.findByLabelText('Absolute duration (hours)');
    fireEvent.change(screen.getByLabelText('Change reason'), {
      target: { value: 'Security policy' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save session policy' }));
    await screen.findByRole('alert');
    fireEvent.click(screen.getByRole('button', { name: 'Save session policy' }));
    await waitFor(() => expect(api.updateSessionPolicy).toHaveBeenCalledTimes(2));
    expect(api.updateSessionPolicy.mock.calls[0]?.[0].requestId).toBe(
      api.updateSessionPolicy.mock.calls[1]?.[0].requestId
    );
  });

  it('keeps stale edits for review and requires an explicit reload after conflict', async () => {
    api.updateSessionPolicy.mockRejectedValueOnce(
      new AuthError(409, 'CLIENT_SESSION_POLICY_VERSION_CONFLICT', 'Reload policy')
    );
    render(<SessionPolicyPanel />);
    await screen.findByLabelText('Absolute duration (hours)');
    fireEvent.change(screen.getByLabelText('Change reason'), {
      target: { value: 'Reviewed reason' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save session policy' }));
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining('Reload')
    );
    expect(api.readSessionPolicy).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText<HTMLInputElement>('Change reason').value).toBe('Reviewed reason');
  });

  it('hides configuration from a caller with only SELF scope', () => {
    state.scope = 'SELF';
    render(<SessionPolicyPanel />);
    expect(screen.queryByLabelText('Absolute duration (hours)')).toBeNull();
    expect(api.readSessionPolicy).not.toHaveBeenCalled();
  });

  it('distinguishes an accepted retry receipt from a newer current policy', async () => {
    api.updateSessionPolicy.mockResolvedValueOnce({
      ...defaults,
      version: 3,
      source: 'TENANT',
      acceptedRevision: {
        id: 'revision',
        version: 2,
        actorUserId: 'actor',
        requestId: 'request',
        reason: 'Prior accepted request',
        beforePolicy: defaults,
        afterPolicy: { ...defaults, version: 2 },
        createdAt: '2026-12-17T00:00:00Z',
      },
    });
    render(<SessionPolicyPanel />);
    await screen.findByLabelText('Absolute duration (hours)');
    fireEvent.change(screen.getByLabelText('Change reason'), {
      target: { value: 'Prior accepted request' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save session policy' }));
    await screen.findByText(/accepted as policy version 2.*current policy is version 3/i);
  });
});
