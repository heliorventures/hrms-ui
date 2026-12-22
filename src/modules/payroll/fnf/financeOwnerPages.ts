import type { GraphQLClient } from 'graphql-request';

import { FinanceFollowUpOwnersDocument } from '../../../api/loans/graphql';
import type { FinanceOwner } from '../../loans/exitFinanceModel';

export const loadFinanceOwners = async (client: GraphQLClient): Promise<FinanceOwner[]> => {
  const owners = new Map<string, FinanceOwner>();
  const cursors = new Set<string>();
  let after: string | undefined;
  for (;;) {
    const result = await client.request(FinanceFollowUpOwnersDocument, {
      first: 100,
      ...(after ? { after } : {}),
    });
    const page = result.financeFollowUpOwners;
    page.nodes.forEach((owner) => owners.set(owner.id, owner));
    if (!page.pageInfo.hasNextPage) return Array.from(owners.values());
    const cursor = page.pageInfo.endCursor;
    if (!cursor || cursors.has(cursor)) {
      throw new Error(
        'Follow-up owner pages changed. Reload the settlement before selecting an owner.'
      );
    }
    cursors.add(cursor);
    after = cursor;
  }
};
