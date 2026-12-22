// @vitest-environment jsdom
import { act, cleanup, fireEvent, renderHook, screen } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import type { PropsWithChildren } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { SetPayrollCyclePaymentDateDocument } from '../../../api/loans/graphql';
import { DialogProvider } from '../../../contexts/DialogContext';
import { calculateMutation, finalizeMutation, draftQuery } from '../taxProjectionTypes';

import { usePayrollDraftActions } from './usePayrollDraftActions';

const wrapper = ({ children }: PropsWithChildren) => <DialogProvider>{children}</DialogProvider>;
const draft = {
  cycle_id: 'cycle',
  revision: 3,
  fingerprint: 'reviewed-hash',
  can_finalize: true,
  employees: [],
};
it('sets a missing cycle date before any draft exists', async () => {
  const request = vi.fn().mockResolvedValue({ setPayrollCyclePaymentDate: true });
  const client = new GraphQLClient('https://example.invalid');
  Object.defineProperty(client, 'request', { value: request });
  const reload = vi.fn().mockResolvedValue(undefined);
  const { result } = renderHook(
    () => usePayrollDraftActions(client, true, 'tenant-admin', reload),
    {
      wrapper,
    }
  );
  await act(async () => result.current.repairPaymentDate('legacy-cycle', '2026-10-09'));
  expect(request).toHaveBeenCalledWith(SetPayrollCyclePaymentDateDocument, {
    cycleId: 'legacy-cycle',
    paymentDate: '2026-10-09',
    expectedRevision: null,
  });
  expect(reload).toHaveBeenCalledOnce();
});
beforeEach(() => {
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    callback(0);
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', vi.fn());
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it('saves the reviewed payment date and removes the stale draft until recalculation', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({ payrollDraft: null })
    .mockResolvedValueOnce({ calculatePayrollCycle: draft })
    .mockResolvedValueOnce({ setPayrollCyclePaymentDate: true });
  const client = new GraphQLClient('https://example.invalid');
  Object.defineProperty(client, 'request', { value: request });
  const reload = vi.fn().mockResolvedValue(undefined);
  const { result } = renderHook(
    () => usePayrollDraftActions(client, true, 'tenant-admin', reload),
    { wrapper }
  );
  await act(async () => result.current.runPayroll('cycle'));
  await act(async () => result.current.savePaymentDate('2026-10-09'));
  expect(request).toHaveBeenLastCalledWith(SetPayrollCyclePaymentDateDocument, {
    cycleId: 'cycle',
    paymentDate: '2026-10-09',
    expectedRevision: 3,
  });
  expect(result.current.draft).toBeNull();
  expect(reload).toHaveBeenCalledOnce();
});
it('calculates without generating payslips and refuses unapproved generation', async () => {
  const request = vi
    .fn()
    .mockResolvedValueOnce({ payrollDraft: { ...draft, revision: 2 } })
    .mockResolvedValueOnce({ calculatePayrollCycle: draft })
    .mockResolvedValueOnce({ finalizePayrollCycle: { status: 'PROCESSED' } });
  const client = new GraphQLClient('https://example.invalid');
  Object.defineProperty(client, 'request', { value: request });
  const reload = vi.fn().mockResolvedValue(undefined);
  const { result } = renderHook(
    () => usePayrollDraftActions(client, true, 'tenant-admin', reload),
    { wrapper }
  );
  await act(async () => result.current.runPayroll('cycle'));
  expect(request).toHaveBeenNthCalledWith(1, draftQuery, { cycleId: 'cycle' });
  expect(request).toHaveBeenNthCalledWith(2, calculateMutation, {
    cycleId: 'cycle',
    expectedRevision: 2,
  });
  expect(result.current.draft?.revision).toBe(3);
  expect(reload).not.toHaveBeenCalled();
  await act(async () => result.current.finalize([]));
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(request).toHaveBeenCalledTimes(2);
});
it('opens a stored approved revision and confirms generation without recalculating it', async () => {
  const review = {
    status: 'APPROVED_LOCKED',
    revision: 3,
    fingerprint: 'reviewed-hash',
    prepared_by: 'maker',
    approved_by: 'checker',
    policy_revision: 0,
    single_operator: false,
    reason: 'checked register',
  };
  const request = vi
    .fn()
    .mockResolvedValueOnce({ payrollDraft: { ...draft, review } })
    .mockResolvedValueOnce({ finalizePayrollCycle: { status: 'PROCESSED' } });
  const client = new GraphQLClient('https://example.invalid');
  Object.defineProperty(client, 'request', { value: request });
  const reload = vi.fn().mockResolvedValue(undefined);
  const { result } = renderHook(() => usePayrollDraftActions(client, true, 'generator', reload), {
    wrapper,
  });
  await act(async () => result.current.openDraft('cycle'));
  let pending: Promise<void> | undefined;
  act(() => {
    pending = result.current.finalize([]);
  });
  expect(screen.getByRole('dialog', { name: 'Generate approved payslips?' })).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Generate payslips' }));
  await act(async () => pending);
  expect(request).toHaveBeenLastCalledWith(finalizeMutation, {
    cycleId: 'cycle',
    draftRevision: 3,
    fingerprint: 'reviewed-hash',
    acknowledgement: { provisional_tax_employees: [] },
  });
  expect(result.current.draft).toBeNull();
  expect(reload).toHaveBeenCalledOnce();
});
it('suppresses calculations without management authority', async () => {
  const request = vi.fn();
  const client = new GraphQLClient('https://example.invalid');
  Object.defineProperty(client, 'request', { value: request });
  const { result } = renderHook(() => usePayrollDraftActions(client, false, 'employee', vi.fn()), {
    wrapper,
  });
  await act(async () => result.current.runPayroll('cycle'));
  expect(request).not.toHaveBeenCalled();
});
it('discards a pending response after the tenant changes', async () => {
  let resolve: ((value: { calculatePayrollCycle: typeof draft }) => void) | undefined;
  const response = new Promise<{ calculatePayrollCycle: typeof draft }>((done) => {
    resolve = done;
  });
  const request = vi
    .fn()
    .mockResolvedValueOnce({ payrollDraft: null })
    .mockReturnValueOnce(response);
  const client = new GraphQLClient('https://example.invalid');
  Object.defineProperty(client, 'request', { value: request });
  const { result, rerender } = renderHook(
    ({ owner }) => usePayrollDraftActions(client, true, owner, vi.fn()),
    { initialProps: { owner: 'first' }, wrapper }
  );
  let pending: Promise<void> | undefined;
  await act(async () => {
    pending = result.current.runPayroll('cycle');
    await Promise.resolve();
  });
  rerender({ owner: 'second' });
  await act(async () => {
    resolve?.({ calculatePayrollCycle: draft });
    await pending;
  });
  expect(result.current.draft).toBeNull();
});
