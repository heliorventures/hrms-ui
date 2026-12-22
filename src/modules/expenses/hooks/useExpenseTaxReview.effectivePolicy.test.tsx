// @vitest-environment jsdom
import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';

import { ReviewExpenseTaxDocument } from '../../../api/graphql/graphql';

import { useExpenseTaxReview } from './useExpenseTaxReview';

const graph = vi.hoisted(() => ({
  request: vi.fn<(document: unknown, variables?: unknown) => Promise<unknown>>(),
}));
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => graph }));

it('submits the policy effective on the entered value date rather than a later revision', async () => {
  graph.request.mockReset();
  graph.request.mockImplementation((document: unknown) =>
    document === ReviewExpenseTaxDocument
      ? Promise.resolve({ reviewExpenseTax: {} })
      : Promise.resolve({
          expenseTaxWorkbench: {
            categories: [
              {
                id: 'category',
                name: 'Travel',
                policy: { revision: 2 },
                effective_policy: { revision: 1 },
              },
            ],
            claims: [
              { id: 'claim', category_id: 'category', title: 'Travel', approved_amount: '100' },
            ],
            next_cursor: null,
            basis_date: '2026-12-01',
          },
        })
  );
  const { result } = renderHook(() => useExpenseTaxReview());
  await waitFor(() => expect(result.current.data.claims).toHaveLength(1));
  act(() => {
    result.current.change('claim', 'claim');
    result.current.change('date', '2026-12-01');
    result.current.change('year', '2026');
    result.current.change('reason', 'reviewed business expense');
    result.current.change('assessment', 'reviewed receipt evidence');
    result.current.change('taxable', '0');
    result.current.change('exempt', '100');
  });
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(async () => {
    await result.current.save('decision');
  });
  const decision = graph.request.mock.calls.find(
    ([document]) => document === ReviewExpenseTaxDocument
  );
  expect(decision).toBeDefined();
  expect(decision?.[1]).toMatchObject({ input: { policy_revision: 1 } });
});
