// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { expect, it, vi } from 'vitest';

import { FnfCashReturn } from './FnfCashReturn';

vi.mock('../../../api/bank-payments/graphql', () => ({
  FnfCashReturnCandidatesDocument: 'return-candidates',
  ReturnFnfCashSettlementDocument: 'return',
}));

it('submits an evidenced partial return linked to the issued payment', async () => {
  const candidate = {
    settlementId: 'settlement',
    liabilityId: 'liability',
    employeeId: 'employee',
    fnfId: 'fnf',
    sourceVersion: 'source',
    revision: 2,
    fingerprint: 'fingerprint',
    employeeCode: 'E001',
    employeeName: 'Employee',
    paymentReference: 'CASH-1',
    amountMinor: '10000',
    reversedMinor: '2000',
  };
  const request = vi.fn((document: string) =>
    document === 'return-candidates'
      ? Promise.resolve({ fnfCashReturnCandidates: { items: [candidate], next: null } })
      : Promise.resolve({ returnFnfCashSettlement: { reversalId: 'return' } })
  );
  render(<FnfCashReturn client={{ request } as unknown as GraphQLClient} fnfId="fnf" />);
  fireEvent.click(screen.getByRole('button', { name: 'Record F&F cash return' }));
  await screen.findByRole('option', { name: /E001/ });
  fireEvent.change(screen.getByLabelText('Recorded F&F payment'), {
    target: { value: 'settlement' },
  });
  fireEvent.change(screen.getByLabelText('Returned amount'), { target: { value: '25.00' } });
  fireEvent.change(screen.getByLabelText('Actual return date'), {
    target: { value: '2026-12-20' },
  });
  fireEvent.change(screen.getByLabelText('Return reference'), { target: { value: 'RETURN-1' } });
  fireEvent.change(screen.getByLabelText('Return evidence reference'), {
    target: { value: 'Bank return record' },
  });
  fireEvent.change(screen.getByLabelText('Return reason'), {
    target: { value: 'Verified actual return' },
  });
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Record cash return' }).disabled
  ).toBe(true);
  fireEvent.click(screen.getByLabelText('I verified the returned amount against the evidence.'));
  fireEvent.click(screen.getByRole('button', { name: 'Record cash return' }));
  await waitFor(() =>
    expect(request).toHaveBeenCalledWith(
      'return',
      expect.objectContaining({
        input: expect.objectContaining({
          settlementId: 'settlement',
          liabilityId: 'liability',
          employeeId: 'employee',
          fnfId: 'fnf',
          revision: 2,
          fingerprint: 'fingerprint',
          amount: '25.00',
          evidence: 'Bank return record',
        }) as unknown,
      })
    )
  );
  expect((await screen.findByRole('status')).textContent).toContain('Cash return recorded');
});
