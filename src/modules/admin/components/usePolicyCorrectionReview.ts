import type { GraphQLClient } from 'graphql-request';
import { useLayoutEffect, useMemo, useState } from 'react';

import REVIEW from '../../../api/documents/reviewLeavePolicyCorrection.graphql?raw';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

export type Version = { id: string; effectiveFrom: string; mode: string };
export const usePolicyCorrectionReview = ({
  client,
  versions,
}: {
  client: GraphQLClient;
  versions: Version[];
}) => {
  const [originalVersionId, setOriginalVersionId] = useState('');
  const [rate, setRate] = useState('');
  const [carryEnabled, setCarryEnabled] = useState(false);
  const [maxCarryDays, setMaxCarryDays] = useState('');
  const [expiryMode, setExpiryMode] = useState('STANDARD');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const owner = useMemo(() => ({ client, versions }), [client, versions]);
  const scope = useAsyncScope(owner);
  useLayoutEffect(() => {
    setOriginalVersionId('');
    setRate('');
    setCarryEnabled(false);
    setMaxCarryDays('');
    setExpiryMode('STANDARD');
    setReason('');
    setBusy(false);
    setError('');
    setMessage('');
  }, [scope]);
  const selected = versions.find((version) => version.id === originalVersionId);
  const save = async () => {
    if (!selected) return;
    const request = scope.begin();
    if (!request) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await client.request(REVIEW, {
        input: {
          originalVersionId,
          mode: selected.mode,
          rate,
          carryEnabled,
          maxCarryDays: maxCarryDays.trim() || null,
          expiryMode,
          reason: reason.trim(),
        },
      });
      if (!request.isCurrent()) return;
      setMessage(
        'Reviewed policy correction recorded. Review each affected employee’s complete leave history before applying it.'
      );
    } catch (e: unknown) {
      if (request.isCurrent()) setError(graphQlUserMessage(e));
    } finally {
      if (request.isCurrent()) setBusy(false);
      request.release();
    }
  };
  return {
    originalVersionId,
    setOriginalVersionId,
    rate,
    setRate,
    carryEnabled,
    setCarryEnabled,
    maxCarryDays,
    setMaxCarryDays,
    expiryMode,
    setExpiryMode,
    reason,
    setReason,
    busy,
    error,
    message,
    selected,
    save,
  };
};
