// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { ProbationAdmissionFactCorrection } from './ProbationAdmissionFactCorrection';

const auth = vi.hoisted(() => ({
  session: {
    permissions: new Set(['employee:probation_manage']),
    permissionScopes: { 'employee:probation_manage': 'ALL' },
  },
}));
vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({ clientSession: auth.session }),
}));
const facts = {
  admissionId: 'admission-1',
  employeeRevision: 4,
  factsRevision: 7,
  caseRevision: 2,
  dateOfJoining: '2026-01-01',
  employmentType: 'PERMANENT',
  currentResult: 'REQUIRED',
  policyId: 'policy-1',
  policyVersion: 3,
  applicabilityMode: 'EMPLOYMENT_TYPES',
  employmentTypes: ['PERMANENT'],
  joiningDateLocked: false,
};
const proposed = {
  admissionId: 'admission-1',
  employeeRevision: 4,
  factsRevision: 7,
  caseRevision: 2,
  policyId: 'policy-1',
  policyVersion: 3,
  applicabilityMode: 'EMPLOYMENT_TYPES',
  employmentTypes: ['PERMANENT'],
  currentDateOfJoining: '2026-01-01',
  currentEmploymentType: 'PERMANENT',
  currentResult: 'REQUIRED',
  proposedRequired: true,
  baselineEligibleFrom: '2026-05-01',
  retainedEligibleFrom: '2026-06-01',
  requiredRetained: true,
  joiningDateLocked: false,
};
function makeClient(request: ReturnType<typeof vi.fn>) {
  const client = new GraphQLClient('https://example.invalid/graphql');
  Object.defineProperty(client, 'request', { value: request });
  return client;
}
beforeEach(() => {
  auth.session.permissionScopes['employee:probation_manage'] = 'ALL';
});
afterEach(cleanup);

it('requires explicit ALL scope before displaying or loading facts', () => {
  auth.session.permissionScopes['employee:probation_manage'] = 'TEAM';
  const request = vi.fn();
  const { container } = render(
    <ProbationAdmissionFactCorrection
      client={makeClient(request)}
      employeeId="employee-1"
      onCorrected={vi.fn()}
    />
  );
  expect(container.textContent).toBe('');
  expect(request).not.toHaveBeenCalled();
});

it('submits only the reviewed server preview and requires acknowledgement of retained probation', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationAdmissionFacts: facts })
    .mockResolvedValueOnce({ probationAdmissionFactsPreview: proposed })
    .mockResolvedValueOnce({ reviewProbationAdmissionFacts: 'audit-1' });
  const corrected = vi.fn();
  render(
    <ProbationAdmissionFactCorrection
      client={makeClient(request)}
      employeeId="employee-1"
      onCorrected={corrected}
    />
  );
  await screen.findByText(/Current joining date/);
  fireEvent.change(screen.getByLabelText('Corrected joining date'), {
    target: { value: '2026-02-01' },
  });
  fireEvent.change(screen.getByLabelText('Corrected employment type'), {
    target: { value: ' CONTRACT ' },
  });
  fireEvent.change(screen.getByLabelText('Correction reason'), {
    target: { value: ' Records verified ' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Preview correction' }));
  expect(await screen.findByText(/Baseline eligible from: 2026-05-01/)).toBeTruthy();
  expect(screen.getByText(/Eligible from after retained extension: 2026-06-01/)).toBeTruthy();
  const apply = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Apply reviewed correction',
  });
  expect(apply.disabled).toBe(true);
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(apply);
  await waitFor(() => expect(corrected).toHaveBeenCalledTimes(1));
  expect(request.mock.calls[1][1]).toEqual({
    input: {
      employeeId: 'employee-1',
      expectedEmployeeRevision: 4,
      expectedFactsRevision: 7,
      expectedAdmissionId: 'admission-1',
      expectedCaseRevision: 2,
      dateOfJoining: '2026-02-01',
      employmentType: 'CONTRACT',
    },
  });
  expect(request.mock.calls[2][1]).toEqual({
    input: {
      employeeId: 'employee-1',
      expectedEmployeeRevision: 4,
      expectedFactsRevision: 7,
      expectedAdmissionId: 'admission-1',
      expectedCaseRevision: 2,
      dateOfJoining: '2026-02-01',
      employmentType: 'CONTRACT',
      reason: 'Records verified',
      acknowledgeRequiredRetained: true,
    },
  });
});

it('invalidates the review if corrected facts change', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationAdmissionFacts: facts })
    .mockResolvedValueOnce({ probationAdmissionFactsPreview: proposed });
  render(
    <ProbationAdmissionFactCorrection
      client={makeClient(request)}
      employeeId="employee-1"
      onCorrected={vi.fn()}
    />
  );
  await screen.findByText(/Current joining date/);
  fireEvent.change(screen.getByLabelText('Correction reason'), { target: { value: 'Evidence' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview correction' }));
  await screen.findByText(/Baseline eligible from/);
  fireEvent.change(screen.getByLabelText('Corrected employment type'), {
    target: { value: 'CONTRACT' },
  });
  expect(screen.queryByRole('button', { name: 'Apply reviewed correction' })).toBeNull();
});

it('ignores late employee results when the selected employee changes', async () => {
  let resolveOld: ((value: unknown) => void) | undefined;
  const old = new Promise((resolve) => {
    resolveOld = resolve;
  });
  const request = vi
    .fn()
    .mockReturnValueOnce(old)
    .mockResolvedValueOnce({ probationAdmissionFacts: null });
  const client = makeClient(request);
  const view = render(
    <ProbationAdmissionFactCorrection
      client={client}
      employeeId="employee-1"
      onCorrected={vi.fn()}
    />
  );
  view.rerender(
    <ProbationAdmissionFactCorrection
      client={client}
      employeeId="employee-2"
      onCorrected={vi.fn()}
    />
  );
  await screen.findByText(/No admission decision/);
  resolveOld?.({ probationAdmissionFacts: facts });
  await waitFor(() => expect(screen.queryByText(/Current joining date/)).toBeNull());
});

it('prevents duplicate submits and ignores completion after permission is revoked', async () => {
  let finish: ((value: unknown) => void) | undefined;
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationAdmissionFacts: facts })
    .mockResolvedValueOnce({
      probationAdmissionFactsPreview: { ...proposed, requiredRetained: false },
    })
    .mockReturnValueOnce(pending);
  const corrected = vi.fn();
  const client = makeClient(request);
  const view = render(
    <ProbationAdmissionFactCorrection
      client={client}
      employeeId="employee-1"
      onCorrected={corrected}
    />
  );
  await screen.findByText(/Current joining date/);
  fireEvent.change(screen.getByLabelText('Correction reason'), { target: { value: 'Evidence' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview correction' }));
  await screen.findByText(/Baseline eligible from/);
  const apply = screen.getByRole('button', { name: 'Apply reviewed correction' });
  fireEvent.click(apply);
  fireEvent.click(apply);
  expect(request).toHaveBeenCalledTimes(3);
  auth.session.permissionScopes['employee:probation_manage'] = 'SELF';
  view.rerender(
    <ProbationAdmissionFactCorrection
      client={client}
      employeeId="employee-1"
      onCorrected={corrected}
    />
  );
  finish?.({ reviewProbationAdmissionFacts: 'audit-1' });
  await waitFor(() => expect(corrected).not.toHaveBeenCalled());
});

it('does not apply a preview with stale revision identifiers', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationAdmissionFacts: facts })
    .mockResolvedValueOnce({
      probationAdmissionFactsPreview: { ...proposed, employeeRevision: 5 },
    });
  render(
    <ProbationAdmissionFactCorrection
      client={makeClient(request)}
      employeeId="employee-1"
      onCorrected={vi.fn()}
    />
  );
  await screen.findByText(/Current joining date/);
  fireEvent.change(screen.getByLabelText('Correction reason'), { target: { value: 'Evidence' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview correction' }));
  await screen.findByRole('alert');
  expect(screen.queryByRole('button', { name: 'Apply reviewed correction' })).toBeNull();
  expect(request).toHaveBeenCalledTimes(2);
});

it('locks finalized joining date while allowing reviewed employment type correction', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationAdmissionFacts: { ...facts, joiningDateLocked: true } })
    .mockResolvedValueOnce({
      probationAdmissionFactsPreview: { ...proposed, joiningDateLocked: true },
    });
  render(
    <ProbationAdmissionFactCorrection
      client={makeClient(request)}
      employeeId="employee-1"
      onCorrected={vi.fn()}
    />
  );
  await screen.findByText(/joining date is locked/);
  expect(screen.getByLabelText<HTMLInputElement>('Corrected joining date').disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Corrected employment type'), {
    target: { value: 'CONTRACT' },
  });
  fireEvent.change(screen.getByLabelText('Correction reason'), { target: { value: 'Evidence' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview correction' }));
  expect(await screen.findByText(/existing required probation remains required/)).toBeTruthy();
  expect(request.mock.calls[1][1]).toMatchObject({
    input: { dateOfJoining: '2026-01-01', employmentType: 'CONTRACT' },
  });
});

it('discards a late preview after the corrected facts change', async () => {
  let finish: ((value: unknown) => void) | undefined;
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  const request = vi
    .fn()
    .mockResolvedValueOnce({ probationAdmissionFacts: facts })
    .mockReturnValueOnce(pending);
  render(
    <ProbationAdmissionFactCorrection
      client={makeClient(request)}
      employeeId="employee-1"
      onCorrected={vi.fn()}
    />
  );
  await screen.findByText(/Current joining date/);
  fireEvent.change(screen.getByLabelText('Correction reason'), { target: { value: 'Evidence' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview correction' }));
  fireEvent.change(screen.getByLabelText('Corrected employment type'), {
    target: { value: 'CONTRACT' },
  });
  expect(screen.getByLabelText<HTMLInputElement>('Corrected employment type').value).toBe(
    'CONTRACT'
  );
  await act(async () => {
    finish?.({ probationAdmissionFactsPreview: proposed });
    await pending;
  });
  await waitFor(() =>
    expect(screen.queryByRole('button', { name: 'Apply reviewed correction' })).toBeNull()
  );
});

it('ignores results belonging to a replaced client', async () => {
  let finish: ((value: unknown) => void) | undefined;
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  const oldClient = makeClient(vi.fn().mockReturnValueOnce(pending));
  const newClient = makeClient(vi.fn().mockResolvedValueOnce({ probationAdmissionFacts: null }));
  const corrected = vi.fn();
  const view = render(
    <ProbationAdmissionFactCorrection
      client={oldClient}
      employeeId="employee-1"
      onCorrected={corrected}
    />
  );
  view.rerender(
    <ProbationAdmissionFactCorrection
      client={newClient}
      employeeId="employee-1"
      onCorrected={corrected}
    />
  );
  await screen.findByText(/No admission decision/);
  finish?.({ probationAdmissionFacts: facts });
  await waitFor(() => expect(screen.queryByText(/Current joining date/)).toBeNull());
});
