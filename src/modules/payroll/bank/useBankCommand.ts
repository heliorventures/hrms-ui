import { useEffect, useRef, useState } from 'react';

import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

export const useBankCommand = () => {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlight = useRef(false);
  const lifetime = useRef(0);
  const receipt = useRef<{ payload: string; id: string } | null>(null);
  useEffect(() => {
    const generation = ++lifetime.current;
    return () => {
      lifetime.current = generation + 1;
    };
  }, []);
  const run = async <T>(
    payload: unknown,
    operation: (requestId: string) => Promise<T>,
    accepted: (value: T) => void
  ) => {
    if (inFlight.current) return;
    const generation = lifetime.current;
    const key = JSON.stringify(payload);
    if (receipt.current?.payload !== key)
      receipt.current = { payload: key, id: crypto.randomUUID() };
    const { id } = receipt.current;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    try {
      const result = await operation(id);
      if (generation === lifetime.current) {
        receipt.current = null;
        accepted(result);
      }
    } catch (cause) {
      if (generation === lifetime.current) setError(graphQlUserMessage(cause));
    } finally {
      inFlight.current = false;
      if (generation === lifetime.current) setBusy(false);
    }
  };
  return { busy, error, run };
};
