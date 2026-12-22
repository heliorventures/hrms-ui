// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { afterEach, expect, it, vi } from 'vitest';

import { SalaryPaymentRefundWorkspace } from './SalaryPaymentRefundWorkspace';

vi.mock('../../../api/bank-payments/graphql', () => ({
  SalaryPaymentRefundCandidatesDocument: 'candidates',
  SettleSalaryPaymentRefundDocument: 'settle',
  ReturnSalaryPaymentRefundDocument: 'return',
}));
afterEach(cleanup);

const candidate = {
  correctionId: 'correction',
  liabilityId: 'liability',
  employeeId: 'former-employee',
  employeeCode: 'E101',
  employeeName: 'Former employee',
  amountMinor: '10000',
  outstandingMinor: '7500',
  availableMinor: '7500',
  settlements: [
    {
      settlementId: 'settlement',
      amountMinor: '5000',
      reversedMinor: '2500',
      paymentReference: 'PAY-1',
    },
  ],
};

it('pages to a former employee and binds a capped return to the original refund payment', async () => {
  const request = vi.fn((doc: string, variables?: { after?: string | null }) => {
    if (doc === 'candidates')
      return Promise.resolve({
        salaryPaymentRefundCandidates: variables?.after
          ? { items: [candidate], next: null }
          : { items: [], next: 'next-page' },
      });
    return Promise.resolve({ returnSalaryPaymentRefund: { reversalId: 'return' } });
  });
  render(<SalaryPaymentRefundWorkspace client={{ request } as unknown as GraphQLClient} />);
  fireEvent.click(screen.getByRole('button', { name: 'Load refunds' }));
  fireEvent.click(await screen.findByRole('button', { name: 'Load more refunds' }));
  await screen.findByRole('option', { name: /Former employee/ });
  fireEvent.change(screen.getByLabelText('Salary correction refund'), {
    target: { value: 'correction' },
  });
  fireEvent.change(screen.getByLabelText('Action'), { target: { value: 'RETURN' } });
  fireEvent.change(screen.getByLabelText('Original refund payment'), {
    target: { value: 'settlement' },
  });
  fireEvent.change(screen.getByLabelText('Returned amount'), { target: { value: '25.01' } });
  fireEvent.change(screen.getByLabelText('Actual return date'), {
    target: { value: '2026-12-20' },
  });
  fireEvent.change(screen.getByLabelText('Return reference'), { target: { value: 'RETURN-1' } });
  fireEvent.change(screen.getByLabelText('Evidence reference'), {
    target: { value: 'Return statement' },
  });
  fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'Verified return' } });
  fireEvent.click(screen.getByLabelText('I verified the amount, date and evidence.'));
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Record payment return' }).disabled
  ).toBe(true);
  fireEvent.change(screen.getByLabelText('Returned amount'), { target: { value: '25.00' } });
  fireEvent.click(screen.getByLabelText('I verified the amount, date and evidence.'));
  fireEvent.click(screen.getByRole('button', { name: 'Record payment return' }));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith('return', {
      input: expect.objectContaining({
        correctionId: 'correction',
        employeeId: 'former-employee',
        settlementId: 'settlement',
        amount: '25.00',
        evidenceReference: 'Return statement',
        commandKey: expect.any(String) as unknown,
      }) as unknown,
    })
  );
  expect((await screen.findByRole('status')).textContent).toContain('Refund return recorded');
});

it('retains the command key on retry and reports refresh failure separately after payment', async () => {
  let loads = 0;
  let payments = 0;
  const request = vi.fn<(doc: string, variables?: unknown) => Promise<unknown>>((doc) => {
    if (doc === 'candidates')
      return ++loads === 1
        ? Promise.resolve({ salaryPaymentRefundCandidates: { items: [candidate], next: null } })
        : Promise.reject(new Error('refresh failed'));
    if (++payments === 1) return Promise.reject(new Error('connection lost'));
    return Promise.resolve({ settleSalaryPaymentRefund: { settlementId: 'new-payment' } });
  });
  render(<SalaryPaymentRefundWorkspace client={{ request } as unknown as GraphQLClient} />);
  fireEvent.click(screen.getByRole('button', { name: 'Load refunds' }));
  await screen.findByRole('option', { name: /Former employee/ });
  fireEvent.change(screen.getByLabelText('Salary correction refund'), {
    target: { value: 'correction' },
  });
  fireEvent.change(screen.getByLabelText('Refund amount'), { target: { value: '25.00' } });
  fireEvent.change(screen.getByLabelText('Actual payment date'), {
    target: { value: '2026-12-20' },
  });
  fireEvent.change(screen.getByLabelText('Paying account reference'), {
    target: { value: 'ACCOUNT-1' },
  });
  fireEvent.change(screen.getByLabelText('Payment reference'), { target: { value: 'PAY-1' } });
  fireEvent.change(screen.getByLabelText('Evidence reference'), {
    target: { value: 'Payment statement' },
  });
  fireEvent.change(screen.getByLabelText('Reason'), { target: { value: 'Verified payment' } });
  fireEvent.click(screen.getByLabelText('I verified the amount, date and evidence.'));
  fireEvent.click(screen.getByRole('button', { name: 'Record refund payment' }));
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('button', { name: 'Record refund payment' }));
  await screen.findByRole('status');
  const calls = request.mock.calls.filter(([doc]) => doc === 'settle');
  const first = calls[0][1] as { input: { commandKey: string } };
  const second = calls[1][1] as { input: { commandKey: string } };
  expect(first.input.commandKey).toBe(second.input.commandKey);
  expect((await screen.findByRole('alert')).textContent).toContain('transaction was recorded');
});
