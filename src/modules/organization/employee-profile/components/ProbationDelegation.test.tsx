// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { expect, it, vi } from 'vitest';

import { ProbationWorkflow } from './ProbationWorkflow';

vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ can: (permission: string) => permission === 'employee:probation_hod' }),
}));
it('submits a case-bound delegation with an explicit interval and scope', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const item = {
    id: 'case-1',
    revision: 2,
    state: 'HOD_REVIEW',
    eligibleFrom: '2026-09-01',
    baselineEligibleFrom: '2026-09-01',
    workflowStepId: 'step-1',
    assessment: null,
    recommendation: null,
    confirmationDate: null,
    releaseStatus: null,
    releaseReason: null,
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationCase: item })
    .mockResolvedValueOnce({
      probationDelegateOptions: [{ userId: 'delegate-1', name: 'Eligible reviewer', scope: 'ALL' }],
    })
    .mockResolvedValueOnce({ delegateProbationHod: true })
    .mockResolvedValueOnce({ probationCase: item });
  Object.defineProperty(client, 'request', { value: request });
  render(<ProbationWorkflow client={client} employeeId="employee-1" employeeRevision={3} />);
  await screen.findByText('Status: HOD REVIEW');
  fireEvent.click(screen.getByText('Delegate this assessment'));
  await screen.findByText('Eligible reviewer (ALL)');
  fireEvent.change(screen.getByLabelText('Delegate reviewer'), {
    target: { value: 'delegate-1:ALL' },
  });
  fireEvent.change(screen.getByLabelText('Valid from'), { target: { value: '2026-09-01' } });
  fireEvent.change(screen.getByLabelText('Valid through'), { target: { value: '2026-09-02' } });
  fireEvent.change(screen.getByLabelText('Delegation reason'), {
    target: { value: 'Leave cover' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Delegate assessment' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(4));
  expect(request.mock.calls[2]?.[1]).toMatchObject({
    input: {
      delegateUserId: 'delegate-1',
      delegateScope: 'ALL',
      validFrom: '2026-09-01',
      validThrough: '2026-09-02',
      reason: 'Leave cover',
    },
  });
});
