import type { GraphQLClient } from 'graphql-request';
import { useMemo, useState } from 'react';

import { SalaryPaymentRefundCandidatesDocument } from '../../../api/bank-payments/graphql';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

import type { RefundCandidate } from './refundModel';

const appendCandidates = (previous: RefundCandidate[], next: RefundCandidate[], append: boolean) =>
  append ? [...previous, ...next] : next;
const isFresh = (current: boolean, generation: number, latest: number) =>
  current && generation === latest;

export const useRefundCandidates = (client: GraphQLClient) => {
  const scope = useAsyncScope(client);
  const pending = useMemo(() => ({ scope, generation: 0, refresh: false }), [scope]);
  const [items, setItems] = useState<RefundCandidate[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = async (after: string | null = null) => {
    const request = scope.begin();
    if (!request) return;
    const { generation } = pending;
    if (!after) pending.refresh = false;
    setLoading(true);
    try {
      const { salaryPaymentRefundCandidates } = await client.request<{
        salaryPaymentRefundCandidates: { items: RefundCandidate[]; next: string | null };
      }>(SalaryPaymentRefundCandidatesDocument, { after, first: 25 });
      if (!isFresh(request.isCurrent(), generation, pending.generation)) return;
      setItems((previous) =>
        appendCandidates(previous, salaryPaymentRefundCandidates.items, !!after)
      );
      setNext(salaryPaymentRefundCandidates.next);
      setLoaded(true);
      setError('');
    } catch (cause) {
      if (isFresh(request.isCurrent(), generation, pending.generation))
        setError(graphQlUserMessage(cause));
    } finally {
      const current = request.isCurrent();
      request.release();
      if (current) setLoading(false);
      if (current && pending.refresh) void load();
    }
  };
  const refresh = () => {
    pending.generation += 1;
    pending.refresh = true;
    setItems([]);
    setNext(null);
    setLoaded(false);
    setError('');
    void load();
  };
  return { scope, items, next, loaded, loading, error, load, refresh };
};
