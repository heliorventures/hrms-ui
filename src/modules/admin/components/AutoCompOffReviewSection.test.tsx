// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { ReviewRow } from './AutoCompOffReviewSection';

afterEach(cleanup);
it('offers a reasoned closure for a historical review with no credit or pending earning', () => {
  const closeReview = vi.fn().mockResolvedValue(true);
  render(
    <ReviewRow
      row={{
        id: 'source',
        version: 1,
        hasCredit: false,
        canClose: true,
        status: 'HR_REVIEW',
        employeeName: 'Asha',
        employeeCode: 'E1',
        workedDate: '2026-12-13',
        detail: 'authoritative calendar or shift unavailable',
        snapshot: { calendarDay: { activated: false } },
      }}
      busy={false}
      retain={vi.fn()}
      decide={vi.fn()}
      close={closeReview}
    />
  );
  const close = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Close review without credit',
  });
  expect(close.disabled).toBe(true);
  expect(screen.queryByRole('button', { name: 'Approve earning' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Reason for closing review for Asha'), {
    target: { value: 'Historical calendar evidence unavailable' },
  });
  expect(close.disabled).toBe(false);
  fireEvent.click(close);
  expect(closeReview).toHaveBeenCalledWith('Historical calendar evidence unavailable');
});
it('requires an HR reason and offers earning decisions separately from retaining existing credit', () => {
  const decide = vi.fn();
  render(
    <ReviewRow
      row={{
        id: 'source',
        version: 4,
        hasCredit: false,
        status: 'PENDING_APPROVAL',
        pendingUnits: '0.5',
        employeeName: 'Asha',
        employeeCode: 'E1',
        workedDate: '2026-12-13',
        detail: null,
        snapshot: {},
      }}
      busy={false}
      retain={vi.fn()}
      decide={decide}
      close={vi.fn()}
    />
  );
  const approve = screen.getByRole<HTMLButtonElement>('button', { name: 'Approve earning' });
  expect(approve.disabled).toBe(true);
  expect(screen.queryByRole('button', { name: 'Retain reviewed credit' })).toBeNull();
  fireEvent.change(screen.getByLabelText('Reason for earning decision for Asha'), {
    target: { value: 'Verified shift and attendance' },
  });
  fireEvent.click(approve);
  expect(decide).toHaveBeenCalledWith(true, 'Verified shift and attendance');
  fireEvent.click(screen.getByRole('button', { name: 'Reject earning' }));
  expect(decide).toHaveBeenCalledWith(false, 'Verified shift and attendance');
});
