import { useEffect, useLayoutEffect, useState } from 'react';

import SAVE from '../../../api/documents/configureProbationPolicy.graphql?raw';
import LOAD from '../../../api/documents/probationPolicyConfiguration.graphql?raw';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

import {
  initialPolicyFields,
  policyFields,
  policyFieldsError,
  policySaveInput,
  type ProbationPolicy,
  type ProbationWorkflow,
} from './probationPolicyForm';

export const useProbationPolicy = () => {
  const client = useGraphClient('client');
  const scope = useAsyncScope(client);
  const [current, setCurrent] = useState<ProbationPolicy | null>(null);
  const [workflows, setWorkflows] = useState<ProbationWorkflow[]>([]);
  const [fields, setFields] = useState(initialPolicyFields);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  useLayoutEffect(() => {
    setCurrent(null);
    setWorkflows([]);
    setFields(initialPolicyFields);
    setError('');
    setMessage('');
    setBusy(false);
    setLoaded(false);
  }, [scope]);
  useEffect(() => {
    const isCurrent = scope.capture();
    void client
      .request<{
        latestProbationPolicy: ProbationPolicy | null;
        probationWorkflowOptions: ProbationWorkflow[];
      }>(LOAD)
      .then((result) => {
        if (!isCurrent()) return;
        const policy = result.latestProbationPolicy;
        setCurrent(policy);
        setWorkflows(result.probationWorkflowOptions);
        setLoaded(true);
        if (policy) setFields(policyFields(policy));
      })
      .catch((e: unknown) => {
        if (isCurrent()) setError(graphQlUserMessage(e));
      });
  }, [client, scope]);
  const save = async () => {
    const validation = policyFieldsError(fields);
    if (validation) {
      setError(validation);
      return;
    }
    const request = scope.begin();
    if (!request) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const result = await client.request<{ configureProbationPolicy: ProbationPolicy }>(SAVE, {
        input: policySaveInput(fields, current?.version ?? 0),
      });
      if (!request.isCurrent()) return;
      setCurrent(result.configureProbationPolicy);
      setFields(policyFields(result.configureProbationPolicy));
      setMessage('Probation policy version recorded. Existing cases retain their reviewed policy.');
    } catch (e: unknown) {
      if (request.isCurrent()) {
        setError(graphQlUserMessage(e));
        setLoaded(false);
      }
    } finally {
      if (request.isCurrent()) setBusy(false);
      request.release();
    }
  };
  return { current, workflows, fields, setFields, busy, loaded, error, message, save };
};
