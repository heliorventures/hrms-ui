// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { GraphQLClient } from 'graphql-request';
import { afterEach, expect, it, vi } from 'vitest';

import { FnfCashWorkspace } from './FnfCashWorkspace';

vi.mock('../../../api/bank-payments/graphql', () => ({
  FnfCashCandidatesDocument: 'candidates',
  RecordFnfCashDocument: 'record',
}));
afterEach(cleanup);

const requestId = (variables: unknown): string => {
  if (typeof variables !== 'object' || variables === null || !('input' in variables))
    throw new Error('cash input missing');
  const { input } = variables;
  if (typeof input !== 'object' || input === null || !('requestId' in input))
    throw new Error('cash request ID missing');
  if (typeof input.requestId !== 'string' || !input.requestId)
    throw new Error('cash request ID invalid');
  return input.requestId;
};

it('records the selected issued identity and evidence and retains the request id on retry', async () => {
  const candidate = {
    fnfId: 'fnf',
    employeeId: 'employee',
    liabilityId: 'liability',
    sourceVersion: 'source',
    revision: 2,
    fingerprint: 'fingerprint',
    employeeCode: 'E001',
    employeeName: 'Employee',
    issuedMinor: '10000',
    outstandingMinor: '10000',
    availableMinor: '10000',
  };
  const request = vi
    .fn<(document: string, variables?: unknown) => Promise<unknown>>()
    .mockImplementation((doc: string) =>
      doc === 'candidates'
        ? Promise.resolve({ fnfCashCandidates: { items: [candidate], next: null } })
        : Promise.reject(new Error('Connection lost'))
    );
  render(<FnfCashWorkspace client={{ request } as unknown as GraphQLClient} fnfId="fnf" />);
  fireEvent.click(screen.getByRole('button', { name: 'Record F&F cash payment' }));
  await screen.findByRole('option', { name: /E001/ });
  fireEvent.change(screen.getByLabelText('Issued F&F payable'), { target: { value: 'liability' } });
  fireEvent.change(screen.getByLabelText('Actual cash amount'), { target: { value: '25.00' } });
  fireEvent.change(screen.getByLabelText('Paying account reference'), {
    target: { value: 'ACCOUNT-1' },
  });
  fireEvent.change(screen.getByLabelText('Payment reference'), { target: { value: 'CASH-1' } });
  fireEvent.change(screen.getByLabelText('Actual payment date'), {
    target: { value: '2026-12-20' },
  });
  fireEvent.change(screen.getByLabelText('Payment evidence reference'), {
    target: { value: 'bank statement' },
  });
  fireEvent.change(screen.getByLabelText('Payment reason'), {
    target: { value: 'FNF payment confirmed' },
  });
  fireEvent.click(
    screen.getByLabelText('I verified the actual cash payment against the evidence.')
  );
  fireEvent.click(screen.getByRole('button', { name: 'Record cash payment' }));
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('button', { name: 'Record cash payment' }));
  await waitFor(() =>
    expect(request.mock.calls.filter(([doc]) => doc === 'record')).toHaveLength(2)
  );
  const calls = request.mock.calls.filter(([doc]) => doc === 'record');
  expect(calls[0][1]).toMatchObject({
    input: {
      fnfId: 'fnf',
      employeeId: 'employee',
      liabilityId: 'liability',
      sourceVersion: 'source',
      revision: 2,
      fingerprint: 'fingerprint',
      amount: '25.00',
      evidence: 'bank statement',
    },
  });
  expect(requestId(calls[1][1])).toBe(requestId(calls[0][1]));
});

it('does not submit a cash record without an explicit evidence acknowledgement', async () => {
  const request = vi.fn().mockResolvedValue({
    fnfCashCandidates: {
      items: [
        {
          fnfId: 'fnf',
          employeeId: 'employee',
          liabilityId: 'liability',
          sourceVersion: 'source',
          revision: 2,
          fingerprint: 'fingerprint',
          employeeCode: 'E001',
          employeeName: 'Employee',
          issuedMinor: '10000',
          outstandingMinor: '10000',
          availableMinor: '10000',
        },
      ],
      next: null,
    },
  });
  render(<FnfCashWorkspace client={{ request } as unknown as GraphQLClient} />);
  fireEvent.click(screen.getByRole('button', { name: 'Record F&F cash payment' }));
  await screen.findByRole('option', { name: /E001/ });
  fireEvent.change(screen.getByLabelText('Issued F&F payable'), { target: { value: 'liability' } });
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Record cash payment' }).disabled
  ).toBe(true);
  expect(request).toHaveBeenCalledTimes(1);
});

it('retains cash success and reports a failed async refresh after recording the selected payable', async () => {
  const candidate = {
    fnfId: 'fnf-2',
    employeeId: 'employee-2',
    liabilityId: 'liability-2',
    sourceVersion: 'source-2',
    revision: 3,
    fingerprint: 'fingerprint-2',
    employeeCode: 'E002',
    employeeName: 'Second employee',
    issuedMinor: '10000',
    outstandingMinor: '10000',
    availableMinor: '10000',
  };
  const candidatePage = { fnfCashCandidates: { items: [candidate], next: null } };
  let resolveReload: () => void = () => undefined;
  const reload = new Promise<unknown>((resolve) => {
    resolveReload = () => resolve(candidatePage);
  });
  let loads = 0;
  const request = vi.fn<(document: string, variables?: unknown) => Promise<unknown>>((document) => {
    if (document === 'candidates') return ++loads === 1 ? Promise.resolve(candidatePage) : reload;
    return Promise.resolve({ recordFnfCash: { outstandingMinor: '7500', availableMinor: '7500' } });
  });
  const onAccepted = vi.fn<() => Promise<void>>().mockRejectedValue(new Error('refresh failed'));
  render(
    <FnfCashWorkspace
      client={{ request } as unknown as GraphQLClient}
      fnfId="fnf-2"
      onAccepted={onAccepted}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: 'Record F&F cash payment' }));
  await screen.findByRole('option', { name: /E002/ });
  fireEvent.change(screen.getByLabelText('Issued F&F payable'), {
    target: { value: 'liability-2' },
  });
  fireEvent.change(screen.getByLabelText('Actual cash amount'), { target: { value: '25.00' } });
  fireEvent.change(screen.getByLabelText('Paying account reference'), {
    target: { value: 'ACCOUNT-2' },
  });
  fireEvent.change(screen.getByLabelText('Payment reference'), { target: { value: 'CASH-2' } });
  fireEvent.change(screen.getByLabelText('Actual payment date'), {
    target: { value: '2026-12-20' },
  });
  fireEvent.change(screen.getByLabelText('Payment evidence reference'), {
    target: { value: 'bank statement' },
  });
  fireEvent.change(screen.getByLabelText('Payment reason'), {
    target: { value: 'FNF payment confirmed' },
  });
  fireEvent.click(
    screen.getByLabelText('I verified the actual cash payment against the evidence.')
  );
  fireEvent.click(screen.getByRole('button', { name: 'Record cash payment' }));

  expect((await screen.findByRole('status')).textContent).toContain('Cash recorded.');
  expect((await screen.findByRole('alert')).textContent).toContain(
    'Cash was recorded, but the surrounding view could not be refreshed.'
  );
  await act(async () => {
    resolveReload();
    await reload;
  });
  expect(screen.getByRole('alert').textContent).toContain(
    'surrounding view could not be refreshed'
  );
  expect(onAccepted).toHaveBeenCalledTimes(1);
  expect(request.mock.calls.find(([document]) => document === 'record')?.[1]).toMatchObject({
    input: {
      fnfId: candidate.fnfId,
      employeeId: candidate.employeeId,
      liabilityId: candidate.liabilityId,
      sourceVersion: candidate.sourceVersion,
      revision: candidate.revision,
      fingerprint: candidate.fingerprint,
      amount: '25.00',
      accountReference: 'ACCOUNT-2',
      externalReference: 'CASH-2',
      valueDate: '2026-12-20',
      evidence: 'bank statement',
      reason: 'FNF payment confirmed',
    },
  });
  expect(screen.getByLabelText<HTMLSelectElement>('Issued F&F payable').value).toBe('');
  expect(screen.queryByLabelText('Actual cash amount')).toBeNull();
});

it('refreshes the first page after cash is recorded while another page is loading', async () => {
  const paid = {
    fnfId: 'paid-fnf',
    employeeId: 'paid-employee',
    liabilityId: 'paid-liability',
    sourceVersion: 'v1',
    revision: 1,
    fingerprint: 'paid-fingerprint',
    employeeCode: 'PAID',
    employeeName: 'Paid employee',
    issuedMinor: '10000',
    outstandingMinor: '10000',
    availableMinor: '10000',
  };
  const survivor = {
    ...paid,
    fnfId: 'remaining-fnf',
    employeeId: 'remaining-employee',
    liabilityId: 'remaining-liability',
    employeeCode: 'REMAIN',
    employeeName: 'Remaining employee',
  };
  let finishPageTwo: () => void = () => undefined;
  const pageTwo = new Promise<unknown>((resolve) => {
    finishPageTwo = () =>
      resolve({
        fnfCashCandidates: {
          items: [{ ...paid, liabilityId: 'stale-page-two', employeeCode: 'STALE' }],
          next: null,
        },
      });
  });
  let loads = 0;
  const request = vi.fn<(document: string, variables?: unknown) => Promise<unknown>>((document) => {
    if (document === 'record')
      return Promise.resolve({ recordFnfCash: { outstandingMinor: '0', availableMinor: '0' } });
    loads += 1;
    if (loads === 1)
      return Promise.resolve({ fnfCashCandidates: { items: [paid, survivor], next: 'page-two' } });
    if (loads === 2) return pageTwo;
    return Promise.resolve({
      fnfCashCandidates: {
        items: [{ ...survivor, outstandingMinor: '5000', availableMinor: '5000' }],
        next: null,
      },
    });
  });
  render(<FnfCashWorkspace client={{ request } as unknown as GraphQLClient} />);
  fireEvent.click(screen.getByRole('button', { name: 'Record F&F cash payment' }));
  await screen.findByRole('option', { name: /PAID/ });
  fireEvent.click(screen.getByRole('button', { name: 'Load more F&F payables' }));
  fireEvent.change(screen.getByLabelText('Issued F&F payable'), {
    target: { value: 'paid-liability' },
  });
  fireEvent.change(screen.getByLabelText('Actual cash amount'), { target: { value: '100.00' } });
  fireEvent.change(screen.getByLabelText('Paying account reference'), {
    target: { value: 'ACCOUNT' },
  });
  fireEvent.change(screen.getByLabelText('Payment reference'), { target: { value: 'PAYMENT' } });
  fireEvent.change(screen.getByLabelText('Actual payment date'), {
    target: { value: '2026-12-20' },
  });
  fireEvent.change(screen.getByLabelText('Payment evidence reference'), {
    target: { value: 'bank statement' },
  });
  fireEvent.change(screen.getByLabelText('Payment reason'), {
    target: { value: 'cash payment confirmed' },
  });
  fireEvent.click(
    screen.getByLabelText('I verified the actual cash payment against the evidence.')
  );
  fireEvent.click(screen.getByRole('button', { name: 'Record cash payment' }));
  expect((await screen.findByRole('status')).textContent).toContain('Cash recorded.');
  expect(screen.queryByRole('option', { name: /PAID/ })).toBeNull();
  expect(screen.queryByRole('option', { name: /REMAIN/ })).toBeNull();
  expect(screen.queryByRole('option', { name: /STALE/ })).toBeNull();
  await act(async () => {
    finishPageTwo();
    await pageTwo;
  });
  await waitFor(() =>
    expect(request.mock.calls.filter(([document]) => document === 'candidates')).toHaveLength(3)
  );
  await waitFor(() => expect(screen.queryByRole('option', { name: /PAID/ })).toBeNull());
  expect(screen.queryByRole('option', { name: /STALE/ })).toBeNull();
  expect(screen.getByRole('option', { name: /REMAIN/ }).textContent).toContain('50.00');
  const candidateCalls = request.mock.calls.filter(([document]) => document === 'candidates');
  expect(candidateCalls[2][1]).toMatchObject({ after: null, first: 25 });
});
