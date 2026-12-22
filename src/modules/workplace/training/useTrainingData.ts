import type { RequestDocument } from 'graphql-request';
import { useCallback, useEffect, useRef, useState } from 'react';

import { useGraphClient } from '../../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

export function useTrainingData<T>(
  document: RequestDocument,
  offset = 0,
  variables: Record<string, unknown> = {}
) {
  const client = useGraphClient('client');
  const [snapshot, setSnapshot] = useState<{ owner: typeof client; value: T } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generation, setGeneration] = useState(0);
  const sequence = useRef(0);
  const variableKey = JSON.stringify(variables);
  const refresh = useCallback(() => setGeneration((value) => value + 1), []);
  useEffect(() => {
    const current = ++sequence.current;
    setSnapshot(null);
    setLoading(true);
    setError(null);
    void client
      .request<T>(document, { ...(JSON.parse(variableKey) as Record<string, unknown>), offset })
      .then((result) => {
        if (sequence.current === current) setSnapshot({ owner: client, value: result });
      })
      .catch((failure: unknown) => {
        if (sequence.current === current) setError(graphQlUserMessage(failure));
      })
      .finally(() => {
        if (sequence.current === current) setLoading(false);
      });
    return () => {
      sequence.current += 1;
    };
  }, [client, document, generation, offset, variableKey]);
  return { data: snapshot?.owner === client ? snapshot.value : null, error, loading, refresh };
}

export function useTrainingCommand(refresh: () => void) {
  const client = useGraphClient('client');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const pending = useRef<{ key: string; requestId: string } | null>(null);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const run = async (document: RequestDocument, input: Record<string, unknown>) => {
    if (busy) return false;
    const key = JSON.stringify({ document, input });
    if (pending.current?.key !== key) pending.current = { key, requestId: crypto.randomUUID() };
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await client.request(document, { input: { ...input, requestId: pending.current.requestId } });
      pending.current = null;
      if (mounted.current) {
        setNotice('Saved. Refreshing current training records.');
        refresh();
      }
      return true;
    } catch (failure) {
      if (mounted.current) setError(graphQlUserMessage(failure));
      return false;
    } finally {
      if (mounted.current) setBusy(false);
    }
  };
  return { run, busy, error, notice };
}
