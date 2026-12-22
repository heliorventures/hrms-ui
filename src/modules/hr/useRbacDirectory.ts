import { useCallback, useLayoutEffect, useRef, useState } from 'react';

import { RbacAccessBoardDocument, type RbacAccessBoardQuery } from '../../api/rbac/graphql';
import { useAsyncScope } from '../../hooks/useAsyncScope';
import type { useGraphClient } from '../../hooks/useGraphClient';
import { graphQlUserMessage } from '../../utils/graphqlUserMessage';

export function useRbacDirectory(
  client: ReturnType<typeof useGraphClient>,
  setError: (message: string | null) => void
) {
  const [data, setData] = useState<{ owner: typeof client; board: RbacAccessBoardQuery } | null>(
    null
  );
  const scope = useAsyncScope(client);
  const sequence = useRef(0);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    const isCurrent = scope.capture();
    if (!isCurrent()) return;
    const requestId = ++sequence.current;
    const current = () => isCurrent() && requestId === sequence.current;
    setLoading(true);
    setError(null);
    try {
      const board = await client.request(RbacAccessBoardDocument);
      if (current()) setData({ owner: client, board });
    } catch (err) {
      if (current()) setError(graphQlUserMessage(err));
    } finally {
      if (current()) setLoading(false);
    }
  }, [client, scope, setError]);
  useLayoutEffect(() => {
    setData(null);
    void reload();
  }, [reload]);
  return { board: data?.owner === client ? data.board : null, loading, reload };
}
