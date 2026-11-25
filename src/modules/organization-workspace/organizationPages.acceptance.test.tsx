// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  ExecuteOrganizationCommandDocument,
  OrganizationApprovalsDocument,
  OrganizationCapabilityCatalogDocument,
  OrganizationCompaniesDocument,
  OrganizationConfigurationDocument,
  OrganizationConfigurationKind,
  OrganizationPendingCommandsDocument,
  OrganizationWorkspacesDocument,
} from '../../api/organization/graphql';

import OrganizationSettingsPage from './OrganizationSettingsPage';
import type { OrganizationClientScope } from './organizationTypes';
import OrganizationWorkspacePage from './OrganizationWorkspacePage';

const fixture = vi.hoisted(() => ({
  owner: 'owner',
  manage: false,
  delegate: false,
  capabilities: ['leave:approve'],
  pending: false,
  request: vi.fn(),
}));
vi.mock('./useOrganizationClient', () => ({
  useOrganizationClient: (): OrganizationClientScope => ({
    client: { request: fixture.request } as unknown as GraphQLClient,
    ownerKey: fixture.owner,
    sourceReady: true,
    sourceCompanyId: 'source',
    sourceCompanyName: 'Source company',
  }),
}));
const orgId = '00000000-0000-4000-8000-000000000001';
const memberId = '00000000-0000-4000-8000-000000000002';
const tenantId = '00000000-0000-4000-8000-000000000003';
const commandId = '00000000-0000-4000-8000-000000000004';
const page = { schemaVersion: 1, items: [], endCursor: null, hasNextPage: false, graphVersion: 1 };
const respond = (document: unknown) => {
  if (document === OrganizationWorkspacesDocument)
    return Promise.resolve({
      organizationWorkspaces: [
        {
          id: orgId,
          name: 'Example group',
          version: 1,
          canManage: fixture.manage,
          canDelegate: fixture.delegate,
          canApprove: false,
          canReview: false,
          canReport: false,
          canHistory: false,
          canPayroll: false,
        },
      ],
    });
  if (document === OrganizationCompaniesDocument)
    return Promise.resolve({
      organizationCompanies: [
        {
          membershipId: memberId,
          tenantId,
          name: 'Target company',
          status: 'ACTIVE',
          version: 1,
          runtimeStatus: 'ACTIVE',
          installedVersion: 1,
          directorySyncStatus: 'COMPLETE',
          capabilities: fixture.capabilities,
        },
      ],
    });
  if (document === OrganizationPendingCommandsDocument)
    return Promise.resolve({
      organizationPendingCommands: {
        ...page,
        items: fixture.pending
          ? [
              {
                command_id: commandId,
                resource_id: memberId,
                membership_id: memberId,
                tenant_id: tenantId,
                operation: 'leave_decision',
                expected_version: 1,
                status: 'AWAITING_CONFIRMATION',
              },
            ]
          : [],
      },
    });
  if (document === OrganizationApprovalsDocument)
    return Promise.resolve({ organizationApprovals: page });
  if (document === OrganizationCapabilityCatalogDocument)
    return Promise.resolve({ organizationCapabilityCatalog: [] });
  if (document === OrganizationConfigurationDocument)
    return Promise.resolve({
      organizationConfiguration: {
        ...page,
        nextCursor: null,
        organizationVersion: 1,
      },
    });
  return Promise.reject(new Error('Unexpected operation'));
};
beforeEach(() => {
  fixture.owner = 'owner';
  fixture.manage = false;
  fixture.delegate = false;
  fixture.capabilities = ['leave:approve'];
  fixture.pending = false;
  fixture.request.mockReset().mockImplementation(respond);
  vi.stubEnv('VITE_ORGANIZATION_ENABLED', 'true');
});
afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});
const LocationControls = () => {
  const navigate = useNavigate();
  const location = useLocation();
  return (
    <>
      <output aria-label="Current location">
        {location.pathname}
        {location.search}
      </output>
      <button
        onClick={() => {
          void navigate(-1);
        }}
      >
        Back
      </button>
    </>
  );
};
const App = ({ entry = '/organization-workspace' }: { entry?: string }) => (
  <MemoryRouter initialEntries={[entry]}>
    <LocationControls />
    <Routes>
      <Route path="/organization-workspace" element={<OrganizationWorkspacePage />} />
      <Route path="/organization-settings" element={<OrganizationSettingsPage />} />
    </Routes>
  </MemoryRouter>
);

it('keeps manager work separate from settings and restores section with browser Back', async () => {
  render(<App />);
  const team = await screen.findByRole('tab', { name: 'My team' });
  expect(screen.getByLabelText('Business target company').classList.contains('w-full')).toBe(true);
  expect(screen.getByLabelText('Organization').classList.contains('w-full')).toBe(true);
  expect(screen.queryByRole('link', { name: 'Organization settings' })).toBeNull();
  expect(team.getAttribute('tabindex')).toBe('-1');
  fireEvent.click(team);
  await waitFor(() =>
    expect(screen.getByLabelText('Current location').textContent).toContain('section=team')
  );
  fireEvent.click(screen.getByRole('button', { name: 'Back' }));
  await waitFor(() =>
    expect(screen.getByLabelText('Current location').textContent).toContain('section=inbox')
  );
  const personal = screen.getByRole('link', { name: 'My organization access' });
  personal.focus();
  expect(document.activeElement).toBe(personal);
});

it('opens metadata settings without querying business resources', async () => {
  fixture.manage = true;
  fixture.capabilities = [];
  render(<App entry="/organization-settings?section=companies" />);
  await screen.findByRole('button', { name: 'Invite company' });
  expect(fixture.request.mock.calls.some(([doc]) => doc === OrganizationApprovalsDocument)).toBe(
    false
  );
  expect(screen.queryByText('Business target company')).toBeNull();
});

it('replaces legacy administration links and separates assignments from role editing', async () => {
  fixture.delegate = true;
  fixture.capabilities = [];
  render(<App entry="/organization-workspace?task=administration&tab=roles" />);
  await screen.findByRole('tab', { name: 'Access assignments' });
  expect(screen.getByLabelText('Current location').textContent).toContain('/organization-settings');
  fireEvent.click(screen.getByRole('tab', { name: 'Access assignments' }));
  await screen.findByText('Grant an existing role');
  expect(screen.queryByRole('button', { name: 'Create role' })).toBeNull();
  expect(
    fixture.request.mock.calls.some(([doc]) => doc === OrganizationCapabilityCatalogDocument)
  ).toBe(false);
});

it('removes a forbidden setup section after permission revalidation', async () => {
  fixture.manage = true;
  fixture.capabilities = [];
  render(<App entry="/organization-settings?section=companies" />);
  await screen.findByRole('button', { name: 'Invite company' });
  fixture.manage = false;
  fireEvent.click(screen.getByRole('button', { name: 'Refresh access' }));
  await waitFor(() => expect(screen.queryByRole('button', { name: 'Invite company' })).toBeNull());
  await screen.findByText(/not available with your current organization access/);
  const count = fixture.request.mock.calls.filter(
    ([doc, vars]) =>
      doc === OrganizationConfigurationDocument &&
      (vars as { kind: OrganizationConfigurationKind }).kind ===
        OrganizationConfigurationKind.Companies
  ).length;
  expect(count).toBe(1);
});

it('recovers pending command references on page navigation without executing again', async () => {
  fixture.manage = true;
  fixture.pending = true;
  render(<App />);
  await screen.findByText(`Reference: ${commandId}`);
  fireEvent.click(screen.getByRole('link', { name: 'Organization settings' }));
  await screen.findByRole('button', { name: 'Invite company' });
  expect(screen.getByText(`Reference: ${commandId}`)).toBeTruthy();
  expect(
    screen.getByRole('button', { name: 'Retry original command' }).hasAttribute('disabled')
  ).toBe(true);
  expect(
    fixture.request.mock.calls.some(([doc]) => doc === ExecuteOrganizationCommandDocument)
  ).toBe(false);
});

it('discards a late response after a source identity switch in the real page shell', async () => {
  let resolve: ((value: unknown) => void) | undefined;
  fixture.request.mockImplementationOnce(
    () =>
      new Promise((done) => {
        resolve = done;
      })
  );
  const view = render(<App />);
  fixture.owner = 'different-owner';
  fixture.request.mockImplementation((doc: unknown) =>
    doc === OrganizationWorkspacesDocument
      ? Promise.resolve({ organizationWorkspaces: [] })
      : respond(doc)
  );
  view.rerender(<App />);
  await screen.findByText('No active organization assignments are available for this identity.');
  await act(async () => {
    resolve?.(await respond(OrganizationWorkspacesDocument));
  });
  expect(screen.queryByRole('tab', { name: 'Approvals' })).toBeNull();
});
