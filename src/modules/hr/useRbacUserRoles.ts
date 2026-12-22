import { useLayoutEffect, useMemo, useState } from 'react';

import { RoleIdsForUserDocument, SetUserRolesDocument } from '../../api/graphql/graphql';
import type { RbacAccessBoardQuery } from '../../api/rbac/graphql';
import { useDialogs } from '../../contexts/DialogContext';
import { useAsyncScope } from '../../hooks/useAsyncScope';
import type { useGraphClient } from '../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

export function useRbacUserRoles(
  client: ReturnType<typeof useGraphClient>,
  board: RbacAccessBoardQuery | null,
  setError: (message: string | null) => void,
  setInfo: (message: string | null) => void
) {
  const { confirm } = useDialogs();
  const [selectedUserId, selectUser] = useState<string | null>(null);
  const [roleIds, setRoleIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const owner = useMemo(() => ({ client, selectedUserId }), [client, selectedUserId]);
  const scope = useAsyncScope(owner);
  const [saving, setSaving] = useState(false);
  useLayoutEffect(() => {
    selectUser(null);
  }, [client]);
  useLayoutEffect(() => {
    setSaving(false);
  }, [scope]);
  useLayoutEffect(() => {
    setLoadedUserId(null);
    setRoleIds(new Set());
    if (!selectedUserId) return;
    let cancelled = false;
    setLoading(true);
    void client
      .request(RoleIdsForUserDocument, { userId: selectedUserId })
      .then((data) => {
        if (cancelled) return;
        setRoleIds(new Set(data.roleIdsForUser));
        setLoadedUserId(selectedUserId);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(graphQlUserMessage(err));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [client, selectedUserId, setError]);
  const toggle = (id: string) =>
    setRoleIds((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const userLabel =
    board?.tenantDirectoryUsers.find((row) => row.id === selectedUserId)?.username ??
    selectedUserId;
  const save = async () => {
    if (!selectedUserId || loadedUserId !== selectedUserId) return;
    const request = scope.begin();
    if (!request) return;
    setSaving(true);
    try {
      const confirmed = await confirm({
        title: 'Update assigned roles',
        message: `This replaces the role list for ${userLabel}. Assigned users must sign in again.`,
        confirmLabel: `Save ${roleIds.size} role(s)`,
      });
      if (!confirmed || !request.isCurrent()) return;
      setInfo(null);
      setError(null);
      await client.request(SetUserRolesDocument, {
        userId: selectedUserId,
        roleIds: Array.from(roleIds),
      });
      if (request.isCurrent()) setInfo('Roles saved. Assigned users must sign in again.');
    } catch (err) {
      if (request.isCurrent()) setError(graphQlUserMessage(err));
    } finally {
      if (request.isCurrent()) setSaving(false);
      request.release();
    }
  };
  return {
    selectedUserId,
    selectUser,
    roleIds,
    loading: loading || loadedUserId !== selectedUserId || saving,
    toggle,
    save,
  };
}
