// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { expect, it, vi } from 'vitest';

import { ProbationYearCloseReview } from './ProbationYearCloseReview';

vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ can: (permission: string) => permission === 'leave:manage' }),
}));
it('submits reviewed close facts with the policy effective at year end', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const request = vi
    .fn()
    .mockResolvedValueOnce({ leaveTypes: [{ id: 'leave-1', name: 'Annual leave' }] })
    .mockResolvedValueOnce({
      leavePolicyHistory: [
        {
          id: 'old',
          effectiveFrom: '2025-01-01',
          mode: 'MONTHLY',
          rate: '1',
          expiryMode: 'STANDARD',
        },
        {
          id: 'latest',
          effectiveFrom: '2025-07-01',
          mode: 'MONTHLY',
          rate: '1.5',
          expiryMode: 'CONFIRMATION_DELAYED',
        },
      ],
    })
    .mockResolvedValueOnce({ reviewLeaveYearClose: 'review-1' });
  Object.defineProperty(client, 'request', { value: request });
  render(<ProbationYearCloseReview client={client} employeeId="employee-1" />);
  fireEvent.click(screen.getByText('Review historical leave close'));
  fireEvent.click(screen.getByText('Review historical leave close'));
  await screen.findByText('Annual leave');
  fireEvent.change(screen.getByLabelText('Leave type'), { target: { value: 'leave-1' } });
  fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2025' } });
  await screen.findByText(/2025-07-01, MONTHLY 1.5/);
  for (const label of ['Opening carry', 'Used days', 'Reserved days', 'Encashed days'])
    fireEvent.change(screen.getByLabelText(label), { target: { value: '0' } });
  fireEvent.change(screen.getByLabelText('Review reason'), {
    target: { value: 'Ledger reviewed' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Record year-end review' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(3));
  expect(request.mock.calls[2][1]).toEqual({
    employeeId: 'employee-1',
    leaveTypeId: 'leave-1',
    year: 2025,
    policyVersionId: 'latest',
    openingCarry: '0',
    used: '0',
    reserved: '0',
    encashed: '0',
    reason: 'Ledger reviewed',
  });
});
