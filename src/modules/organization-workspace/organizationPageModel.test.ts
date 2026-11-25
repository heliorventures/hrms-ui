import { expect, it } from 'vitest';

import {
  organizationPageSections,
  resolveOrganizationLocation,
  type OrganizationPageAccess,
} from './organizationPageModel';
import type { OrganizationCompany, OrganizationWorkspace } from './organizationTypes';

const orgId = '00000000-0000-4000-8000-000000000001';
const memberId = '00000000-0000-4000-8000-000000000002';
const organization: OrganizationWorkspace = {
  id: orgId,
  name: 'Example organization',
  version: 1,
  canManage: false,
  canDelegate: false,
  canApprove: false,
  canReview: false,
  canReport: false,
  canHistory: false,
  canPayroll: false,
};
const company: OrganizationCompany = {
  membershipId: memberId,
  tenantId: '00000000-0000-4000-8000-000000000003',
  name: 'Example company',
  status: 'ACTIVE',
  version: 1,
  runtimeStatus: 'ACTIVE',
  installedVersion: 1,
  directorySyncStatus: 'COMPLETE',
  capabilities: ['leave:approve', 'employee:read'],
};
const access: OrganizationPageAccess = {
  sourceReady: true,
  page: 'work',
  workspaces: [organization],
  companiesByOrganization: { [orgId]: [company] },
};
const search = `?organization=${orgId}&company=${memberId}`;

it('resolves only currently permitted sections, without trusting URL capability requests', () => {
  expect(resolveOrganizationLocation(`${search}&section=payroll`, access)).toMatchObject({
    organizationId: orgId,
    companyId: memberId,
    page: 'work',
    section: 'inbox',
  });
  expect(organizationPageSections('work', access).map((item) => item.value)).toEqual([
    'inbox',
    'team',
  ]);
});

it('maps legacy administration links to metadata settings without adding business authority', () => {
  const adminAccess = { ...access, workspaces: [{ ...organization, canManage: true }] };
  expect(
    resolveOrganizationLocation(`${search}&task=administration&tab=roles`, adminAccess)
  ).toMatchObject({ page: 'settings', section: 'roles', companyId: null });
  expect(resolveOrganizationLocation(`${search}&section=administration`, access)).toMatchObject({
    page: 'work',
    section: 'inbox',
  });
});

it('removes revoked or unconfirmed company targets and their derived business sections', () => {
  const revoked = {
    ...access,
    companiesByOrganization: { [orgId]: [{ ...company, status: 'SUSPENDED' }] },
  };
  expect(resolveOrganizationLocation(`${search}&section=inbox`, revoked)).toMatchObject({
    companyId: null,
    section: null,
  });
  const pending = {
    ...access,
    companiesByOrganization: { [orgId]: [{ ...company, installedVersion: 0 }] },
  };
  expect(organizationPageSections('work', pending)).toEqual([]);
});

it('keeps useful settings for metadata-only administrators without payroll or employee sections', () => {
  const metadata = {
    ...access,
    workspaces: [{ ...organization, canManage: true }],
    companiesByOrganization: { [orgId]: [{ ...company, capabilities: [] }] },
  };
  expect(organizationPageSections('work', metadata)).toEqual([]);
  expect(organizationPageSections('settings', metadata).map((item) => item.value)).toEqual([
    'companies',
    'roles',
    'relationships',
    'directory',
    'activity',
  ]);
  expect(
    resolveOrganizationLocation('?section=companies', { ...metadata, page: 'settings' })
  ).toMatchObject({ page: 'settings', organizationId: orgId, section: 'companies' });
});

it('gives delegates role summaries and assignments without manage-only setup sections', () => {
  const delegate = { ...access, workspaces: [{ ...organization, canDelegate: true }] };
  expect(organizationPageSections('settings', delegate).map((item) => item.value)).toEqual([
    'roles',
    'assignments',
    'directory',
  ]);
});

it('discards unknown identifiers and renders personal access without organization membership', () => {
  expect(
    resolveOrganizationLocation('?organization=forged&company=anything&section=anything', access)
  ).toMatchObject({ organizationId: orgId, companyId: null, section: 'inbox' });
  expect(
    resolveOrganizationLocation(search, { ...access, page: 'access', workspaces: [] })
  ).toMatchObject({ organizationId: null, companyId: null, section: null, page: 'access' });
  expect(resolveOrganizationLocation(search, { ...access, sourceReady: false })).toMatchObject({
    organizationId: null,
    companyId: null,
    section: null,
  });
});

it('does not invent access when an explicit valid organization is unavailable', () => {
  expect(
    resolveOrganizationLocation('?organization=00000000-0000-4000-8000-000000000099', access)
  ).toMatchObject({ organizationId: null, companyId: null, section: null });
});

it('canonicalizes aliases once while preserving unrelated search state', () => {
  const first = resolveOrganizationLocation(`${search}&tab=team&filter=pending`, access);
  expect(first.replaceSearch).toBe(
    `?organization=${orgId}&company=${memberId}&filter=pending&section=team`
  );
  expect(resolveOrganizationLocation(first.replaceSearch ?? '', access).replaceSearch).toBeNull();
});
