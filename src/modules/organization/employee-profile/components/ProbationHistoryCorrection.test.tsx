// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { expect, it, vi } from 'vitest';

import { ProbationHistoryCorrection } from './ProbationHistoryCorrection';

vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ can: (permission: string) => permission === 'leave:manage' }),
}));

it('requires a fresh all-years preview before applying the unchanged reviewed correction', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const preview = {
    employeeId: 'employee-1',
    years: [
      {
        year: 2024,
        earned: '3',
        expired: '0',
        carried: '3',
        entitlementDelta: '1.5',
        carryDelta: '0',
      },
      {
        year: 2025,
        earned: '18',
        expired: '20',
        carried: '1',
        entitlementDelta: '0',
        carryDelta: '1.5',
      },
      {
        year: 2026,
        earned: '3',
        expired: '0',
        carried: '0',
        entitlementDelta: '0',
        carryDelta: '0',
      },
    ],
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce({ leaveTypes: [{ id: 'type-1', name: 'Annual leave' }] })
    .mockResolvedValueOnce({
      leavePolicyCorrections: [
        {
          id: 'policy-correction-1',
          effectiveFrom: '2024-01-01',
          revision: 1,
          rate: '2',
          expiryMode: 'CONFIRMATION_DELAYED',
          reason: 'Documented policy',
        },
      ],
    })
    .mockResolvedValueOnce({ leaveHistoryCorrectionPreview: preview })
    .mockResolvedValueOnce({ correctLeaveHistory: 'command-1' });
  Object.defineProperty(client, 'request', { value: request });
  render(<ProbationHistoryCorrection client={client} employeeId="employee-1" />);
  fireEvent.change(await screen.findByLabelText('Correction leave type'), {
    target: { value: 'type-1' },
  });
  fireEvent.change(await screen.findByLabelText('Reviewed policy correction'), {
    target: { value: 'policy-correction-1' },
  });
  fireEvent.change(screen.getByLabelText('Correction reason'), {
    target: { value: 'Documented original policy correction' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Preview all years' }));
  expect(await screen.findByText('2024')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Apply reviewed correction' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(4));
  expect(request.mock.calls[3][1]).toMatchObject({
    employeeId: 'employee-1',
    leaveTypeId: 'type-1',
    policyCorrectionIds: ['policy-correction-1'],
    reason: 'Documented original policy correction',
    reviewed: preview,
  });
  expect(request.mock.calls[3][1]).toHaveProperty('requestId');
  expect(await screen.findByRole('status')).toHaveProperty(
    'textContent',
    expect.stringContaining('Correction recorded')
  );
});
