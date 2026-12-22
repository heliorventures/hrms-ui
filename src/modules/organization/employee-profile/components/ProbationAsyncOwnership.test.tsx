// @vitest-environment jsdom
import {
  act,
  cleanup,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { afterEach, expect, it, vi } from 'vitest';

import { ProbationWorkflow } from './ProbationWorkflow';
import { useProbationHistoryCorrection } from './useProbationHistoryCorrection';
import { useProbationManagement } from './useProbationManagement';
import { useProbationWorkflow } from './useProbationWorkflow';

vi.mock('../../../../contexts/AuthContext', () => ({ useAuth: () => ({ can: () => true }) }));
afterEach(cleanup);
const deferred = <T,>() => {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
};
const clientWith = (request: ReturnType<typeof vi.fn>) => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  Object.defineProperty(client, 'request', { value: request });
  return client;
};
it('keeps the current employee state and draft when an old profile mutation finishes', async () => {
  const oldMutation = deferred<unknown>();
  const state = { revision: 3, classification: 'REQUIRED', provenance: 'UNKNOWN' };
  const oldRequest = vi
    .fn()
    .mockResolvedValueOnce({ employeeProbation: state })
    .mockImplementationOnce(() => oldMutation.promise);
  const currentRequest = vi
    .fn()
    .mockResolvedValue({ employeeProbation: { ...state, revision: 11 } });
  const oldClient = clientWith(oldRequest);
  const currentClient = clientWith(currentRequest);
  const hook = renderHook(
    ({ client, employeeId }) => useProbationManagement({ client, employeeId }),
    { initialProps: { client: oldClient, employeeId: 'old' } }
  );
  await waitFor(() => expect(hook.result.current.state?.revision).toBe(3));
  act(() => {
    hook.result.current.setDate('2026-09-01');
    hook.result.current.setReason('Old review');
  });
  act(() => {
    void hook.result.current.save();
  });
  await waitFor(() => expect(oldRequest).toHaveBeenCalledTimes(2));
  hook.rerender({ client: currentClient, employeeId: 'current' });
  await waitFor(() => expect(hook.result.current.state?.revision).toBe(11));
  act(() => {
    hook.result.current.setReason('Current employee draft');
  });
  await act(async () => {
    oldMutation.resolve({ changeEmployeeProbation: { ...state, revision: 4 } });
    await oldMutation.promise;
  });
  expect(hook.result.current.state?.revision).toBe(11);
  expect(hook.result.current.reason).toBe('Current employee draft');
});

it('does not refresh an old workflow after switching employees during a decision', async () => {
  const oldMutation = deferred<unknown>();
  const item = {
    id: 'case-old',
    revision: 2,
    employeeRevision: 3,
    state: 'HR_REVIEW',
    eligibleFrom: '2026-09-01',
    baselineEligibleFrom: '2026-09-01',
    workflowStepId: 'step-2',
    assessment: null,
    recommendation: 'CONFIRM',
    confirmationDate: null,
    releaseStatus: null,
    releaseReason: null,
  };
  const oldRequest = vi
    .fn()
    .mockResolvedValueOnce({ probationCase: item })
    .mockImplementationOnce(() => oldMutation.promise)
    .mockResolvedValue({ probationCase: { ...item, state: 'CONFIRMED' } });
  const currentRequest = vi
    .fn()
    .mockResolvedValue({ probationCase: { ...item, id: 'case-current', state: 'HOD_REVIEW' } });
  const oldClient = clientWith(oldRequest);
  const currentClient = clientWith(currentRequest);
  const view = render(
    <ProbationWorkflow client={oldClient} employeeId="old" employeeRevision={3} />
  );
  await screen.findByText('Status: HR REVIEW');
  fireEvent.change(screen.getByLabelText('Effective date'), { target: { value: '2026-09-01' } });
  fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'Old review' } });
  fireEvent.click(screen.getByRole('button', { name: 'Submit HR decision' }));
  await waitFor(() => expect(oldRequest).toHaveBeenCalledTimes(2));
  view.rerender(
    <ProbationWorkflow client={currentClient} employeeId="current" employeeRevision={3} />
  );
  await screen.findByText('Status: HOD REVIEW');
  await act(async () => {
    oldMutation.resolve({ decideProbationCase: true });
    await oldMutation.promise;
  });
  expect(oldRequest).toHaveBeenCalledTimes(2);
  expect(screen.getByText('Status: HOD REVIEW')).toBeTruthy();
});

it('permits only one in-flight workflow refresh for the current employee', async () => {
  const refresh = deferred<unknown>();
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationCase: null })
    .mockImplementationOnce(() => refresh.promise);
  const client = clientWith(request);
  const hook = renderHook(() =>
    useProbationWorkflow({ client, employeeId: 'employee', employeeRevision: 1 })
  );
  await waitFor(() => expect(hook.result.current.loaded).toBe(true));
  act(() => {
    void hook.result.current.refresh();
    void hook.result.current.refresh();
  });
  expect(request).toHaveBeenCalledTimes(2);
  await act(async () => {
    refresh.resolve({ probationCase: null });
    await refresh.promise;
  });
  await waitFor(() => expect(hook.result.current.saving).toBe(false));
});

it('clears correction selection and employee draft when the employee changes', async () => {
  const request = vi.fn().mockResolvedValue({ leaveTypes: [], leavePolicyCorrections: [] });
  const client = clientWith(request);
  const hook = renderHook(
    ({ employeeId }) => useProbationHistoryCorrection(client, employeeId, true),
    { initialProps: { employeeId: 'old' } }
  );
  await waitFor(() => expect(request).toHaveBeenCalledTimes(1));
  act(() => {
    hook.result.current.setLeaveTypeId('type-old');
    hook.result.current.setPolicyId('old-policy');
    hook.result.current.setReason('Old employee reason');
  });
  hook.rerender({ employeeId: 'current' });
  expect(hook.result.current.leaveTypeId).toBe('');
  expect(hook.result.current.policyId).toBe('');
  expect(hook.result.current.reason).toBe('');
  expect(hook.result.current.reviewed).toBeNull();
});
