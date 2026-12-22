import type { GraphQLClient } from 'graphql-request';
import { useLayoutEffect, useMemo, useState } from 'react';

import { FnfPolicyDocument, PublishFnfPolicyDocument } from '../../../api/graphql/graphql';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

import { emptyFnfPolicy, fnfPolicyInput, type FnfPolicyData } from './fnfPolicyForm';

export const useFnfPolicy = (client: GraphQLClient) => {
  const [values, setValues] = useState(emptyFnfPolicy);
  const [date, setDate] = useState('');
  const owner = useMemo(() => ({ client, date }), [client, date]);
  const scope = useAsyncScope(owner);
  const [current, setCurrent] = useState<FnfPolicyData | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  useLayoutEffect(() => {
    setValues(emptyFnfPolicy());
    setDate('');
  }, [client]);
  useLayoutEffect(() => {
    setCurrent(null);
    setMessage('');
    setBusy(false);
  }, [scope]);
  const run = async (publish: boolean) => {
    const request = scope.begin();
    if (!request) return;
    setBusy(true);
    setMessage('');
    try {
      if (publish) {
        await client.request(PublishFnfPolicyDocument, {
          input: fnfPolicyInput(values, current, date),
        });
        if (!request.isCurrent()) return;
        setMessage('Effective F&F policy published. Recalculate affected unissued drafts.');
      }
      const result = await client.request<{ fnfPolicy: FnfPolicyData }>(FnfPolicyDocument, {
        date,
      });
      if (request.isCurrent()) setCurrent(result.fnfPolicy);
    } catch (cause) {
      if (request.isCurrent()) setMessage(graphQlUserMessage(cause));
    } finally {
      if (request.isCurrent()) setBusy(false);
      request.release();
    }
  };
  return { values, setValues, date, setDate, current, message, busy, run };
};
