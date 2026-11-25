// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

import {
  ExecuteOrganizationCommandDocument,
  OrganizationCompaniesDocument,
  OrganizationWorkspacesDocument,
} from '../../api/organization/graphql';

import { createCommandIntent } from './organizationCommand';
import type { OrganizationPage } from './organizationPageModel';
import type { OrganizationClientScope, OrganizationWorkspace } from './organizationTypes';
import { useOrganizationSession } from './useOrganizationSession';

afterEach(cleanup);

const orgId = '00000000-0000-4000-8000-000000000001';
const memberId = '00000000-0000-4000-8000-000000000002';
const organization: OrganizationWorkspace = {
  id: orgId,
  name: 'Example organization',
  version: 1,
  canManage: true,
  canDelegate: true,
  canApprove: false,
  canReview: false,
  canReport: false,
  canHistory: false,
  canPayroll: false,
};
const company = {
  membershipId: memberId,
  tenantId: '00000000-0000-4000-8000-000000000003',
  name: 'Example company',
  status: 'ACTIVE',
  version: 1,
  runtimeStatus: 'ACTIVE',
  installedVersion: 1,
  directorySyncStatus: 'COMPLETE',
  capabilities: ['leave:approve', 'employee:read', 'workflow:manage'],
};
const router = ({ children }: { children: ReactNode }) => (
  <MemoryRouter initialEntries={[`/organization-workspace?organization=${orgId}`]}>
    {children}
  </MemoryRouter>
);
const accessFor = (ownerKey: string, request: unknown): OrganizationClientScope => ({
  ownerKey,
  client: { request } as GraphQLClient,
  sourceCompanyId: 'source-company',
  sourceCompanyName: 'Source company',
  sourceReady: true,
});
const respond = (document: unknown) => {
  if (document === OrganizationWorkspacesDocument)
    return Promise.resolve({ organizationWorkspaces: [organization] });
  if (document === OrganizationCompaniesDocument)
    return Promise.resolve({ organizationCompanies: [company] });
  return Promise.reject(new Error('Unexpected operation'));
};

it('discards late workspace data after changing the source identity', async () => {
  let resolveOld: ((value: unknown) => void) | undefined;
  const oldRequest = vi.fn(
    () =>
      new Promise((resolve) => {
        resolveOld = resolve;
      })
  );
  const nextRequest = vi.fn(() => Promise.resolve({ organizationWorkspaces: [] }));
  const view = renderHook(({ access }) => useOrganizationSession('work', access), {
    wrapper: router,
    initialProps: { access: accessFor('old-owner', oldRequest) },
  });
  view.rerender({ access: accessFor('new-owner', nextRequest) });
  await waitFor(() => expect(view.result.current.ready).toBe(true));
  await act(async () => {
    resolveOld?.({ organizationWorkspaces: [organization] });
    await Promise.resolve();
  });
  expect(view.result.current.organization).toBeNull();
  expect(view.result.current.scope).toBeNull();
  expect(view.result.current.workspaces.data).toEqual([]);
});

it('reselects permitted sections and clears stale company scope after access refresh', async () => {
  let revoked = false;
  const request = vi.fn((document: unknown) => {
    if (revoked && document === OrganizationCompaniesDocument)
      return Promise.resolve({ organizationCompanies: [] });
    return respond(document);
  });
  const view = renderHook(() => useOrganizationSession('work', accessFor('owner', request)), {
    wrapper: router,
  });
  await waitFor(() => expect(view.result.current.scope?.companies).toHaveLength(1));
  act(() => {
    view.result.current.setCompany(memberId);
  });
  await waitFor(() => expect(view.result.current.scope?.company?.membershipId).toBe(memberId));
  act(() => view.result.current.setSection('team'));
  await waitFor(() => expect(view.result.current.location.section).toBe('team'));
  revoked = true;
  act(() => view.result.current.companies.refresh());
  await waitFor(() => expect(view.result.current.ready).toBe(true));
  await waitFor(() => expect(view.result.current.scope?.companies).toHaveLength(0));
  expect(view.result.current.scope?.company).toBeNull();
  expect(view.result.current.location.section).toBeNull();
});

it('retains uncertain command identity while switching section and does not execute it again', async () => {
  const request = vi.fn((document: unknown) =>
    document === ExecuteOrganizationCommandDocument
      ? Promise.reject(new Error('failed to fetch'))
      : respond(document)
  );
  const access = accessFor('command-owner', request);
  const view = renderHook(
    ({ page }: { page: OrganizationPage }) => useOrganizationSession(page, access),
    {
      wrapper: router,
      initialProps: { page: 'work' },
    }
  );
  await waitFor(() => expect(view.result.current.scope?.companies).toHaveLength(1));
  const intent = createCommandIntent(
    memberId,
    'workflow_save',
    '00000000-0000-4000-8000-000000000004',
    1,
    {}
  );
  await act(async () => {
    await view.result.current.commands.submit(orgId, company.name, intent);
  });
  view.rerender({ page: 'settings' });
  act(() => view.result.current.setSection('roles'));
  await waitFor(() => expect(view.result.current.location.section).toBe('roles'));
  expect(view.result.current.commands.commands[0].intent.commandId).toBe(intent.commandId);
  expect(
    request.mock.calls.filter(([document]) => document === ExecuteOrganizationCommandDocument)
  ).toHaveLength(1);
});

it('does not require metadata or membership reads for personal invitation and identity access', () => {
  const request = vi.fn(respond);
  const view = renderHook(
    () => useOrganizationSession('access', accessFor('personal-owner', request)),
    { wrapper: router }
  );
  expect(view.result.current.ready).toBe(true);
  expect(view.result.current.scope).toBeNull();
  expect(request).not.toHaveBeenCalled();
});
