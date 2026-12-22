import type { GraphQLClient } from 'graphql-request';
import { expect, it, vi } from 'vitest';

import { FinanceFollowUpOwnersDocument } from '../../../api/loans/graphql';

import { loadFinanceOwners } from './financeOwnerPages';
import { loadCase } from './fnfCaseApi';

it('loads eligible follow-up owners beyond the first page', async () => {
  const firstOwners = Array.from({ length: 100 }, (_, index) => ({
    id: `owner-${index}`,
    name: `Finance owner ${index}`,
  }));
  const request = vi.fn((document: unknown, variables?: { after?: string }) => {
    if (document === FinanceFollowUpOwnersDocument) {
      return Promise.resolve({
        financeFollowUpOwners: variables?.after
          ? {
              nodes: [{ id: 'owner-101', name: 'Later owner' }],
              pageInfo: { hasNextPage: false, endCursor: null },
            }
          : { nodes: firstOwners, pageInfo: { hasNextPage: true, endCursor: 'owner-page-two' } },
      });
    }
    return Promise.resolve({
      fnfSourceCandidates: { sources: [] },
      fnfFinancialReview: {},
      previewFnfLoanExposure: {
        exposure: {
          fingerprint: 'exposure',
          asOf: '2026-12-20',
          settlementDate: '2026-12-20',
          loans: [],
        },
      },
      fnfStatement: null,
    });
  });
  const result = await loadCase(
    { request } as unknown as GraphQLClient,
    'separation',
    '2026-12-20'
  );

  expect(result.owners).toHaveLength(101);
  expect(result.owners[result.owners.length - 1]?.id).toBe('owner-101');
  expect(request).toHaveBeenCalledWith(FinanceFollowUpOwnersDocument, {
    first: 100,
    after: 'owner-page-two',
  });
});

it('fails visibly when the server advertises another page without a cursor', async () => {
  const request = vi.fn().mockResolvedValue({
    financeFollowUpOwners: {
      nodes: [],
      pageInfo: { hasNextPage: true, endCursor: null },
    },
  });
  await expect(loadFinanceOwners({ request } as unknown as GraphQLClient)).rejects.toThrow();
  expect(request).toHaveBeenCalledTimes(1);
});

it('rejects a repeated cursor instead of looping or returning an incomplete owner list', async () => {
  const request = vi.fn().mockResolvedValue({
    financeFollowUpOwners: {
      nodes: [{ id: 'owner', name: 'Owner' }],
      pageInfo: { hasNextPage: true, endCursor: 'same' },
    },
  });
  await expect(loadFinanceOwners({ request } as unknown as GraphQLClient)).rejects.toThrow();
  expect(request).toHaveBeenCalledTimes(2);
});

it('propagates a later-page failure so the selector cannot silently omit eligible owners', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({
      financeFollowUpOwners: {
        nodes: [{ id: 'owner', name: 'Owner' }],
        pageInfo: { hasNextPage: true, endCursor: 'next' },
      },
    })
    .mockRejectedValueOnce(new Error('Owner page unavailable'));
  await expect(loadFinanceOwners({ request } as unknown as GraphQLClient)).rejects.toThrow(
    'Owner page unavailable'
  );
});
