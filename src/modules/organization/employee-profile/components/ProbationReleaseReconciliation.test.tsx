// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { expect, it, vi } from 'vitest';

import { ProbationReleaseReconciliation } from './ProbationReleaseReconciliation';

vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ can: (permission: string) => permission === 'employee:probation_hr' }),
}));

it('shows reviewed yearly movements without presenting them as an additive total', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const request = vi.fn().mockResolvedValue({
    probationReleaseReconciliation: [
      {
        leaveTypeId: 'annual',
        leaveTypeName: 'Annual leave',
        earningYear: 2025,
        earned: '2',
        expired: '1',
        carried: '1',
        released: '1',
        expiryMode: 'STANDARD',
        asOf: '2025-12-31',
        revision: 1,
      },
      {
        leaveTypeId: 'annual',
        leaveTypeName: 'Annual leave',
        earningYear: 2026,
        earned: '3',
        expired: '0',
        carried: '0',
        released: '3',
        expiryMode: 'STANDARD',
        asOf: '2026-02-28',
        revision: 1,
      },
    ],
  });
  Object.defineProperty(client, 'request', { value: request });
  render(<ProbationReleaseReconciliation client={client} employeeId="employee-1" />);
  expect(await screen.findByText('2025')).toBeTruthy();
  expect(screen.getByText('2026')).toBeTruthy();
  expect(screen.getByText(/should not be added together/)).toBeTruthy();
  expect(request.mock.calls[0][1]).toEqual({ employeeId: 'employee-1' });
});
