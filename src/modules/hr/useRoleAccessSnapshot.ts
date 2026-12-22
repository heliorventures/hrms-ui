import { useLayoutEffect, useState } from 'react';

import { RoleAccessConfigurationDocument, type RbacAccessBoardQuery } from '../../api/rbac/graphql';
import type { useGraphClient } from '../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

import { grantedScopes } from './rbacAccessDraft';
import type { RbacScopeRow } from './rbacTypes';

export const useRoleAccessSnapshot = (
  client: ReturnType<typeof useGraphClient>,
  board: RbacAccessBoardQuery | null,
  role: string | null,
  revision: number,
  setError: (message: string | null) => void
) => {
  const [permissionIds, setPermissionIds] = useState<Set<string>>(new Set());
  const [scopeRows, setScopeRows] = useState<RbacScopeRow[]>([]);
  const [inactiveIds, setInactiveIds] = useState<Set<string>>(new Set());
  const [loadedRoleId, setLoadedRoleId] = useState<string | null>(null);
  const [serverRevision, setServerRevision] = useState<number | null>(null);
  useLayoutEffect(() => {
    setLoadedRoleId(null);
    setServerRevision(null);
    setPermissionIds(new Set());
    setScopeRows([]);
    setInactiveIds(new Set());
    if (!role) return;
    let cancelled = false;
    void client
      .request(RoleAccessConfigurationDocument, { roleId: role })
      .then((data) => {
        if (cancelled) return;
        const snapshot = data.tenantRoleAccessConfiguration;
        const scopes = grantedScopes(
          board?.tenantCatalogPermissions ?? [],
          new Set(snapshot.permissionIds),
          snapshot.scopes
        );
        setPermissionIds(new Set(snapshot.permissionIds));
        setScopeRows(scopes);
        setInactiveIds(
          new Set(
            snapshot.permissionIds.filter((id) => {
              const permission = board?.tenantCatalogPermissions.find((row) => row.id === id);
              return (
                permission &&
                !scopes.some(
                  (scope) =>
                    scope.resource === permission.resource && scope.action === permission.action
                )
              );
            })
          )
        );
        setLoadedRoleId(role);
        setServerRevision(snapshot.revision);
      })
      .catch((cause: unknown) => {
        if (!cancelled) setError(graphQlUserMessage(cause));
      });
    return () => {
      cancelled = true;
    };
  }, [client, role, board, revision, setError]);
  return {
    permissionIds,
    setPermissionIds,
    scopeRows,
    setScopeRows,
    inactiveIds,
    loadedRoleId,
    serverRevision,
  };
};
