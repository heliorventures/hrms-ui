import { expect, it } from 'vitest';

import { createPermissionService } from './permissionService';

const access = (permission: string, scope: string) =>
  createPermissionService({
    permissions: new Set([permission]),
    permissionScopes: { [permission]: scope },
    resourceScopes: {},
    jwtRoles: [],
    employeeId: 'employee',
    persona: 'EMPLOYEE',
    mustChangePassword: false,
  });

it('admits assigned learning only with exact SELF read or ALL administration', () => {
  expect(access('learning:read', 'SELF').canRoute('/workplace/learning')).toBe(true);
  expect(access('learning:read', 'TEAM').canRoute('/workplace/learning')).toBe(false);
  expect(access('learning:manage', 'SELF').canRoute('/workplace/learning')).toBe(false);
  expect(access('learning:manage', 'ALL').canRoute('/workplace/learning')).toBe(true);
  expect(access('employee:read', 'SELF').canRoute('/workplace/learning')).toBe(false);
});
