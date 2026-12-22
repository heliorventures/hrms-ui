import type { GraphQLClient } from 'graphql-request';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';

import {
  ChangeEmployeeProbationDocument,
  EmployeeProbationDocument,
} from '../../../../api/graphql/graphql';
import { useAsyncScope } from '../../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../../utils/graphqlUserMessage';

type State = {
  plannedEnd?: string | null;
  confirmationDate?: string | null;
  provenance: string;
  classification: string;
  revision: number;
};

const reviewedChange = (state: State | null, date: string, reason: string) => {
  if (!state || !date || !reason.trim()) return null;
  return { date, reason: reason.trim(), expectedRevision: state.revision };
};

const recoverProbationState = async (
  error: unknown,
  isCurrent: () => boolean,
  refresh: () => Promise<State>,
  setState: (value: State | null) => void,
  setError: (value: string) => void
) => {
  if (!isCurrent()) return;
  setError(graphQlUserMessage(error));
  try {
    const current = await refresh();
    if (isCurrent()) setState(current);
  } catch {
    if (isCurrent()) setState(null);
  }
};

export const useProbationManagement = ({
  client,
  employeeId,
}: {
  client: GraphQLClient;
  employeeId: string;
}) => {
  const [state, setState] = useState<State | null>(null);
  const [date, setDate] = useState('');
  const [reason, setReason] = useState('');
  const [action, setAction] = useState<
    'PLAN' | 'CONFIRM' | 'REVERSE' | 'DISCARD_IMPORTED' | 'NO_PROBATION'
  >('PLAN');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const owner = useMemo(() => ({ client, employeeId }), [client, employeeId]);
  const scope = useAsyncScope(owner);
  useLayoutEffect(() => {
    setState(null);
    setDate('');
    setReason('');
    setAction('PLAN');
    setError('');
    setSaving(false);
  }, [scope]);
  const refresh = useCallback(async () => {
    const result = await client.request(EmployeeProbationDocument, { employeeId });
    return result.employeeProbation;
  }, [client, employeeId]);
  useEffect(() => {
    const isCurrent = scope.capture();
    let current = true;
    setState(null);
    setError('');
    void refresh()
      .then((value) => {
        if (current && isCurrent()) setState(value);
      })
      .catch((err: unknown) => {
        if (current && isCurrent()) setError(graphQlUserMessage(err));
      });
    return () => {
      current = false;
    };
  }, [refresh, scope]);
  async function save() {
    const change = reviewedChange(state, date, reason);
    if (!change) return;
    const request = scope.begin();
    if (!request) return;
    setSaving(true);
    setError('');
    try {
      const result = await client.request(ChangeEmployeeProbationDocument, {
        input: {
          employeeId,
          action,
          ...change,
        },
      });
      if (!request.isCurrent()) return;
      setState(result.changeEmployeeProbation);
      setDate('');
      setReason('');
    } catch (err: unknown) {
      await recoverProbationState(err, request.isCurrent, refresh, setState, setError);
    } finally {
      if (request.isCurrent()) setSaving(false);
      request.release();
    }
  }
  return { state, date, setDate, reason, setReason, action, setAction, error, saving, save };
};
