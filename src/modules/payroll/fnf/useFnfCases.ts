import type { GraphQLClient } from 'graphql-request';
import { useCallback, useLayoutEffect, useState } from 'react';

import { FnfFinancialCasesDocument } from '../../../api/graphql/graphql';
import { useAsyncScope } from '../../../hooks/useAsyncScope';
import { graphQlUserMessage } from '../../../utils/graphqlUserMessage';

import type { FnfCase } from './fnfModel';

export const useFnfCases = (client: GraphQLClient, enabled: boolean) => {
  const scope = useAsyncScope(client, enabled);
  const [cases, setCases] = useState<FnfCase[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [next, setNext] = useState(false);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');
  const load = useCallback(
    async (after?: string) => {
      const request = scope.begin();
      if (!request) return;
      try {
        const result = await client.request<{
          fnfFinancialCases: { nodes: FnfCase[]; endCursor: string | null; hasNextPage: boolean };
        }>(FnfFinancialCasesDocument, { after, first: 25 });
        if (!request.isCurrent()) return;
        const page = result.fnfFinancialCases;
        setCases((prior) => (after ? [...prior, ...page.nodes] : page.nodes));
        setCursor(page.endCursor);
        setNext(page.hasNextPage);
      } catch (cause) {
        if (request.isCurrent()) setError(graphQlUserMessage(cause));
      } finally {
        request.release();
      }
    },
    [client, scope]
  );
  useLayoutEffect(() => {
    setCases([]);
    setCursor(null);
    setNext(false);
    setSelected('');
    setError('');
    void load();
  }, [load]);
  return { cases, cursor, next, selected, setSelected, error, load };
};
