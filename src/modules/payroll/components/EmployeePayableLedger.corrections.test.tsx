// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { afterEach, expect, it, vi } from 'vitest';

import {
  CorrectSalaryPrepaymentDocument,
  LateLwpCorrectionProposalsDocument,
  RejectLateLwpCorrectionDocument,
} from '../../../api/graphql/graphql';
import type { PayrollReviewPermissions } from '../taxProjectionTypes';

import { EmployeePayableLedger } from './EmployeePayableLedger';

afterEach(cleanup);

it('reuses the correction command key when retrying an uncertain save', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({
      employeePayables: {
        liabilities: [],
        payslips: [],
        correction_proposals: [],
        salary_payments: [{ id: 'payment', year: 2026, month: 12, amount_minor: 10000 }],
      },
    })
    .mockRejectedValueOnce(new Error('Connection lost'))
    .mockRejectedValueOnce(new Error('Connection lost again'));
  render(
    <EmployeePayableLedger
      client={{ request } as unknown as GraphQLClient}
      employees={[{ employee_id: 'employee' }]}
      year={2026}
      month={12}
      permissions={{ prepare: true } as PayrollReviewPermissions}
    />
  );
  fireEvent.change(screen.getByRole('combobox', { name: 'Employee' }), {
    target: { value: 'employee' },
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Correct salary payment' }));
  for (const [label, value] of [
    ['Correction amount', '50'],
    ['Correction date', '2026-12-20'],
    ['Correction reference', 'RETURN-001'],
    ['Correction evidence reference', 'BANK-RETURN-001'],
    ['Correction reason', 'Returned salary received'],
  ])
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  const submit = screen.getByRole('button', { name: 'Record evidenced correction' });
  fireEvent.click(submit);
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  await waitFor(() => expect(submit).not.toHaveProperty('disabled', true));
  fireEvent.click(submit);
  await waitFor(() => expect(request).toHaveBeenCalledTimes(3));
  const [, first, retry] = request.mock.calls as [unknown, { input: { command_key: string } }][];
  expect(first[0]).toBe(CorrectSalaryPrepaymentDocument);
  expect(retry[0]).toBe(CorrectSalaryPrepaymentDocument);
  expect(first[1].input.command_key).toEqual(expect.any(String));
  expect(retry[1].input).toEqual(first[1].input);
});

it('reports a saved correction separately when refreshing its ledger fails', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({
      employeePayables: {
        liabilities: [],
        payslips: [],
        correction_proposals: [],
        salary_payments: [{ id: 'payment', year: 2026, month: 12, amount_minor: 10000 }],
      },
    })
    .mockResolvedValueOnce({ correctSalaryPrepayment: { id: 'correction' } })
    .mockRejectedValueOnce(new Error('Refresh unavailable'));
  render(
    <EmployeePayableLedger
      client={{ request } as unknown as GraphQLClient}
      employees={[{ employee_id: 'employee' }]}
      year={2026}
      month={12}
      permissions={{ prepare: true } as PayrollReviewPermissions}
    />
  );
  fireEvent.change(screen.getByRole('combobox', { name: 'Employee' }), {
    target: { value: 'employee' },
  });
  fireEvent.click(await screen.findByRole('button', { name: 'Correct salary payment' }));
  for (const [label, value] of [
    ['Correction amount', '50'],
    ['Correction date', '2026-12-20'],
    ['Correction reference', 'RETURN-001'],
    ['Correction evidence reference', 'BANK-RETURN-001'],
    ['Correction reason', 'Returned salary received'],
  ])
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole('button', { name: 'Record evidenced correction' }));
  expect(
    await screen.findByText(/Saved successfully, but the ledger could not be refreshed/)
  ).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'Correct salary payment' })).toBeNull();
  expect(request).toHaveBeenCalledTimes(3);
});

it('offers an evidenced correction for an applied salary payment without changing its history', async () => {
  const request = vi.fn().mockResolvedValue({
    employeePayables: {
      liabilities: [],
      salary_payments: [
        {
          id: 'payment',
          year: 2026,
          month: 12,
          amount_minor: 10000,
          application: { applied_minor: 8000 },
          corrections: [],
        },
      ],
      payslips: [],
      correction_proposals: [],
      correction_next_cursor: null,
    },
  });
  render(
    <EmployeePayableLedger
      client={{ request } as unknown as GraphQLClient}
      employees={[{ employee_id: 'employee', employee_label: 'Employee' }]}
      year={2026}
      month={12}
      permissions={{ prepare: true } as PayrollReviewPermissions}
    />
  );
  fireEvent.change(screen.getByRole('combobox', { name: 'Employee' }), {
    target: { value: 'employee' },
  });
  await screen.findByText(/Applied to a generated salary payable/);
  fireEvent.click(screen.getByRole('button', { name: 'Correct salary payment' }));
  expect(screen.getByLabelText('Correction reason')).toBeTruthy();
  expect(screen.getByText(/Applied to a generated salary payable/)).toBeTruthy();
});

it('lets an independent reviewer close an obsolete correction and navigate the queue', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({
      employeePayables: {
        liabilities: [],
        salary_payments: [],
        payslips: [],
        correction_proposals: [
          { id: 'obsolete', reason: 'Outdated source evidence', assessment: {}, state: 'PENDING' },
        ],
        correction_next_cursor: { created_at: '2026-12-20T00:00:00Z', id: 'obsolete' },
      },
    })
    .mockResolvedValueOnce({
      lateLwpCorrectionProposals: {
        rows: [
          { id: 'later', reason: 'Later correction assessment', assessment: {}, state: 'PENDING' },
        ],
        next_cursor: null,
      },
    });
  render(
    <EmployeePayableLedger
      client={{ request } as unknown as GraphQLClient}
      employees={[{ employee_id: 'employee', employee_label: 'Employee' }]}
      year={2026}
      month={12}
      permissions={{ approve: true } as PayrollReviewPermissions}
    />
  );
  fireEvent.change(screen.getByRole('combobox', { name: 'Employee' }), {
    target: { value: 'employee' },
  });
  await screen.findByText('Outdated source evidence', { exact: false });
  expect(screen.getByRole('button', { name: 'Reject stored correction' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Next corrections' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Next corrections' }));
  await screen.findByText('Later correction assessment');
  expect(screen.queryByText('Outdated source evidence')).toBeNull();
  expect(request).toHaveBeenCalledWith(LateLwpCorrectionProposalsDocument, {
    employeeId: 'employee',
    afterCreatedAt: '2026-12-20T00:00:00Z',
    afterId: 'obsolete',
    first: 200,
    state: 'PENDING',
  });
});

it('saves an explicit rejection reason and refreshes the pending queue', async () => {
  const empty = {
    liabilities: [],
    salary_payments: [],
    payslips: [],
    correction_proposals: [],
    correction_next_cursor: null,
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce({
      employeePayables: {
        ...empty,
        correction_proposals: [
          { id: 'obsolete', reason: 'Obsolete assessment', assessment: {}, state: 'PENDING' },
        ],
      },
    })
    .mockResolvedValueOnce({ rejectLateLwpCorrection: 'obsolete' })
    .mockResolvedValueOnce({ employeePayables: empty });
  render(
    <EmployeePayableLedger
      client={{ request } as unknown as GraphQLClient}
      employees={[{ employee_id: 'employee', employee_label: 'Employee' }]}
      year={2026}
      month={12}
      permissions={{ approve: true } as PayrollReviewPermissions}
    />
  );
  fireEvent.change(screen.getByRole('combobox', { name: 'Employee' }), {
    target: { value: 'employee' },
  });
  await screen.findByText('Obsolete assessment');
  fireEvent.change(screen.getByLabelText('Rejection reason'), {
    target: { value: 'Source evidence was superseded' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Reject stored correction' }));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(RejectLateLwpCorrectionDocument, {
      proposalId: 'obsolete',
      reason: 'Source evidence was superseded',
    })
  );
  await screen.findByText('No corrections in this view.');
  expect(request).toHaveBeenCalledTimes(3);
});
