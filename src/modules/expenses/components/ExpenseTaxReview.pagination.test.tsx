// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { ExpenseTaxReview } from './ExpenseTaxReview';

const graph = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => graph }));
afterEach(cleanup);

it('lets a reviewer reach the next page of approved claims', async () => {
  graph.request.mockReset();
  graph.request
    .mockResolvedValueOnce({
      expenseTaxWorkbench: {
        categories: [{ id: 'category', name: 'Travel' }],
        claims: [
          { id: 'first', category_id: 'category', title: 'First claim', approved_amount: '10' },
        ],
        next_cursor: { date: '2026-01-01', id: 'first' },
      },
    })
    .mockResolvedValueOnce({
      expenseTaxWorkbench: {
        categories: [{ id: 'category', name: 'Travel' }],
        claims: [
          { id: 'second', category_id: 'category', title: 'Later claim', approved_amount: '20' },
        ],
        next_cursor: null,
      },
    });
  render(<ExpenseTaxReview canReview canConfigure={false} />);
  await screen.findByRole('option', { name: /First claim/ });
  fireEvent.click(screen.getByRole('button', { name: /next claims/i }));
  await waitFor(() => expect(screen.getByRole('option', { name: /Later claim/ })).toBeTruthy());
  expect(screen.queryByRole('option', { name: /First claim/ })).toBeNull();
});
