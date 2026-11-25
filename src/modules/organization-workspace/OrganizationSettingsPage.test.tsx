// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { afterEach, expect, it, vi } from 'vitest';

import {
  OrganizationCapabilityCatalogDocument,
  OrganizationConfigurationDocument,
  OrganizationConfigurationKind,
} from '../../api/organization/graphql';

import OrganizationSettingsSections from './OrganizationSettingsSections';
import type { OrganizationScope } from './organizationTypes';

afterEach(cleanup);
const scopeFor = (
  request: unknown,
  canManage: boolean,
  canDelegate: boolean
): OrganizationScope => ({
  client: { request } as GraphQLClient,
  ownerKey: 'owner',
  sourceReady: true,
  sourceCompanyId: 'source',
  sourceCompanyName: 'Example company',
  organization: {
    id: 'org',
    name: 'Group',
    version: 1,
    canManage,
    canDelegate,
    canApprove: false,
    canReview: false,
    canReport: false,
    canHistory: false,
    canPayroll: false,
  },
  companies: [],
  company: null,
  refreshAccess: vi.fn(),
  commands: {
    commands: [],
    submit: vi.fn(),
    retry: vi.fn(),
    check: vi.fn(),
    cancel: vi.fn(),
    retainOrganizations: vi.fn(),
    retainCompanies: vi.fn(),
    reset: vi.fn(),
    restorePending: vi.fn(),
    beginPendingRecovery: vi.fn(() => () => false),
  },
});
const requestFor = (binding = false) =>
  vi.fn((document: unknown, variables?: { kind?: string }) => {
    if (document === OrganizationCapabilityCatalogDocument)
      return Promise.resolve({ organizationCapabilityCatalog: [] });
    if (document === OrganizationConfigurationDocument)
      return Promise.resolve({
        organizationConfiguration: {
          schemaVersion: 1,
          organizationVersion: 1,
          nextCursor: null,
          items:
            binding && variables?.kind === OrganizationConfigurationKind.Bindings
              ? [
                  {
                    id: 'binding',
                    principal_id: 'principal',
                    role_id: 'role',
                    status: 'ACTIVE',
                    version: 1,
                    company_scopes: [
                      { organization_company_id: 'company', activation_status: 'PENDING' },
                    ],
                  },
                ]
              : [],
        },
      });
    return Promise.reject(new Error('Unexpected business operation'));
  });

it('metadata-only administration loads Companies without business requests', async () => {
  const request = requestFor();
  render(
    <OrganizationSettingsSections scope={scopeFor(request, true, false)} section="companies" />
  );
  await screen.findByRole('button', { name: 'Invite company' });
  expect(request.mock.calls.every(([doc]) => doc === OrganizationConfigurationDocument)).toBe(true);
});

it('delegates can assign without mounting the role editor or capability catalog', async () => {
  const request = requestFor();
  render(
    <OrganizationSettingsSections scope={scopeFor(request, false, true)} section="assignments" />
  );
  await screen.findByText('Organization role bindings');
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  expect(screen.queryByRole('button', { name: 'Create role' })).toBeNull();
  expect(request.mock.calls.every(([doc]) => doc !== OrganizationCapabilityCatalogDocument)).toBe(
    true
  );
});

it('roles does not fetch bindings', async () => {
  const request = requestFor();
  render(<OrganizationSettingsSections scope={scopeFor(request, true, true)} section="roles" />);
  await screen.findByRole('button', { name: 'Create role' });
  expect(
    request.mock.calls.some(([, vars]) => vars?.kind === OrganizationConfigurationKind.Bindings)
  ).toBe(false);
});

it('forbidden sections mount no data component', () => {
  const request = requestFor();
  render(
    <OrganizationSettingsSections scope={scopeFor(request, false, true)} section="companies" />
  );
  expect(request).not.toHaveBeenCalled();
  expect(screen.getByText(/not available with your current organization access/)).toBeTruthy();
});

it('a metadata manager without delegation cannot fetch assignments', () => {
  const request = requestFor();
  render(
    <OrganizationSettingsSections scope={scopeFor(request, true, false)} section="assignments" />
  );
  expect(request).not.toHaveBeenCalled();
});

it('shows pending source installation separately from central active binding status', async () => {
  const request = requestFor(true);
  render(
    <OrganizationSettingsSections scope={scopeFor(request, false, true)} section="assignments" />
  );
  expect(await screen.findByText('company: PENDING')).toBeTruthy();
  expect(screen.queryByText('company: ACTIVE')).toBeNull();
});
