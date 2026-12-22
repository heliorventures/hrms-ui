import { useCallback, useLayoutEffect, useState } from 'react';

import {
  ArchiveTenantRoleDocument,
  CreateTenantRoleDocument,
  RenameTenantRoleDocument,
  TenantRoleControlsDocument,
  type TenantRoleControlsQuery,
} from '../../api/rbac/graphql';
import { useAsyncScope } from '../../hooks/useAsyncScope';
import { useGraphClient } from '../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

const roleSaveError = (
  name: string,
  reason: string,
  archive: boolean,
  selectedId: string,
  selected: TenantRoleControlsQuery['tenantRoleControls'][number] | undefined
) => {
  if (selected?.isSystemRole) return 'System role identities cannot be changed.';
  if (selectedId && !selected) return 'The role list changed; select the role again.';
  if (!reason.trim() || (!archive && !name.trim()))
    return 'Enter the role name and an audit reason.';
  return null;
};

export const useTenantRoleLifecycle = (onChanged: () => void | Promise<void>) => {
  const client = useGraphClient('client');
  const scope = useAsyncScope(client);
  const [roles, setRoles] = useState<TenantRoleControlsQuery['tenantRoleControls']>([]);
  const [selectedId, setSelectedId] = useState('');
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const selected = roles.find((role) => role.id === selectedId);
  const reload = useCallback(async () => {
    const isCurrent = scope.capture();
    try {
      const result = await client.request(TenantRoleControlsDocument);
      if (isCurrent()) setRoles(result.tenantRoleControls);
    } catch (cause) {
      if (isCurrent()) setError(graphQlUserMessage(cause));
    }
  }, [client, scope]);
  useLayoutEffect(() => {
    setRoles([]);
    setSelectedId('');
    setName('');
    setReason('');
    setError(null);
    setBusy(false);
    void reload();
  }, [reload]);
  const select = (id: string) => {
    setSelectedId(id);
    setName(roles.find((role) => role.id === id)?.name ?? '');
    setReason('');
    setError(null);
  };
  const changeRole = (archive: boolean, roleId: string, expectedRevision: number) => {
    const variables = { roleId, expectedRevision, reason: reason.trim() };
    return archive
      ? client.request(ArchiveTenantRoleDocument, variables)
      : client.request(RenameTenantRoleDocument, { ...variables, name: name.trim() });
  };
  const refreshAfterChange = async (isCurrent: () => boolean) => {
    if (!isCurrent()) return;
    await reload();
    if (!isCurrent()) return;
    await onChanged();
    if (isCurrent()) select('');
  };
  const save = async (archive = false) => {
    if (busy) return;
    const invalid = roleSaveError(name, reason, archive, selectedId, selected);
    if (invalid) {
      setError(invalid);
      return;
    }
    const request = scope.begin();
    if (!request) return;
    setBusy(true);
    setError(null);
    try {
      if (!selected)
        await client.request(CreateTenantRoleDocument, {
          name: name.trim(),
          reason: reason.trim(),
        });
      else await changeRole(archive, selected.id, selected.revision);
      await refreshAfterChange(request.isCurrent);
    } catch (cause) {
      if (request.isCurrent()) setError(graphQlUserMessage(cause));
    } finally {
      if (request.isCurrent()) setBusy(false);
      request.release();
    }
  };
  return {
    roles,
    selectedId,
    selected,
    name,
    setName,
    reason,
    setReason,
    busy,
    error,
    select,
    save,
  };
};
