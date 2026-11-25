// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

import {
  OrganizationApprovalsDocument,
  OrganizationCapabilityCatalogDocument,
  OrganizationCompaniesDocument,
  OrganizationConfigurationDocument,
  OrganizationOperation,
  OrganizationPendingCommandsDocument,
  OrganizationResourceDocument,
  OrganizationWorkspacesDocument,
} from '../../api/organization/graphql';

import type { OrganizationClientScope, OrganizationWorkspace } from './organizationTypes';
import OrganizationWorkspaceShell from './OrganizationWorkspaceShell';
import { useOrganizationSession } from './useOrganizationSession';

afterEach(cleanup);

const organization: OrganizationWorkspace = {
  id: '00000000-0000-4000-8000-000000000001',
  name: 'Synthetic Organization',
  version: 1,
  canManage: false,
  canDelegate: false,
  canApprove: false,
  canReview: false,
  canReport: false,
  canHistory: false,
  canPayroll: false,
};
const SessionShell = ({ access }: { access: OrganizationClientScope }) => {
  const session = useOrganizationSession('work', access);
  return <OrganizationWorkspaceShell session={session} />;
};
const accessWith = (request: unknown): OrganizationClientScope => ({
  client: { request } as GraphQLClient,
  ownerKey: 'source-user|source-company',
  sourceCompanyId: 'source-company',
  sourceCompanyName: 'Employment Company',
  sourceReady: true,
});

it('keeps payroll unavailable to metadata-only administrators', async () => {
  const request = vi.fn().mockImplementation((document: unknown) => {
    if (document === OrganizationWorkspacesDocument)
      return Promise.resolve({ organizationWorkspaces: [{ ...organization, canManage: true }] });
    if (document === OrganizationPendingCommandsDocument)
      return Promise.resolve({
        organizationPendingCommands: {
          schemaVersion: 1,
          items: [],
          hasNextPage: false,
          endCursor: null,
          graphVersion: 1,
        },
      });
    if (document === OrganizationCompaniesDocument)
      return Promise.resolve({
        organizationCompanies: [
          {
            membershipId: 'member-a',
            tenantId: 'company-a',
            name: 'Company A',
            status: 'ACTIVE',
            version: 1,
            runtimeStatus: 'ACTIVE',
            installedVersion: 1,
            directorySyncStatus: 'COMPLETE',
            capabilities: ['organization:manage'],
          },
        ],
      });
    if (document === OrganizationCapabilityCatalogDocument)
      return Promise.resolve({ organizationCapabilityCatalog: ['organization:manage'] });
    if (document === OrganizationConfigurationDocument)
      return Promise.resolve({
        organizationConfiguration: {
          schemaVersion: 1,
          items: [],
          nextCursor: null,
          organizationVersion: 1,
        },
      });
    return Promise.reject(new Error('Unexpected synthetic operation'));
  });
  render(
    <MemoryRouter>
      <SessionShell access={accessWith(request)} />
    </MemoryRouter>
  );
  await screen.findByText('No organization tasks are granted to this identity.');
  expect(screen.queryByRole('tab', { name: 'Payroll' })).toBeNull();
  expect(request.mock.calls.some(([document]) => document === OrganizationResourceDocument)).toBe(
    false
  );
});

it('does not read payroll until the user selects an explicit authorized business company', async () => {
  const request = vi.fn().mockImplementation((document: unknown) => {
    if (document === OrganizationWorkspacesDocument)
      return Promise.resolve({
        organizationWorkspaces: [{ ...organization, canApprove: true, canPayroll: true }],
      });
    if (document === OrganizationPendingCommandsDocument)
      return Promise.resolve({
        organizationPendingCommands: {
          schemaVersion: 1,
          items: [],
          hasNextPage: false,
          endCursor: null,
          graphVersion: 1,
        },
      });
    if (document === OrganizationCompaniesDocument)
      return Promise.resolve({
        organizationCompanies: [
          {
            membershipId: '00000000-0000-4000-8000-000000000002',
            tenantId: 'company-b',
            name: 'Company B',
            status: 'ACTIVE',
            version: 7,
            runtimeStatus: 'ACTIVE',
            installedVersion: 7,
            directorySyncStatus: 'COMPLETE',
            capabilities: ['leave:approve', 'payroll:manage'],
          },
        ],
      });
    if (document === OrganizationApprovalsDocument)
      return Promise.resolve({
        organizationApprovals: {
          schemaVersion: 1,
          items: [],
          endCursor: null,
          hasNextPage: false,
          graphVersion: 1,
        },
      });
    if (document === OrganizationResourceDocument)
      return Promise.resolve({
        organizationResource: {
          commandId: 'read-b',
          resourceId: '00000000-0000-4000-8000-000000000002',
          status: 'COMMITTED',
          resourceVersion: 7,
          result: { cycles: [], after: null, has_more: false },
        },
      });
    return Promise.reject(new Error('Unexpected synthetic operation'));
  });
  render(
    <MemoryRouter>
      <SessionShell access={accessWith(request)} />
    </MemoryRouter>
  );
  await waitFor(() => expect(screen.getByRole('tab', { name: 'Payroll' })).toBeDefined());
  fireEvent.click(screen.getByRole('tab', { name: 'Payroll' }));
  await waitFor(() =>
    expect(
      screen.getByText('Select the explicit business target company for payroll.')
    ).toBeDefined()
  );
  expect(request.mock.calls.some(([document]) => document === OrganizationResourceDocument)).toBe(
    false
  );
  fireEvent.change(screen.getByRole('combobox', { name: 'Business target company' }), {
    target: { value: '00000000-0000-4000-8000-000000000002' },
  });
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(
      OrganizationResourceDocument,
      expect.objectContaining({
        organizationId: '00000000-0000-4000-8000-000000000001',
        membershipId: '00000000-0000-4000-8000-000000000002',
        resourceId: '00000000-0000-4000-8000-000000000002',
        expectedVersion: 7,
        operation: OrganizationOperation.PayrollList,
      })
    )
  );
  expect(accessWith(request).sourceCompanyId).toBe('source-company');
});
