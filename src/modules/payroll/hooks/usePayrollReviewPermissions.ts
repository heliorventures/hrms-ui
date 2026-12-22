import { PERMISSIONS } from '../../../auth/permissions';
import { createPermissionService } from '../../../auth/permissionService';
import { useAuth } from '../../../contexts/AuthContext';

export const usePayrollReviewPermissions = () => {
  const { clientSession } = useAuth();
  const service = createPermissionService(clientSession);
  return {
    readRuns: [
      PERMISSIONS.payrollPrepare,
      PERMISSIONS.payrollSubmit,
      PERMISSIONS.payrollApprove,
      PERMISSIONS.payrollGenerate,
      PERMISSIONS.payrollRegisterExport,
    ].some((permission) => service.canScopedPermission(permission, ['ALL'])),
    prepare: service.canScopedPermission(PERMISSIONS.payrollPrepare, ['ALL']),
    submit: service.canScopedPermission(PERMISSIONS.payrollSubmit, ['ALL']),
    approve: service.canScopedPermission(PERMISSIONS.payrollApprove, ['ALL']),
    generate: service.canScopedPermission(PERMISSIONS.payrollGenerate, ['ALL']),
    export: service.canScopedPermission(PERMISSIONS.payrollRegisterExport, ['ALL']),
    configure: service.canScopedPermission(PERMISSIONS.payrollReviewConfigure, ['ALL']),
  };
};
