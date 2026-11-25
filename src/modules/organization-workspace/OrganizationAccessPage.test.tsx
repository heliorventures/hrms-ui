// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  AcceptOrganizationCompanyDocument,
  OrganizationIdentityDocument,
  OrganizationInvitationsDocument,
  RegisterOrganizationIdentityDocument,
} from '../../api/organization/graphql';

import OrganizationAccessPage from './OrganizationAccessPage';
import type { OrganizationClientScope } from './organizationTypes';

const fixture = vi.hoisted(() => ({ ready: true, roleManage: true, request: vi.fn() }));
vi.mock('./useOrganizationClient', () => ({
  useOrganizationClient: (): OrganizationClientScope => ({
    ownerKey: 'source-identity',
    sourceReady: fixture.ready,
    sourceCompanyId: 'source',
    sourceCompanyName: 'Example company',
    client: { request: fixture.request } as unknown as GraphQLClient,
  }),
}));
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    clientSession: {
      permissions: new Set(fixture.roleManage ? ['role:manage'] : []),
      permissionScopes: { 'role:manage': 'ALL' },
      resourceScopes: {},
      jwtRoles: [],
      persona: 'EMPLOYEE',
      mustChangePassword: false,
    },
  }),
}));
beforeEach(() => {
  fixture.ready = true;
  fixture.roleManage = true;
  fixture.request.mockReset();
  vi.stubEnv('VITE_ORGANIZATION_ENABLED', 'true');
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});
const invitation = {
  id: 'membership',
  organization_id: 'organization',
  organization_name: 'Example group',
  organization_version: 3,
  version: 2,
};
const show = () =>
  render(
    <MemoryRouter>
      <OrganizationAccessPage />
    </MemoryRouter>
  );
const respond = (document: unknown) => {
  if (document === OrganizationInvitationsDocument)
    return Promise.resolve({ organizationInvitations: { schemaVersion: 1, items: [invitation] } });
  if (document === OrganizationIdentityDocument)
    return Promise.resolve({ myOrganizationIdentity: null });
  return Promise.resolve({});
};

it('allows an invited company administrator without a workspace to explicitly accept', async () => {
  fixture.request.mockImplementation(respond);
  show();
  const accept = await screen.findByRole('button', { name: 'Accept for this company' });
  expect(
    fixture.request.mock.calls.every(([doc]) => doc !== AcceptOrganizationCompanyDocument)
  ).toBe(true);
  fireEvent.click(accept);
  await waitFor(() =>
    expect(fixture.request).toHaveBeenCalledWith(AcceptOrganizationCompanyDocument, {
      organizationId: 'organization',
      membershipId: 'membership',
      expectedVersion: 3,
      expectedMembershipVersion: 2,
    })
  );
});

it('revalidates identity after registration without metadata administration', async () => {
  fixture.roleManage = false;
  fixture.request.mockImplementation(respond);
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Register this account' }));
  await waitFor(() =>
    expect(fixture.request).toHaveBeenCalledWith(RegisterOrganizationIdentityDocument)
  );
  await waitFor(() =>
    expect(
      fixture.request.mock.calls.filter(([doc]) => doc === OrganizationIdentityDocument).length
    ).toBe(2)
  );
  expect(fixture.request.mock.calls.every(([doc]) => doc !== OrganizationInvitationsDocument)).toBe(
    true
  );
});

it('shows source sign-in and makes no requests when signed out', () => {
  fixture.ready = false;
  show();
  expect(screen.getByText(/Sign in to your employment company/)).toBeTruthy();
  expect(fixture.request).not.toHaveBeenCalled();
});

it('treats no invitation as an empty state', async () => {
  fixture.request.mockImplementation((doc: unknown) =>
    doc === OrganizationInvitationsDocument
      ? Promise.resolve({ organizationInvitations: { schemaVersion: 1, items: [] } })
      : respond(doc)
  );
  show();
  expect(await screen.findByText('No pending invitations for your login company.')).toBeTruthy();
  expect(screen.queryByRole('alert')).toBeNull();
});

it('leaves recipient proof enforcement to the server and shows rejected acceptance', async () => {
  fixture.request.mockImplementation((doc: unknown) =>
    doc === AcceptOrganizationCompanyDocument
      ? Promise.reject(new Error('FORBIDDEN'))
      : respond(doc)
  );
  show();
  fireEvent.click(await screen.findByRole('button', { name: 'Accept for this company' }));
  expect(await screen.findByRole('alert')).toBeTruthy();
  expect(
    fixture.request.mock.calls.filter(([doc]) => doc === AcceptOrganizationCompanyDocument)
  ).toHaveLength(1);
});
