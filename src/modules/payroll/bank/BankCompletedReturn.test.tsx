// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import type { BankApi } from './bankApi';
import { BankBatchDetails } from './BankBatchDetails';

afterEach(cleanup);

it('offers an evidenced return for posted cash while the remainder is held', async () => {
  const detail = vi.fn().mockResolvedValue({
    id: 'batch',
    status: 'RECONCILING',
    month: 11,
    year: 2026,
    valueDate: '2026-12-20',
    totalMinor: '10000',
    count: 1,
    checksum: 'checksum',
    exportedAt: null,
    items: [
      {
        id: 'item',
        amountMinor: '10000',
        settledMinor: '4000',
        reversedMinor: '0',
        state: 'PAYMENT_HELD',
        employeeCode: 'E001',
        beneficiaryName: 'Employee',
        ifsc: 'ABCD0123456',
        maskedAccount: '****1234',
        settlements: [
          {
            id: 'cash-entry',
            amountMinor: '4000',
            reversedMinor: '0',
            externalReference: 'PAID-1',
          },
        ],
      },
    ],
  });
  render(
    <BankBatchDetails
      api={{ detail } as unknown as BankApi}
      batchId="batch"
      permissions={{ configure: false, prepare: false, export: false, reconcile: true }}
      onChanged={vi.fn()}
    />
  );
  expect(await screen.findByRole('button', { name: 'Record return for E001' })).toBeTruthy();
  expect(screen.getByRole('button', { name: 'Record outcome for E001' })).toBeTruthy();
});

it('offers an evidenced return for a completed payment to a reconciler', async () => {
  const detail = vi.fn().mockResolvedValue({
    id: 'batch',
    status: 'COMPLETE',
    month: 12,
    year: 2026,
    valueDate: '2026-12-20',
    totalMinor: '10000',
    count: 1,
    checksum: 'checksum',
    exportedAt: '2026-12-20T00:00:00Z',
    items: [
      {
        id: 'item',
        amountMinor: '10000',
        settledMinor: '10000',
        reversedMinor: '0',
        state: 'SETTLED',
        employeeCode: 'E001',
        beneficiaryName: 'Employee',
        ifsc: 'ABCD0123456',
        maskedAccount: '****1234',
        settlements: [{ id: 'cash-entry', amountMinor: '10000', reversedMinor: '0' }],
      },
    ],
  });
  const recordReturn = vi.fn().mockResolvedValue({});
  const view = render(
    <BankBatchDetails
      api={{ detail, recordReturn } as unknown as BankApi}
      batchId="batch"
      permissions={{ configure: false, prepare: false, export: true, reconcile: false }}
      onChanged={vi.fn()}
    />
  );
  await screen.findByText('E001');
  expect(screen.queryByRole('button', { name: 'Record return for E001' })).toBeNull();
  view.rerender(
    <BankBatchDetails
      api={{ detail, recordReturn } as unknown as BankApi}
      batchId="batch"
      permissions={{ configure: false, prepare: false, export: false, reconcile: true }}
      onChanged={vi.fn()}
    />
  );
  fireEvent.click(await screen.findByRole('button', { name: 'Record return for E001' }));
  fireEvent.change(screen.getByLabelText('Original cash settlement'), {
    target: { value: 'cash-entry' },
  });
  fireEvent.change(screen.getByLabelText('Returned amount'), { target: { value: '25.00' } });
  fireEvent.change(screen.getByLabelText('Return reference'), { target: { value: 'RETURN-1' } });
  fireEvent.change(screen.getByLabelText('Return evidence reference'), {
    target: { value: 'bank statement page 2' },
  });
  fireEvent.change(screen.getByLabelText('Return reason'), {
    target: { value: 'Bank returned beneficiary payment' },
  });
  fireEvent.click(screen.getByLabelText('I verified the return against the evidence.'));
  fireEvent.click(screen.getByRole('button', { name: 'Record return' }));
  await waitFor(() => expect(recordReturn).toHaveBeenCalledOnce());
  expect(recordReturn.mock.calls[0][0]).toMatchObject({
    batchId: 'batch',
    itemId: 'item',
    settlementId: 'cash-entry',
    amount: '25.00',
    externalReference: 'RETURN-1',
    evidence: 'bank statement page 2',
    reason: 'Bank returned beneficiary payment',
  });
});

it('shows original paid cash and immutable return evidence separately', async () => {
  const detail = vi.fn().mockResolvedValue({
    id: 'batch',
    status: 'COMPLETE',
    month: 12,
    year: 2026,
    valueDate: '2026-12-20',
    totalMinor: '10000',
    count: 1,
    checksum: 'checksum',
    exportedAt: '2026-12-20T00:00:00Z',
    items: [
      {
        id: 'item',
        amountMinor: '10000',
        settledMinor: '10000',
        reversedMinor: '2500',
        state: 'SETTLED',
        employeeCode: 'E001',
        beneficiaryName: 'Employee',
        ifsc: 'ABCD0123456',
        maskedAccount: '****1234',
        settlements: [
          {
            id: 'cash-entry',
            amountMinor: '10000',
            reversedMinor: '2500',
            externalReference: 'ORIGINAL-1',
            returns: [
              {
                id: 'return-entry',
                amountMinor: '2500',
                externalReference: 'RETURN-1',
                createdAt: '2026-12-20T12:00:00Z',
                evidence: {
                  reason: 'Bank returned payment',
                  evidence: { evidenceReference: 'Bank statement' },
                },
              },
            ],
          },
        ],
      },
    ],
  });
  render(
    <BankBatchDetails
      api={{ detail } as unknown as BankApi}
      batchId="batch"
      permissions={{ configure: false, prepare: false, export: true, reconcile: false }}
      onChanged={vi.fn()}
    />
  );
  await screen.findByText('E001');
  expect(
    screen.getByText(/original ORIGINAL-1 · returned INR 25.00 · return reference RETURN-1/)
  ).toBeTruthy();
  expect(screen.getByText(/Bank returned payment · evidence Bank statement/)).toBeTruthy();
});
