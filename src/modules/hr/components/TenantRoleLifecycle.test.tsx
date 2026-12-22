// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import TenantRoleLifecycle from './TenantRoleLifecycle';

const state = vi.hoisted(() => {
  const first = { request: vi.fn() };
  return { first, client: first };
});
vi.mock('../../../hooks/useGraphClient', () => ({ useGraphClient: () => state.client }));
afterEach(() => {
  cleanup();
  state.first.request.mockReset();
  state.client = state.first;
});
it('keeps system role identity protected and requires an audited reason for custom creation', async () => {
  state.first.request.mockResolvedValue({
    tenantRoleControls: [{ id: 'system', name: 'HR', isSystemRole: true, revision: 3 }],
  });
  render(<TenantRoleLifecycle onChanged={vi.fn()} />);
  await screen.findByRole('option', { name: 'HR (system)' });
  fireEvent.change(screen.getByLabelText('Role identity'), { target: { value: 'system' } });
  expect(screen.getByLabelText<HTMLInputElement>('Role name').readOnly).toBe(true);
  expect(screen.getByRole<HTMLButtonElement>('button', { name: 'Archive role' }).disabled).toBe(
    true
  );
  fireEvent.change(screen.getByLabelText('Role identity'), { target: { value: '' } });
  fireEvent.change(screen.getByLabelText('Role name'), { target: { value: 'Reviewer' } });
  fireEvent.click(screen.getByRole('button', { name: 'Create role' }));
  await waitFor(() => expect(state.first.request).toHaveBeenCalledTimes(1));
});

it('discards a former company response and role mutation after switching company', async () => {
  let finish: ((value: unknown) => void) | undefined;
  state.first.request.mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve;
      })
  );
  const changed = vi.fn();
  const view = render(<TenantRoleLifecycle onChanged={changed} />);
  await waitFor(() => expect(state.first.request).toHaveBeenCalledTimes(1));
  state.client = {
    request: vi.fn().mockResolvedValue({
      tenantRoleControls: [
        { id: 'new-company', name: 'New company role', isSystemRole: false, revision: 1 },
      ],
    }),
  };
  view.rerender(<TenantRoleLifecycle onChanged={changed} />);
  await screen.findByRole('option', { name: 'New company role' });
  await act(async () => {
    await Promise.resolve();
    finish?.({
      tenantRoleControls: [
        { id: 'old', name: 'Former company role', isSystemRole: false, revision: 1 },
      ],
    });
  });
  await waitFor(() =>
    expect(screen.queryByRole('option', { name: 'Former company role' })).toBeNull()
  );
  expect(screen.queryByRole('option', { name: 'New company role' })).not.toBeNull();
  expect(changed).not.toHaveBeenCalled();
});
