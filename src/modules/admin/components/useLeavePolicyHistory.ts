import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';

import HISTORY from '../../../api/documents/leavePolicyHistory.graphql?raw';
import SNAPSHOT from '../../../api/documents/snapshotLeavePolicyHistory.graphql?raw';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

type Version = {
  id: string;
  effectiveFrom: string;
  mode: string;
  rate: string;
  expiryMode: string;
  reason: string;
};

export const useLeavePolicyHistory = ({
  policyId,
  leaveTypeId,
}: {
  policyId: string;
  leaveTypeId: string;
}) => {
  const client = useGraphClient('client');
  const owner = useMemo(() => ({ client, policyId, leaveTypeId }), [client, policyId, leaveTypeId]);
  const scope = useAsyncScope(owner);
  const [versions, setVersions] = useState<Version[]>([]);
  const [effectiveFrom, setEffectiveFrom] = useState('');
  const [expiryMode, setExpiryMode] = useState('STANDARD');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useLayoutEffect(() => {
    setVersions([]);
    setEffectiveFrom('');
    setExpiryMode('STANDARD');
    setReason('');
    setError('');
    setBusy(false);
  }, [scope]);
  const load = useCallback(async () => {
    const isCurrent = scope.capture();
    const result = await client.request<{ leavePolicyHistory: Version[] }>(HISTORY, {
      leaveTypeId,
    });
    if (isCurrent()) setVersions(result.leavePolicyHistory);
  }, [client, leaveTypeId, scope]);
  useEffect(() => {
    const request = scope.begin();
    if (!request) return;
    setBusy(true);
    void load()
      .catch((err: unknown) => {
        if (request.isCurrent()) setError(graphQlUserMessage(err));
      })
      .finally(() => {
        if (request.isCurrent()) setBusy(false);
        request.release();
      });
  }, [load, scope]);
  const save = async () => {
    const request = scope.begin();
    if (!request) return;
    setBusy(true);
    setError('');
    try {
      await client.request(SNAPSHOT, {
        policyId,
        effectiveFrom,
        expiryMode,
        reason: reason.trim(),
      });
      if (!request.isCurrent()) return;
      setReason('');
      await load();
    } catch (err: unknown) {
      if (request.isCurrent()) setError(graphQlUserMessage(err));
    } finally {
      if (request.isCurrent()) setBusy(false);
      request.release();
    }
  };
  return {
    client,
    versions,
    effectiveFrom,
    setEffectiveFrom,
    expiryMode,
    setExpiryMode,
    reason,
    setReason,
    error,
    busy,
    save,
  };
};
