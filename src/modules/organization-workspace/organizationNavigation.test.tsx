// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import type { ParsedClientSession } from '../../auth/clientSession';
import { canAccessTenantPath } from '../../auth/navAccess';
import { findTourForRoute } from '../../guidance/tourRegistry';
import { NAVIGATION_DESTINATIONS } from '../../navigation/navigationModel';
import { filterNavigationDestinations } from '../../navigation/navigationSelectors';

import {
  publishOrganizationNavigation,
  readOrganizationNavigation,
} from './organizationNavigationStore';
import OrganizationPageInformation from './OrganizationPageInformation';

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});
const session: ParsedClientSession = {
  permissions: new Set(),
  permissionScopes: {},
  resourceScopes: {},
  jwtRoles: [],
  persona: 'EMPLOYEE',
  mustChangePassword: false,
};

it('search finds the workspace, settings and personal access destinations', () => {
  const results = filterNavigationDestinations(NAVIGATION_DESTINATIONS, 'organization');
  expect(results.map((item) => item.path)).toEqual(
    expect.arrayContaining([
      '/organization-workspace',
      '/organization-settings',
      '/organization-access',
    ])
  );
});

it('shows metadata settings only after current server authority is known', () => {
  expect(readOrganizationNavigation('new-owner')).toBe(false);
  publishOrganizationNavigation('new-owner', [{ canManage: true, canDelegate: false }]);
  expect(readOrganizationNavigation('new-owner')).toBe(true);
  expect(readOrganizationNavigation('different-source')).toBe(false);
  publishOrganizationNavigation('new-owner', []);
  expect(readOrganizationNavigation('new-owner')).toBe(false);
});

it('business permissions and role labels alone do not expose settings actions', () => {
  publishOrganizationNavigation('business-owner', [{ canManage: false, canDelegate: false }]);
  expect(readOrganizationNavigation('business-owner')).toBe(false);
  publishOrganizationNavigation('delegate-owner', [{ canManage: false, canDelegate: true }]);
  expect(readOrganizationNavigation('delegate-owner')).toBe(true);
});

it('allows authenticated direct routes to revalidate without granting settings authority', () => {
  vi.stubEnv('VITE_ORGANIZATION_ENABLED', 'true');
  for (const path of ['/organization-settings', '/organization-access']) {
    expect(canAccessTenantPath(path, { clientSession: session, can: () => false })).toBe(true);
    expect(canAccessTenantPath(path, { clientSession: null, can: () => true })).toBe(false);
  }
});

it('keeps action errors outside secondary Information content', () => {
  render(
    <>
      <OrganizationPageInformation page="settings" />
      <p role="alert">Save refused</p>
    </>
  );
  expect(screen.getByRole('alert').textContent).toBe('Save refused');
  expect(screen.getByRole('button', { name: /Information/i })).toBeTruthy();
});

it('provides route-specific guidance without advertising unauthorized actions', () => {
  for (const route of ['organization-workspace', 'organization-settings', 'organization-access']) {
    const tour = findTourForRoute(route);
    expect(tour?.routePaths).toContain(route);
    expect(tour?.steps.every((step) => step.destination === undefined)).toBe(true);
  }
});
