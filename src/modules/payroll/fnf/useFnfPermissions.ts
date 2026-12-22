import { PERMISSIONS } from '../../../auth/permissions';
import { createPermissionService } from '../../../auth/permissionService';
import { useAuth } from '../../../contexts/AuthContext';

export const useFnfPermissions = () => {
  const { clientSession, user } = useAuth();
  const permissions = createPermissionService(clientSession);
  return {
    prepare: permissions.canScopedPermission(PERMISSIONS.payrollFnfPrepare, ['ALL']),
    approve: permissions.canScopedPermission(PERMISSIONS.payrollFnfApprove, ['ALL']),
    recover: permissions.canScopedPermission(PERMISSIONS.payrollFnfRecovery, ['ALL']),
    cashSettle: permissions.canScopedPermission(PERMISSIONS.payrollFnfCashSettle, ['ALL']),
    configure: permissions.canScopedPermission(PERMISSIONS.payrollFnfConfigure, ['ALL']),
    userId: user?.id,
  };
};
export type FnfPermissions = ReturnType<typeof useFnfPermissions>;
