import type { GraphQLClient } from 'graphql-request';
import { useEffect, useLayoutEffect, useState } from 'react';

import type { useAsyncScope } from '../../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../../utils/graphqlUserMessage';

import { loadAdmissionFacts, type AdmissionFacts } from './probationAdmissionFactRequests';

type Scope = ReturnType<typeof useAsyncScope>;
type Facts = Awaited<ReturnType<typeof loadAdmissionFacts>>;
export async function refreshAdmissionFacts(
  client: GraphQLClient,
  employeeId: string,
  isCurrent: () => boolean,
  apply: (facts: Facts) => void
) {
  try {
    const facts = await loadAdmissionFacts(client, employeeId);
    if (isCurrent()) apply(facts);
  } catch {
    if (isCurrent()) apply(null);
  }
}
export function useProbationAdmissionFacts(
  client: GraphQLClient,
  employeeId: string,
  allowed: boolean,
  scope: Scope,
  setBusy: (value: boolean) => void,
  setError: (value: string) => void
) {
  const [facts, setFacts] = useState<AdmissionFacts | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [date, setDate] = useState('');
  const [employmentType, setEmploymentType] = useState('');
  useLayoutEffect(() => {
    setFacts(null);
    setLoaded(false);
    setDate('');
    setEmploymentType('');
  }, [scope]);
  useEffect(() => {
    if (!allowed) return;
    const lease = scope.begin();
    if (!lease) return;
    setBusy(true);
    void loadAdmissionFacts(client, employeeId)
      .then((value) => {
        if (!lease.isCurrent()) return;
        setFacts(value);
        setDate(value?.dateOfJoining ?? '');
        setEmploymentType(value?.employmentType ?? '');
        setLoaded(true);
      })
      .catch((error: unknown) => {
        if (lease.isCurrent()) {
          setError(graphQlUserMessage(error));
          setLoaded(true);
        }
      })
      .finally(() => {
        if (lease.isCurrent()) setBusy(false);
        lease.release();
      });
  }, [allowed, client, employeeId, scope, setBusy, setError]);
  return { facts, setFacts, loaded, date, setDate, employmentType, setEmploymentType };
}
