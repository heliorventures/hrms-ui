// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { GraphQLClient } from 'graphql-request';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { BankPaymentsWorkspace } from './BankPaymentsWorkspace';

const state = vi.hoisted(() => ({
  permissions: { configure: false, prepare: false, export: false, reconcile: false },
  templates: vi.fn(),
  availableTemplates: vi.fn(),
  candidates: vi.fn(),
  batches: vi.fn(),
  detail: vi.fn(),
  saveTemplate: vi.fn(),
  prepare: vi.fn(),
  download: vi.fn(),
  reconcile: vi.fn(),
}));
vi.mock('./useBankPermissions', () => ({ useBankPermissions: () => state.permissions }));
vi.mock('./bankApi', () => ({ bankApi: () => state }));

beforeEach(() => {
  vi.clearAllMocks();
  state.permissions = { configure: false, prepare: false, export: false, reconcile: false };
  state.templates.mockResolvedValue([]);
  state.availableTemplates.mockResolvedValue([
    { id: 'template', revision: 3, name: 'Salary CSV', enabled: true },
  ]);
  state.batches.mockResolvedValue({ items: [], next: null });
  state.candidates.mockResolvedValue({
    items: [
      {
        liabilityId: 'liability',
        employeeId: 'employee',
        sourceVersion: 'source-1',
        employeeCode: 'E001',
        name: 'Test Employee',
        available: '125.50',
        bankId: 'bank',
        bankUpdatedAt: '2026-12-17T01:00:00Z',
        maskedAccount: '***0012',
        ifsc: 'ABCD0123456',
        blockedReason: null,
      },
    ],
    next: null,
    legacyReviewCount: 0,
  });
});
afterEach(cleanup);
const open = () =>
  render(<BankPaymentsWorkspace client={new GraphQLClient('https://example.invalid/graphql')} />);

it('template configuration alone never requests salary amounts or bank batches', async () => {
  state.permissions.configure = true;
  open();
  await screen.findByText('New bank CSV template');
  await waitFor(() => expect(state.templates).toHaveBeenCalledOnce());
  expect(state.candidates).not.toHaveBeenCalled();
  expect(state.batches).not.toHaveBeenCalled();
  expect(state.availableTemplates).not.toHaveBeenCalled();
  expect(screen.queryByText('Freeze payment batch')).toBeNull();
});

it('requires reviewed beneficiary acknowledgement and freezes the exact selected source version', async () => {
  state.permissions.prepare = true;
  state.prepare.mockRejectedValue(new Error('Connection lost'));
  open();
  await screen.findByText('E001 · Test Employee');
  fireEvent.click(screen.getByLabelText('Select E001'));
  fireEvent.change(screen.getByLabelText('Beneficiary for E001'), {
    target: { value: 'Bank Verified Name' },
  });
  fireEvent.change(screen.getByLabelText('CSV template'), { target: { value: 'template' } });
  fireEvent.change(screen.getByLabelText('Preparation reason'), {
    target: { value: 'December salary approved' },
  });
  expect(screen.getByRole('button', { name: 'Freeze payment batch' })).toHaveProperty(
    'disabled',
    true
  );
  fireEvent.click(
    screen.getByLabelText('I checked the selected amounts, beneficiary names and bank accounts.')
  );
  fireEvent.click(screen.getByRole('button', { name: 'Freeze payment batch' }));
  await waitFor(() => expect(state.prepare).toHaveBeenCalledOnce());
  expect(state.prepare.mock.calls[0][0]).toMatchObject({
    templateRevision: 3,
    selections: [
      {
        liabilityId: 'liability',
        employeeId: 'employee',
        sourceVersion: 'source-1',
        amount: '125.50',
        bankId: 'bank',
        bankUpdatedAt: '2026-12-17T01:00:00Z',
        beneficiaryName: 'Bank Verified Name',
      },
    ],
  });
  await screen.findByRole('alert');
  fireEvent.click(screen.getByRole('button', { name: 'Freeze payment batch' }));
  await waitFor(() => expect(state.prepare).toHaveBeenCalledTimes(2));
  expect((state.prepare.mock.calls[1][0] as { requestId: string }).requestId).toBe(
    (state.prepare.mock.calls[0][0] as { requestId: string }).requestId
  );
  expect(state.download).not.toHaveBeenCalled();
  expect(state.reconcile).not.toHaveBeenCalled();
});

it('export-only authority can review batches without requesting candidates or template configuration', async () => {
  state.permissions.export = true;
  open();
  await waitFor(() => expect(state.batches).toHaveBeenCalledOnce());
  expect(state.candidates).not.toHaveBeenCalled();
  expect(state.templates).not.toHaveBeenCalled();
});

it('clears the former company beneficiary draft when the authenticated client changes', async () => {
  state.permissions.prepare = true;
  const view = render(
    <BankPaymentsWorkspace client={new GraphQLClient('https://first.invalid/graphql')} />
  );
  await screen.findByText('E001 · Test Employee');
  fireEvent.change(screen.getByLabelText('Preparation reason'), {
    target: { value: 'Former company salary instruction' },
  });
  fireEvent.click(screen.getByLabelText('Select E001'));
  view.rerender(
    <BankPaymentsWorkspace client={new GraphQLClient('https://second.invalid/graphql')} />
  );
  await screen.findByText('E001 · Test Employee');
  expect(screen.getByLabelText<HTMLInputElement>('Preparation reason').value).toBe('');
  expect(screen.getByLabelText<HTMLInputElement>('Select E001').checked).toBe(false);
});
