// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { SetUserRolesDocument } from '../../api/graphql/graphql';
import { SetRoleAccessDocument, type RbacAccessBoardQuery } from '../../api/rbac/graphql';
import type { useGraphClient } from '../../hooks/useGraphClient';

import { useRbacDirectory } from './useRbacDirectory';
import { useRbacRoleAccess } from './useRbacRoleAccess';
import { useRbacUserRoles } from './useRbacUserRoles';

const { confirm } = vi.hoisted(() => ({ confirm: vi.fn() }));
vi.mock('../../contexts/DialogContext', () => ({ useDialogs: () => ({ confirm }) }));
afterEach(cleanup);
beforeEach(() => confirm.mockReset());
const board: RbacAccessBoardQuery = {
  tenantDirectoryUsers: [{ id: 'user', username: 'Current employee', email: null, isActive: true }],
  tenantDirectoryRoles: [{ id: 'role', name: 'Reviewer', description: null, isSystemRole: false }],
  tenantCatalogPermissions: [],
};
const clientOf = (request: ReturnType<typeof vi.fn>) =>
  ({ request }) as unknown as ReturnType<typeof useGraphClient>;
const deferred = <T,>() => {
  let resolve: ((value: T) => void) | undefined;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, finish: (value: T) => resolve?.(value) };
};

it('does not publish a directory response belonging to the previous company', async () => {
  const old = deferred<RbacAccessBoardQuery>();
  const first = clientOf(vi.fn().mockReturnValue(old.promise));
  const second = clientOf(vi.fn().mockResolvedValue({ ...board, tenantDirectoryUsers: [] }));
  const error = vi.fn();
  const hook = renderHook(({ client }) => useRbacDirectory(client, error), {
    initialProps: { client: first },
  });
  hook.rerender({ client: second });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  await act(async () => {
    old.finish(board);
    await old.promise;
  });
  expect(hook.result.current.board?.tenantDirectoryUsers).toEqual([]);
});

it('does not assign roles after a confirmation opened in a former company', async () => {
  const dialog = deferred<boolean>();
  confirm.mockReturnValue(dialog.promise);
  const request = vi.fn().mockResolvedValue({ roleIdsForUser: [] });
  const first = clientOf(request);
  const second = clientOf(vi.fn().mockResolvedValue({ roleIdsForUser: [] }));
  const info = vi.fn();
  const error = vi.fn();
  const hook = renderHook(({ client }) => useRbacUserRoles(client, board, error, info), {
    initialProps: { client: first },
  });
  act(() => hook.result.current.selectUser('user'));
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  let saving: Promise<void> | undefined;
  act(() => {
    saving = hook.result.current.save();
  });
  await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
  hook.rerender({ client: second });
  await act(async () => {
    dialog.finish(true);
    await saving;
  });
  expect(request.mock.calls.filter(([document]) => document === SetUserRolesDocument)).toHaveLength(
    0
  );
  expect(info).not.toHaveBeenCalledWith('Roles saved. Assigned users must sign in again.');
});

it('does not change permissions after a confirmation opened in a former company', async () => {
  const dialog = deferred<boolean>();
  confirm.mockReturnValue(dialog.promise);
  const response = {
    tenantRoleAccessConfiguration: { revision: 1, permissionIds: [], scopes: [] },
  };
  const request = vi.fn().mockResolvedValue(response);
  const first = clientOf(request);
  const second = clientOf(vi.fn().mockResolvedValue(response));
  const info = vi.fn();
  const error = vi.fn();
  const hook = renderHook(({ client }) => useRbacRoleAccess(client, board, error, info), {
    initialProps: { client: first },
  });
  act(() => {
    hook.result.current.selectRole('role');
    hook.result.current.setReason('Reviewed role access');
  });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  let saving: Promise<void> | undefined;
  act(() => {
    saving = hook.result.current.save();
  });
  await waitFor(() => expect(confirm).toHaveBeenCalledOnce());
  hook.rerender({ client: second });
  await act(async () => {
    dialog.finish(true);
    await saving;
  });
  expect(
    request.mock.calls.filter(([document]) => document === SetRoleAccessDocument)
  ).toHaveLength(0);
});
