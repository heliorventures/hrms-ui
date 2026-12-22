import type { GraphQLClient } from 'graphql-request';
import { useMemo, useState } from 'react';

import { FnfCashCandidatesDocument } from '../../../api/bank-payments/graphql';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

type Candidate = {
  fnfId: string;
  employeeId: string;
  liabilityId: string;
  sourceVersion: string;
  revision: number;
  fingerprint: string;
  employeeCode: string;
  employeeName: string;
  issuedMinor: string;
  outstandingMinor: string;
  availableMinor: string;
};

export const useFnfCashCandidates = (client: GraphQLClient, fnfId?: string) => {
  const scope = useAsyncScope(client);
  const pending = useMemo(() => ({ scope, generation: 0, refresh: false }), [scope]);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Candidate[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [next, setNext] = useState<string | null>(null);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const load = async (after: string | null = null) => {
    const request = pending.scope.begin();
    if (!request) return;
    const { generation } = pending;
    const isCurrent = () => request.isCurrent() && generation === pending.generation;
    if (after === null) pending.refresh = false;
    try {
      const result = await client.request<{
        fnfCashCandidates: { items: Candidate[]; next: string | null };
      }>(FnfCashCandidatesDocument, { after, first: 25, fnfId: fnfId ?? null });
      if (!isCurrent()) return;
      setItems((prior) =>
        after ? [...prior, ...result.fnfCashCandidates.items] : result.fnfCashCandidates.items
      );
      setLoaded(true);
      setNext(result.fnfCashCandidates.next);
      setError('');
    } catch (cause) {
      if (isCurrent()) setError(graphQlUserMessage(cause));
    } finally {
      const current = request.isCurrent();
      request.release();
      if (current && pending.refresh) void load();
    }
  };
  const refresh = () => {
    pending.generation += 1;
    pending.refresh = true;
    setItems([]);
    setNext(null);
    setSelected('');
    setLoaded(false);
    void load();
  };
  const candidate = items.find((item) => item.liabilityId === selected);
  return {
    scope,
    open,
    setOpen,
    items,
    loaded,
    next,
    selected,
    setSelected,
    error,
    load,
    refresh,
    candidate,
  };
};
