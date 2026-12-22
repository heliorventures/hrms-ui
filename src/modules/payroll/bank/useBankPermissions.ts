import { PERMISSIONS } from '../../../auth/permissions';
import { createPermissionService } from '../../../auth/permissionService';
import { useAuth } from '../../../contexts/AuthContext';

export const useBankPermissions = () => {
  const { clientSession } = useAuth();
  const permissions = createPermissionService(clientSession);
  return {
    prepare: permissions.canScopedPermission(PERMISSIONS.payrollBankPrepare, ['ALL']),
    export: permissions.canScopedPermission(PERMISSIONS.payrollBankExport, ['ALL']),
    reconcile: permissions.canScopedPermission(PERMISSIONS.payrollBankReconcile, ['ALL']),
    configure: permissions.canScopedPermission(PERMISSIONS.payrollBankConfigure, ['ALL']),
  };
};
export type BankPermissions = ReturnType<typeof useBankPermissions>;
