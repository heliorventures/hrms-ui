// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  AcknowledgeTrainingStepDocument,
  VerifyTrainingStepDocument,
} from '../../../api/training/graphql';

import { TrainingCompletion } from './TrainingCompletion';
import type { TrainingAssignment } from './trainingTypes';

const state = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => state }));
const assignment: TrainingAssignment = {
  id: 'assignment',
  employeeId: 'employee',
  employeeLabel: 'Learner · E001',
  revision: 4,
  status: 'ASSIGNED',
  dueDate: null,
  plannedStartAt: null,
  plannedEndAt: null,
  facilitatorUserId: null,
  facilitatorLabel: null,
  assignedAt: '2026-12-17T00:00:00Z',
  requiredCount: 1,
  completedRequiredCount: 0,
  progress: [],
  programme: {
    id: 'version',
    programmeId: 'programme',
    code: 'INDUCTION',
    version: 2,
    title: 'Induction',
    mode: 'SELF_PACED',
    publishedAt: '2026-12-17T00:00:00Z',
    steps: [
      {
        id: 'step',
        ordinal: 1,
        taskId: 'login',
        title: 'Log in safely',
        contentVersion: 'a'.repeat(64),
        required: true,
        unavailableReason: null,
        media: {
          version: 'a'.repeat(64),
          src: '/demo.mp4',
          captionSrc: '/demo.vtt',
          transcript: ['Demo'],
          durationSeconds: 9,
          language: 'en',
          disclosure: 'demo',
          recordedAt: '2026-12-17T00:00:00Z',
        },
      },
    ],
  },
};
afterEach(cleanup);
beforeEach(() => {
  state.request.mockReset();
  state.request.mockResolvedValue({});
});
it('requires explicit self acknowledgement and preserves the request UUID across an uncertain retry', async () => {
  state.request.mockRejectedValueOnce(new Error('Network unavailable')).mockResolvedValue({});
  render(
    <TrainingCompletion
      step={assignment.programme.steps[0]}
      assignment={assignment}
      instructor={false}
      learner
      refresh={vi.fn()}
    />
  );
  const save = screen.getByRole('button', { name: 'Acknowledge step' });
  fireEvent.change(screen.getByLabelText('Acknowledgement note'), {
    target: { value: 'Reviewed and understood' },
  });
  expect((save as HTMLButtonElement).disabled).toBe(true);
  fireEvent.click(screen.getByLabelText('I have reviewed and understood this step'));
  fireEvent.click(save);
  await screen.findByRole('alert');
  fireEvent.click(save);
  await waitFor(() => expect(state.request).toHaveBeenCalledTimes(2));
  const first = state.request.mock.calls[0][1] as { input: { requestId: string } };
  expect(state.request).toHaveBeenLastCalledWith(AcknowledgeTrainingStepDocument, {
    input: {
      assignmentId: 'assignment',
      expectedRevision: 4,
      stepId: 'step',
      acknowledged: true,
      evidence: 'Reviewed and understood',
      requestId: first.input.requestId,
    },
  });
});
it('keeps instructor verification separate from learner acknowledgement', async () => {
  const instructor = {
    ...assignment,
    programme: { ...assignment.programme, mode: 'INSTRUCTOR_LED' },
  };
  const view = render(
    <TrainingCompletion
      step={instructor.programme.steps[0]}
      assignment={instructor}
      instructor={false}
      learner
      refresh={vi.fn()}
    />
  );
  expect(screen.queryByRole('button')).toBeNull();
  expect(
    screen.getByText('An independent assigned facilitator must verify this step.')
  ).toBeTruthy();
  view.rerender(
    <TrainingCompletion
      step={instructor.programme.steps[0]}
      assignment={instructor}
      instructor
      learner={false}
      refresh={vi.fn()}
    />
  );
  expect(screen.queryByRole('checkbox')).toBeNull();
  fireEvent.change(screen.getByLabelText('Verification evidence'), {
    target: { value: 'Observed independent demonstration' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Verify completion' }));
  await waitFor(() => expect(state.request).toHaveBeenCalledTimes(1));
  expect(state.request.mock.calls[0][0]).toBe(VerifyTrainingStepDocument);
  const variables = state.request.mock.calls[0][1] as { input: Record<string, unknown> };
  expect(variables.input).toMatchObject({
    acknowledged: false,
    evidence: 'Observed independent demonstration',
  });
});
