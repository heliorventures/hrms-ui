import { useLayoutEffect, useMemo, useState } from 'react';

import {
  EmployeeModalDirectoryDocument,
  EmployeeModalAdminDirectoryDocument,
} from '../../../api/graphql/graphql';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';
import {
  buildDesignationOptions,
  buildManagerOptions,
  type SelectOption,
} from '../employeeFormOptions';

interface Directory {
  designations: { id: string; title: string }[];
  employees: { id: string; employeeCode: string; fullName: string }[];
  tenantDirectoryRoles?: { id: string; name: string; isSystemRole: boolean }[];
}
export const useEmployeeCreateDirectory = (isOpen: boolean, manageLogin: boolean) => {
  const client = useGraphClient('client');
  const owner = useMemo(() => ({ client, manageLogin }), [client, manageLogin]);
  const scope = useAsyncScope(owner, isOpen);
  const [designations, setDesignations] = useState<SelectOption[]>([]);
  const [managers, setManagers] = useState<SelectOption[]>([]);
  const [roles, setRoles] = useState<SelectOption[]>([]);
  const [error, setError] = useState<string | null>(null);
  useLayoutEffect(() => {
    setDesignations([]);
    setManagers([]);
    setRoles([]);
    setError(null);
    if (!isOpen) return;
    const isCurrent = scope.capture();
    void client
      .request<Directory>(
        manageLogin ? EmployeeModalAdminDirectoryDocument : EmployeeModalDirectoryDocument,
        { dlim: 1, glim: 100, elim: 100, rlim: 80 }
      )
      .then((result) => {
        if (!isCurrent()) return;
        setDesignations(buildDesignationOptions(result.designations));
        setManagers(buildManagerOptions(result.employees));
        setRoles([
          { value: '', label: 'No role assigned' },
          ...(result.tenantDirectoryRoles ?? []).map((role) => ({
            value: role.id,
            label: role.isSystemRole ? `${role.name} (system)` : role.name,
          })),
        ]);
      })
      .catch((cause: unknown) => {
        if (isCurrent()) setError(graphQlUserMessage(cause));
      });
  }, [client, isOpen, manageLogin, scope]);
  return { designations, managers, roles, error };
};
