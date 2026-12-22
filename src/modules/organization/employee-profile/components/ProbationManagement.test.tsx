// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { afterEach, expect, it, vi } from 'vitest';

import ProbationManagement from './ProbationManagement';
import { ProbationWorkflow } from './ProbationWorkflow';

vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ can: (permission: string) => permission === 'employee:probation_hr' }),
}));
afterEach(cleanup);
it('submits the reviewed HR workflow step and displays release state', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const request = vi
    .fn()
    .mockResolvedValueOnce({
      employeeProbation: {
        plannedEnd: '2026-08-31',
        confirmationDate: null,
        provenance: 'UNKNOWN',
        classification: 'REQUIRED',
        revision: 3,
      },
    })
    .mockResolvedValueOnce({
      probationCase: {
        id: 'case-1',
        revision: 2,
        state: 'HR_REVIEW',
        eligibleFrom: '2026-09-01',
        baselineEligibleFrom: '2026-09-01',
        workflowStepId: 'step-2',
        assessment: 'Good',
        recommendation: 'CONFIRM',
        confirmationDate: null,
        releaseStatus: null,
        releaseReason: null,
      },
    })
    .mockResolvedValueOnce({ decideProbationCase: true })
    .mockResolvedValueOnce({
      probationCase: {
        id: 'case-1',
        revision: 2,
        state: 'CONFIRMED',
        eligibleFrom: '2026-09-01',
        baselineEligibleFrom: '2026-09-01',
        workflowStepId: null,
        assessment: 'Good',
        recommendation: 'CONFIRM',
        confirmationDate: '2026-09-01',
        releaseStatus: 'PENDING',
        releaseReason: null,
      },
    });
  Object.defineProperty(client, 'request', { value: request });
  render(<ProbationManagement client={client} employeeId="employee-1" />);
  await screen.findByText('Status: HR REVIEW');
  fireEvent.change(screen.getByLabelText('Effective date'), { target: { value: '2026-09-01' } });
  fireEvent.change(screen.getAllByLabelText('Reason')[0], { target: { value: ' Approved ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit HR decision' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(4));
  expect(request.mock.calls[2][1]).toEqual({
    input: {
      caseId: 'case-1',
      expectedRevision: 2,
      workflowStepId: 'step-2',
      outcome: 'CONFIRM',
      effectiveDate: '2026-09-01',
      reason: 'Approved',
    },
  });
  expect(await screen.findByText('Leave release: PENDING')).toBeTruthy();
});

it('submits an extension with its new eligibility date', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const pending = {
    id: 'case-1',
    revision: 2,
    state: 'HR_REVIEW',
    eligibleFrom: '2026-09-01',
    baselineEligibleFrom: '2026-09-01',
    workflowStepId: 'step-2',
    assessment: 'Further work',
    recommendation: 'EXTEND',
    confirmationDate: null,
    releaseStatus: null,
    releaseReason: null,
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationCase: pending })
    .mockResolvedValueOnce({ decideProbationCase: true })
    .mockResolvedValueOnce({
      probationCase: {
        ...pending,
        id: 'case-2',
        revision: 3,
        state: 'HOD_REVIEW',
        eligibleFrom: '2026-10-01',
      },
    });
  Object.defineProperty(client, 'request', { value: request });
  render(<ProbationWorkflow client={client} employeeId="employee-1" employeeRevision={3} />);
  await screen.findByText('Status: HR REVIEW');
  fireEvent.change(screen.getByLabelText('Decision'), { target: { value: 'EXTEND' } });
  fireEvent.change(screen.getByLabelText('New eligible from'), { target: { value: '2026-10-01' } });
  fireEvent.change(screen.getByLabelText('Reason'), { target: { value: ' Further review ' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit HR decision' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(3));
  expect(request.mock.calls[1][1]).toMatchObject({
    input: {
      outcome: 'EXTEND',
      effectiveDate: '2026-10-01',
      reason: 'Further review',
    },
  });
  expect(await screen.findByText('Status: HOD REVIEW')).toBeTruthy();
});

it('records review details before retrying a parked leave release', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const parked = {
    id: 'case-1',
    revision: 2,
    state: 'CONFIRMED',
    eligibleFrom: '2026-09-01',
    baselineEligibleFrom: '2026-09-01',
    workflowStepId: null,
    assessment: 'Good',
    recommendation: 'CONFIRM',
    confirmationDate: '2026-09-01',
    releaseStatus: 'REVIEW_REQUIRED',
    releaseReason: 'Legacy balance',
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationCase: parked })
    .mockResolvedValueOnce({ retryProbationRelease: true })
    .mockResolvedValueOnce({
      probationCase: { ...parked, releaseStatus: 'PENDING', releaseReason: null },
    });
  Object.defineProperty(client, 'request', { value: request });
  render(<ProbationWorkflow client={client} employeeId="employee-1" employeeRevision={3} />);
  await screen.findByText(/Leave release: REVIEW REQUIRED/);
  fireEvent.change(screen.getByLabelText('Review details'), {
    target: { value: ' Balance reconciled ' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Retry leave release' }));
  await waitFor(() => expect(request).toHaveBeenCalledTimes(3));
  expect(request.mock.calls[1][1]).toEqual({
    input: { caseId: 'case-1', expectedRevision: 2, reason: 'Balance reconciled' },
  });
  expect(await screen.findByText('Leave release: PENDING')).toBeTruthy();
});
