import { useEffect, useState } from 'react';

import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

export const useBankQuery = <T>(load: () => Promise<T>) => {
  const [result, setResult] = useState<{ data: T | null; error: string | null; loading: boolean }>({
    data: null,
    error: null,
    loading: true,
  });
  useEffect(() => {
    let active = true;
    setResult({ data: null, error: null, loading: true });
    load().then(
      (data) => {
        if (active) setResult({ data, error: null, loading: false });
      },
      (cause: unknown) => {
        if (active) setResult({ data: null, error: graphQlUserMessage(cause), loading: false });
      }
    );
    return () => {
      active = false;
    };
  }, [load]);
  return result;
};
