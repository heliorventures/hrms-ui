// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { expect, it, vi } from 'vitest';

import { ProbationWorkflow } from './ProbationWorkflow';

vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ can: (permission: string) => permission === 'employee:probation_manage' }),
}));
it('uses the current employee revision when starting after cancellation', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const item = {
    id: 'case-1',
    revision: 2,
    employeeRevision: 6,
    state: 'CANCELLED',
    eligibleFrom: '2026-09-01',
    baselineEligibleFrom: '2026-09-01',
    workflowStepId: null,
    assessment: null,
    recommendation: null,
    confirmationDate: null,
    releaseStatus: null,
    releaseReason: null,
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationCase: item })
    .mockResolvedValueOnce({ startProbationCase: 'case-2' })
    .mockResolvedValueOnce({
      probationCase: {
        ...item,
        id: 'case-2',
        state: 'HOD_REVIEW',
        revision: 3,
        employeeRevision: 7,
      },
    });
  Object.defineProperty(client, 'request', { value: request });
  render(<ProbationWorkflow client={client} employeeId="employee-1" employeeRevision={3} />);
  await screen.findByText('Status: CANCELLED');
  fireEvent.click(screen.getByRole('button', { name: 'Start a new case' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(3));
  expect(request.mock.calls[1][1]).toEqual({
    input: { employeeId: 'employee-1', expectedEmployeeRevision: 6 },
  });
});
