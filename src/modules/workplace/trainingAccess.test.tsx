// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';

import { MyTrainingDocument } from '../../api/training/graphql';

import LearningPage from './LearningPage';

const state = vi.hoisted(() => ({
  request: vi.fn().mockResolvedValue({ myTrainingAssignments: [], skills: [], courses: [] }),
}));
vi.mock('../../hooks/useGraphClient', () => ({ useGraphClient: () => state }));
vi.mock('../../contexts/AuthContext', () => ({
  useAuth: () => ({
    clientSession: {
      employeeId: 'employee',
      permissions: new Set(['learning:read']),
      permissionScopes: { 'learning:read': 'SELF' },
      resourceScopes: {},
    },
  }),
}));
afterEach(cleanup);
it('loads only assigned training for a SELF learner even with an admin tab URL', async () => {
  render(
    <MemoryRouter initialEntries={['/learning?tab=skills']}>
      <LearningPage />
    </MemoryRouter>
  );
  await screen.findByText('No assigned training.');
  await waitFor(() => expect(state.request).toHaveBeenCalledTimes(1));
  expect(state.request).toHaveBeenCalledWith(MyTrainingDocument, { offset: 0 });
  expect(screen.queryByText('Skills')).toBeNull();
  expect(screen.queryByRole('button', { name: 'Create skill' })).toBeNull();
});
