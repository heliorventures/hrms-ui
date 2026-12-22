import { useLayoutEffect, useMemo, useState } from 'react';

import { SetRoleAccessDocument, type RbacAccessBoardQuery } from '../../api/rbac/graphql';
import { useDialogs } from '../../contexts/DialogContext';
import { useAsyncScope } from '../../hooks/useAsyncScope';
import type { useGraphClient } from '../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

import {
  roleAccessConfirmation,
  reviewedRoleAccessDraft,
  roleAccessSaveTarget,
  toggleRbacId,
} from './rbacAccessDraft';
import type { RbacPermissionRow } from './rbacTypes';
import { useRoleAccessSnapshot } from './useRoleAccessSnapshot';

export function useRbacRoleAccess(
  client: ReturnType<typeof useGraphClient>,
  board: RbacAccessBoardQuery | null,
  setError: (message: string | null) => void,
  setInfo: (message: string | null) => void
) {
  const { confirm } = useDialogs();
  const [selectedRoleId, selectRole] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  const [reason, setReason] = useState('');
  const owner = useMemo(() => ({ client, selectedRoleId }), [client, selectedRoleId]);
  const scope = useAsyncScope(owner);
  useLayoutEffect(() => {
    selectRole(null);
    setReason('');
  }, [client]);
  useLayoutEffect(() => {
    setSaving(false);
  }, [scope]);
  const snapshot = useRoleAccessSnapshot(client, board, selectedRoleId, revision, setError);
  const {
    permissionIds,
    setPermissionIds,
    scopeRows,
    setScopeRows,
    inactiveIds,
    loadedRoleId,
    serverRevision,
  } = snapshot;
  const permissionsByResource = useMemo(() => {
    const result = new Map<string, RbacPermissionRow[]>();
    for (const permission of board?.tenantCatalogPermissions ?? []) {
      if (!result.has(permission.resource)) result.set(permission.resource, []);
      result.get(permission.resource)?.push(permission);
    }
    return result;
  }, [board]);
  const toggle = (id: string) => setPermissionIds((previous) => toggleRbacId(previous, id));
  const changeScope = (permission: RbacPermissionRow, scopeType: string) =>
    setScopeRows((previous) => [
      ...previous.filter(
        (row) => row.resource !== permission.resource || row.action !== permission.action
      ),
      ...(scopeType
        ? [{ resource: permission.resource, action: permission.action, scopeType }]
        : []),
    ]);
  const target = roleAccessSaveTarget({
    selected: selectedRoleId,
    loaded: loadedRoleId,
    saving,
    revision: serverRevision,
    roles: board?.tenantDirectoryRoles ?? [],
  });
  const draft = () =>
    reviewedRoleAccessDraft({
      catalog: board?.tenantCatalogPermissions ?? [],
      ids: permissionIds,
      scopes: scopeRows,
      inactive: inactiveIds,
      reason,
    });
  const save = async () => {
    if (!target) return;
    const request = scope.begin();
    if (!request) return;
    setSaving(true);
    try {
      const changes = draft();
      if ('error' in changes) {
        setError(changes.error);
        return;
      }
      const confirmed = await confirm(roleAccessConfirmation(target.name, changes.scopes));
      if (!confirmed || !request.isCurrent()) return;
      setInfo(null);
      setError(null);
      await client.request(SetRoleAccessDocument, {
        roleId: target.id,
        ...changes,
        expectedRevision: target.revision,
        reason: reason.trim(),
      });
      if (!request.isCurrent()) return;
      setInfo('Permissions and scopes saved together. Assigned users must sign in again.');
      setRevision((value) => value + 1);
    } catch (err) {
      if (request.isCurrent()) setError(graphQlUserMessage(err));
    } finally {
      if (request.isCurrent()) setSaving(false);
      request.release();
    }
  };
  return {
    selectedRoleId,
    reason,
    setReason,
    selectRole,
    permissionIds,
    scopeRows,
    saving,
    loading: loadedRoleId !== selectedRoleId,
    permissionsByResource,
    toggle,
    changeScope,
    save,
  };
}
