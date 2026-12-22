// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';

import { LeavePolicyHistory } from './LeavePolicyHistory';

const { request, client } = vi.hoisted(() => {
  const request = vi.fn();
  return { request, client: { request } };
});
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => client }));
beforeEach(() => request.mockReset());
it('records the reviewed effective policy and chosen expiry protection', async () => {
  request
    .mockResolvedValueOnce({ leavePolicyHistory: [] })
    .mockResolvedValueOnce({ snapshotLeavePolicyHistory: 'v1' })
    .mockResolvedValueOnce({
      leavePolicyHistory: [
        {
          id: 'v1',
          effectiveFrom: '2025-01-01',
          mode: 'MONTHLY',
          rate: '1.5',
          expiryMode: 'CONFIRMATION_DELAYED',
          reason: 'Approved policy',
        },
      ],
    });
  render(<LeavePolicyHistory policyId="policy-1" leaveTypeId="type-1" />);
  fireEvent.click(screen.getByText('Reviewed policy history'));
  await screen.findByText('No reviewed versions.');
  fireEvent.change(screen.getByLabelText('Effective date'), { target: { value: '2025-01-01' } });
  fireEvent.change(screen.getByLabelText('Confirmation expiry'), {
    target: { value: 'CONFIRMATION_DELAYED' },
  });
  fireEvent.change(screen.getByLabelText('Review reason'), {
    target: { value: 'Approved policy' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Record policy version' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(3));
  expect(request.mock.calls[1][1]).toEqual({
    policyId: 'policy-1',
    effectiveFrom: '2025-01-01',
    expiryMode: 'CONFIRMATION_DELAYED',
    reason: 'Approved policy',
  });
  expect(await screen.findByText(/2025-01-01: MONTHLY 1.5/)).toBeTruthy();
});
