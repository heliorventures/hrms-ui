// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import FACTS from '../../../../api/documents/probationAdmissionFacts.graphql?raw';
import PREVIEW from '../../../../api/documents/probationAdmissionFactsPreview.graphql?raw';
import CASE from '../../../../api/documents/probationCase.graphql?raw';
import REVIEW from '../../../../api/documents/reviewProbationAdmissionFacts.graphql?raw';
import { EmployeeProbationDocument } from '../../../../api/graphql/graphql';

import ProbationManagement from './ProbationManagement';

const auth = vi.hoisted(() => ({
  session: {
    permissions: new Set(['employee:probation_manage']),
    permissionScopes: { 'employee:probation_manage': 'ALL' },
  },
}));
vi.mock('../../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    clientSession: auth.session,
    can: (permission: string) => permission === 'employee:probation_manage',
  }),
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
const preview = {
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
  retainedEligibleFrom: '2026-05-01',
  requiredRetained: false,
  joiningDateLocked: false,
};
function caseResponse(corrected: boolean) {
  return {
    probationCase: {
      id: 'case-1',
      revision: corrected ? 3 : 2,
      state: corrected ? 'HOD_REVIEW' : 'HR_REVIEW',
      eligibleFrom: '2026-09-01',
      baselineEligibleFrom: '2026-09-01',
      workflowStepId: 'step-1',
      assessment: 'Good',
      recommendation: 'CONFIRM',
      confirmationDate: null,
      releaseStatus: null,
      releaseReason: null,
    },
  };
}
function makeClient(
  review: () => Promise<unknown> = () =>
    Promise.resolve({ reviewProbationAdmissionFacts: 'audit-1' })
) {
  let corrected = false;
  const request = vi.fn(async (document: unknown, _variables?: unknown) => {
    if (document === EmployeeProbationDocument)
      return {
        employeeProbation: {
          plannedEnd: corrected ? '2026-09-30' : '2026-08-31',
          confirmationDate: null,
          provenance: 'UNKNOWN',
          classification: 'REQUIRED',
          revision: corrected ? 5 : 4,
        },
      };
    if (document === CASE) return caseResponse(corrected);
    if (document === FACTS)
      return {
        probationAdmissionFacts: corrected
          ? {
              ...facts,
              employeeRevision: 5,
              factsRevision: 8,
              caseRevision: 3,
              dateOfJoining: '2026-02-01',
            }
          : facts,
      };
    if (document === PREVIEW) return { probationAdmissionFactsPreview: preview };
    if (document === REVIEW) {
      const result = await review();
      corrected = true;
      return result;
    }
    throw new Error('Unexpected probation request');
  });
  const client = new GraphQLClient('https://example.invalid/graphql');
  Object.defineProperty(client, 'request', { value: request });
  return { client, request };
}
async function startReview() {
  await screen.findByText(/Current joining date: 2026-01-01/);
  fireEvent.change(screen.getByLabelText('Corrected joining date'), {
    target: { value: '2026-02-01' },
  });
  fireEvent.change(screen.getByLabelText('Correction reason'), {
    target: { value: 'Records verified' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Preview correction' }));
  await screen.findByText(/Baseline eligible from/);
  fireEvent.click(screen.getByRole('button', { name: 'Apply reviewed correction' }));
}
function count(request: ReturnType<typeof vi.fn>, document: unknown) {
  return request.mock.calls.filter((call) => call[0] === document).length;
}
beforeEach(() => {
  auth.session.permissionScopes['employee:probation_manage'] = 'ALL';
});
afterEach(cleanup);

it('reloads the summary, workflow and admission facts after the reviewed correction', async () => {
  const { client, request } = makeClient();
  render(<ProbationManagement client={client} employeeId="employee-1" />);
  await startReview();
  expect(await screen.findByText('Planned end: 2026-09-30')).toBeTruthy();
  expect(await screen.findByText('Status: HOD REVIEW')).toBeTruthy();
  expect(await screen.findByText(/Current joining date: 2026-02-01/)).toBeTruthy();
  expect(count(request, EmployeeProbationDocument)).toBe(2);
  expect(count(request, CASE)).toBe(2);
  expect(count(request, FACTS)).toBe(2);
  expect(request.mock.calls.find((call) => call[0] === REVIEW)?.[1]).toMatchObject({
    input: {
      employeeId: 'employee-1',
      expectedEmployeeRevision: 4,
      expectedFactsRevision: 7,
      expectedCaseRevision: 2,
      dateOfJoining: '2026-02-01',
      reason: 'Records verified',
    },
  });
  fireEvent.change(screen.getByLabelText('Correction reason'), {
    target: { value: 'Follow-up review' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Preview correction' }));
  await waitFor(() => expect(count(request, PREVIEW)).toBe(2));
  expect(request.mock.calls.filter((call) => call[0] === PREVIEW)[1][1]).toMatchObject({
    input: { expectedEmployeeRevision: 5, expectedFactsRevision: 8, expectedCaseRevision: 3 },
  });
});

it('does not display or load admission facts without explicit ALL scope', async () => {
  auth.session.permissionScopes['employee:probation_manage'] = 'TEAM';
  const { client, request } = makeClient();
  render(<ProbationManagement client={client} employeeId="employee-1" />);
  await screen.findByText('Status: HR REVIEW');
  expect(screen.queryByRole('region', { name: 'Correct admission facts' })).toBeNull();
  expect(count(request, FACTS)).toBe(0);
});

it.each(['employee', 'client', 'authority'])(
  'ignores a completed review after %s changes',
  async (change) => {
    let finish: ((value: unknown) => void) | undefined;
    const pending = new Promise((resolve) => {
      finish = resolve;
    });
    const old = makeClient(() => pending);
    const replacement = makeClient();
    const view = render(<ProbationManagement client={old.client} employeeId="employee-1" />);
    await startReview();
    if (change === 'authority') auth.session.permissionScopes['employee:probation_manage'] = 'TEAM';
    view.rerender(
      <ProbationManagement
        client={change === 'client' ? replacement.client : old.client}
        employeeId={change === 'employee' ? 'employee-2' : 'employee-1'}
      />
    );
    await waitFor(() =>
      expect(
        count(change === 'client' ? replacement.request : old.request, EmployeeProbationDocument)
      ).toBe(change === 'employee' ? 2 : 1)
    );
    if (change !== 'authority') {
      await screen.findByText(/Current joining date: 2026-01-01/);
      await screen.findByText('Status: HR REVIEW');
    } else {
      expect(screen.queryByRole('region', { name: 'Correct admission facts' })).toBeNull();
    }
    const oldReads = [EmployeeProbationDocument, CASE, FACTS].map((document) =>
      count(old.request, document)
    );
    const newReads = [EmployeeProbationDocument, CASE, FACTS].map((document) =>
      count(replacement.request, document)
    );
    await act(async () => {
      finish?.({ reviewProbationAdmissionFacts: 'audit-1' });
      await pending;
    });
    expect(
      [EmployeeProbationDocument, CASE, FACTS].map((document) => count(old.request, document))
    ).toEqual(oldReads);
    expect(
      [EmployeeProbationDocument, CASE, FACTS].map((document) =>
        count(replacement.request, document)
      )
    ).toEqual(newReads);
  }
);
