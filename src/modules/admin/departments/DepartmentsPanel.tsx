import { authorizationStateKey, createPermissionService } from '../../../auth/permissionService';
import { useAuth } from '../../../contexts/AuthContext';

import { canManageDepartments } from './departmentAccess';
import DepartmentWorkspace from './DepartmentWorkspace';

const DepartmentsPanel = () => {
  const auth = useAuth();
  if (!canManageDepartments(createPermissionService(auth.clientSession)))
    return <p>Company-wide employee write or manage access is required to manage departments.</p>;
  return (
    <DepartmentWorkspace
      key={JSON.stringify([
        auth.tenantId,
        auth.user?.id,
        authorizationStateKey(auth.clientSession),
      ])}
    />
  );
};
export default DepartmentsPanel;
