import type { GraphQLClient } from 'graphql-request';
import { useLayoutEffect, useMemo, useState } from 'react';

import APPLY from '../../../../api/documents/correctLeaveHistory.graphql?raw';
import PREVIEW from '../../../../api/documents/leaveHistoryCorrectionPreview.graphql?raw';
import { useAsyncScope } from '../../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../../utils/graphqlUserMessage';

import { useProbationCorrectionOptions } from './useProbationCorrectionOptions';

type Year = {
  year: number;
  earned: string;
  expired: string;
  carried: string;
  entitlementDelta: string;
  carryDelta: string;
};
type Preview = { years: Year[] };

export const useProbationHistoryCorrection = (
  client: GraphQLClient,
  employeeId: string,
  allowed: boolean
) => {
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [policyId, setPolicyId] = useState('');
  const {
    types,
    policies,
    error: optionsError,
  } = useProbationCorrectionOptions(client, allowed, leaveTypeId);
  const [reason, setReason] = useState('');
  const [reviewed, setReviewed] = useState<Preview | null>(null);
  const [requestId, setRequestId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const owner = useMemo(
    () => ({ client, employeeId, leaveTypeId, policyId, reason }),
    [client, employeeId, leaveTypeId, policyId, reason]
  );
  const scope = useAsyncScope(owner, allowed);
  useLayoutEffect(() => {
    setLeaveTypeId('');
    setPolicyId('');
    setReason('');
    setError('');
  }, [client, employeeId]);
  useLayoutEffect(() => {
    setReviewed(null);
    setRequestId('');
    setMessage('');
    setBusy(false);
  }, [scope]);
  const run = async (apply: boolean) => {
    const request = scope.begin();
    if (!request) return;
    setBusy(true);
    setError('');
    setMessage('');
    const variables = { employeeId, leaveTypeId, policyCorrectionIds: [policyId] };
    try {
      if (apply) {
        await client.request(APPLY, { ...variables, requestId, reason: reason.trim(), reviewed });
        if (!request.isCurrent()) return;
        setMessage('Correction recorded. Refresh leave reconciliation to see the new revisions.');
        setReviewed(null);
      } else {
        const result = await client.request<{ leaveHistoryCorrectionPreview: Preview }>(
          PREVIEW,
          variables
        );
        if (!request.isCurrent()) return;
        setReviewed(result.leaveHistoryCorrectionPreview);
        setRequestId(crypto.randomUUID());
      }
    } catch (e: unknown) {
      if (request.isCurrent()) setError(graphQlUserMessage(e));
    } finally {
      if (request.isCurrent()) setBusy(false);
      request.release();
    }
  };
  return {
    types,
    policies,
    leaveTypeId,
    setLeaveTypeId: (id: string) => {
      setLeaveTypeId(id);
      setPolicyId('');
    },
    policyId,
    setPolicyId,
    reason,
    setReason,
    reviewed,
    busy,
    error: error || optionsError,
    message,
    run,
  };
};
