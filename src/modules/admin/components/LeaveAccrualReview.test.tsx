// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { afterEach, expect, it, vi } from 'vitest';

import LeaveAccrualReview from './LeaveAccrualReview';

const auth = vi.hoisted(() => ({ clientSession: null as object | null }));
vi.mock('../../../contexts/AuthContext', () => ({ useAuth: () => auth }));
afterEach(() => {
  cleanup();
  auth.clientSession = null;
});
it('can select and preview an inactive historical employee outside the first 100', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const request = vi.fn((_document: unknown, variables: Record<string, unknown>) => {
    if ('search' in variables)
      return Promise.resolve({
        leaveAdminEmployeeReferences: [
          {
            id: 'historical',
            employeeCode: 'E101',
            fullName: 'Historical Employee',
            isActive: false,
          },
        ],
      });
    return Promise.resolve({
      leaveAccrualPreview: {
        employeeId: 'historical',
        leaveTypeId: 'l',
        year: 2026,
        classification: 'UNKNOWN',
        provenance: 'UNKNOWN',
        confirmationDate: null,
        mode: 'MONTHLY',
        rate: '1',
        theoreticalEarned: '1',
        trackedPeriods: '0',
        theoreticalDifference: '1',
        balance: null,
        corrections: [],
      },
    });
  });
  Object.defineProperty(client, 'request', { value: request });
  render(
    <LeaveAccrualReview
      client={client}
      employees={[{ id: 'first', employeeCode: 'E1', fullName: 'First Employee' }]}
      leaveTypes={[{ id: 'l', name: 'Annual leave' }]}
    />
  );
  fireEvent.change(screen.getByLabelText('Search employees'), { target: { value: 'E101' } });
  await screen.findByRole('option', { name: /Historical Employee/ });
  fireEvent.change(screen.getByLabelText('Employee'), { target: { value: 'historical' } });
  fireEvent.change(screen.getByLabelText('Leave type'), { target: { value: 'l' } });
  fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2026' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview accrual' }));
  await screen.findByText(/Theoretical earned/);
  expect(request.mock.calls[request.mock.calls.length - 1]?.[1]).toMatchObject({
    employeeId: 'historical',
  });
});
it('re-enables selection after successfully activating a reviewed day transition', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const request = vi
    .fn()
    .mockResolvedValueOnce({
      leaveAccrualPreview: {
        employeeId: 'e',
        leaveTypeId: 'l',
        year: 2026,
        classification: 'UNKNOWN',
        provenance: 'UNKNOWN',
        confirmationDate: null,
        mode: 'MONTHLY',
        rate: '1',
        theoreticalEarned: '1',
        trackedPeriods: '0',
        theoreticalDifference: '1',
        balance: null,
        corrections: [],
        quantityTransition: { status: 'REVIEW', version: 1, delta: '0', before: {}, after: {} },
      },
    })
    .mockResolvedValueOnce({ activateHalfDayLeaveSummary: true });
  Object.defineProperty(client, 'request', { value: request });
  render(
    <LeaveAccrualReview
      client={client}
      employees={[{ id: 'e', employeeCode: 'E1', fullName: 'Employee' }]}
      leaveTypes={[{ id: 'l', name: 'Annual leave' }]}
    />
  );
  fireEvent.change(screen.getByLabelText('Employee'), { target: { value: 'e' } });
  fireEvent.change(screen.getByLabelText('Leave type'), { target: { value: 'l' } });
  fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2026' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview accrual' }));
  await screen.findByRole('button', { name: 'Activate reviewed half-day summary' });
  fireEvent.change(screen.getByLabelText('Review reason'), {
    target: { value: 'Reviewed history' },
  });
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Activate reviewed half-day summary' }));
  await screen.findByText(/Reviewed half-day transition recorded/);
  expect(screen.getByLabelText<HTMLSelectElement>('Employee').disabled).toBe(false);
  expect(screen.getByLabelText<HTMLSelectElement>('Leave type').disabled).toBe(false);
  expect(screen.queryByRole('button', { name: 'Activate reviewed half-day summary' })).toBeNull();
});
it('requires an explicit review before enrolling the unchanged balance snapshot', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  const preview = {
    employeeId: 'e',
    leaveTypeId: 'l',
    year: 2026,
    classification: 'UNKNOWN',
    provenance: 'UNKNOWN',
    confirmationDate: null,
    mode: 'MONTHLY',
    rate: '1.5',
    theoreticalEarned: '6',
    trackedPeriods: '0',
    theoreticalDifference: '6',
    balance: { entitled: '6', used: '1', pending: '1', carried: '2', available: '6' },
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce({ leaveAccrualPreview: preview })
    .mockResolvedValueOnce({ enrollLeaveAccrualBaseline: true });
  Object.defineProperty(client, 'request', { value: request });
  render(
    <LeaveAccrualReview
      client={client}
      employees={[{ id: 'e', employeeCode: 'E1', fullName: 'Employee' }]}
      leaveTypes={[{ id: 'l', name: 'Annual leave' }]}
    />
  );
  fireEvent.change(screen.getByLabelText('Employee'), { target: { value: 'e' } });
  fireEvent.change(screen.getByLabelText('Leave type'), { target: { value: 'l' } });
  fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2026' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview accrual' }));
  await screen.findByText(/Theoretical earned/);
  fireEvent.change(screen.getByLabelText('Review reason'), {
    target: { value: 'Reviewed opening records' },
  });
  fireEvent.change(screen.getByLabelText(/Existing carried days already attributed/), {
    target: { value: '0' },
  });
  const save = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Record reviewed opening baseline',
  });
  expect(save.disabled).toBe(true);
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(save);
  await waitFor(() => expect(request).toHaveBeenCalledTimes(2));
  expect(request.mock.calls[1][1]).toMatchObject({
    employeeId: 'e',
    leaveTypeId: 'l',
    year: 2026,
    through: null,
    priorCarry: '0',
    reviewed: preview,
  });
});

it('discards a preview that resolves after the selected employee changes', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  let resolvePreview!: (value: unknown) => void;
  const pending = new Promise((resolve) => {
    resolvePreview = resolve;
  });
  const request = vi.fn().mockReturnValue(pending);
  Object.defineProperty(client, 'request', { value: request });
  render(
    <LeaveAccrualReview
      client={client}
      employees={[
        { id: 'e1', employeeCode: 'E1', fullName: 'First' },
        { id: 'e2', employeeCode: 'E2', fullName: 'Second' },
      ]}
      leaveTypes={[{ id: 'l', name: 'Annual leave' }]}
    />
  );
  fireEvent.change(screen.getByLabelText('Employee'), { target: { value: 'e1' } });
  fireEvent.change(screen.getByLabelText('Leave type'), { target: { value: 'l' } });
  fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2026' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview accrual' }));
  fireEvent.change(screen.getByLabelText('Employee'), { target: { value: 'e2' } });
  await act(async () => {
    resolvePreview({
      leaveAccrualPreview: {
        employeeId: 'e1',
        leaveTypeId: 'l',
        year: 2026,
        classification: 'UNKNOWN',
        provenance: 'UNKNOWN',
        confirmationDate: null,
        mode: 'MONTHLY',
        rate: '1',
        theoreticalEarned: '1',
        trackedPeriods: '0',
        theoreticalDifference: '1',
        balance: null,
      },
    });
    await Promise.resolve();
  });
  expect(screen.queryByText(/Theoretical earned/)).toBeNull();
  expect(screen.queryByRole('button', { name: 'Record reviewed opening baseline' })).toBeNull();
  expect(request).toHaveBeenCalledTimes(1);
});

it('ignores a preview from the previous client after a session change', async () => {
  const oldClient = new GraphQLClient('https://old.invalid/graphql');
  const nextClient = new GraphQLClient('https://new.invalid/graphql');
  let resolvePreview!: (value: unknown) => void;
  Object.defineProperty(oldClient, 'request', {
    value: vi.fn().mockReturnValue(
      new Promise((resolve) => {
        resolvePreview = resolve;
      })
    ),
  });
  Object.defineProperty(nextClient, 'request', { value: vi.fn() });
  const props = {
    employees: [{ id: 'e', employeeCode: 'E', fullName: 'Employee' }],
    leaveTypes: [{ id: 'l', name: 'Annual' }],
  };
  const view = render(<LeaveAccrualReview client={oldClient} {...props} />);
  fireEvent.change(screen.getByLabelText('Employee'), { target: { value: 'e' } });
  fireEvent.change(screen.getByLabelText('Leave type'), { target: { value: 'l' } });
  fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2026' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview accrual' }));
  view.rerender(<LeaveAccrualReview client={nextClient} {...props} />);
  await act(async () => {
    resolvePreview({
      leaveAccrualPreview: {
        employeeId: 'e',
        leaveTypeId: 'l',
        year: 2026,
        classification: 'UNKNOWN',
        provenance: 'UNKNOWN',
        confirmationDate: null,
        mode: 'MONTHLY',
        rate: '1',
        theoreticalEarned: '1',
        trackedPeriods: '0',
        theoreticalDifference: '1',
        balance: null,
      },
    });
    await Promise.resolve();
  });
  expect(screen.queryByText(/Theoretical earned/)).toBeNull();
});

it('discards pending responses when the session changes with the same client', async () => {
  const client = new GraphQLClient('https://example.invalid/graphql');
  let resolvePreview!: (value: unknown) => void;
  Object.defineProperty(client, 'request', {
    value: vi.fn().mockReturnValue(
      new Promise((resolve) => {
        resolvePreview = resolve;
      })
    ),
  });
  const props = {
    client,
    employees: [{ id: 'e', employeeCode: 'E', fullName: 'Employee' }],
    leaveTypes: [{ id: 'l', name: 'Annual' }],
  };
  auth.clientSession = {};
  const view = render(<LeaveAccrualReview {...props} />);
  fireEvent.change(screen.getByLabelText('Employee'), { target: { value: 'e' } });
  fireEvent.change(screen.getByLabelText('Leave type'), { target: { value: 'l' } });
  fireEvent.change(screen.getByLabelText('Year'), { target: { value: '2026' } });
  fireEvent.click(screen.getByRole('button', { name: 'Preview accrual' }));
  auth.clientSession = {};
  view.rerender(<LeaveAccrualReview {...props} />);
  await act(async () => {
    resolvePreview({
      leaveAccrualPreview: {
        employeeId: 'e',
        leaveTypeId: 'l',
        year: 2026,
        classification: 'UNKNOWN',
        provenance: 'UNKNOWN',
        confirmationDate: null,
        mode: 'MONTHLY',
        rate: '1',
        theoreticalEarned: '1',
        trackedPeriods: '0',
        theoreticalDifference: '1',
        balance: null,
      },
    });
    await Promise.resolve();
  });
  expect(screen.queryByText(/Theoretical earned/)).toBeNull();
});
