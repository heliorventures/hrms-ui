import { PERMISSIONS } from '../../../auth/permissions';
import type { createPermissionService } from '../../../auth/permissionService';

export const canManageDepartments = (access: ReturnType<typeof createPermissionService>) =>
  [PERMISSIONS.employeeWrite, PERMISSIONS.employeeManage].some((permission) =>
    access.canScopedPermission(permission, ['ALL'])
  );
