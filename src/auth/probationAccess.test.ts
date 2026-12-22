import { expect, it } from 'vitest';

import type { ParsedClientSession } from './clientSession';
import { createPermissionService } from './permissionService';

it('admits a HOD-only confirmation task route without granting employee profile administration', () => {
  const session: ParsedClientSession = {
    jwtRoles: [],
    permissions: new Set(['employee:probation_hod']),
    resourceScopes: {},
    permissionScopes: { 'employee:probation_hod': 'DEPARTMENT' },
    persona: 'EMPLOYEE',
    mustChangePassword: false,
  };
  const access = createPermissionService(session);
  expect(access.canRoute('/probation/reviews')).toBe(true);
  expect(access.canRoute('/admin/employees')).toBe(false);
  expect(access.canRoute('/organization/profile-reviews')).toBe(false);
  expect(
    createPermissionService({ ...session, permissionScopes: {} }).canRoute('/probation/reviews')
  ).toBe(false);
});
