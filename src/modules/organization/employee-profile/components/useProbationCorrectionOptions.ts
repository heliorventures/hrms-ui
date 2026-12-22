import type { GraphQLClient } from 'graphql-request';
import { useEffect, useState } from 'react';

import CORRECTIONS from '../../../../api/documents/leavePolicyCorrections.graphql?raw';
import TYPES from '../../../../api/documents/probationLeaveTypes.graphql?raw';
import { graphQlUserMessage } from '../../../../utils/graphqlUserMessage';

type Policy = {
  id: string;
  effectiveFrom: string;
  revision: number;
  rate: string;
  expiryMode: string;
  reason: string;
};
export const useProbationCorrectionOptions = (
  client: GraphQLClient,
  allowed: boolean,
  leaveTypeId: string
) => {
  const [types, setTypes] = useState<{ id: string; name: string }[]>([]);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!allowed) return;
    let active = true;
    void client
      .request<{ leaveTypes: typeof types }>(TYPES)
      .then((r) => {
        if (active) setTypes(r.leaveTypes);
      })
      .catch((e: unknown) => {
        if (active) setError(graphQlUserMessage(e));
      });
    return () => {
      active = false;
    };
  }, [allowed, client]);
  useEffect(() => {
    setPolicies([]);
    if (!allowed || !leaveTypeId) return;
    let active = true;
    void client
      .request<{ leavePolicyCorrections: Policy[] }>(CORRECTIONS, { leaveTypeId })
      .then((r) => {
        if (active) setPolicies(r.leavePolicyCorrections);
      })
      .catch((e: unknown) => {
        if (active) setError(graphQlUserMessage(e));
      });
    return () => {
      active = false;
    };
  }, [allowed, client, leaveTypeId]);
  return { types, policies, error };
};
