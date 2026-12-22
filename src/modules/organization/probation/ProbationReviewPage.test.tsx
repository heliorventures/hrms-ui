// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import ProbationReviewPage from './ProbationReviewPage';

const { client } = vi.hoisted(() => ({ client: { request: vi.fn() } }));
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => client }));
vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({ can: (permission: string) => permission === 'employee:probation_hod' }),
}));
afterEach(() => {
  cleanup();
  client.request.mockReset();
});

it('opens the HOD assessment from named tasks without an employee administration surface', async () => {
  client.request
    .mockResolvedValueOnce({
      probationReviewTasks: {
        tasks: [
          {
            employeeId: 'employee-1',
            employeeName: 'June Joiner',
            employeeCode: 'EMP1',
            employeeRevision: 2,
            state: 'HOD_REVIEW',
            eligibleFrom: '2026-09-15',
          },
        ],
        nextCursor: null,
      },
    })
    .mockResolvedValueOnce({
      probationCase: {
        id: 'case-1',
        revision: 1,
        employeeRevision: 2,
        state: 'HOD_REVIEW',
        workflowStepId: 'hod-step',
        eligibleFrom: '2026-09-15',
        assessment: null,
        releaseStatus: null,
      },
    });
  render(<ProbationReviewPage />);
  fireEvent.click(await screen.findByRole('button', { name: /June Joiner/ }));
  await screen.findByRole('button', { name: 'Submit assessment' });
  expect(screen.queryByRole('button', { name: 'Submit HR decision' })).toBeNull();
  expect(client.request.mock.calls[1]?.[1]).toEqual({ employeeId: 'employee-1' });
});
