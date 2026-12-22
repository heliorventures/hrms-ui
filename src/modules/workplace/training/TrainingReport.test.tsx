// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

import { TrainingReport } from './TrainingReport';

const state = vi.hoisted(() => ({
  request: vi.fn().mockResolvedValue({
    trainingAssignments: [
      {
        id: 'assignment',
        employeeId: 'employee-opaque',
        employeeLabel: 'Alice Smith · E001',
        revision: 1,
        status: 'ASSIGNED',
        dueDate: null,
        plannedStartAt: null,
        plannedEndAt: null,
        facilitatorUserId: 'facilitator-opaque',
        facilitatorLabel: 'Mira Jones · HR001',
        assignedAt: '2026-12-17T00:00:00Z',
        requiredCount: 1,
        completedRequiredCount: 0,
        progress: [],
        programme: {
          id: 'version',
          programmeId: 'programme',
          code: 'INDUCTION',
          version: 1,
          title: 'Induction',
          mode: 'INSTRUCTOR_LED',
          publishedAt: '2026-12-17T00:00:00Z',
          steps: [
            {
              id: 'step',
              ordinal: 1,
              taskId: 'opaque-task',
              title: 'Log in safely',
              contentVersion: 'a'.repeat(64),
              required: true,
              media: null,
              unavailableReason: 'Material unavailable',
            },
          ],
        },
      },
    ],
  }),
}));
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => state }));
vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: { id: 'another-user' },
    clientSession: { employeeId: 'another-employee' },
  }),
}));
afterEach(cleanup);
it('reports current employee/facilitator labels and immutable material titles instead of opaque IDs', async () => {
  render(
    <MemoryRouter>
      <TrainingReport />
    </MemoryRouter>
  );
  await screen.findByRole('heading', { name: 'Induction · Alice Smith · E001' });
  expect(screen.getByText(/Mira Jones · HR001/)).toBeTruthy();
  expect(screen.getByRole('heading', { name: '1. Log in safely (required)' })).toBeTruthy();
  expect(screen.queryByText(/employee-opaque|facilitator-opaque|opaque-task/)).toBeNull();
});

it('keeps a completed attempt visible without cancellation or arrangement controls', async () => {
  const response = (await state.request()) as { trainingAssignments: Record<string, unknown>[] };
  state.request.mockResolvedValueOnce({
    trainingAssignments: [{ ...response.trainingAssignments[0], status: 'COMPLETED' }],
  });
  render(
    <MemoryRouter>
      <TrainingReport />
    </MemoryRouter>
  );
  await screen.findByText(/COMPLETED/);
  expect(screen.queryByRole('button', { name: 'Change arrangement' })).toBeNull();
  expect(screen.queryByRole('button', { name: /Cancel assignment/ })).toBeNull();
});
